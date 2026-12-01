import { loadStripe } from '@stripe/stripe-js';
import { BACKEND_URL, STRIPE_PUBLISHABLE_KEY, esc, fetchProducts, reconcileCart } from './config.js';

const METHOD_LABELS = {
  'sinpe': 'SINPE Móvil',
  'cash': 'Pago contra entrega',
  'credit-card': 'Tarjeta de crédito/débito'
};

// Aproximado en colones si la dueña configuró el tipo de cambio
function crcText(total, settings) {
  if (!settings.crc_rate) return '';
  return ` (aprox. ₡${Math.round(total * settings.crc_rate).toLocaleString('es-CR')})`;
}

document.addEventListener('DOMContentLoaded', async function () {
  const checkoutForm = document.getElementById('checkout-form');
  const orderItemsContainer = document.getElementById('order-items');
  const subtotalElement = document.getElementById('subtotal');
  const totalElement = document.getElementById('total');
  const cardErrorsElement = document.getElementById('card-errors');
  const methodsContainer = document.getElementById('payment-methods');
  const sinpeInfo = document.getElementById('sinpe-info');
  const cashInfo = document.getElementById('cash-info');
  const cardFormContainer = document.getElementById('card-element');
  const demoBanner = document.getElementById('demo-banner');
  const spinner = document.getElementById('loading-spinner');

  // ---- Carrito (los precios que se ven son solo informativos: el servidor calcula el total real)
  let cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];

  // Poner al día el carrito: precios actuales y sin productos agotados o retirados
  try {
    const rec = reconcileCart(cartItems, await fetchProducts());
    if (rec.removed.length) {
      alert('Estos productos ya no están disponibles y se quitaron de tu carrito: ' + rec.removed.join(', '));
    }
    cartItems = rec.cart;
    localStorage.setItem('cartItems', JSON.stringify(cartItems));
  } catch (error) {
    console.error('No se pudo actualizar el carrito:', error);
  }

  let subtotal = 0;

  if (cartItems.length === 0) {
    orderItemsContainer.innerHTML = '<p class="empty-message">No hay productos en el carrito</p>';
  } else {
    cartItems.forEach(item => {
      const itemElement = document.createElement('div');
      itemElement.className = 'order-item';
      itemElement.innerHTML = `
        <span class="order-item-name">${esc(item.name)} x${esc(item.quantity)}</span>
        <span class="order-item-price">$${(item.price * item.quantity).toFixed(2)}</span>
      `;
      orderItemsContainer.appendChild(itemElement);
      subtotal += item.price * item.quantity;
    });
  }

  const shipping = 5.00;
  const total = subtotal + shipping;
  subtotalElement.textContent = `$${subtotal.toFixed(2)}`;
  totalElement.textContent = `$${total.toFixed(2)}`;

  // ---- Métodos de pago disponibles (los decide el servidor)
  let settings = { payment_methods: ['cash'], sinpe_number: '', sinpe_name: '', whatsapp: '', crc_rate: null, demo_mode: false };
  try {
    const response = await fetch(`${BACKEND_URL}/api/settings/public`);
    if (response.ok) settings = await response.json();
  } catch (error) {
    console.error('No se pudieron cargar los métodos de pago:', error);
  }

  if (settings.demo_mode) {
    demoBanner.style.display = 'block';
    demoBanner.textContent = 'Modo demostración: no se cobra dinero real. Para probar con tarjeta usá 4242 4242 4242 4242, cualquier fecha futura y cualquier CVC.';
  }

  const methods = settings.payment_methods && settings.payment_methods.length ? settings.payment_methods : ['cash'];
  methods.forEach((method, index) => {
    const option = document.createElement('div');
    option.className = 'payment-option';
    option.innerHTML = `
      <input type="radio" id="pm-${esc(method)}" name="paymentMethod" value="${esc(method)}" ${index === 0 ? 'checked' : ''}>
      <label for="pm-${esc(method)}">${esc(METHOD_LABELS[method] || method)}</label>
    `;
    methodsContainer.appendChild(option);
  });

  // ---- Stripe solo se carga si la tarjeta está disponible (en la tienda real no hay tarjeta)
  let stripe = null;
  let cardElement = null;
  async function ensureStripe() {
    if (stripe) return;
    stripe = await loadStripe(STRIPE_PUBLISHABLE_KEY);
    cardElement = stripe.elements().create('card');
    cardElement.mount('#card-element');
  }

  async function showMethodInfo(method) {
    sinpeInfo.style.display = 'none';
    cashInfo.style.display = 'none';
    cardFormContainer.style.display = 'none';
    cardErrorsElement.textContent = '';

    if (method === 'sinpe') {
      sinpeInfo.style.display = 'block';
      sinpeInfo.innerHTML = `
        Al terminar el pedido te mostramos cuánto enviar por <strong>SINPE Móvil</strong> al
        <strong>${esc(settings.sinpe_number)}</strong>${settings.sinpe_name ? ` (a nombre de <strong>${esc(settings.sinpe_name)}</strong>)` : ''}.
        Total a pagar: <strong>$${total.toFixed(2)}</strong>${esc(crcText(total, settings))}.
      `;
    } else if (method === 'cash') {
      cashInfo.style.display = 'block';
    } else if (method === 'credit-card') {
      cardFormContainer.style.display = 'block';
      try {
        await ensureStripe();
      } catch (error) {
        console.error('No se pudo cargar Stripe:', error);
        cardErrorsElement.textContent = 'No se pudo cargar el pago con tarjeta. Elegí otro método.';
      }
    }
  }

  methodsContainer.addEventListener('change', (e) => {
    if (e.target && e.target.name === 'paymentMethod') showMethodInfo(e.target.value);
  });
  showMethodInfo(methods[0]);

  // ---- Envío del formulario
  checkoutForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (cartItems.length === 0) {
      alert('Tu carrito está vacío.');
      return;
    }
    spinner.style.display = 'flex';

    const customerData = {
      customer_name: document.getElementById('name').value,
      customer_email: document.getElementById('email').value,
      customer_phone: document.getElementById('phone').value,
      customer_address: document.getElementById('address').value,
      customer_city: document.getElementById('city').value,
      customer_postal_code: document.getElementById('postalCode').value,
    };
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;

    // El servidor recalcula precios y totales: solo enviamos nombre y cantidad de cada producto
    const orderData = {
      ...customerData,
      items: cartItems.map(i => ({ name: i.name, quantity: i.quantity })),
      payment_method: paymentMethod,
      is_adult: document.getElementById('is-adult').checked,
      accepted_terms: document.getElementById('accept-terms').checked
    };

    if (paymentMethod === 'credit-card') {
      try {
        await ensureStripe();
        const response = await fetch(`${BACKEND_URL}/api/orders/create-payment-intent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: orderData.items })
        });
        const paymentIntentResult = await response.json();
        if (paymentIntentResult.error) throw new Error(paymentIntentResult.error);

        const { paymentIntent, error } = await stripe.confirmCardPayment(paymentIntentResult.clientSecret, {
          payment_method: {
            card: cardElement,
            billing_details: { name: customerData.customer_name, email: customerData.customer_email },
          },
        });

        if (error) {
          cardErrorsElement.textContent = error.message;
          spinner.style.display = 'none';
          return;
        }
        if (paymentIntent.status === 'succeeded') {
          orderData.payment_intent_id = paymentIntent.id;
          submitOrderToBackend(orderData);
        } else {
          spinner.style.display = 'none';
          alert('El pago no se pudo completar. Por favor, intentá de nuevo.');
        }
      } catch (error) {
        console.error('Error:', error);
        spinner.style.display = 'none';
        alert('Ocurrió un error con el pago. Por favor, intentá nuevamente.');
      }
    } else {
      submitOrderToBackend(orderData);
    }
  });

  async function submitOrderToBackend(data) {
    try {
      const response = await fetch(`${BACKEND_URL}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      spinner.style.display = 'none';

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        alert('Error: ' + (error.error || 'No se pudo crear el pedido.'));
        return;
      }

      const result = await response.json();
      const order = result.order;
      document.getElementById('checkout-main-content').style.display = 'none';

      let paymentBlock = '';
      if (order.payment_method === 'sinpe') {
        const amount = Number(order.total);
        const waText = encodeURIComponent(`Hola, hice el pedido #${order.id} y envío el comprobante de SINPE Móvil.`);
        paymentBlock = `
          <div class="sinpe-box">
            <h3>Falta un paso: pagá por SINPE Móvil</h3>
            <p>Enviá <strong>$${amount.toFixed(2)}</strong>${esc(crcText(amount, settings))} al número
               <strong>${esc(settings.sinpe_number)}</strong>${settings.sinpe_name ? ` a nombre de <strong>${esc(settings.sinpe_name)}</strong>` : ''}.</p>
            <p>En el detalle escribí: <strong>Pedido #${esc(order.id)}</strong>.</p>
            ${settings.whatsapp
              ? `<a class="wa-link" href="https://wa.me/${esc(settings.whatsapp)}?text=${waText}" target="_blank" rel="noopener">Enviar comprobante por WhatsApp</a>`
              : '<p>Respondé al correo de confirmación con tu comprobante.</p>'}
            <p>Preparamos tu pedido cuando confirmemos el pago.</p>
          </div>`;
      } else if (order.payment_method === 'cash') {
        paymentBlock = '<p>Pagás en efectivo cuando recibís tu pedido.</p>';
      }

      const orderConfirmation = document.getElementById('order-confirmation');
      orderConfirmation.style.display = 'flex';
      orderConfirmation.innerHTML = `
        <div class="confirmation-box">
          <i class='bx bx-check-circle'></i>
          <h2>¡Pedido realizado con éxito! 🎉</h2>
          <p>El número de tu pedido es: <strong>${esc(order.id)}</strong></p>
          ${paymentBlock}
          <p>Recibirás un correo electrónico de confirmación en breve.</p>
          <a href="/src/tracking.html?orderId=${encodeURIComponent(order.id)}" class="tracking-link">
            Seguir mi pedido <i class='bx bx-right-arrow-alt'></i>
          </a>
          <a href="/" class="home-link">Volver a la tienda</a>
        </div>
      `;
      localStorage.removeItem('cartItems');
    } catch (error) {
      spinner.style.display = 'none';
      console.error('Error:', error);
      alert('Error de conexión. Por favor, intentá nuevamente.');
    }
  }
});

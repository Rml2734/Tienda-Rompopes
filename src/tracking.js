import { BACKEND_URL, esc } from './config.js';

const STATUS_ORDER = ['pending', 'processing', 'shipped', 'delivered'];

document.addEventListener('DOMContentLoaded', () => {
  const trackingForm = document.getElementById('tracking-form');
  const orderDetails = document.getElementById('order-details');
  const orderIdInput = document.getElementById('order-id');
  const emailInput = document.getElementById('email');

  if (!trackingForm || !orderIdInput || !emailInput) {
    console.error('Faltan elementos del formulario de seguimiento.');
    return;
  }

  // Si venimos de la confirmación de compra, el número de pedido llega en la URL
  const initialOrderId = new URLSearchParams(window.location.search).get('orderId');
  if (initialOrderId) orderIdInput.value = initialOrderId;

  trackingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    orderDetails.style.display = 'none';

    try {
      // El servidor compara el correo con el del pedido; si no coincide, no devuelve nada
      const response = await fetch(`${BACKEND_URL}/api/orders/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderIdInput.value.trim(), email: emailInput.value.trim() })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'No se pudo consultar el pedido.');
      displayOrderDetails(data);
    } catch (error) {
      console.error('Error en la consulta:', error);
      alert(error.message);
    }
  });

  function displayOrderDetails(order) {
    document.getElementById('order-number').textContent = order.id;
    document.getElementById('order-date').textContent = new Date(order.created_at).toLocaleDateString();
    document.getElementById('order-total').textContent = `$${order.total}`;
    const PAYMENT_LABELS = { 'sinpe': 'SINPE Móvil', 'cash': 'Contra entrega', 'credit-card': 'Tarjeta' };
    const paymentStatus = order.payment_status === 'paid' ? 'pago confirmado' : 'pago pendiente';
    document.getElementById('order-payment').textContent =
      `${PAYMENT_LABELS[order.payment_method] || order.payment_method} (${paymentStatus})`;

    document.getElementById('customer-name').textContent = order.customer_name;
    document.getElementById('customer-address').textContent = order.customer_address;
    document.getElementById('customer-city').textContent = order.customer_city;
    document.getElementById('customer-phone').textContent = order.customer_phone || 'No proporcionado';

    const tbody = document.getElementById('products-table').querySelector('tbody');
    tbody.innerHTML = '';
    (order.items || []).forEach(item => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${esc(item.name)}</td>
        <td>$${esc(item.price)}</td>
        <td>${esc(item.quantity)}</td>
        <td>$${(Number(item.price) * Number(item.quantity)).toFixed(2)}</td>
      `;
      tbody.appendChild(row);
    });

    updateStatusTimeline(order.status);
    orderDetails.style.display = 'block';
  }

  function updateStatusTimeline(status) {
    document.querySelectorAll('.timeline-step').forEach(step => step.classList.remove('active', 'completed'));
    const current = STATUS_ORDER.indexOf(status);
    for (let i = 0; i <= current; i++) {
      const step = document.querySelector(`.timeline-step.${STATUS_ORDER[i]}`);
      if (step) step.classList.add(i < current ? 'completed' : 'active');
    }
  }
});

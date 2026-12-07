// Configuración compartida de la tienda.
// La URL del backend y la clave pública de Stripe vienen de variables de Vite (.env.development / .env.production).
export const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
export const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '';

// Escapa texto para que nunca se ejecute como HTML/JS (evita XSS)
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

// Solo permite imágenes https, rutas propias o localhost (evita javascript: u otras URLs raras)
export function safeImgUrl(url) {
  const u = String(url ?? '');
  return /^(https:\/\/|http:\/\/localhost(:\d+)?\/|\/|\.\/|assets\/|img\/)/i.test(u) ? esc(u) : '';
}

// Las fotos subidas desde el panel viven en el backend (/uploads/...); las de la tienda (/images/...) son propias
export function resolveImg(url) {
  const u = String(url ?? '');
  return u.startsWith('/uploads/') ? BACKEND_URL + u : u;
}

// Productos desde el servidor (precio, foto y si está agotado)
export async function fetchProducts() {
  const response = await fetch(`${BACKEND_URL}/api/products`);
  if (!response.ok) throw new Error('No se pudieron cargar los productos');
  return response.json();
}

// Pone al día el carrito con los productos actuales: precios nuevos y quita lo que ya no se puede comprar
export function reconcileCart(cart, products) {
  const byName = new Map(products.map(p => [p.name, p]));
  const removed = [];
  const updated = [];
  for (const item of cart) {
    const product = byName.get(item.name);
    if (!product || product.sold_out) {
      removed.push(item.name);
      continue;
    }
    updated.push({ ...item, price: product.price, img: resolveImg(product.image_url) || item.img });
  }
  return { cart: updated, removed };
}

// Datos públicos del negocio (pie de página, métodos de pago, costo de envío...)
export async function fetchPublicSettings() {
  const response = await fetch(`${BACKEND_URL}/api/settings/public`);
  if (!response.ok) throw new Error('No se pudieron cargar los datos del negocio');
  return response.json();
}

// ---- Moneda de la tienda: dólares ($12.99) o colones (₡6 500). La define el panel de administración.
let currentCurrency = 'USD';
export function setCurrency(currency) {
  if (currency === 'USD' || currency === 'CRC') currentCurrency = currency;
}
export function formatMoney(amount, currency = currentCurrency) {
  const n = Number(amount || 0);
  if (currency === 'CRC') {
    return '₡' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
  }
  return '$' + n.toFixed(2);
}

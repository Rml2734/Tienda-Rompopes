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

// Solo permite imágenes https o rutas propias (evita javascript: u otras URLs raras)
export function safeImgUrl(url) {
  const u = String(url ?? '');
  return /^(https:\/\/|\/|\.\/|assets\/|img\/)/i.test(u) ? esc(u) : '';
}

// Verificación de edad: la tienda vende bebidas con contenido alcohólico (solo mayores de 18 años).
// Se pregunta una vez y se recuerda por 30 días en este navegador.
const KEY = 'donnino_age_ok';
const DAYS_30 = 30 * 24 * 60 * 60 * 1000;

function alreadyConfirmed() {
  try {
    const saved = Number(localStorage.getItem(KEY));
    return saved && Date.now() - saved < DAYS_30;
  } catch (error) {
    return false;
  }
}

function showAgeGate() {
  const overlay = document.createElement('div');
  overlay.id = 'age-gate';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'age-gate-title');
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;padding:1rem;font-family:Poppins,sans-serif;';

  overlay.innerHTML = `
    <div style="background:#262626;border:1px solid #ff9f0d;border-radius:16px;max-width:440px;width:100%;padding:2rem;text-align:center;color:#eee;">
      <h2 id="age-gate-title" style="margin:0 0 .75rem;color:#ff9f0d;font-size:1.5rem;">Verificación de edad</h2>
      <p id="age-gate-text" style="margin:0 0 1.5rem;line-height:1.6;">
        Este sitio vende bebidas con contenido alcohólico, <strong>solo para mayores de 18 años</strong>.
        ¿Usted es mayor de edad?
      </p>
      <div id="age-gate-buttons" style="display:flex;gap:.75rem;justify-content:center;flex-wrap:wrap;">
        <button id="age-yes" style="background:#ff9f0d;color:#1a1a1a;border:none;border-radius:999px;padding:.75rem 1.5rem;font-weight:600;font-size:1rem;cursor:pointer;">Sí, soy mayor de 18</button>
        <button id="age-no" style="background:transparent;color:#ddd;border:1px solid #666;border-radius:999px;padding:.75rem 1.5rem;font-size:1rem;cursor:pointer;">No</button>
      </div>
      <p style="margin:1.25rem 0 0;font-size:.8rem;color:#999;">El exceso de alcohol es perjudicial para la salud. Consuma con responsabilidad.</p>
    </div>`;

  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';
  overlay.querySelector('#age-yes').focus();

  overlay.querySelector('#age-yes').addEventListener('click', () => {
    try { localStorage.setItem(KEY, String(Date.now())); } catch (error) { /* sin almacenamiento: se pregunta de nuevo */ }
    document.body.style.overflow = '';
    overlay.remove();
  });

  overlay.querySelector('#age-no').addEventListener('click', () => {
    overlay.querySelector('#age-gate-title').textContent = 'Acceso no permitido';
    overlay.querySelector('#age-gate-text').textContent =
      'Lo sentimos, este sitio es solo para mayores de 18 años. Gracias por su comprensión.';
    overlay.querySelector('#age-gate-buttons').remove();
  });
}

if (!alreadyConfirmed()) showAgeGate();

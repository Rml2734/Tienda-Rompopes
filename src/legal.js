// Rellena en las páginas legales los datos del negocio que se configuran en el panel de administración
import { BACKEND_URL } from './config.js';

async function fillLegalData() {
  let settings = {};
  try {
    const response = await fetch(`${BACKEND_URL}/api/settings/public`);
    if (response.ok) settings = await response.json();
  } catch (error) {
    console.error('No se pudieron cargar los datos del negocio:', error);
  }

  document.querySelectorAll('[data-bind]').forEach((element) => {
    const key = element.dataset.bind;
    let value = String(settings[key] ?? '').trim();

    if (!value) {
      element.textContent = '(pendiente de completar)';
      return;
    }
    if (key === 'whatsapp') value = '+' + value;
    element.textContent = value;

    if (element.dataset.link === 'mailto') element.href = 'mailto:' + value;
    if (element.dataset.link === 'whatsapp') element.href = 'https://wa.me/' + value.replace(/\D/g, '');
  });
}

fillLegalData();

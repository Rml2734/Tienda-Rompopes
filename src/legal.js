// Muestra el texto vigente de la página legal (el original o el que la dueña editó en el panel)
import { BACKEND_URL } from './config.js';
import { renderLegal } from './legal-render.js';

async function getJson(path) {
  const response = await fetch(`${BACKEND_URL}${path}`);
  if (!response.ok) throw new Error(`Error ${response.status}`);
  return response.json();
}

async function init() {
  const slug = document.body.dataset.slug;
  const content = document.getElementById('legal-content');
  const updated = document.getElementById('legal-updated');
  try {
    const [doc, settings] = await Promise.all([
      getJson(`/api/legal/${encodeURIComponent(slug)}`),
      getJson('/api/settings/public').catch(() => ({}))
    ]);
    content.innerHTML = renderLegal(doc.body, settings);
    updated.textContent = 'Última actualización: ' + (doc.updated_at
      ? new Date(doc.updated_at).toLocaleDateString('es-CR', { day: 'numeric', month: 'long', year: 'numeric' })
      : (doc.updated_text || ''));
  } catch (error) {
    console.error('Error cargando el documento:', error);
    content.innerHTML = '<p>No pudimos cargar este documento. Por favor intente de nuevo en unos minutos.</p>';
    updated.textContent = '';
  }
}

init();

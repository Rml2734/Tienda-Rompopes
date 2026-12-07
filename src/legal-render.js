// Convierte el texto editable de las páginas legales en HTML seguro.
// Todo el texto se escapa primero: lo que escriba quien edita nunca puede ejecutar código.
// Sintaxis: ## sección, ### subtítulo, - lista, **negrita**, [texto](enlace), > recuadro, !> aviso, {{dato_del_negocio}}
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

export function renderLegal(text, data = {}) {
  const PENDING = '(pendiente de completar)';

  const placeholder = (key) => {
    const value = String(data[key] ?? '').trim();
    if (!value) return PENDING;
    if (key === 'public_email') return `<a href="mailto:${escapeHtml(value)}">${escapeHtml(value)}</a>`;
    if (key === 'whatsapp') {
      const digits = value.replace(/\D/g, '');
      return `<a href="https://wa.me/${digits}" target="_blank" rel="noopener">+${digits}</a>`;
    }
    return escapeHtml(value);
  };

  const inline = (raw) => {
    let t = escapeHtml(raw);
    t = t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/(?!\/))[^\s)]*)\)/g, (m, label, url) =>
      `<a href="${url}"${/^https?:/.test(url) ? ' target="_blank" rel="noopener"' : ''}>${label}</a>`);
    t = t.replace(/\{\{(\w+)\}\}/g, (m, key) => placeholder(key));
    return t;
  };

  const out = [];
  let para = [], list = [], box = [], warn = [];
  const flush = () => {
    if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; }
    if (list.length) { out.push('<ul>' + list.map(i => `<li>${inline(i)}</li>`).join('') + '</ul>'); list = []; }
    if (box.length) { out.push('<div class="legal-box">' + box.map(l => `<p>${inline(l)}</p>`).join('') + '</div>'); box = []; }
    if (warn.length) { out.push(`<div class="legal-warning">${inline(warn.join(' '))}</div>`); warn = []; }
  };

  for (const raw of String(text ?? '').replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trimEnd();
    if (!line.trim()) { flush(); continue; }
    let m;
    if ((m = line.match(/^###\s+(.*)$/))) { flush(); out.push(`<h3>${inline(m[1])}</h3>`); }
    else if ((m = line.match(/^##\s+(.*)$/))) { flush(); out.push(`<h2>${inline(m[1])}</h2>`); }
    else if ((m = line.match(/^!>\s?(.*)$/))) { if (!warn.length) flush(); warn.push(m[1]); }
    else if ((m = line.match(/^>\s?(.*)$/))) { if (!box.length) flush(); box.push(m[1]); }
    else if ((m = line.match(/^[-*]\s+(.*)$/))) { if (!list.length) flush(); list.push(m[1]); }
    else { if (list.length || box.length || warn.length) flush(); para.push(line.trim()); }
  }
  flush();
  return out.join('\n');
}

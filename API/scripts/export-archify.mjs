// ============================================================================
// export-archify.mjs · Exporta los diagramas de .archify a SVG y HTML legibles
//
// Archify guarda la fuente editable como candidate.json. Este script genera una
// exportacion reproducible (SVG + HTML imprimible) para incluir en el reporte,
// sin depender de la aplicacion Archify.
//
//   node scripts/export-archify.mjs
//
// Busca las fuentes en docs/archify/fuente (carpeta de entrega), ../Manual_VPS_API_Hibrida/.archify
// (repo) o ../.archify, y escribe en docs/archify/.
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const outDir = path.join(root, 'docs', 'archify');
fs.mkdirSync(outDir, { recursive: true });

const candidates = [
  path.join(root, 'docs', 'archify', 'fuente'),
  path.resolve(root, '..', 'Manual_VPS_API_Hibrida', '.archify'),
  path.resolve(root, '..', '.archify')
];
const sourceDir = candidates.find((dir) => fs.existsSync(dir));
if (!sourceDir) {
  console.error('No se encontro la carpeta .archify');
  process.exit(1);
}

const esc = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const palette = {
  Cuentas: '#0b5cad',
  Catalogo: '#0a7d73',
  Catálogo: '#0a7d73',
  Pedidos: '#7a4c00',
  'Pedidos y envios': '#7a4c00',
  'Pedidos y envíos': '#7a4c00',
  Pagos: '#6b3fa0',
  Posventa: '#a33b5c',
  Auditoria: '#3b566e',
  Auditoría: '#3b566e'
};
const colorFor = (tag) => palette[tag] || '#3b566e';

function wrapSvg(svg, title) {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
  html, body { margin: 0; background: #fff; }
  @page { size: A3 landscape; margin: 8mm; }
  svg { display: block; width: 100%; height: auto; }
</style></head><body>${svg}</body></html>`;
}

// ---------------------------------------------------------------------------
// ERD
// ---------------------------------------------------------------------------
function renderErd(data) {
  const { entityW = 280, gapX = 48, gapY = 34, rowH = 24, headerH = 34 } = data.layout || {};
  const maxCol = Math.max(...data.entities.map((e) => e.col));
  const maxRow = Math.max(...data.entities.map((e) => e.row));
  const heightOf = (entity) => headerH + Math.max(1, entity.attributes.length) * rowH + 10;
  const rowHeights = [];
  for (let row = 0; row <= maxRow; row += 1) {
    const rowEntities = data.entities.filter((e) => e.row === row);
    rowHeights[row] = Math.max(60, ...rowEntities.map(heightOf));
  }
  const rowY = [];
  let acc = 110;
  for (let row = 0; row <= maxRow; row += 1) {
    rowY[row] = acc;
    acc += rowHeights[row] + gapY;
  }
  const width = (maxCol + 1) * (entityW + gapX) + gapX;
  const diagramHeight = acc + 40;
  const cardsHeight = 190;
  const height = diagramHeight + cardsHeight;
  const pos = (entity) => ({
    x: gapX + entity.col * (entityW + gapX),
    y: rowY[entity.row],
    h: heightOf(entity)
  });
  const byId = new Map(data.entities.map((e) => [e.id, e]));

  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" font-family="Segoe UI, Arial, sans-serif">`);
  parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`);
  parts.push(`<text x="${gapX}" y="46" font-size="28" font-weight="700" fill="#15202b">${esc(data.meta?.title || 'Modelo relacional')}</text>`);
  parts.push(`<text x="${gapX}" y="76" font-size="15" fill="#5b6b7c">${esc(data.meta?.subtitle || '')}</text>`);

  // Relaciones detras de las cajas
  for (const rel of data.relationships || []) {
    const from = byId.get(rel.from);
    const to = byId.get(rel.to);
    if (!from || !to) continue;
    const a = pos(from);
    const b = pos(to);
    const ax = a.x + entityW;
    const ay = a.y + a.h / 2;
    const bx = b.x;
    const by = b.y + b.h / 2;
    const mid = Math.max(40, Math.abs(bx - ax) / 2);
    parts.push(`<path d="M ${ax} ${ay} C ${ax + mid} ${ay}, ${bx - mid} ${by}, ${bx} ${by}" fill="none" stroke="#9fb0c2" stroke-width="1.6" marker-end="url(#arrow)"/>`);
  }

  for (const entity of data.entities) {
    const { x, y, h } = pos(entity);
    const color = colorFor(entity.tag);
    parts.push(`<g>`);
    parts.push(`<rect x="${x}" y="${y}" width="${entityW}" height="${h}" rx="8" fill="#ffffff" stroke="${color}" stroke-width="1.8"/>`);
    parts.push(`<path d="M ${x} ${y + 8} Q ${x} ${y} ${x + 8} ${y} H ${x + entityW - 8} Q ${x + entityW} ${y} ${x + entityW} ${y + 8} V ${y + headerH} H ${x} Z" fill="${color}"/>`);
    parts.push(`<text x="${x + 12}" y="${y + 22}" font-size="14" font-weight="700" fill="#ffffff">${esc(entity.label)}</text>`);
    parts.push(`<text x="${x + entityW - 12}" y="${y + 22}" text-anchor="end" font-size="10" fill="#eaf2fb">${esc(entity.tag || '')}</text>`);
    entity.attributes.forEach((attr, index) => {
      const ay = y + headerH + 18 + index * rowH;
      const keys = Array.isArray(attr.key) ? attr.key.join('·') : attr.key || '';
      parts.push(`<text x="${x + 12}" y="${ay}" font-size="12" font-weight="600" fill="#15202b">${esc(attr.name)}</text>`);
      parts.push(`<text x="${x + 150}" y="${ay}" font-size="11" fill="#5b6b7c">${esc(attr.type)}</text>`);
      if (keys) parts.push(`<text x="${x + entityW - 12}" y="${ay}" text-anchor="end" font-size="9.5" font-weight="700" fill="${color}">${esc(keys.toUpperCase())}</text>`);
    });
    parts.push(`</g>`);
  }

  // Leyenda / tarjetas
  let cy = diagramHeight + 10;
  parts.push(`<line x1="${gapX}" y1="${cy}" x2="${width - gapX}" y2="${cy}" stroke="#cfd8e3"/>`);
  cy += 26;
  for (const card of data.cards || []) {
    parts.push(`<text x="${gapX}" y="${cy}" font-size="14" font-weight="700" fill="#0b5cad">${esc(card.title)}</text>`);
    cy += 19;
    for (const item of card.items || []) {
      parts.push(`<text x="${gapX + 12}" y="${cy}" font-size="11.5" fill="#3b4a5a">• ${esc(item)}</text>`);
      cy += 16;
    }
    cy += 8;
  }
  parts.push(`<defs><marker id="arrow" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0,0 L9,4.5 L0,9 Z" fill="#9fb0c2"/></marker></defs>`);
  parts.push('</svg>');
  return parts.join('\n');
}

// ---------------------------------------------------------------------------
// Arquitectura
// ---------------------------------------------------------------------------
function renderArchitecture(data) {
  const comps = data.components || [];
  const byId = new Map(comps.map((c) => [c.id, c]));
  const sizes = comps.map((c) => ({ x: c.pos[0], y: c.pos[1], w: c.size[0], h: c.size[1] }));
  const pad = 70;
  const minX = Math.min(...sizes.map((s) => s.x)) - pad;
  const minY = Math.min(...sizes.map((s) => s.y)) - 120;
  const maxX = Math.max(...sizes.map((s) => s.x + s.w)) + pad;
  const maxY = Math.max(...sizes.map((s) => s.y + s.h)) + 260;
  const width = maxX - minX;
  const height = maxY - minY;
  const tx = (x) => x - minX;
  const ty = (y) => y - minY;
  const fillFor = (type) => ({
    external: '#eef3f9',
    cloud: '#f0f8f6',
    backend: '#e8f1fb',
    database: '#fbf3e8',
    admin: '#f4eefb'
  }[type] || '#f4f7fb');
  const strokeFor = (type) => ({
    external: '#0b5cad',
    cloud: '#0a7d73',
    backend: '#0b5cad',
    database: '#7a4c00',
    admin: '#6b3fa0'
  }[type] || '#3b566e');

  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" font-family="Segoe UI, Arial, sans-serif">`);
  parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`);
  parts.push(`<text x="70" y="46" font-size="28" font-weight="700" fill="#15202b">${esc(data.meta?.title || 'Arquitectura')}</text>`);
  parts.push(`<text x="70" y="76" font-size="15" fill="#5b6b7c">${esc(data.meta?.subtitle || '')}</text>`);

  // Boundaries
  for (const boundary of data.boundaries || []) {
    const members = boundary.wraps.map((id) => byId.get(id)).filter(Boolean);
    if (!members.length) continue;
    const x1 = Math.min(...members.map((c) => c.pos[0])) - boundary.pad;
    const y1 = Math.min(...members.map((c) => c.pos[1])) - boundary.pad - 18;
    const x2 = Math.max(...members.map((c) => c.pos[0] + c.size[0])) + boundary.pad;
    const y2 = Math.max(...members.map((c) => c.pos[1] + c.size[1])) + boundary.pad;
    const dashed = boundary.kind === 'security-group';
    parts.push(`<rect x="${tx(x1)}" y="${ty(y1)}" width="${x2 - x1}" height="${y2 - y1}" rx="12" fill="${dashed ? '#fbfcfe' : 'none'}" stroke="${dashed ? '#6b3fa0' : '#0b5cad'}" stroke-width="1.4" stroke-dasharray="${dashed ? '8 6' : '12 7'}"/>`);
    parts.push(`<text x="${tx(x1) + 10}" y="${ty(y1) + 18}" font-size="12" font-weight="700" fill="${dashed ? '#6b3fa0' : '#0b5cad'}">${esc(boundary.label)}</text>`);
  }

  // Conexiones
  for (const conn of data.connections || []) {
    const a = byId.get(conn.from);
    const b = byId.get(conn.to);
    if (!a || !b) continue;
    const ax = tx(a.pos[0] + a.size[0]);
    const ay = ty(a.pos[1] + a.size[1] / 2);
    const bx = tx(b.pos[0]);
    const by = ty(b.pos[1] + b.size[1] / 2);
    const emphasis = conn.variant === 'emphasis';
    parts.push(`<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="${emphasis ? '#0b5cad' : '#8ca0b5'}" stroke-width="${emphasis ? 2.4 : 1.6}" marker-end="url(#arrow2)"/>`);
    if (conn.label) {
      parts.push(`<text x="${(ax + bx) / 2}" y="${(ay + by) / 2 - 7}" text-anchor="middle" font-size="10.5" fill="#3b4a5a">${esc(conn.label)}</text>`);
    }
  }

  for (const comp of comps) {
    const x = tx(comp.pos[0]);
    const y = ty(comp.pos[1]);
    parts.push(`<rect x="${x}" y="${y}" width="${comp.size[0]}" height="${comp.size[1]}" rx="8" fill="${fillFor(comp.type)}" stroke="${strokeFor(comp.type)}" stroke-width="1.8"/>`);
    parts.push(`<text x="${x + comp.size[0] / 2}" y="${y + 24}" text-anchor="middle" font-size="13" font-weight="700" fill="#15202b">${esc(comp.label)}</text>`);
    if (comp.sublabel) parts.push(`<text x="${x + comp.size[0] / 2}" y="${y + 42}" text-anchor="middle" font-size="10.5" fill="#5b6b7c">${esc(comp.sublabel)}</text>`);
  }

  // Tarjetas
  let cy = maxY - 230;
  parts.push(`<line x1="70" y1="${cy}" x2="${width - 70}" y2="${cy}" stroke="#cfd8e3"/>`);
  cy += 26;
  for (const card of data.cards || []) {
    parts.push(`<text x="70" y="${cy}" font-size="14" font-weight="700" fill="#0b5cad">${esc(card.title)}</text>`);
    cy += 19;
    for (const item of card.items || []) {
      parts.push(`<text x="82" y="${cy}" font-size="11.5" fill="#3b4a5a">• ${esc(item)}</text>`);
      cy += 16;
    }
    cy += 8;
  }
  parts.push(`<defs><marker id="arrow2" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0,0 L9,4.5 L0,9 Z" fill="#8ca0b5"/></marker></defs>`);
  parts.push('</svg>');
  return parts.join('\n');
}

// ---------------------------------------------------------------------------
// Secuencia
// ---------------------------------------------------------------------------
function renderSequence(data) {
  const participants = data.participants || [];
  const messages = data.messages || [];
  const marginX = 150;
  const gap = 190;
  const width = marginX * 2 + gap * (participants.length - 1);
  const maxY = Math.max(...messages.map((m) => m.y), 700) + 80;
  const height = maxY + 260;
  const xOf = (id) => marginX + participants.findIndex((p) => p.id === id) * gap;
  const byId = new Map(participants.map((p) => [p.id, p]));

  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" font-family="Segoe UI, Arial, sans-serif">`);
  parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`);
  parts.push(`<text x="60" y="46" font-size="28" font-weight="700" fill="#15202b">${esc(data.meta?.title || 'Secuencia')}</text>`);
  parts.push(`<text x="60" y="76" font-size="15" fill="#5b6b7c">${esc(data.meta?.subtitle || '')}</text>`);

  // Segmentos
  for (const seg of data.segments || []) {
    const y1 = seg.from;
    const y2 = seg.to;
    parts.push(`<rect x="30" y="${y1}" width="7" height="${y2 - y1}" rx="3.5" fill="#0a7d73" opacity="0.5"/>`);
    parts.push(`<text x="46" y="${y1 + 16}" font-size="11" font-weight="700" fill="#0a7d73">${esc(seg.label)}</text>`);
  }

  // Participantes
  for (const p of participants) {
    const x = xOf(p.id);
    parts.push(`<rect x="${x - 82}" y="110" width="164" height="52" rx="8" fill="#eef3f9" stroke="#0b5cad" stroke-width="1.6"/>`);
    parts.push(`<text x="${x}" y="132" text-anchor="middle" font-size="12.5" font-weight="700" fill="#15202b">${esc(p.label)}</text>`);
    if (p.sublabel) parts.push(`<text x="${x}" y="149" text-anchor="middle" font-size="10" fill="#5b6b7c">${esc(p.sublabel)}</text>`);
    parts.push(`<line x1="${x}" y1="162" x2="${x}" y2="${maxY - 20}" stroke="#b9c6d4" stroke-width="1.2" stroke-dasharray="5 5"/>`);
  }

  // Activaciones
  for (const act of data.activations || []) {
    const x = xOf(act.participant);
    if (!Number.isFinite(x)) continue;
    parts.push(`<rect x="${x - 7}" y="${act.from}" width="14" height="${Math.max(12, act.to - act.from)}" rx="3" fill="#0b5cad" opacity="0.18" stroke="#0b5cad" stroke-width="1"/>`);
  }

  // Mensajes
  for (const msg of messages) {
    const ax = xOf(msg.from);
    const bx = xOf(msg.to);
    if (!Number.isFinite(ax) || !Number.isFinite(bx)) continue;
    const y = msg.y;
    const emphasis = msg.variant === 'emphasis';
    parts.push(`<line x1="${ax}" y1="${y}" x2="${bx}" y2="${y}" stroke="${emphasis ? '#0b5cad' : '#5b6b7c'}" stroke-width="${emphasis ? 2.2 : 1.5}" marker-end="url(#arrow3)"/>`);
    const labelX = (ax + bx) / 2;
    parts.push(`<text x="${labelX}" y="${y - 8}" text-anchor="middle" font-size="10.5" font-weight="${emphasis ? 700 : 400}" fill="#15202b">${esc(msg.label)}</text>`);
    if (msg.note) parts.push(`<text x="${labelX}" y="${y + 15}" text-anchor="middle" font-size="9.5" fill="#5b6b7c">${esc(msg.note)}</text>`);
  }

  // Tarjetas
  let cy = maxY + 20;
  parts.push(`<line x1="60" y1="${cy}" x2="${width - 60}" y2="${cy}" stroke="#cfd8e3"/>`);
  cy += 26;
  for (const card of data.cards || []) {
    parts.push(`<text x="60" y="${cy}" font-size="14" font-weight="700" fill="#0b5cad">${esc(card.title)}</text>`);
    cy += 19;
    for (const item of card.items || []) {
      parts.push(`<text x="72" y="${cy}" font-size="11.5" fill="#3b4a5a">• ${esc(item)}</text>`);
      cy += 16;
    }
    cy += 8;
  }
  parts.push(`<defs><marker id="arrow3" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0,0 L9,4.5 L0,9 Z" fill="#5b6b7c"/></marker></defs>`);
  parts.push('</svg>');
  return parts.join('\n');
}

function findDiagram(prefix) {
  const dirs = fs.readdirSync(sourceDir, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  const dir = dirs.find((entry) => entry.name.startsWith(prefix));
  if (!dir) return null;
  const file = path.join(sourceDir, dir.name, 'candidate.json');
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
}

const outputs = [];
for (const [prefix, name, renderer, page] of [
  ['erd-', 'erd-mr-ecommerce', renderErd, 'A3 landscape'],
  ['architecture-', 'arquitectura-hibrida', renderArchitecture, 'A4 landscape'],
  ['sequence-', 'secuencia-pedido', renderSequence, 'A4 portrait']
]) {
  const data = findDiagram(prefix);
  if (!data) {
    console.warn(`[archify] sin fuente para ${prefix}`);
    continue;
  }
  const svg = renderer(data);
  const svgFile = path.join(outDir, `${name}.svg`);
  fs.writeFileSync(svgFile, `${svg}\n`, 'utf8');
  const html = wrapSvg(svg, data.meta?.title || name).replace('A3 landscape', page);
  const htmlFile = path.join(outDir, `${name}.html`);
  fs.writeFileSync(htmlFile, html, 'utf8');
  outputs.push({ svgFile, htmlFile });
  console.log(`[archify] ${name}: ${svgFile}`);
}
if (!outputs.length) process.exit(1);

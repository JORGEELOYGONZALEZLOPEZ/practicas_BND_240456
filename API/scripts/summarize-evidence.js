'use strict';

/**
 * Resume las ultimas evidencias de pruebas en docs/evidencia.md.
 *
 *   npm run evidence
 *
 * Lee tests/results/latest-*.json (generados por test:api, test:load y
 * test:graphql) y escribe una tabla con totales, fecha, URL base y casos.
 * No imprime tokens, contrasenas ni hashes.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const RESULTS = path.join(ROOT, 'tests', 'results');
const TARGET = path.join(ROOT, 'docs', 'evidencia.md');

const SUITES = [
  ['api', 'REST, SQL, NoSQL, integracion, bitacoras y validacion', 'npm run test:api'],
  ['simulation', 'Simulacion masiva y carga', 'npm run test:load'],
  ['graphql', 'GraphQL (query y mutation con JWT)', 'npm run test:graphql']
];

const lines = [
  '# Evidencia de pruebas',
  '',
  'Documento generado con `npm run evidence` a partir de los resultados mas recientes.',
  'Las corridas se ejecutaron contra la API expuesta por HTTPS publico (tunel temporal)',
  'y las bases reales del VPS (PostgreSQL 40456 y MongoDB 40459).',
  '',
  '| Suite | Comando | Casos | PASS | FAIL | SKIP | Fecha | URL base | Evidencia |',
  '|---|---|---:|---:|---:|---:|---|---|---|'
];

let any = false;
for (const [key, label, command] of SUITES) {
  const file = path.join(RESULTS, `latest-${key}.json`);
  if (!fs.existsSync(file)) {
    lines.push(`| ${label} | \`${command}\` | - | - | - | - | - | - | Pendiente |`);
    continue;
  }
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const totals = data.totals || {};
  const stamp = data.generated_at || data.started_at || '';
  const date = stamp ? stamp.replace('T', ' ').replace(/\.\d+Z$/, ' UTC') : '-';
  const base = data.base_url || data.api_url || data.graphql_url || '-';
  const relative = `tests/results/latest-${key}.json`;
  lines.push(
    `| ${label} | \`${command}\` | ${(totals.pass || 0) + (totals.fail || 0) + (totals.skip || 0)} | ` +
    `${totals.pass || 0} | ${totals.fail || 0} | ${totals.skip || 0} | ${date} | ${base} | \`${relative}\` |`
  );
  any = true;
}

lines.push('');
lines.push('## Casos por fase');
lines.push('');
for (const [key] of SUITES) {
  const file = path.join(RESULTS, `latest-${key}.json`);
  if (!fs.existsSync(file)) continue;
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  lines.push(`### ${key}`);
  lines.push('');
  lines.push('| Caso | Estado | Detalle |');
  lines.push('|---|---|---|');
  for (const check of data.checks || []) {
    const detail = String(check.detail || '').replace(/\|/g, '\\|').slice(0, 160);
    lines.push(`| ${check.name} | ${check.status} | ${detail} |`);
  }
  lines.push('');
}

lines.push('> Los resultados no incluyen JWT, contrasenas ni hashes. Las URLs corresponden al');
lines.push('> entorno usado en la corrida (API local conectada a PostgreSQL/MongoDB del VPS).');
lines.push('');

if (!any) {
  console.error('No hay archivos latest-*.json en tests/results. Ejecuta las suites primero.');
  process.exit(1);
}

fs.writeFileSync(TARGET, `${lines.join('\n')}`, 'utf8');
console.log(`Evidencia escrita en ${TARGET}`);

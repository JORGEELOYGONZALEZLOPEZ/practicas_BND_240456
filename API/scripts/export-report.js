'use strict';

/**
 * Exporta el reporte tecnico y los diagramas Archify a PDF con Edge o Chrome
 * en modo headless.
 *
 *   npm run report
 *
 * Salidas:
 *   docs/informe/Reporte_Unidad3_Equipo.pdf
 *   docs/archify/erd-mr-ecommerce.pdf
 *   docs/archify/arquitectura-hibrida.pdf
 *   docs/archify/secuencia-pedido.pdf
 *
 * No requiere dependencias de npm: usa el navegador instalado en el sistema.
 * Si no encuentra un navegador compatible, termina con un mensaje claro y no
 * genera archivos vacios.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');

const BROWSERS = [
  process.env.EDGE_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/microsoft-edge',
  '/usr/bin/google-chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean);

const browser = BROWSERS.find((candidate) => fs.existsSync(candidate));
if (!browser) {
  console.error('No se encontro Edge ni Chrome. Define EDGE_PATH con la ruta del ejecutable.');
  process.exit(1);
}

const jobs = [
  ['docs/informe/Reporte_Unidad3_Equipo.html', 'docs/informe/Reporte_Unidad3_Equipo.pdf'],
  ['docs/archify/erd-mr-ecommerce.html', 'docs/archify/erd-mr-ecommerce.pdf'],
  ['docs/archify/arquitectura-hibrida.html', 'docs/archify/arquitectura-hibrida.pdf'],
  ['docs/archify/secuencia-pedido.html', 'docs/archify/secuencia-pedido.pdf']
];

const profile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pdf-profile-')), 'profile');
let generated = 0;

for (const [source, target] of jobs) {
  const sourceFile = path.join(ROOT, source);
  const targetFile = path.join(ROOT, target);
  if (!fs.existsSync(sourceFile)) {
    console.warn(`[report] omitido: no existe ${source}`);
    continue;
  }
  fs.mkdirSync(path.dirname(targetFile), { recursive: true });
  if (fs.existsSync(targetFile)) fs.rmSync(targetFile, { force: true });

  const url = `file:///${sourceFile.replace(/\\/g, '/')}`;
  const result = spawnSync(browser, [
    '--headless=new',
    '--disable-gpu',
    '--no-pdf-header-footer',
    '--run-all-compositor-stages-before-draw',
    `--user-data-dir=${profile}`,
    `--print-to-pdf=${targetFile}`,
    url
  ], { encoding: 'utf8', timeout: 180000 });

  // Edge imprime avisos en stderr aunque el PDF se genere; se valida el archivo.
  const ok = fs.existsSync(targetFile) && fs.statSync(targetFile).size > 1024;
  if (!ok) {
    console.error(`[report] fallo al generar ${target}`);
    if (result.stderr) console.error(result.stderr.split('\n').slice(-4).join('\n'));
    process.exitCode = 1;
    continue;
  }
  generated += 1;
  console.log(`[report] ${target} (${fs.statSync(targetFile).size} bytes)`);
}

fs.rmSync(path.dirname(profile), { recursive: true, force: true });
console.log(`[report] PDF generados: ${generated}/${jobs.length}`);
if (generated === 0) process.exit(1);

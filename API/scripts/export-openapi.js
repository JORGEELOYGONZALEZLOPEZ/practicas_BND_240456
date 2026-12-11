'use strict';

/**
 * Exporta la especificacion OpenAPI a openapi.json (raiz, ignorado por Git) y
 * a docs/openapi.json (copia verificable que si se versiona).
 */
const fs = require('fs');
const path = require('path');

// Permite exportar el contrato con la URL publica sin depender de .env:
//   node scripts/export-openapi.js --public-url=https://api.ejemplo.mx
const publicUrlArg = process.argv.find((arg) => arg.startsWith('--public-url='));
if (publicUrlArg) process.env.PUBLIC_URL = publicUrlArg.slice('--public-url='.length);

const spec = require('../src/docs/openapi');

const root = path.resolve(__dirname, '..');
const content = `${JSON.stringify(spec, null, 2)}\n`;
for (const target of [path.join(root, 'openapi.json'), path.join(root, 'docs', 'openapi.json')]) {
  fs.writeFileSync(target, content, 'utf8');
  console.log(`OpenAPI exportado en ${target}`);
}
console.log(`Rutas documentadas: ${Object.keys(spec.paths).length}`);

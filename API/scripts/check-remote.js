'use strict';

/**
 * Verificacion remota del VPS sin credenciales.
 *
 * Comprueba que los servicios del stack de las Unidades 1 y 2 esten
 * publicados y que GraphQL responda, e identifica que version de esquema
 * esta desplegada. No abre sesiones ni envia contrasenas.
 *
 * Uso:
 *   npm run check:remote
 *   VPS_HOST=5.183.9.45 npm run check:remote
 *   VPS_API_URL=http://5.183.9.45:40462 npm run check:remote
 *
 * Salida: consola + tests/results/remote-*.json
 * Codigo 1 solo si PostgreSQL, MongoDB o el GraphQL heredado no responden.
 */

const dns = require('dns');
const fs = require('fs');
const net = require('net');
const path = require('path');

const HOST = process.env.VPS_HOST || '5.183.9.45';
const TIMEOUT = Number.parseInt(process.env.VPS_TIMEOUT_MS || '5000', 10);
const API_HOST = process.env.VPS_API_HOST || 'api.proyectos-integradores-7b-itiid.tech';
// URL HTTPS publicada por el proxy inverso del VPS.
const PUBLIC_URL = (process.env.PUBLIC_URL || process.env.VPS_PUBLIC_URL || 'https://proyectos-integradores-7b-itiid.tech').replace(/\/+$/, '');
const PORTS = {
  postgres: Number.parseInt(process.env.VPS_POSTGRES_PORT || '40456', 10),
  pgadmin: Number.parseInt(process.env.VPS_PGADMIN_PORT || '40458', 10),
  mongodb: Number.parseInt(process.env.VPS_MONGODB_PORT || '40459', 10),
  mongoExpress: Number.parseInt(process.env.VPS_MONGO_EXPRESS_PORT || '40460', 10),
  graphql: Number.parseInt(process.env.VPS_GRAPHQL_PORT || '40461', 10),
  api: Number.parseInt(process.env.VPS_API_PORT || '40462', 10),
  graphqlEnhanced: Number.parseInt(process.env.VPS_GRAPHQL_ENHANCED_PORT || '40463', 10)
};

const results = [];

function add(check, status, detail, url) {
  results.push({ check, status, detail: detail || null, url: url || null });
  console.log(`[${status.padEnd(4)}] ${check.padEnd(30)} ${detail || ''}`);
}

function preview(value, max = 180) {
  try {
    const text = typeof value === 'string' ? value : JSON.stringify(value);
    return text.length > max ? `${text.slice(0, max)}...` : text;
  } catch (_) {
    return String(value);
  }
}

function tcpProbe(port) {
  const started = Date.now();
  return new Promise((resolve) => {
    const socket = net.connect({ host: HOST, port });
    let settled = false;
    const finish = (ok, detail) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve({ ok, detail, duration_ms: Date.now() - started });
    };
    socket.setTimeout(TIMEOUT);
    socket.once('connect', () => finish(true, `TCP ${port} abierto`));
    socket.once('timeout', () => finish(false, `timeout tras ${TIMEOUT} ms`));
    socket.once('error', (error) => finish(false, error.code || error.message));
  });
}

async function httpProbe(url, { method = 'GET', body, expected = [200] } = {}) {
  const started = Date.now();
  try {
    const response = await fetch(url, {
      method,
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT),
      headers: body === undefined ? { accept: 'application/json' } : { accept: 'application/json', 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const text = await response.text();
    return {
      ok: expected.includes(response.status),
      status: response.status,
      text,
      detail: `HTTP ${response.status}${response.headers.get('location') ? ` -> ${response.headers.get('location')}` : ''}`,
      duration_ms: Date.now() - started
    };
  } catch (error) {
    const detail = error.name === 'TimeoutError' ? `timeout tras ${TIMEOUT} ms` : error.message;
    return { ok: false, status: 0, text: '', detail, duration_ms: Date.now() - started };
  }
}

async function graphqlProbe(url) {
  const ping = await httpProbe(url, {
    method: 'POST',
    body: { query: '{ __typename }' }
  });
  let typename = null;
  let schema = 'desconocido';
  let mutationReturn = null;
  let hasOffset = false;
  let introspectionError = null;

  if (ping.ok) {
    try {
      typename = JSON.parse(ping.text).data.__typename;
    } catch (_) {
      typename = null;
    }
  }

  if (typename) {
    const introspection = await httpProbe(url, {
      method: 'POST',
      body: {
        query:
          '{ __schema { queryType { fields { name args { name } } } mutationType { fields { name args { name } type { name ofType { name } } } } } }'
      }
    });
    if (introspection.ok) {
      try {
        const info = JSON.parse(introspection.text).data.__schema;
        const queryField = (info.queryType.fields || []).find((field) => field.name === 'getReviewsByProduct');
        const mutationField = (info.mutationType.fields || []).find((field) => field.name === 'addReview');
        hasOffset = Boolean(queryField && queryField.args.some((arg) => arg.name === 'offset'));
        // addReview devuelve `ReviewResult!`: el tipo real esta en ofType.
        mutationReturn =
          mutationField && mutationField.type
            ? mutationField.type.name || (mutationField.type.ofType && mutationField.type.ofType.name) || null
            : null;
        schema = hasOffset && mutationReturn === 'ReviewResult' ? 'API hibrida (JWT)' : 'Unidad 2 clasico (user_id manual)';
      } catch (error) {
        introspectionError = error.message;
      }
    } else {
      introspectionError = introspection.detail;
    }
  }

  return { ping, typename, schema, hasOffset, mutationReturn, introspectionError };
}

async function checkDns() {
  const names = [API_HOST, new URL(PUBLIC_URL).hostname];
  for (const name of [...new Set(names)]) {
    try {
      // lookup usa el resolutor del sistema (getaddrinfo); resolve4 consulta
      // directamente a los DNS configurados y falla en redes que los bloquean.
      const { address } = await dns.promises.lookup(name, { family: 4 });
      add('DNS ' + name, 'PASS', address);
    } catch (error) {
      add('DNS ' + name, 'WARN', `${error.code || error.message} (sin registro A/IPv4)`);
    }
  }
}

async function main() {
  console.log('Verificacion remota del VPS');
  console.log(`host: ${HOST}`);
  console.log(`timeout: ${TIMEOUT} ms\n`);

  /* ------------------------------ Puertos TCP ------------------------------ */
  const tcp = {
    postgres: await tcpProbe(PORTS.postgres),
    mongodb: await tcpProbe(PORTS.mongodb)
  };
  for (const [name, port] of [['PostgreSQL', PORTS.postgres], ['MongoDB', PORTS.mongodb]]) {
    const probe = tcp[name === 'PostgreSQL' ? 'postgres' : 'mongodb'];
    add(name, probe.ok ? 'PASS' : 'FAIL', probe.detail);
  }

  /* ---------------------------- Servicios HTTP ----------------------------- */
  const pgadmin = await httpProbe(`http://${HOST}:${PORTS.pgadmin}/`, { expected: [200, 302, 401] });
  add('pgAdmin', pgadmin.ok ? 'PASS' : 'WARN', pgadmin.detail);

  const mongoExpress = await httpProbe(`http://${HOST}:${PORTS.mongoExpress}/`, { expected: [200, 401] });
  add('Mongo Express', mongoExpress.ok ? 'PASS' : 'WARN', mongoExpress.detail);

  /* -------------------------------- GraphQL -------------------------------- */
  const legacy = await graphqlProbe(`http://${HOST}:${PORTS.graphql}/graphql`);
  add(
    'GraphQL heredado',
    legacy.typename ? 'PASS' : 'FAIL',
    legacy.typename ? `${legacy.ping.detail}; esquema: ${legacy.schema}` : legacy.ping.detail,
    `http://${HOST}:${PORTS.graphql}/graphql`
  );
  if (legacy.mutationReturn) {
    add('GraphQL addReview', legacy.schema.startsWith('API') ? 'PASS' : 'WARN', `devuelve ${legacy.mutationReturn}; offset=${legacy.hasOffset}`);
  }

  // Lectura publica valida en ambos esquemas (solo pide _id).
  const read = await httpProbe(`http://${HOST}:${PORTS.graphql}/graphql`, {
    method: 'POST',
    body: { query: '{ getReviewsByProduct(product_id: 1, limit: 1) { _id } }' }
  });
  let readDetail = read.detail;
  let readOk = false;
  if (read.ok) {
    try {
      const rows = JSON.parse(read.text).data.getReviewsByProduct;
      readOk = Array.isArray(rows);
      readDetail = readOk ? `lectura publica OK (${rows.length} documento(s))` : 'respuesta sin arreglo de resenas';
    } catch (error) {
      readDetail = `respuesta no parseable: ${error.message}`;
    }
  }
  add('GraphQL lectura', readOk ? 'PASS' : 'WARN', readDetail);

  const enhanced = await graphqlProbe(`http://${HOST}:${PORTS.graphqlEnhanced}/graphql`);
  add(
    'GraphQL mejorado 40463',
    enhanced.typename ? 'PASS' : 'WARN',
    enhanced.typename ? `${enhanced.ping.detail}; esquema: ${enhanced.schema}` : `${enhanced.ping.detail} (servicio opcional no desplegado)`,
    `http://${HOST}:${PORTS.graphqlEnhanced}/graphql`
  );

  /* ---------------------------------- API ---------------------------------- */
  const apiUrl = (process.env.VPS_API_URL || `http://${HOST}:${PORTS.api}`).replace(/\/+$/, '');
  const api = await httpProbe(`${apiUrl}/health`, { expected: [200] });
  add('API REST', api.ok ? 'PASS' : 'WARN', api.ok ? `${api.detail}; ${preview(api.text)}` : `${api.detail} (aun no desplegada)`, `${apiUrl}/health`);

  /* --------------------------- API publica HTTPS --------------------------- */
  const publicHealth = await httpProbe(`${PUBLIC_URL}/health`, { expected: [200] });
  add('API HTTPS', publicHealth.ok ? 'PASS' : 'WARN', publicHealth.detail, `${PUBLIC_URL}/health`);

  const swagger = await httpProbe(`${PUBLIC_URL}/docs`, { expected: [200, 301, 302] });
  add('Swagger UI', swagger.ok ? 'PASS' : 'WARN', swagger.detail, `${PUBLIC_URL}/docs`);

  const openapi = await httpProbe(`${PUBLIC_URL}/openapi.json`, { expected: [200] });
  let spec = null;
  if (openapi.ok) {
    try {
      spec = JSON.parse(openapi.text);
    } catch (error) {
      add('OpenAPI', 'WARN', `JSON no parseable: ${error.message}`, `${PUBLIC_URL}/openapi.json`);
    }
  }
  if (spec) {
    const operations = Object.values(spec.paths).reduce(
      (total, methods) => total + Object.keys(methods).filter((m) => ['get', 'post', 'put', 'patch', 'delete'].includes(m)).length,
      0
    );
    add('OpenAPI', 'PASS', `${Object.keys(spec.paths).length} rutas, ${operations} operaciones`, `${PUBLIC_URL}/openapi.json`);
  } else if (!openapi.ok) {
    add('OpenAPI', 'WARN', openapi.detail, `${PUBLIC_URL}/openapi.json`);
  }

  const gqlViaProxy = await graphqlProbe(`${PUBLIC_URL}/graphql`);
  add(
    'GraphQL HTTPS',
    gqlViaProxy.typename ? 'PASS' : 'WARN',
    gqlViaProxy.typename ? `${gqlViaProxy.ping.detail}; esquema: ${gqlViaProxy.schema}` : gqlViaProxy.ping.detail,
    `${PUBLIC_URL}/graphql`
  );

  /* ---------------------------------- DNS ---------------------------------- */
  await checkDns();

  /* -------------------------------- Resumen -------------------------------- */
  const totals = {
    pass: results.filter((item) => item.status === 'PASS').length,
    warn: results.filter((item) => item.status === 'WARN').length,
    fail: results.filter((item) => item.status === 'FAIL').length
  };
  console.log(`\n== Resumen ==\nPASS: ${totals.pass}  WARN: ${totals.warn}  FAIL: ${totals.fail}`);

  const outputDir = path.join(__dirname, '..', 'tests', 'results');
  fs.mkdirSync(outputDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const summary = {
    generated_at: new Date().toISOString(),
    host: HOST,
    ports: PORTS,
    totals,
    checks: results,
    graphql: {
      legacy: { typename: legacy.typename, schema: legacy.schema, hasOffset: legacy.hasOffset, mutationReturn: legacy.mutationReturn },
      enhanced: { typename: enhanced.typename, schema: enhanced.schema }
    },
    api: { url: apiUrl, status: api.status },
    public: {
      url: PUBLIC_URL,
      health: publicHealth.status,
      swagger: swagger.status,
      openapi: spec ? { paths: Object.keys(spec.paths).length } : null,
      graphql: gqlViaProxy.typename || null
    }
  };
  const file = path.join(outputDir, `remote-${stamp}.json`);
  fs.writeFileSync(file, `${JSON.stringify(summary, null, 2)}\n`);
  fs.writeFileSync(path.join(outputDir, 'latest-remote.json'), `${JSON.stringify(summary, null, 2)}\n`);
  console.log(`Evidencia: ${file}`);

  if (!tcp.postgres.ok || !tcp.mongodb.ok || !legacy.typename) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  add('Error no controlado', 'FAIL', error.message);
  process.exitCode = 1;
});

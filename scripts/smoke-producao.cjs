// Executado contra servidor local no CI; não cria nem migra banco.
const assert = require('node:assert/strict');
const base = 'http://127.0.0.1:3334';
(async () => {
  for (const rota of ['/', '/login', '/cadastro', '/aluno?conteudo=Frações', '/professor/turmas']) {
    const r = await fetch(base + rota); assert.equal(r.status, 200);
    const html = await r.text(); assert(html.includes('<div id="root">'));
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert(r.headers.get('content-security-policy').includes("script-src 'self'"));
    const asset = html.match(/src="([^\"]+\.js)"/); assert(asset);
    const js = await fetch(base + asset[1]); assert.equal(js.status, 200);
    assert(js.headers.get('content-type').includes('javascript'));
    const texto = await js.text();
    for (const chave of ['DATABASE_URL', 'JWT_SECRET']) assert(!texto.includes(process.env[chave]), 'Segredo incorporado ao JS');
    assert(!texto.includes('postgresql://'));
  }
  const desconhecida = await fetch(base + '/api/inexistente');
  assert.equal(desconhecida.status, 404); assert.equal((await desconhecida.json()).erro, 'Recurso não encontrado.');
  const permitida = await fetch(base + '/api/saude', { headers: { Origin: base } });
  assert.equal(permitida.status, 200); assert.equal(permitida.headers.get('access-control-allow-origin'), base);
  const negada = await fetch(base + '/api/saude', { headers: { Origin: 'https://outro.example.test' } });
  assert.equal(negada.status, 403); assert(!negada.headers.get('access-control-allow-origin'));
  for (const rota of ['/.env', '/backend/env.example', '/backend/prisma/schema.prisma']) {
    const texto = await (await fetch(base + rota)).text(); assert(!texto.includes('JWT_SECRET')); assert(!texto.includes('model Usuario'));
  }
  console.log('Produção: SPA/deep links, assets, API JSON, CORS restrito, headers e ausência de credenciais: APROVADOS');
})().catch(erro => { console.error(erro); process.exit(1); });

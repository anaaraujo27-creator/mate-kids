// Depois dos fluxos de navegador: esgota orçamento apenas no servidor descartável do CI.
const assert = require('node:assert/strict');
const base = 'http://127.0.0.1:3334';
(async () => {
  for (const rota of ['login', 'cadastro']) {
    let bloqueada;
    for (let i = 0; i < 25; i++) {
      const r = await fetch(`${base}/api/auth/${rota}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base }, body: '{}' });
      if (r.status === 429) { bloqueada = r; break; }
      assert.equal(r.status, 400); // Entrada inválida; não consulta/cria conta.
    }
    assert(bloqueada); assert(bloqueada.headers.get('retry-after'));
    assert((await bloqueada.json()).erro.includes('Muitas tentativas'));
  }
  assert.equal((await fetch(base + '/api/saude')).status, 200);
  console.log('Endpoints reais: excesso de login/cadastro bloqueado com 429 JSON/Retry-After; saúde preservada: APROVADOS');
})().catch(erro => { console.error(erro); process.exit(1); });

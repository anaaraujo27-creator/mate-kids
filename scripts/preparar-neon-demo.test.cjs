'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { spawnSync } = require('node:child_process');
const { validarDestino, conferirVazio, conferirResultado, HOST, BANCO, CONFIRMACAO } = require('./preparar-neon-demo.cjs');
// Credenciais ficticias. Nenhum teste instancia Prisma ou abre conexao.
const valida = `postgresql://fixture:senha_ficticia@${HOST}/${BANCO}?sslmode=require`;
test('aceita somente conexao direta aprovada com TLS', () => assert.equal(validarDestino(valida, CONFIRMACAO), valida));
for (const [nome, url] of [
  ['outro host', valida.replace(HOST, 'outro.neon.tech')],
  ['pooler', valida.replace('ep-late-wave-b8zjcjt5.', 'ep-late-wave-b8zjcjt5-pooler.')],
  ['outro banco', valida.replace(BANCO, 'producao')],
  ['TLS desabilitado', valida.replace('require', 'disable')],
  ['porta diferente', valida.replace(HOST, HOST + ':5433')],
  ['schema diferente', valida + '&schema=outro'],
  ['parametro para sobrescrever conexao', valida + '&host=outro.neon.tech'],
  ['parametro TLS duplicado', valida + '&sslmode=disable'],
  ['sem senha', valida.replace(':senha_ficticia', '')],
  ['sem segredo', undefined],
]) test('recusa ' + nome + ' sem revelar credenciais', () => {
  assert.throws(() => validarDestino(url, CONFIRMACAO), e => !e.message.includes('senha_ficticia') && !e.message.includes('postgresql://'));
});
test('exige confirmacao exata', () => assert.throws(() => validarDestino(valida, 'sim')));
test('preflight permite banco correto vazio', async () => {
  const respostas = [[{ banco: BANCO }], []];
  await conferirVazio({ $queryRawUnsafe: async () => respostas.shift() });
});
test('preflight bloqueia banco retornado diferente', async () => {
  await assert.rejects(conferirVazio({ $queryRawUnsafe: async () => [{ banco: 'producao' }] }));
});
test('preflight bloqueia qualquer tabela existente', async () => {
  const respostas = [[{ banco: BANCO }], [{ table_schema: 'public', table_name: '_prisma_migrations' }]];
  await assert.rejects(conferirVazio({ $queryRawUnsafe: async () => respostas.shift() }));
});
function fixture() {
  const p = {
    $queryRawUnsafe: async () => ['20260903173424_inicial', '20261007001000_resolucao_confiavel', '20261008114500_usuario_sem_email'].map(migration_name => ({ migration_name, finished_at: new Date(), rolled_back_at: null })),
    conteudo: { findMany: async () => [{ nome: 'Frações' }] },
    questao: { findMany: async () => Array.from({ length: 10 }, (_, i) => ({ id: `00000000-0000-4000-8001-${String(i + 1).padStart(12, '0')}`, dificuldade: i < 5 ? 'FACIL' : i < 8 ? 'MEDIO' : 'DIFICIL', dicas: [1, 2, 3].map(ordem => ({ ordem })) })) },
  };
  for (const m of ['usuario', 'tentativa', 'resolucao', 'progresso', 'turma', 'matricula']) p[m] = { count: async () => 0 };
  return p;
}
test('confere carga exata esperada', async () => await conferirResultado(fixture()));
test('detecta contas fora do seed aprovado', async () => {
  const p = fixture(); p.usuario.count = async () => 1;
  await assert.rejects(conferirResultado(p));
});
test('detecta migracao incompleta', async () => {
  const p = fixture(); p.$queryRawUnsafe = async () => [];
  await assert.rejects(conferirResultado(p));
});
test('detecta dicas ausentes', async () => {
  const p = fixture(); const original = p.questao.findMany; p.questao.findMany = async () => { const qs = await original(); qs[0].dicas.pop(); return qs; };
  await assert.rejects(conferirResultado(p));
});
test('workflow sem gatilhos automaticos e segredo somente na etapa final', () => {
  const y = readFileSync(resolve(__dirname, '../.github/workflows/preparar-neon-demo.yml'), 'utf8');
  assert.match(y, /workflow_dispatch:/);
  assert.doesNotMatch(y, /^\s*(push|pull_request|pull_request_target|schedule|workflow_run|repository_dispatch):/m);
  assert.match(y, /inputs\.commit_revisado == github\.sha/);
  assert.match(y, /cancel-in-progress: false/);
  assert.equal(y.match(/secrets\.MATE_KIDS_DEMO_DATABASE_URL/g).length, 1);
  assert(y.indexOf('secrets.MATE_KIDS_DEMO_DATABASE_URL') > y.indexOf('node --test'));
});
for (const segredo of ['', valida.replace(HOST, 'errado.neon.tech')]) {
  test('CLI interrompe entrada invalida sem imprimir conexao ou stack', () => {
    const r = spawnSync(process.execPath, [resolve(__dirname, 'preparar-neon-demo.cjs')], {
      env: { ...process.env, MATE_KIDS_DEMO_DATABASE_URL: segredo, MATE_KIDS_CONFIRMAR_DESTINO: CONFIRMACAO }, encoding: 'utf8',
    });
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /Preparacao interrompida/);
    assert.doesNotMatch(r.stderr, /postgresql:|senha_ficticia|Error:|at main/);
  });
}

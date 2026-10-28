'use strict';
const { resolve } = require('node:path');
const { readdirSync, readFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const { createRequire } = require('node:module');

// Endpoint conferido no Neon: projeto twilight-unit-89813445,
// branch br-noisy-morning-b858arqh (demo). Identificadores nao sao credenciais.
const HOST = 'ep-late-wave-b8zjcjt5.c-14.us-east-1.aws.neon.tech';
const BANCO = 'mate_kids_demo_tco';
const CONFIRMACAO = 'mate-kids-demo-tco/demo/mate_kids_demo_tco';
const MIGRACOES = ['20260903173424_inicial', '20261007001000_resolucao_confiavel', '20261008114500_usuario_sem_email'];
const backend = resolve(__dirname, '../backend');

function validarDestino(valor, confirmacao) {
  if (confirmacao !== CONFIRMACAO) throw new Error('Confirmacao de destino incorreta.');
  let url;
  try { url = new URL(valor); } catch { throw new Error('Segredo de conexao ausente ou invalido.'); }
  const permitidos = new Set(['sslmode', 'channel_binding', 'schema', 'connect_timeout', 'connection_limit']);
  if (url.protocol !== 'postgresql:' || url.hostname !== HOST ||
      url.pathname !== '/' + BANCO || (url.port && url.port !== '5432') ||
      !url.username || !url.password || url.hash ||
      !['require', 'verify-full'].includes(url.searchParams.get('sslmode')) ||
      [...url.searchParams.keys()].some(k => !permitidos.has(k)) ||
      [...url.searchParams.keys()].some(k => url.searchParams.getAll(k).length !== 1) ||
      (url.searchParams.has('schema') && url.searchParams.get('schema') !== 'public')) {
    throw new Error('Conexao recusada: use somente o endpoint direto e banco de demonstracao com TLS.');
  }
  return valor;
}

async function conferirVazio(prisma) {
  const identidade = await prisma.$queryRawUnsafe('SELECT current_database() AS banco');
  if (identidade.length !== 1 || identidade[0].banco !== BANCO) throw new Error('Banco retornado nao corresponde ao destino aprovado.');
  const tabelas = await prisma.$queryRawUnsafe("SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog', 'information_schema')");
  if (tabelas.length) throw new Error('Banco nao esta vazio. Interrompido; revisar antes de qualquer nova tentativa.');
}

function executarArquivo(arquivo, args, conexao) {
  // Captura tudo: erros do Prisma podem conter trechos da conexao.
  // Nunca propaga stdout/stderr dos processos que recebem o segredo.
  const r = spawnSync(process.execPath, [arquivo, ...args], {
    cwd: backend,
    env: { ...process.env, DATABASE_URL: conexao, NO_COLOR: '1' },
    encoding: 'utf8', timeout: 180000, maxBuffer: 4 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (r.error || r.signal || r.status !== 0) throw new Error('Etapa de preparacao falhou; saida omitida para proteger credenciais. Nao repetir sem inspecao.');
}

async function conferirResultado(prisma) {
  const migracoes = await prisma.$queryRawUnsafe('SELECT migration_name, finished_at, rolled_back_at FROM "_prisma_migrations" ORDER BY migration_name');
  if (migracoes.length !== MIGRACOES.length || migracoes.some((m, i) => m.migration_name !== MIGRACOES[i] || !m.finished_at || m.rolled_back_at)) throw new Error('Historico de migracoes inesperado.');
  const conteudos = await prisma.conteudo.findMany({ select: { nome: true } });
  const questoes = await prisma.questao.findMany({ select: { id: true, dificuldade: true, dicas: { select: { ordem: true } } } });
  const distribuicao = { FACIL: 0, MEDIO: 0, DIFICIL: 0 };
  for (const [i, q] of [...questoes].sort((a, b) => a.id.localeCompare(b.id)).entries()) {
    if (q.id !== `00000000-0000-4000-8001-${String(i + 1).padStart(12, '0')}` || q.dicas.map(d => d.ordem).sort().join() !== '1,2,3') throw new Error('Questoes ou dicas inesperadas.');
    distribuicao[q.dificuldade]++;
  }
  if (conteudos.length !== 1 || conteudos[0].nome !== 'Frações' || questoes.length !== 10 || distribuicao.FACIL !== 5 || distribuicao.MEDIO !== 3 || distribuicao.DIFICIL !== 2) throw new Error('Carga de Fracoes inesperada.');
  for (const modelo of ['usuario', 'tentativa', 'resolucao', 'progresso', 'turma', 'matricula']) {
    if (await prisma[modelo].count() !== 0) throw new Error('Dados fora da carga aprovada encontrados.');
  }
}

async function main() {
  const conexao = validarDestino(process.env.MATE_KIDS_DEMO_DATABASE_URL, process.env.MATE_KIDS_CONFIRMAR_DESTINO);
  // Nenhum arquivo .env pode redirecionar CLI/seed para outro banco.
  for (const caminho of [resolve(backend, '.env'), resolve(backend, 'prisma/.env'), resolve(backend, '../.env')]) {
    try { readFileSync(caminho); throw new Error('Arquivo de ambiente inesperado no runner.'); }
    catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
  const nomes = readdirSync(resolve(backend, 'prisma/migrations'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort();
  if (nomes.join() !== MIGRACOES.join()) throw new Error('Conjunto de migracoes mudou; revisar o plano.');
  const requerer = createRequire(resolve(backend, 'package.json'));
  const { PrismaClient } = requerer('@prisma/client');
  const prisma = new PrismaClient({ datasourceUrl: conexao, log: [] });
  try {
    await conferirVazio(prisma);
    console.log('Destino exclusivo e banco vazio confirmados.');
    executarArquivo(requerer.resolve('prisma/build/index.js'), ['migrate', 'deploy'], conexao);
    console.log('Migracoes existentes aplicadas.');
    const seed = resolve(backend, 'dist/prisma/seed-fracoes.js');
    executarArquivo(seed, [], conexao);
    await conferirResultado(prisma);
    executarArquivo(seed, [], conexao);
    await conferirResultado(prisma);
    console.log('APROVADO: 3 migracoes, 10 questoes, 30 dicas; seed idempotente; nenhuma conta ou historico criado.');
  } finally { await prisma.$disconnect(); }
}

if (require.main === module) main().catch(() => {
  // Nao imprime excecao, stack, URL ou valores de variaveis.
  console.error('Preparacao interrompida. Confira segredo, confirmacao, destino e estado do banco; nao execute reset nem repita automaticamente.');
  process.exitCode = 1;
});
module.exports = { validarDestino, conferirVazio, conferirResultado, HOST, BANCO, CONFIRMACAO };

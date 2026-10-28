# Preparacao manual do banco de demonstracao

Este workflow nao publica o aplicativo e nao roda em push, PR ou horario agendado.
Destino unico: projeto `mate-kids-demo-tco` (`twilight-unit-89813445`), branch Neon
`demo` (`br-noisy-morning-b858arqh`), banco `mate_kids_demo_tco`.
Endpoint direto fixado: `ep-late-wave-b8zjcjt5.c-14.us-east-1.aws.neon.tech`.
Esse mapeamento foi consultado no Neon; trocar/recriar endpoint exige nova revisao.

## Estado de aprovacao

Somente preparacao autorizada. Nenhuma migracao/seed de demonstracao executada
nesta etapa. O PR #10 permanece em rascunho, sem merge. Testes de protecao usam
fixtures em memoria, sem conectar ao Neon.

**Limitacao do GitHub:** para `workflow_dispatch` aparecer/ser acionavel, a definicao
precisa existir na branch padrao (`main`). Enquanto o arquivo estiver somente no
PR #10, nao prometemos disponibilidade do botao Run workflow. Nao usar push/PR
para contornar essa limitacao. Depois de revisar, o usuario pode autorizar uma
integracao separada apenas da definicao manual na main, ou autorizar a integracao
do PR completo. Nenhuma dessas integracoes esta autorizada nesta etapa.
O job so aceita a branch `codex/tco-integrado-seguranca`; nunca executa na main.

## Antes de executar (pelo site, sem terminal)

1. Confira em GitHub Settings > Billing and licensing / uso do Actions se ainda
   existem minutos incluidos para o repositorio privado. Nao contratar minutos
   nem adicionar forma de pagamento para esta tarefa; parar se exigir cobranca.
2. No Neon, abra o projeto acima, selecione `demo`, banco `mate_kids_demo_tco`,
   clique Connect e desative Connection pooling. Use conexao com usuario/senha e
   TLS (`sslmode=require` ou `verify-full`). Nao use credencial de outro projeto.
3. No repositorio GitHub: Settings > Secrets and variables > Actions >
   New repository secret. Nome: `MATE_KIDS_DEMO_DATABASE_URL`. Cole a conexao
   somente no campo Secret e clique Add secret. Nunca colar no chat, codigo ou
   variaveis comuns. As ferramentas atuais nao gerenciam secrets do repositorio.
4. Revise/aprove a versao exata antes de executar. Anote o SHA completo atual da
   branch do PR #10 no GitHub. Nao use o SHA antigo depois de um novo commit.

## Execucao futura (somente depois da autorizacao e disponibilizacao na main)

1. Actions > Preparar Neon de demonstracao (manual) > Run workflow.
2. Em Branch, selecione `codex/tco-integrado-seguranca`.
3. Confirmar destino: `mate-kids-demo-tco/demo/mate_kids_demo_tco`.
4. Commit revisado: SHA completo da branch selecionada. Clique Run workflow.
5. Confira as etapas. Inputs/ref incorretos pulam o job sem alterar o banco;
   um job skipped nao comprova preparacao bem-sucedida.
6. Somente a etapa final recebe o segredo. Ela confirma endpoint/banco/TLS,
   exige banco sem tabelas de aplicacao em qualquer schema, aplica as tres
   migracoes originais com `prisma migrate deploy`, executa o seed compilado e
   confere 10 questoes (5 FACEIS, 3 MEDIAS, 2 DIFICEIS), 30 dicas e zero contas,
   turmas, matriculas, tentativas, resolucoes e progresso. Executa o seed de novo
   para verificar idempotencia. Nenhum reset/db push ou SQL manual substitui Prisma.
7. Ao concluir, remova esse secret temporario na mesma tela do GitHub. O segredo
   de runtime do Render sera configurado separadamente, depois da autorizacao.

## Riscos e interrupcoes

- A primeira execucao deve encontrar banco vazio. Uma segunda execucao inteira
  sera bloqueada: nao e fluxo recorrente de migracao. O seed e repetido apenas
  dentro da execucao aprovada para verificar ausencia de duplicacao.
- Prisma pode aplicar uma migracao e falhar na seguinte; nao ha promessa de
  rollback global de todas as migracoes. O seed original usa transacao propria.
  Em falha, pare e revise estado/historico com consultas somente; nunca resetar,
  apagar tabelas ou repetir cegamente.
- Logs dos processos que recebem a conexao sao capturados e nao publicados nem
  enviados como artefatos, inclusive em erro. Isso reduz detalhes de diagnostico.
  Nao habilitar debug, shell tracing ou impressao de variaveis.
- Instalacao/build usam codigo revisado e nao recebem o secret. Dependencias com
  alertas continuam sujeitas a revisao; a execucao nao resolve esses alertas.
- A verificacao de identidade depende do host fixado, banco real consultado e
  mapeamento de endpoint previamente conferido no Neon, nao do nome livre do
  projeto. Banco inesperadamente nao vazio e motivo para interromper.
- Concurrency impede duas execucoes deste workflow no repositorio ao mesmo
  tempo; nao impede um administrador de escrever por outro cliente. Nao executar
  em paralelo com cadastro, deploy ou outras cargas.

Referencias: https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow
e https://neon.com/docs/connect/connection-pooling.

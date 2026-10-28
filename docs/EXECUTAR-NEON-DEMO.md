# Neon: execucao manual do codigo aprovado

Este PR adiciona somente o acionador manual e esta documentacao. Nao integra o
PR #10, nao publica o aplicativo e nao prepara o banco ao fazer merge.
Migracoes e seed somente podem ser executados apos autorizacao especifica.

## Codigo executado

O workflow `Preparar Neon - codigo aprovado (manual)` deve ser acionado pela
`main`, mas faz checkout exclusivamente do commit
`61f603eff47fbd5e050cbbf27f942a7ee9bae4d2`, revisado na branch
`codex/tco-integrado-seguranca`. Nao existe entrada para escolher outro codigo.
O SHA real e a presenca dos arquivos auxiliares sao conferidos antes do segredo.
Mudancas futuras da branch do PR #10 nao entram automaticamente nessa execucao.

O checkout traz executor, seus testes, workflow original usado pelos testes,
backend completo, lockfile, schema, migracoes e seed. Por isso esses arquivos nao
precisam ser copiados para a main. O novo acionador e diferente do workflow antigo
do PR #10: neste, selecione **main**, nao a branch do PR.

Somente `workflow_dispatch`, repositorio exato e ref `refs/heads/main` sao aceitos.
Permissao do token: apenas `contents: read`; checkout nao persiste credenciais.
Uma execucao por vez compartilha o grupo de concorrencia do workflow antigo.
Nao ha gatilhos de push, PR, agendamento ou deploy do Render.

## Destino unico

- Projeto: `mate-kids-demo-tco`, ID `twilight-unit-89813445`.
- Branch Neon: `demo`, ID `br-noisy-morning-b858arqh`.
- Banco: `mate_kids_demo_tco`.
- Host direto fixado: `ep-late-wave-b8zjcjt5.c-14.us-east-1.aws.neon.tech`.

O executor desse commit exige o host e banco exatos, conexao PostgreSQL com
usuario/senha, TLS `require` ou `verify-full`, schema public e parametros
limitados. Consulta `current_database()` e exige ausencia de tabelas fora dos
schemas do sistema antes de qualquer migracao. Nao aceita conexao `-pooler`.
Nome de projeto sozinho nao prova identidade; o host foi mapeado aos IDs acima
pela integracao Neon. Endpoint recriado exige nova revisao, nunca substituicao
silenciosa.

## Configurar pelo site (somente apos revisar)

1. Confira a franquia de minutos do GitHub Actions para repositorio privado em
   Settings > Billing and licensing / uso do Actions. Parar se exigir pagamento.
2. Neon: abra o projeto, selecione demo, clique Connect, escolha o banco acima e
   desative Connection pooling. Copie a conexao direta com TLS.
3. GitHub: repositorio > Settings > Secrets and variables > Actions > New
   repository secret. Nome `MATE_KIDS_DEMO_DATABASE_URL`; valor somente no campo
   Secret. Nao enviar por chat, commit, variavel comum ou captura de tela.

## Executar pelo site (somente apos autorizar)

O botao depende de este acionador existir na main; merge nao dispara a execucao.

1. Actions > Preparar Neon - codigo aprovado (manual) > Run workflow.
2. Selecione **main**.
3. Digite exatamente `mate-kids-demo-tco/demo/mate_kids_demo_tco` na confirmacao.
4. Clique Run workflow e acompanhe todas as etapas. Um job skipped por entrada
   incorreta nao significa preparacao concluida.
5. O resultado esperado e tres migracoes concluidas, dez questoes de Fracoes
   (5 FACEIS, 3 MEDIAS, 2 DIFICEIS), trinta dicas e nenhuma conta, turma,
   matricula, tentativa, resolucao ou progresso. O seed roda novamente dentro da
   mesma execucao para confirmar que nao duplica dados.
6. Remova o secret temporario apos a verificacao. Segredos de runtime do Render
   serao configurados separadamente, sem reaproveitar este workflow para deploy.

## Interrupcoes e limites

- O banco deve estar vazio no inicio; uma segunda execucao inteira sera
  bloqueada. Nao executar junto de outra carga ou de uso do aplicativo.
- O segredo so e injetado na ultima etapa. Saidas dos subprocessos que recebem
  a conexao sao capturadas e omitidas mesmo em falha. Nao habilitar debug ou
  shell tracing nem criar artefatos com variaveis de ambiente.
- Usa as migracoes e seed originais. Nao usa db push, migrate reset ou SQL
  alternativo para criar o schema. Uma falha de migracao pode deixar migracoes
  anteriores aplicadas; nao existe rollback global prometido. Em falha, parar e
  consultar o estado antes de qualquer nova autorizacao; nunca apagar dados.
- As protecoes deste arquivo nao impedem administradores com permissao de
  escrita de altera-lo ou criar outro workflow que leia um secret de repositorio.
  Restrinja acesso de escrita e remova o secret quando terminar. Alertas de
  dependencias documentados no PR #10 continuam pendentes.
- Actions externas usam tags v4; o codigo da aplicacao e fixado por SHA, mas
  dependencias/runner/Actions nao sao garantidos por esse SHA da aplicacao.

Referencia sobre execucao manual e branch padrao:
https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow

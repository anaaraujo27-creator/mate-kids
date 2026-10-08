# Mate Kids — preparação da demonstração

## Integração segura

O PR de API/Frações depende do PR #6. Revisar e autorizar cada merge separadamente: primeiro resolução confiável, depois API/Frações. A main não recebe alterações automaticamente.

O workflow `Validação isolada do MVP` cria um PostgreSQL 16 novo por execução, sem segredos de produção. Aplica o schema anterior, insere fixtures legadas, registra a migração inicial e aplica a migração de resolução. Compara todos os campos antigos das dez tabelas, verifica os novos campos opcionais e índices, executa testes e builds. Os testes de navegador usam contas/ações reais nesse banco descartável. O HTML no teste de erro é uma falha injetada e identificada como tal; não prova a causa do navegador do Codespaces.

## Preservar as personalizações locais

Não executar `git reset --hard`, `git clean`, checkout forçado ou sobrescrever Login/Cadastro/CSS no Codespace original. Antes de integrar, examinar `git status --short` e salvar o trabalho local em um commit/backup separado sob orientação do responsável. Nenhum arquivo de Login/Cadastro ou CSS foi alterado nesta etapa.

Para ensaiar a versão do PR sem tocar nos arquivos locais, usar um checkout separado:

```bash
cd /workspaces/mate-kids
git fetch origin
git worktree add /workspaces/mate-kids-tco-validacao origin/codex/mvp-fracoes-api
cd /workspaces/mate-kids-tco-validacao
npm ci --prefix backend
npm ci --prefix frontend
```

Esse checkout não inclui personalizações locais não enviadas. Validar as personalizações no ambiente original separadamente antes da apresentação.

## Banco de ensaio

Usar SOMENTE banco novo e descartável para o ensaio inicial. Não usar o DATABASE_URL existente do Codespace sem verificar sua finalidade.

```bash
cd /workspaces/mate-kids-tco-validacao
container_id=$(docker run --rm -d --tmpfs /var/lib/postgresql/data:rw,size=512m \
  -e POSTGRES_USER=teste -e POSTGRES_PASSWORD=senha_apenas_teste \
  -e POSTGRES_DB=mate_kids_pr6_test -p 127.0.0.1::5432 postgres:16)
# Guardar container_id para remover somente este contêiner ao terminar.
docker exec "$container_id" pg_isready -h 127.0.0.1 -U teste -d mate_kids_pr6_test
# Se ainda não estiver pronto, aguardar e repetir pg_isready.
porta=$(docker port "$container_id" 5432/tcp)
porta=${porta##*:}
export DATABASE_URL="postgresql://teste:senha_apenas_teste@127.0.0.1:${porta}/mate_kids_pr6_test"
export MATE_KIDS_TEST_DATABASE_URL="$DATABASE_URL"
export JWT_SECRET="segredo_exclusivo_do_ensaio"
cd backend
npx prisma migrate deploy
npx prisma generate
npx tsx prisma/seed.ts
npx tsx prisma/seed-adaptativo.ts
npx tsx prisma/seed-fracoes.ts
npm test -- --run
npm run build
npm start
```

Em outro terminal:

```bash
cd /workspaces/mate-kids-tco-validacao/frontend
npm run build
npm run dev -- --host 0.0.0.0 --port 5173 --strictPort
```

Abrir SOMENTE a porta 5173 no Codespaces, mantendo-a privada. O navegador usa `/api` na mesma origem e o Vite encaminha ao backend 3333. Não expor a porta do PostgreSQL. Para terminar o ensaio, parar os servidores e executar `docker rm -f "$container_id"` no terminal em que a variável foi criada; isso apaga somente o banco descartável de ensaio.

## Cadastro e erro de HTML

Criar contas de teste de PROFESSOR e ALUNO pela tela, fazer login e verificar os redirecionamentos. Em caso de erro, conferir em DevTools > Network a requisição POST de cadastro: URL final, status, Content-Type e se houve redirecionamento. Não compartilhar senha, token ou cabeçalho Authorization. Não presumir que um curl bem-sucedido prova que o navegador acessou a mesma origem/build.

O cliente mostra mensagem controlada para HTML, corpo inválido e falha de rede. Isso não substitui identificar por que o ambiente original devolveu HTML. Validar novamente no Codespaces original com as personalizações locais.

## Frações

O seed adiciona dez questões: cinco FACIL, três MEDIO e duas DIFICIL, com três dicas cada. Não cria usuários, tentativas, XP ou estatísticas. Reexecução não sobrescreve questões/dicas nem duplica os IDs adicionados. Respostas seguem o formato a/b sem espaços; quando o enunciado pedir, não simplificar. Uma resposta matematicamente equivalente fora do formato solicitado ainda pode ser marcada incorreta: não foi adicionada equivalência simbólica.

Acesse `Estudar Frações` na área do aluno. O filtro é enviado à API e mantido ao avançar. Cada questão distinta contribui apenas uma vez, com sua evidência final mais recente. Fórmula preservada: menos de três evidências começa em FACIL; aproveitamento abaixo de 0,5 mantém FACIL; abaixo de 0,8 ou menos de cinco evidências recomenda MEDIO; cinco evidências com aproveitamento de pelo menos 0,8 permitem DIFICIL.

## Roteiro de cinco minutos

Preparar previamente três sessões separadas (perfis de navegador/janelas privadas): Professor, Aluno A e Aluno B. Não misturar contas no mesmo localStorage. Criar uma turma de ensaio; matricular os alunos com o identificador verdadeiro. Se houver histórico preparado, produzi-lo respondendo às questões pela interface, sem inserir tentativas ou alterar XP no banco.

- 0:00–0:40 — Mostrar o cadastro de um aluno e login. Explicar que professor e aluno entram em áreas próprias. Cadastro/login do professor devem ser ensaiados também.
- 0:40–1:50 — Aluno A: abrir Frações, errar, observar dica 1, recarregar para mostrar persistência, errar novamente e receber dica 2. Explicar que cada resposta foi registrada na mesma resolução. Após dica 3, acertar e mostrar 5 XP na questão fácil.
- 1:50–3:20 — Aluno B: acertar as questões 01, 02 e 03 sem dicas (1/4, 3/8, 2/5). A próxima é MEDIO. Acertar 06 e 07 (1/2 e 3/6). A próxima é DIFICIL. A seleção é feita pelo backend, não pelo roteiro.
- 3:20–4:00 — Resolver 09 (3/4). Mostrar 100 XP e nível 2; abrir Meu progresso. Percentual representa questões acertadas entre as disponíveis, não domínio pedagógico completo.
- 4:00–4:40 — Professor: abrir a turma e mostrar os dois alunos realmente matriculados. Explicar que o painel de desempenho individual é uma próxima etapa; o MVP atual mostra vínculo e alunos, sem diagnóstico ou estatísticas de professor.
- 4:40–5:00 — Concluir: todos estudam Frações, mas o desafio e a ajuda dependem do histórico individual. Mostrar que o Aluno A continua recebendo questões fáceis enquanto B alcançou uma difícil.

Ensaiar o tempo; se não couber, preparar as três primeiras respostas corretas do Aluno B pela interface antes da demonstração e declarar esse histórico real ao público. Nenhum resultado pode ser inventado.

## Limitações

Sem diagnóstico inicial, domínio persistido por conteúdo ou painel pedagógico do professor. Abandono não vira erro. Históricos legados continuam válidos. Servidor controla dicas e XP; é necessário aplicar a migração antes de usar o frontend novo. O frontend estático sozinho não é um deploy completo: precisa de backend e roteamento `/api`. Testes no GitHub não comprovam as personalizações do Codespace original; realizar ensaio manual nesse ambiente.

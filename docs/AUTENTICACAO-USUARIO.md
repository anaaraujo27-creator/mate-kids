# Cadastro por usuário e senha

Novas contas ALUNO e PROFESSOR usam nome de exibição, usuário único e senha. Não coletam e-mail. Usuário é normalizado para minúsculas, possui 3–30 caracteres ASCII, começa por letra e aceita letras, números, ponto, hífen e sublinhado. O prefixo `legado_` é reservado. Nome de exibição não precisa ser único. Senhas novas têm ao menos 6 caracteres e até 72 bytes UTF-8 (limite do bcrypt); hashes continuam bcrypt com custo 10. Esse limite novo não é aplicado ao login de contas antigas.

## Contratos

- `POST /api/auth/cadastro`: `{ "nome": "Ana", "nomeUsuario": "ana.aluna", "senha": "senha-segura", "role": "ALUNO" }`. PROFESSOR usa o mesmo contrato. 201: conta/token; 400: entrada inválida; 409: usuário indisponível, inclusive cadastro simultâneo protegido por índice único.
- `POST /api/auth/login`: `{ "identificador": "ana.aluna", "senha": "senha-segura" }`. 400: entrada inválida; 401: usuário/senha incorretos. Nunca retorna hash ou e-mail no objeto autenticado.
- Compatibilidade: identificador também aceita o e-mail exato de uma conta antiga; o contrato antigo `{ "email": "antigo@example.test", "senha": "..." }` continua aceito no login. Não envie ambos os campos. E-mails antigos mantêm a comparação original, inclusive capitalização. Cadastros novos precisam do novo contrato.
- JWT continua com o mesmo ID/perfil e validade de 7 dias. Tokens existentes permanecem válidos se a chave JWT não mudar.

## Migração não destrutiva

`20261008114500_usuario_sem_email` adiciona `Usuario.nomeUsuario`, atribui nomes únicos `legado_1`, `legado_2`, … por ordem de criação/ID, torna esse novo campo obrigatório/único e permite `email` nulo. Não troca IDs, nomes, hashes, XP, níveis ou relações. Não remove e-mails antigos nem cria históricos fictícios. Contas antigas podem entrar imediatamente com e-mail/senha existentes ou com o usuário gerado. O login devolve `nomeUsuario`; um administrador pode consultar esse campo sem alterar a conta. Uma interface para trocar usuários não integra esta etapa.

O SQL não apaga tabelas, colunas ou dados. Precisa de permissão para ALTER TABLE e de uma breve janela sem cadastro durante atualização coordenada: backend antigo não preenche o novo campo obrigatório. Faça backup verificado, revise o SQL e planeje rollback de aplicação; não reverta o banco apagando a coluna, pois isso perderia identificadores novos. A implantação em banco existente exige autorização separada e não é executada por este PR.

### Validação exclusivamente descartável

O workflow `.github/workflows/validacao-mvp.yml` cria um PostgreSQL 16 vazio para cada execução. `backend/tests/migracao-legado.sh` recusa banco não marcado como isolado, endereço diferente de localhost, nome de banco diferente do dedicado ou banco já contendo tabelas. Aplica o schema inicial, insere fixtures legadas, verifica a migração de resolução, insere uma resolução de teste e compara snapshots de todas as tabelas após a migração de autenticação, ignorando apenas o campo novo. Senhas legadas são hashes bcrypt reais. Os testes PostgreSQL também verificam acesso legado, relações e duplicidade concorrente. Nenhum reset é usado.

```bash
cd backend
npm ci
# Somente com serviço PostgreSQL recém-criado e descartável:
export MATE_KIDS_ISOLATED_PG=1
export MATE_KIDS_TEST_DATABASE_URL='postgresql://teste:senha_apenas_teste@127.0.0.1:5432/mate_kids_pr6_test'
export DATABASE_URL="$MATE_KIDS_TEST_DATABASE_URL"
export JWT_SECRET='chave-exclusiva-de-teste'
bash tests/migracao-legado.sh
npx prisma validate
npx prisma generate
npm test -- --run
npm run build
cd ../frontend
npm ci
npm run build
```

Não reutilize essa URL contra um serviço existente. Prefira a execução automática no GitHub Actions, cujo serviço é descartado ao fim do job.

### Futura implantação autorizada

Depois de backup e revisão, com backend parado e banco-alvo explicitamente aprovado, use `npx prisma migrate deploy` e `npx prisma generate` em backend; faça build/inicie a versão nova e publique o frontend compatível. Não use reset ou db push. Este procedimento está documentado, não foi executado no banco do usuário.

## Preservação das personalizações no Codespaces

O PR não altera `frontend/src/index.css`. Login/Cadastro mantêm os wrappers, classes, imagens e disposição existentes no GitHub; apenas contrato, estado, rótulo e atributos do antigo campo de e-mail mudam. As personalizações locais não publicadas não estão acessíveis neste ambiente e não foram sobrescritas nem visualmente verificadas.

Antes de integrar no Codespaces, salve uma cópia dos dois arquivos personalizados e examine `git diff`. Não use `git reset --hard`, `git clean`, checkout de arquivos ou substituição integral de Cadastro. Em sua versão personalizada de Cadastro, aplique somente: estado `email/setEmail` → `nomeUsuario/setNomeUsuario`; payload `email` → `nomeUsuario`; rótulo Usuário; input text com autocomplete username, minLength 3/maxLength 30 e pattern `[A-Za-z][A-Za-z0-9._\-]{2,29}`. Preserve todos os demais elementos/classes. Resolva qualquer conflito manualmente antes de integrar. Faça a mesma troca de identificador/rótulo no Login, mantendo as classes. Valide o visual em celular/computador no Codespaces.

A redução da coleta auxilia o princípio da necessidade, mas não comprova conformidade completa com a LGPD. Nome, usuário e histórico pedagógico continuam sendo dados pessoais; e-mails legados são preservados para continuidade de acesso, sem uma política nova de exclusão nesta etapa.

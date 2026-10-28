# Publicação do Mate Kids para demonstração do TCO

Atualização de 21/10/2026: o PR #10 agora contém o visual recuperado dos anexos de Login/Cadastro/CSS e as duas logos separadas do original, descritos em VISUAL-PRESERVADO.md. A etapa de recuperação abaixo já foi realizada nesta branch; ainda não houve merge ou deploy.

Estado analisado em 14/10/2026: main `c4431656bd093b645ec29cccedd3b4f1bf9c261b`; PRs #8 e #9 pendentes. A branch integrada incorpora os dois para revisão, sem merge na main. Não modifica Login/Cadastro, CSS, schema, conteúdos ou regras pedagógicas. Não cria serviços, não publica o aplicativo e não migra banco existente.

## Hospedagem recomendada

| Parte | Opção | Observação |
| --- | --- | --- |
| Frontend e API | Um Web Service Node no Render | Express serve `frontend/dist` e `/api` no mesmo HTTPS, mantendo o cliente atual sem URL de backend no frontend. |
| PostgreSQL | Um projeto Neon Free NOVO, exclusivo da demonstração | Não importar banco nem dados reais de alunos. Guardar credenciais somente no backend. |
| Alternativa | Frontend Vercel + API Render + Neon | Possível, mas exige configurar o proxy `/api` e fallback SPA separadamente. Não é o modelo deste PR. |

Render Free adormece depois de 15 minutos sem requisições e pode levar cerca de um minuto para despertar. Para o TCO, abra o link e teste login/Frações antes de iniciar a fala; não prometa disponibilidade imediata no plano gratuito. A opção paga de menor compute está anunciada por US$ 7/mês; escolher/cancelar plano e conferir limites/cobrança no painel é decisão manual do responsável. Nenhum serviço pago foi criado. Neon Free tem limites e também pausa compute ocioso; conferir plano antes da apresentação. Não recomendamos Render PostgreSQL gratuito para preservar a demonstração: expira em 30 dias.

Referências consultadas: [Render Free](https://render.com/docs/free), [preços](https://render.com/pricing), [Web Services/HTTPS/PORT](https://render.com/docs/web-services), [Neon Free](https://neon.com/docs/introduction/plans), [conexão Neon](https://neon.com/docs/connect/connect-from-any-app), [Vercel rewrites](https://vercel.com/docs/routing/rewrites).

## 1. Preservar o visual e escolher a versão

Antes de atualizar o Codespaces, faça cópias locais de `frontend/src/index.css` e `frontend/src/pages/Cadastro.tsx` e examine `git status`/`git diff`. Não use reset, clean ou substituição integral desses arquivos. As personalizações não publicadas não são acessíveis a este PR e NÃO irão para o site enquanto não forem enviadas ao GitHub. É necessário revisá-las e salvá-las em commit/PR separado antes de publicar a versão visual desejada.

A versão combinada incorpora o conteúdo dos PRs #8/#9 sem fechar ou alterar os originais. Revisar a versão integrada e as personalizações antes de autorizar integração na main; não aplicar os mesmos patches novamente depois. O teste de navegador aceita tanto a URL de Vite quanto a URL de produção. Não publique uma branch antiga por engano.

## 2. Criar um banco separado, manualmente

No Neon, criar um projeto NOVO identificado como demonstração TCO, sem importar dados e sem clonar o banco de desenvolvimento/produção. Escolher região próxima ao serviço Render. Criar somente contas fictícias de teste, usando nomes como Aluno A TCO/Aluno B TCO/Professor TCO; não usar dados de estudantes reais.

Copiar a conexão PostgreSQL **direta** (Connection pooling desligado) com TLS da tela Connect. Para uma única instância do MVP, a conexão direta reduz configurações de pool/migração; posteriormente pode-se separar URL de migração e pool. A conexão externa precisa de `sslmode=require` ou verificação mais forte; nunca configurar `sslmode=disable` fora de localhost. Não alterar o `.env` que aponta para o banco atual.

## 3. Inicializar SOMENTE o banco novo

Esta etapa ainda NÃO foi executada em um provedor. Só executar após confirmar no painel que o projeto é novo, vazio e exclusivamente de demonstração. Se houver qualquer tabela de aplicação, parar e revisar; nunca usar reset/db push/drop/truncate.

No terminal, na raiz da versão aprovada, com dependências/build prontos:

```bash
read -rsp 'Cole a URL do banco NOVO de demonstração: ' DEMO_DATABASE_URL
printf '\n'
(
  export DATABASE_URL="$DEMO_DATABASE_URL"
  cd backend
  # Esta consulta é somente leitura. Resultado diferente de 0 exige PARAR.
  node -e 'const {PrismaClient}=require("@prisma/client"); const p=new PrismaClient(); (async()=>{const r=await p.$queryRawUnsafe("SELECT count(*)::int AS total FROM information_schema.tables WHERE table_schema = '\''public'\''"); if(r[0].total!==0) throw Error("Banco não vazio: pare e revise"); console.log("Banco sem tabelas públicas");})().catch(()=>{console.error("Verificação não aprovada; valores omitidos"); process.exitCode=1;}).finally(()=>p.$disconnect())' &&
  npx prisma migrate deploy &&
  node dist/prisma/seed-fracoes.js
)
unset DEMO_DATABASE_URL
```

A variável fica só no subshell; não muda o banco padrão do Codespaces. Prisma usa a URL informada, então comprovar a finalidade do projeto no painel é obrigatório, mesmo que esteja vazio. O seed é aditivo/idempotente de questões de Frações; não cria usuários e não importa histórico. Se algum comando falhar, NÃO tente resetar; confira a causa sem compartilhar senhas/tokens. Se o #8 estiver integrado, `migrate deploy` inclui a migração de usuário; em banco novo não há contas antigas para migrar.

## 4. Build e variáveis

Build na raiz:

```bash
bash scripts/build-producao.sh
```

O script instala pelos lockfiles com dependências de build, gera Prisma, compila backend/frontend e verifica credenciais no bundle. Não conecta nem migra banco. `npm start --prefix backend` executa `node dist/src/server.js` e serve a SPA somente quando `NODE_ENV=production`. Não usar `vite dev`/`vite preview` como servidor público de produção.

| Variável | Onde | Valor |
| --- | --- | --- |
| `NODE_ENV` | Render/backend | `production` |
| `NODE_VERSION` | Render | `22` |
| `DATABASE_URL` | Segredo do backend | URL do banco novo, com TLS. Nunca em VITE_ ou no GitHub. |
| `JWT_SECRET` | Segredo do backend | Aleatório, pelo menos 32 caracteres; guardar e não trocar a cada reinício. |
| `PORT` | Render/backend | Render fornece; servidor escuta número dessa variável em `0.0.0.0`. |
| `PUBLIC_ORIGIN` | Backend, opcional no domínio padrão Render | Origem HTTPS exata, sem caminho, usuário, query ou fragmento. |
| `RENDER_EXTERNAL_URL` | Fornecida automaticamente pelo Render | Usada quando PUBLIC_ORIGIN não é definida. |

Gerar segredo localmente com `node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))'` e copiar somente para o painel de secrets. No Blueprint, `generateValue: true` gera 256 bits sem incluir o valor no repositório. Trocar JWT_SECRET invalida tokens existentes; não copiar segredo de desenvolvimento para o público. Nenhuma variável VITE_ é necessária. [Vite incorpora VITE_ ao bundle](https://vite.dev/guide/env-and-mode).

CORS aceita somente a origem pública configurada. Requisições de outra origem recebem 403 JSON; chamadas sem Origin continuam sujeitas à autenticação/perfil normal. CORS não substitui autorização e não bloqueia clientes curl. TRUST_PROXY_HOPS=0 é padrão direto; no Render o modelo usa 1, apenas porque o serviço deve ser acessível somente pela borda gerenciada. Confirmar a topologia e que a borda sobrescreve/acrescenta o IP real antes de abrir o link. Nunca usar trust proxy=true; prefixos X-Forwarded-For fornecidos pelo cliente não devem definir sua identidade. Render termina HTTPS e redireciona HTTP; custom domain precisa atualizar PUBLIC_ORIGIN. Usar um único domínio canônico.

## 5. Criar o serviço manualmente no Render

Após revisão/integração autorizada dos PRs e preservação do visual:

1. New → Web Service, conectar o repositório `anaaraujo27-creator/mate-kids`.
2. Escolher a branch final aprovada; Root Directory **vazio** (precisa de backend e frontend).
3. Runtime Node; plano Free, ou plano pago somente por escolha explícita.
4. Build Command: `bash scripts/build-producao.sh`.
5. Start Command: `npm start --prefix backend`.
6. Health Check Path: `/api/saude`. Esse endpoint confirma o processo; login/Frações validam o banco.
7. Configurar as variáveis acima; Auto-Deploy **Off**. Nenhum Pre-Deploy Command/seed automático.
8. Conferir novamente o banco exclusivo de demonstração; só então acionar deploy manualmente.
9. Abrir a URL HTTPS `https://SEU-SERVICO.onrender.com` fornecida pelo painel. Não existe URL real criada por este PR.

`render.yaml` é modelo gratuito revisável, não um deploy. Aplicar um Blueprint pode iniciar a primeira publicação mesmo com auto-deploy desligado; revisar tudo antes de confirmar no painel. Nenhum banco é criado pelo YAML.

## 6. Checklist de teste do link

- `/`, `/login` e `/cadastro` abrem; recarregar `/aluno`, `/progresso` e `/professor/turmas` não resulta em 404 de hospedagem.
- `/api/saude` retorna JSON; `/api/inexistente` retorna 404 JSON, nunca HTML de index.
- Cadastro/login de aluno e professor, senha incorreta, usuário duplicado, logout e redirecionamento correto. Na main anterior ao #8 usar e-mails sintéticos @example.test; na versão final com #8 usar usuários sem e-mail.
- Professor cria turma; A e B entram pelo ID; matrícula duplicada rejeitada; professor vê apenas alunos reais dessa turma; outro professor/aluno não acessa listagem exclusiva.
- A estuda três questões fáceis distintas de Frações com três dicas e acerto: 5 XP por questão, continua FACIL. B acerta cinco questões distintas sem dicas: depois de três aparece MEDIO; depois de cinco aparece DIFICIL; após a difícil soma 100 XP e nível 2. Não usar cinco resoluções da mesma questão para simular avanço.
- Erro → dica 1 → erro → dica 2 → acerto registra três respostas na mesma resolução. Recarregar restaura dicas; repetir requisição não aumenta XP. Progresso e matrícula persistem.
- Conferir layout em celular/PC e personalizações; testar dois alunos em perfis de navegador separados, pois abas do mesmo perfil compartilham localStorage.
- Network/console sem HTML tratado como JSON, sem erros de CORS/CSP; senhas via HTTPS, nunca em URLs; nenhum segredo em arquivos JS ou source maps.
- Acordar o serviço gratuito e repetir teste rápido antes da apresentação. Se limites/latência forem inaceitáveis, escolher compute pago manualmente, sem prometer que gratuito é sempre imediato.

## 7. Segurança e limitações

Ver [DEPENDENCIAS-SEGURANCA.md](DEPENDENCIAS-SEGURANCA.md) para o resultado do npm audit, correções e alertas restantes. Não houve atualização grande de framework nem declaração de ausência total de vulnerabilidades.

Este é um MVP para demonstração com dados fictícios, não uma liberação para receber alunos reais. Ainda é necessário tratar proteção contra ataques distribuídos e store compartilhado para múltiplas instâncias, política de dados/consentimento, monitoramento/backup e atualização planejada das dependências antes de uso público contínuo. JWT segue em localStorage; CSP/escape React ajudam, mas não eliminam todo risco de XSS. CSP permite estilos inline necessários ao visual, mas não scripts inline. O seed usa correção textual de frações e não reconhece toda fração equivalente; professor vê turma/alunos, não análise de desempenho.

Nenhum teste local/CI substitui conferir o serviço real, URL, banco novo, TLS e visual no provedor. Nada deste PR autoriza migração no banco atual ou publicação de dados reais.

A versão combinada adiciona express-rate-limit 8.7.1: 20 falhas de login por IP, 10 por identificador e 10 tentativas de cadastro por IP, em 15 minutos. Login bem-sucedido não consome orçamento de falhas. Retorna 429 JSON/Retry-After antes de bcrypt/criação quando excedido. Questões e demais rotas não usam esse limite. Contadores ficam em memória e reiniciam junto com o serviço; aliases legados e usuário são identificadores distintos, não um bloqueio persistente de conta. Em uma escola com IP compartilhado, os usuários compartilham orçamento de IP; revisar limites para uso contínuo.

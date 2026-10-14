# Mate Kids — TCO

Projeto de conclusão do curso técnico de Desenvolvimento de Sistemas.
Tema: dificuldade da aprendizagem da matemática com métodos tradicionais
de ensino, e uma alternativa interativa baseada em jogos, atividades e
**dicas progressivas** (o aluno nunca recebe a resposta pronta; ele é
guiado até descobrir sozinho).

## Estrutura do projeto

```
mate-kids/
├── backend/                 API REST (Node + Express + TypeScript)
│   ├── prisma/
│   │   ├── schema.prisma    Modelagem do banco de dados
│   │   └── seed.ts          Dados de exemplo (inclui a questão do enunciado)
│   ├── tests/                Testes automatizados (Vitest + Supertest)
│   └── src/
│       ├── controllers/     Lógica de cada funcionalidade
│       ├── routes/          Define os endpoints da API
│       ├── middlewares/     Autenticação JWT
│       ├── utils/           Funções auxiliares reutilizadas (ex: pontuação)
│       ├── prisma.ts        Conexão com o banco
│       ├── app.ts           Configuração do Express (middlewares + rotas)
│       └── server.ts        Ponto de entrada: sobe o servidor a partir de app.ts
│
└── frontend/                Interface (React + Vite + TypeScript)
    └── src/
        ├── pages/            Uma pasta por tela (Home, Login, aluno/, professor/)
        ├── components/       Peças reutilizáveis (ex: QuestaoInterativa)
        ├── contexts/         Estado global (usuário logado)
        ├── routes/           Proteção de rotas privadas
        └── services/         Comunicação com a API
```

## Por que essa arquitetura?

- **Frontend e backend separados**: cada um pode ser desenvolvido,
  testado e até hospedado de forma independente. É o padrão usado
  no mercado (SPA + API REST).
- **Prisma ORM**: em vez de escrever SQL manualmente, descrevemos as
  tabelas em `schema.prisma` e o Prisma gera um cliente TypeScript
  seguro para consultar o banco — reduz erros e acelera o desenvolvimento.
- **JWT (JSON Web Token)**: após o login, o servidor gera um token que o
  frontend guarda e envia em cada requisição. O middleware `auth.ts`
  verifica esse token antes de liberar rotas protegidas.
- **Camadas (routes → controllers → prisma)**: cada arquivo tem uma
  responsabilidade só. Isso facilita explicar o código na banca e
  também facilita testar cada parte isoladamente.

## Como o sistema de dicas progressivas funciona

1. O aluno responde uma questão (`POST /api/questoes/:id/responder`).
2. Se acertou, ganha XP e o sistema registra a tentativa.
3. Se errou, o backend olha quantas dicas o aluno já usou e devolve
   **a próxima dica da fila** (nunca todas de uma vez).
4. Quando as dicas acabam, no lugar de uma nova dica o backend devolve
   a explicação passo a passo completa.
5. Cada tentativa é salva na tabela `Tentativa`, com o número de dicas
   usadas — é esse histórico que alimenta o dashboard do professor.

Essa regra está toda centralizada em
`backend/src/controllers/questaoController.ts`, e o componente que
consome isso no frontend é `frontend/src/components/QuestaoInterativa.tsx`.

## Endpoints da API

Todas as rotas abaixo (exceto autenticação) exigem o cabeçalho
`Authorization: Bearer <token>`, obtido no login. Sem token válido, a
API responde `401 Unauthorized`.

### Autenticação

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/auth/cadastro` | Cria um usuário (`nome`, `nomeUsuario`, `senha`, `role`: `ALUNO` ou `PROFESSOR`) |
| POST | `/api/auth/login` | Recebe `identificador` (usuário ou e-mail legado) e `senha`; retorna `{ usuario, token }` |

### Questões

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/questoes` | Lista as questões disponíveis |
| GET | `/api/questoes?conteudo=Frações` | Lista apenas as questões do conteúdo informado (busca exata, sem diferenciar maiúsculas/minúsculas) |
| GET | `/api/questoes/:id` | Detalhes de uma questão específica |
| POST | `/api/questoes/:id/responder` | Envia a resposta do aluno e recebe a próxima dica (ou a explicação final) |

**`GET /api/questoes`** — cada item da listagem traz apenas o
necessário para o aluno escolher o que responder:

```json
[
  {
    "id": "uuid-da-questao",
    "enunciado": "João tinha R$20 e gastou R$13. Quanto sobrou?",
    "dificuldade": "FACIL",
    "conteudo": { "id": "uuid-do-conteudo", "nome": "Operações básicas" },
    "pontos": 10
  }
]
```

A lista vem ordenada por dificuldade (fácil → médio → difícil) e,
dentro da mesma dificuldade, em ordem alfabética pelo enunciado. Os
campos `respostaCorreta` e `explicacao` nunca aparecem aqui — só são
revelados através do fluxo de `POST /:id/responder`.

**`GET /api/questoes/:id`** — detalhe de uma questão, incluindo o
conteúdo e quantas dicas ela possui (`totalDicas`), mas **sem o texto
das dicas** e sem a resposta correta:

```json
{
  "id": "uuid-da-questao",
  "enunciado": "João tinha R$20 e gastou R$13. Quanto sobrou?",
  "tipo": "numerica",
  "dificuldade": "FACIL",
  "opcoes": null,
  "conteudo": { "id": "uuid-do-conteudo", "nome": "Operações básicas" },
  "totalDicas": 3
}
```

Se o `id` não existir, a API responde `404 Not Found` com
`{ "erro": "Questão não encontrada." }`.

## Testes automatizados

Os testes usam **Vitest + Supertest** e substituem (mock) o Prisma por
funções falsas — ou seja, rodam sem precisar de um banco de dados
configurado. Eles cobrem o endpoint de listagem e o de busca por id:

- usuário autenticado consegue listar questões e ver os campos corretos;
- usuário sem token recebe `401`;
- o filtro `?conteudo=` é repassado corretamente à consulta;
- a listagem é ordenada por dificuldade;
- a busca por um id inexistente retorna `404`.

Para rodar:
```bash
cd backend
npm install
npm test
```

## Como rodar (ambiente de desenvolvimento)

### Backend
```bash
cd backend
npm install
cp .env.example .env      # preencha DATABASE_URL e JWT_SECRET
npx prisma migrate dev    # cria as tabelas no banco
npx tsx prisma/seed.ts    # popula com dados de exemplo
npm run dev               # inicia o servidor em http://localhost:3333
```

### Frontend
```bash
cd frontend
npm install
npm run dev                # inicia em http://localhost:5173
```

## Próximas etapas de desenvolvimento

Este scaffold entrega: arquitetura, banco de dados, autenticação,
navegação e o núcleo do sistema de dicas. As próximas etapas, uma por
vez, são:

1. Tangram virtual (jogo com arraste de peças)
2. Quiz matemático com temporizador
3. Desafios de raciocínio lógico
4. Jogo de operações matemáticas
5. Gamificação completa (conquistas, barra de progresso visual)
6. Área do professor completa (lista de alunos, gráficos com Recharts)
7. Dashboard do aluno com gráficos de desempenho
8. Estilização final (Tailwind, responsividade, acessibilidade)


Cadastro sem e-mail obrigatório e migração de contas existentes: [guia de autenticação](docs/AUTENTICACAO-USUARIO.md).

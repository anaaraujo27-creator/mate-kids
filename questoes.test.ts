// ==========================================================
// TESTES — GET /api/questoes e GET /api/questoes/:id
// ==========================================================
// Estes testes NÃO usam um banco de dados real: o módulo
// "../src/prisma" é substituído (mock) por funções falsas, cujo
// retorno controlamos em cada teste. Isso deixa os testes rápidos
// e previsíveis, sem depender de migrations ou dados de seed.
// ==========================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

// O mock precisa ser declarado ANTES de importar o app, porque o
// Vitest substitui o módulo real assim que ele for importado em
// qualquer arquivo (inclusive dentro dos controllers).
vi.mock("../src/prisma", () => ({
  prisma: {
    questao: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
  },
}));

import { app } from "../src/app";
import { prisma } from "../src/prisma";

// Token JWT válido, assinado com o mesmo segredo usado pelo middleware
// de autenticação durante os testes (ver tests/setup.ts).
const tokenValido = jwt.sign({ id: "usuario-1", role: "ALUNO" }, process.env.JWT_SECRET!);

const questoesFalsas = [
  {
    id: "questao-1",
    enunciado: "Quanto é 2 + 2?",
    dificuldade: "FACIL",
    conteudo: { id: "conteudo-1", nome: "Operações básicas" },
  },
  {
    id: "questao-2",
    enunciado: "Some as frações 1/2 e 1/4",
    dificuldade: "MEDIO",
    conteudo: { id: "conteudo-2", nome: "Frações" },
  },
];

describe("GET /api/questoes (listagem)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("usuário autenticado consegue listar questões", async () => {
    (prisma.questao.findMany as any).mockResolvedValue(questoesFalsas);

    const resposta = await request(app)
      .get("/api/questoes")
      .set("Authorization", `Bearer ${tokenValido}`);

    expect(resposta.status).toBe(200);
    expect(resposta.body).toHaveLength(2);
    // Confere que os campos exigidos estão presentes...
    expect(resposta.body[0]).toHaveProperty("id");
    expect(resposta.body[0]).toHaveProperty("enunciado");
    expect(resposta.body[0]).toHaveProperty("dificuldade");
    expect(resposta.body[0]).toHaveProperty("conteudo");
    expect(resposta.body[0]).toHaveProperty("pontos");
    // ...e que dados sensíveis NUNCA aparecem na listagem.
    expect(resposta.body[0]).not.toHaveProperty("respostaCorreta");
    expect(resposta.body[0]).not.toHaveProperty("explicacao");
  });

  it("usuário não autenticado recebe erro 401", async () => {
    const resposta = await request(app).get("/api/questoes");

    expect(resposta.status).toBe(401);
    expect(prisma.questao.findMany).not.toHaveBeenCalled();
  });

  it("filtro por conteúdo é repassado corretamente ao banco", async () => {
    (prisma.questao.findMany as any).mockResolvedValue([questoesFalsas[1]]);

    const resposta = await request(app)
      .get("/api/questoes?conteudo=Frações")
      .set("Authorization", `Bearer ${tokenValido}`);

    expect(resposta.status).toBe(200);
    expect(resposta.body).toHaveLength(1);
    expect(prisma.questao.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { conteudo: { nome: { equals: "Frações", mode: "insensitive" } } },
      })
    );
  });

  it("ordena por dificuldade (fácil antes de médio/difícil)", async () => {
    // Propositalmente fora de ordem, para confirmar que o controller reordena.
    (prisma.questao.findMany as any).mockResolvedValue([...questoesFalsas].reverse());

    const resposta = await request(app)
      .get("/api/questoes")
      .set("Authorization", `Bearer ${tokenValido}`);

    expect(resposta.body[0].dificuldade).toBe("FACIL");
    expect(resposta.body[1].dificuldade).toBe("MEDIO");
  });
});

describe("GET /api/questoes/:id (busca individual)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("retorna a questão sem expor resposta correta ou explicação", async () => {
    (prisma.questao.findUnique as any).mockResolvedValue({
      id: "questao-1",
      enunciado: "João tinha R$20 e gastou R$13. Quanto sobrou?",
      tipo: "numerica",
      dificuldade: "FACIL",
      opcoes: null,
      conteudo: { id: "conteudo-1", nome: "Operações básicas" },
      dicas: [{ id: "d1" }, { id: "d2" }, { id: "d3" }],
    });

    const resposta = await request(app)
      .get("/api/questoes/questao-1")
      .set("Authorization", `Bearer ${tokenValido}`);

    expect(resposta.status).toBe(200);
    expect(resposta.body.totalDicas).toBe(3);
    expect(resposta.body).not.toHaveProperty("respostaCorreta");
    expect(resposta.body).not.toHaveProperty("explicacao");
    expect(resposta.body).not.toHaveProperty("dicas"); // texto das dicas não é exposto aqui
  });

  it("questão inexistente retorna 404", async () => {
    (prisma.questao.findUnique as any).mockResolvedValue(null);

    const resposta = await request(app)
      .get("/api/questoes/id-que-nao-existe")
      .set("Authorization", `Bearer ${tokenValido}`);

    expect(resposta.status).toBe(404);
    expect(resposta.body).toEqual({ erro: "Questão não encontrada." });
  });

  it("usuário não autenticado recebe erro 401", async () => {
    const resposta = await request(app).get("/api/questoes/questao-1");

    expect(resposta.status).toBe(401);
    expect(prisma.questao.findUnique).not.toHaveBeenCalled();
  });
});

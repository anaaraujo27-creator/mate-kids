import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { somenteProfessor } from "../src/middlewares/auth";

vi.mock("../src/prisma", () => ({ prisma: {
  questao: { findMany: vi.fn(), findUnique: vi.fn() },
  tentativa: { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn() },
  usuario: { findUnique: vi.fn(), update: vi.fn() },
  conteudo: { findMany: vi.fn() },
} }));
import { app } from "../src/app";
import { prisma } from "../src/prisma";
const aluno = jwt.sign({ id: "aluno", role: "ALUNO" }, process.env.JWT_SECRET!);
const professor = jwt.sign({ id: "professor", role: "PROFESSOR" }, process.env.JWT_SECRET!);
const m = prisma as any;
const conteudo = { id: "c1", nome: "Operações básicas" };
const questoes = ["FACIL", "MEDIO", "DIFICIL"].map(dificuldade => ({
  id: dificuldade, enunciado: dificuldade, dificuldade, conteudo,
}));
beforeEach(() => { vi.resetAllMocks(); });

describe("recomendação adaptativa", () => {
  it.each([
    [0, true, 0, "FACIL"], [2, true, 0, "FACIL"],
    [3, true, 0, "MEDIO"], [4, true, 0, "MEDIO"],
    [5, true, 0, "DIFICIL"], [5, true, 2, "MEDIO"],
    [5, false, 0, "FACIL"],
  ])("histórico %s, acerto %s, dicas %s recomenda %s", async (n, acertou, dicasUsadas, esperado) => {
    m.questao.findMany.mockResolvedValue(questoes);
    m.tentativa.findMany.mockResolvedValue(Array.from({ length: n as number }, (_, i) => ({
      questaoId: `anterior-${i}`, acertou, dicasUsadas, criadoEm: new Date(),
      questao: { conteudoId: conteudo.id, dificuldade: "FACIL" },
    })));
    const r = await request(app).get("/api/questoes").set("Authorization", `Bearer ${aluno}`);
    expect(r.status).toBe(200);
    expect(r.body[0].dificuldade).toBe(esperado);
  });
});

describe("validação da resposta e preservação de XP/dicas", () => {
  it.each([{}, { resposta: "" }, { resposta: "   " }, { resposta: 7 },
    { resposta: "7", dicasUsadas: -1 }, { resposta: "7", dicasUsadas: 1.5 },
    { resposta: "7", dicasUsadas: "1" }, { resposta: "7", dicasUsadas: null },
  ])("rejeita entrada inválida %j sem consultar ou conceder XP", async body => {
    const r = await request(app).post("/api/questoes/q1/responder")
      .set("Authorization", `Bearer ${aluno}`).send(body);
    expect(r.status).toBe(400);
    expect(m.questao.findUnique).not.toHaveBeenCalled();
    expect(m.usuario.update).not.toHaveBeenCalled();
    expect(m.tentativa.create).not.toHaveBeenCalled();
  });
  it.each([[undefined, 10], [0, 10], [2, 6], [3, 5]])("mantém XP com %s dicas", async (dicasUsadas, xp) => {
    m.questao.findUnique.mockResolvedValue({ id: "q1", respostaCorreta: "7", dificuldade: "FACIL", dicas: [] });
    m.tentativa.findFirst.mockResolvedValue(null);
    m.usuario.update.mockResolvedValue({ id: "aluno", nome: "Aluno", role: "ALUNO", xp, nivel: 1 });
    const r = await request(app).post("/api/questoes/q1/responder")
      .set("Authorization", `Bearer ${aluno}`).send({ resposta: " 7 ", dicasUsadas });
    expect(r.status).toBe(200); expect(r.body.xpGanho).toBe(xp);
  });
  it.each([0, 1])("mantém próxima dica para índice %s", async dicasUsadas => {
    const dicas = [{ ordem: 1, texto: "Primeira" }, { ordem: 2, texto: "Segunda" }];
    m.questao.findUnique.mockResolvedValue({ id: "q1", respostaCorreta: "7", dicas });
    const r = await request(app).post("/api/questoes/q1/responder")
      .set("Authorization", `Bearer ${aluno}`).send({ resposta: "0", dicasUsadas });
    expect(r.status).toBe(200); expect(r.body.dica).toEqual(dicas[dicasUsadas]);
  });
});

describe("endpoints exclusivos do aluno", () => {
  it.each([
    ["get", "/api/questoes"], ["get", "/api/questoes/q1"],
    ["post", "/api/questoes/q1/responder"], ["get", "/api/progresso"],
  ])("bloqueia professor em %s %s", async (method, path) => {
    const r = await (request(app) as any)[method](path).set("Authorization", `Bearer ${professor}`).send({ resposta: "7" });
    expect(r.status).toBe(403);
    expect(m.questao.findMany).not.toHaveBeenCalled();
    expect(m.questao.findUnique).not.toHaveBeenCalled();
    expect(m.usuario.findUnique).not.toHaveBeenCalled();
  });
  it("permite progresso do próprio aluno", async () => {
    m.usuario.findUnique.mockResolvedValue({ id: "aluno", nome: "Aluno", xp: 0, nivel: 1 });
    m.tentativa.findMany.mockResolvedValue([]); m.conteudo.findMany.mockResolvedValue([]);
    const r = await request(app).get("/api/progresso").set("Authorization", `Bearer ${aluno}`);
    expect(r.status).toBe(200); expect(r.body.usuario.id).toBe("aluno");
  });
  it("exige autenticação para progresso", async () => {
    expect((await request(app).get("/api/progresso")).status).toBe(401);
  });
  it.each(["ALUNO", "PROFESSOR"])("proteção exclusiva de professor para %s", role => {
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();
    somenteProfessor({ usuario: { id: "u", role } } as any, res as any, next);
    if (role === "ALUNO") { expect(res.status).toHaveBeenCalledWith(403); expect(next).not.toHaveBeenCalled(); }
    else { expect(next).toHaveBeenCalledOnce(); }
  });
});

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

describe("janela adaptativa de questões distintas", () => {
  const evidencia = (questaoId: string, acertou = true, conteudoId = "c1", dicasUsadas = 0) => ({
    questaoId, acertou, dicasUsadas, criadoEm: new Date(), questao: { conteudoId, dificuldade: "FACIL" },
  });
  async function recomendar(historico: any[], lista = questoes) {
    m.questao.findMany.mockResolvedValue(lista); m.tentativa.findMany.mockResolvedValue(historico);
    return (await request(app).get("/api/questoes").set("Authorization", `Bearer ${aluno}`)).body;
  }
  it("cinco resoluções da mesma questão contam como uma", async () => {
    expect((await recomendar(Array.from({ length: 5 }, () => evidencia("repetida"))))[0].dificuldade).toBe("FACIL");
  });
  it("usa cinco questões distintas apesar de resoluções recentes repetidas", async () => {
    expect((await recomendar([...Array.from({ length: 6 }, () => evidencia("q0")), ...[1, 2, 3, 4].map(i => evidencia(`q${i}`))]))[0].dificuldade).toBe("DIFICIL");
  });
  it("evidência mais recente prevalece sobre acertos antigos", async () => {
    expect((await recomendar([...[0, 1, 2, 3, 4].map(i => evidencia(`q${i}`, false)), ...[0, 1, 2, 3, 4].map(i => evidencia(`q${i}`))]))[0].dificuldade).toBe("FACIL");
  });
  it("legado e resolução da mesma questão não contam duas vezes", async () => {
    expect((await recomendar([{ ...evidencia("q1"), resolucaoId: "r1" }, { ...evidencia("q1", false), resolucaoId: null }, evidencia("q2"), evidencia("q3"), evidencia("q4")]))[0].dificuldade).toBe("MEDIO");
  });
  it("legado mais recente prevalece e mantém a fórmula de dicas", async () => {
    expect((await recomendar([{ ...evidencia("q1", true, "c1", 2), resolucaoId: null }, { ...evidencia("q1"), resolucaoId: "r1" }, ...[2, 3, 4, 5].map(i => evidencia(`q${i}`, true, "c1", 2))]))[0].dificuldade).toBe("MEDIO");
  });
  it("a sexta questão distinta não entra na janela", async () => {
    expect((await recomendar([...Array.from({ length: 5 }, (_, i) => evidencia(`q${i}`)), evidencia("q6", false)]))[0].dificuldade).toBe("DIFICIL");
  });
  it("mantém janelas independentes por conteúdo", async () => {
    const lista = [...questoes, ...questoes.map(q => ({ ...q, id: `c2-${q.id}`, conteudo: { id: "c2", nome: "Frações" } }))];
    const r = await recomendar([...Array.from({ length: 5 }, (_, i) => evidencia(`a${i}`)), ...Array.from({ length: 5 }, (_, i) => evidencia(`b${i}`, false, "c2"))], lista);
    expect(r.find((q: any) => q.conteudo.id === "c1").dificuldade).toBe("DIFICIL");
    expect(r.find((q: any) => q.conteudo.id === "c2").dificuldade).toBe("FACIL");
  });
  it("consulta somente legado/finais encerrados e ordena pela data", async () => {
    await recomendar([]); const consulta = m.tentativa.findMany.mock.calls[0][0];
    expect(consulta.where.OR).toEqual([{ resolucaoId: null }, { resolucao: { estado: { not: "ABERTA" } }, resultado: { path: ["final"], equals: true } }]);
    expect(consulta.orderBy).toEqual([{ criadoEm: "desc" }, { id: "desc" }]);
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
  it.each([0, 1, 2, 3, 99, undefined])("contrato anterior não permite cliente controlar %s dicas", async dicasUsadas => {
    const r = await request(app).post("/api/questoes/q1/responder")
      .set("Authorization", `Bearer ${aluno}`).send({ resposta: "7", dicasUsadas });
    expect(r.status).toBe(400);
    expect(m.usuario.update).not.toHaveBeenCalled();
    expect(m.tentativa.create).not.toHaveBeenCalled();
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

import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
vi.mock("../src/prisma", () => ({ prisma: {
  $transaction: vi.fn(), $queryRaw: vi.fn(),
  questao: { findUnique: vi.fn(), findMany: vi.fn() },
  resolucao: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
  tentativa: { findFirst: vi.fn(), findUnique: vi.fn(), create: vi.fn(), findMany: vi.fn() },
  usuario: { findUnique: vi.fn(), update: vi.fn() }, conteudo: { findMany: vi.fn() },
} }));
import { app } from "../src/app";
import { prisma } from "../src/prisma";
import { resultadosFinais } from "../src/services/resolucaoService";
const m = prisma as any;
const alunoId = randomUUID(), qid = randomUUID();
let resolucoes: any[], tentativas: any[], usuario: any, questao: any;
const token = (id = alunoId, role = "ALUNO") => jwt.sign({ id, role }, process.env.JWT_SECRET!);
const auth = (r: any, id = alunoId, role = "ALUNO") => r.set("Authorization", `Bearer ${token(id, role)}`);
const iniciar = async () => (await auth(request(app).post(`/api/questoes/${qid}/resolucoes`))).body;
const responder = (id: string, resposta = "0", requisicaoId = randomUUID(), extra = {}) => auth(request(app).post(`/api/resolucoes/${id}/responder`)).send({ resposta, requisicaoId, ...extra });
beforeEach(() => {
  vi.resetAllMocks(); resolucoes = []; tentativas = [];
  usuario = { id: alunoId, nome: "Aluno teste", role: "ALUNO", xp: 0, nivel: 1 };
  questao = { id: qid, respostaCorreta: "7", dificuldade: "FACIL", explicacao: "Resolução teste", dicas: [{ ordem: 1, texto: "Primeira" }, { ordem: 2, texto: "Segunda" }, { ordem: 3, texto: "Terceira" }] };
  m.$queryRaw.mockResolvedValue([{ id: alunoId }]);
  m.$transaction.mockImplementation(async (fn: any) => fn(m));
  m.questao.findUnique.mockImplementation(async ({ where }: any) => where.id === qid ? questao : null);
  m.resolucao.findFirst.mockImplementation(async ({ where, include }: any) => {
    const r = resolucoes.find(r => Object.entries(where).every(([k, v]) => r[k] === v));
    return r ? { ...r, ...(include ? { questao } : {}) } : null;
  });
  m.resolucao.create.mockImplementation(async ({ data }: any) => {
    const r = { id: randomUUID(), estado: "ABERTA", dicasUsadas: 0, iniciadaEm: new Date(), encerradaEm: null, ...data }; resolucoes.push(r); return { ...r };
  });
  m.resolucao.update.mockImplementation(async ({ where, data }: any) => Object.assign(resolucoes.find(r => r.id === where.id), data));
  m.tentativa.findUnique.mockImplementation(async ({ where }: any) => tentativas.find(t => t.resolucaoId === where.resolucaoId_requisicaoId.resolucaoId && t.requisicaoId === where.resolucaoId_requisicaoId.requisicaoId) ?? null);
  m.tentativa.findFirst.mockImplementation(async ({ where }: any) => [...tentativas].reverse().find(t => Object.entries(where).every(([k, v]) => t[k] === v)) ?? null);
  m.tentativa.create.mockImplementation(async ({ data }: any) => { const t = { id: randomUUID(), criadoEm: new Date(), ...data }; tentativas.push(t); return t; });
  m.usuario.findUnique.mockImplementation(async () => ({ ...usuario }));
  m.usuario.update.mockImplementation(async ({ data }: any) => { if (data.xp) usuario.xp += data.xp.increment; if (data.nivel) usuario.nivel = data.nivel; return { ...usuario }; });
});
describe("resolução confiável", () => {
  it("bloqueia aluno e resolução nessa ordem antes de conceder XP", async () => {
    const r = await iniciar(); m.$queryRaw.mockClear(); await responder(r.id, "7");
    const consultas = m.$queryRaw.mock.calls.map((args: any[]) => args[0].join("?"));
    expect(consultas[0]).toContain('FROM "Usuario"'); expect(consultas[0]).toContain("FOR UPDATE");
    expect(consultas[1]).toContain('FROM "Resolucao"'); expect(consultas[1]).toContain("FOR UPDATE");
    expect(m.$transaction).toHaveBeenCalled();
  });
  it("erro inesperado não expõe detalhes do banco ao cliente", async () => {
    m.$transaction.mockRejectedValueOnce(new Error("detalhe interno"));
    const r = await auth(request(app).post(`/api/questoes/${qid}/resolucoes`));
    expect(r.status).toBe(500); expect(r.body.erro).not.toContain("detalhe interno");
  });
  it("abre e retoma a mesma resolução sem criar outra", async () => {
    const a = await iniciar(), b = await iniciar(); expect(a.id).toBe(b.id); expect(resolucoes).toHaveLength(1);
  });
  it("restaura dicas sem revelar resposta ou explicação antes do encerramento", async () => {
    const r = await iniciar(); await responder(r.id);
    const retomada = await iniciar(); expect(retomada.dicas).toEqual([questao.dicas[0]]);
    expect(retomada).not.toHaveProperty("respostaCorreta"); expect(retomada).not.toHaveProperty("explicacaoFinal");
    expect((await auth(request(app).get(`/api/resolucoes/${r.id}`))).body.dicasUsadas).toBe(1);
  });
  it("registra dois erros, duas dicas e acerto na mesma resolução em ordem", async () => {
    const r = await iniciar();
    expect((await responder(r.id)).body.dica).toEqual(questao.dicas[0]);
    expect((await responder(r.id)).body.dica).toEqual(questao.dicas[1]);
    const final = await responder(r.id, "7");
    expect(final.body.xpGanho).toBe(6); expect(final.body.estado).toBe("ACERTO");
    expect(tentativas.map(t => [t.resolucaoId, t.ordem, t.acertou, t.dicasUsadas])).toEqual([[r.id, 1, false, 0], [r.id, 2, false, 1], [r.id, 3, true, 2]]);
    expect(resolucoes[0].dicasUsadas).toBe(2); expect(resolucoes[0].encerradaEm).toBeInstanceOf(Date);
  });
  it("a última dica mantém aberta para uma nova resposta", async () => {
    const r = await iniciar(); for (let i = 0; i < 3; i++) await responder(r.id);
    expect(resolucoes[0].estado).toBe("ABERTA");
    expect((await responder(r.id, "7")).body.xpGanho).toBe(5);
  });
  it("erro seguinte à última dica encerra sem acerto", async () => {
    const r = await iniciar(); for (let i = 0; i < 3; i++) await responder(r.id);
    const final = await responder(r.id);
    expect(final.body.estado).toBe("SEM_ACERTO"); expect(final.body.explicacaoFinal).toBe(questao.explicacao);
    expect(tentativas).toHaveLength(4); expect(usuario.xp).toBe(0);
    expect((await auth(request(app).get(`/api/resolucoes/${r.id}`))).body.explicacaoFinal).toBe(questao.explicacao);
  });
  it("questão sem dicas encerra no primeiro erro", async () => {
    questao.dicas = []; const r = await iniciar(); expect((await responder(r.id)).body.estado).toBe("SEM_ACERTO");
  });
  it.each([0, 1, 2, 3])("preserva fórmula de XP com %s dicas entregues", async n => {
    const r = await iniciar(); for (let i = 0; i < n; i++) await responder(r.id);
    expect((await responder(r.id, " 7 ")).body.xpGanho).toBe(Math.max(10 - n * 2, 5));
  });
  it.each(["MEDIO", "DIFICIL"])("preserva pontuação base de %s", async dificuldade => {
    questao.dificuldade = dificuldade; const r = await iniciar(); await responder(r.id);
    expect((await responder(r.id, "7")).body.xpGanho).toBe((dificuldade === "MEDIO" ? 20 : 30) - 2);
  });
  it("acerto legado impede XP novo e registra a resposta atual", async () => {
    tentativas.push({ usuarioId: alunoId, questaoId: qid, acertou: true, resolucaoId: null });
    const r = await iniciar(); expect((await responder(r.id, "7")).body.xpGanho).toBe(0);
    expect(tentativas).toHaveLength(2); expect(usuario.xp).toBe(0);
  });
  it("repetir o mesmo envio errado não duplica tentativa nem avança dica", async () => {
    const r = await iniciar(), chave = randomUUID(); const a = await responder(r.id, "0", chave), b = await responder(r.id, "0", chave);
    expect(b.body).toEqual(a.body); expect(tentativas).toHaveLength(1); expect(resolucoes[0].dicasUsadas).toBe(1);
  });
  it("repetir acerto não duplica XP nem tentativa", async () => {
    const r = await iniciar(), chave = randomUUID(); const a = await responder(r.id, "7", chave), b = await responder(r.id, "7", chave);
    expect(b.body).toEqual(a.body); expect(tentativas).toHaveLength(1); expect(usuario.xp).toBe(10);
  });
  it("mesma chave com resposta diferente retorna conflito", async () => {
    const r = await iniciar(), chave = randomUUID(); await responder(r.id, "0", chave);
    expect((await responder(r.id, "7", chave)).status).toBe(409); expect(tentativas).toHaveLength(1);
  });
  it("resolução encerrada rejeita novos envios", async () => {
    const r = await iniciar(); await responder(r.id, "7"); expect((await responder(r.id, "7")).status).toBe(409);
  });
  it("nova prática de questão acertada não ganha XP", async () => {
    const a = await iniciar(); await responder(a.id, "7"); const b = await iniciar(); expect(b.id).not.toBe(a.id);
    expect((await responder(b.id, "7")).body.xpGanho).toBe(0); expect(usuario.xp).toBe(10);
  });
  it("abandono e retomada não criam erro", async () => {
    const a = await iniciar(); await iniciar(); expect(tentativas).toHaveLength(0); expect(resolucoes[0].id).toBe(a.id);
  });
  it.each([-1, 1.5, 0, 99])("cliente não consegue enviar dicasUsadas %s", async dicasUsadas => {
    const r = await iniciar(); expect((await responder(r.id, "0", randomUUID(), { dicasUsadas })).status).toBe(400);
    expect(tentativas).toHaveLength(0); expect(resolucoes[0].dicasUsadas).toBe(0);
  });
  it.each([{}, { resposta: "" }, { resposta: "   ", requisicaoId: randomUUID() }, { resposta: 7, requisicaoId: randomUUID() }, { resposta: "7", requisicaoId: "invalido" }])("valida envio %j", async body => {
    const r = await iniciar(); expect((await auth(request(app).post(`/api/resolucoes/${r.id}/responder`)).send(body)).status).toBe(400);
    expect(tentativas).toHaveLength(0);
  });
  it("questão inexistente é rejeitada", async () => {
    expect((await auth(request(app).post(`/api/questoes/${randomUUID()}/resolucoes`))).status).toBe(404);
  });
  it("outro aluno não recupera nem responde resolução", async () => {
    const r = await iniciar(), outro = randomUUID();
    expect((await auth(request(app).get(`/api/resolucoes/${r.id}`), outro)).status).toBe(404);
    expect((await auth(request(app).post(`/api/resolucoes/${r.id}/responder`), outro).send({ resposta: "7", requisicaoId: randomUUID() })).status).toBe(404);
    expect(tentativas).toHaveLength(0);
  });
  it.each([["post", `/api/questoes/${qid}/resolucoes`], ["get", `/api/resolucoes/${randomUUID()}`], ["post", `/api/resolucoes/${randomUUID()}/responder`]])("professor bloqueado %s %s", async (method, path) => {
    expect((await auth((request(app) as any)[method](path), randomUUID(), "PROFESSOR")).status).toBe(403);
  });
  it.each([["post", `/api/questoes/${qid}/resolucoes`], ["get", `/api/resolucoes/${randomUUID()}`], ["post", `/api/resolucoes/${randomUUID()}/responder`]])("sem autenticação %s %s", async (method, path) => {
    expect((await (request(app) as any)[method](path)).status).toBe(401);
  });
  it("URL anterior aceita somente vínculo válido e impede trocar questão", async () => {
    const r = await iniciar(); const body = { resolucaoId: r.id, requisicaoId: randomUUID(), resposta: "7" };
    expect((await auth(request(app).post(`/api/questoes/${randomUUID()}/responder`)).send(body)).status).toBe(404);
    expect((await auth(request(app).post(`/api/questoes/${qid}/responder`)).send(body)).status).toBe(200);
  });
});
describe("compatibilidade de histórico", () => {
  it("adaptação consulta somente legado ou resposta final, preservando janela", async () => {
    m.questao.findMany.mockResolvedValue([{ id: qid, enunciado: "Teste", dificuldade: "FACIL", conteudo: { id: "c", nome: "Conteúdo" } }]);
    m.tentativa.findMany.mockResolvedValue([]);
    expect((await auth(request(app).get("/api/questoes"))).status).toBe(200);
    expect(m.tentativa.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining(resultadosFinais) }));
  });
  it("progresso usa somente finais para não somar dicas acumuladas de intermediárias", async () => {
    m.tentativa.findMany.mockResolvedValue([{ questaoId: qid, acertou: true, dicasUsadas: 2 }]);
    m.conteudo.findMany.mockResolvedValue([{ id: "c", nome: "Conteúdo", questoes: [{ id: qid }] }]);
    const r = await auth(request(app).get("/api/progresso"));
    expect(r.body.estatisticas.totalDicas).toBe(2); expect(r.body.estatisticas.totalTentativas).toBe(1); expect(r.body.conteudos[0].percentual).toBe(100);
    expect(m.tentativa.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { usuarioId: alunoId, ...resultadosFinais } }));
  });
});

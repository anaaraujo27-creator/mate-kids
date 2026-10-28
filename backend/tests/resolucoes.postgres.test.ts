// Executar somente em banco PostgreSQL descartável com as migrações aplicadas.
// Não usa DATABASE_URL nem limpa dados de outros usuários.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
vi.mock("../src/prisma", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return { prisma: new PrismaClient({ datasourceUrl: process.env.MATE_KIDS_TEST_DATABASE_URL ?? "postgresql://teste:teste@localhost:5432/mate_kids_test" }) };
});
import { prisma } from "../src/prisma";
import { iniciarResolucao, responderResolucao, recuperarResolucao, resultadosFinais } from "../src/services/resolucaoService";
const executar = process.env.MATE_KIDS_TEST_DATABASE_URL ? describe : describe.skip;
executar("resoluções com PostgreSQL real", () => {
  const conteudoId = randomUUID(), questaoId = randomUUID();
  const usuarios: string[] = [];
  let alunoId: string;
  beforeAll(async () => {
    await prisma.conteudo.create({ data: { id: conteudoId, nome: `Teste resolução ${conteudoId}` } });
    await prisma.questao.create({ data: { id: questaoId, conteudoId, enunciado: "Teste 2+2", tipo: "numerica", dificuldade: "FACIL", respostaCorreta: "4", explicacao: "Teste: 2+2=4", dicas: { create: [{ ordem: 1, texto: "Primeira" }, { ordem: 2, texto: "Segunda" }] } } });
  });
  beforeEach(async () => {
    alunoId = randomUUID(); usuarios.push(alunoId);
    await prisma.usuario.create({ data: { id: alunoId, nome: "Aluno teste", nomeUsuario: `teste_${alunoId.replace(/-/g, "").slice(0, 20)}`, email: `${alunoId}@example.test`, senhaHash: "somente-fixture", role: "ALUNO" } });
  });
  afterAll(async () => {
    await prisma.tentativa.deleteMany({ where: { usuarioId: { in: usuarios } } });
    await prisma.resolucao.deleteMany({ where: { usuarioId: { in: usuarios } } });
    await prisma.usuario.deleteMany({ where: { id: { in: usuarios } } });
    await prisma.dica.deleteMany({ where: { questaoId } });
    await prisma.questao.deleteMany({ where: { id: questaoId } });
    await prisma.conteudo.deleteMany({ where: { id: conteudoId } });
    await prisma.$disconnect();
  });
  it("aberturas simultâneas retomam uma única resolução", async () => {
    const r = await Promise.all([iniciarResolucao(alunoId, questaoId), iniciarResolucao(alunoId, questaoId)]);
    expect(r[0].id).toBe(r[1].id);
    expect(await prisma.resolucao.count({ where: { usuarioId: alunoId, estado: "ABERTA" } })).toBe(1);
  });
  it("mesmo acerto simultâneo gera somente uma tentativa e um crédito", async () => {
    const r = await iniciarResolucao(alunoId, questaoId), chave = randomUUID();
    await Promise.all([responderResolucao(alunoId, r.id, "4", chave), responderResolucao(alunoId, r.id, "4", chave)]);
    expect(await prisma.tentativa.count({ where: { resolucaoId: r.id } })).toBe(1);
    expect((await prisma.usuario.findUniqueOrThrow({ where: { id: alunoId } })).xp).toBe(10);
  });
  it("acertos simultâneos com chaves diferentes encerram uma vez", async () => {
    const r = await iniciarResolucao(alunoId, questaoId);
    const resultados = await Promise.allSettled([responderResolucao(alunoId, r.id, "4", randomUUID()), responderResolucao(alunoId, r.id, "4", randomUUID())]);
    expect(resultados.filter(r => r.status === "fulfilled")).toHaveLength(1);
    expect(await prisma.tentativa.count({ where: { resolucaoId: r.id } })).toBe(1);
    expect((await prisma.usuario.findUniqueOrThrow({ where: { id: alunoId } })).xp).toBe(10);
  });
  it("erros simultâneos são ordenados sem perder ou repetir dicas", async () => {
    const r = await iniciarResolucao(alunoId, questaoId);
    const respostas = await Promise.all([responderResolucao(alunoId, r.id, "0", randomUUID()), responderResolucao(alunoId, r.id, "1", randomUUID())]);
    expect(respostas.map(r => ((r as any).dica as any).ordem).sort()).toEqual([1, 2]);
    expect((await prisma.tentativa.findMany({ where: { resolucaoId: r.id }, orderBy: { ordem: "asc" } })).map(t => t.ordem)).toEqual([1, 2]);
    expect((await recuperarResolucao(alunoId, r.id)).dicasUsadas).toBe(2);
  });
  it("finais excluem erros intermediários e mantêm legado", async () => {
    const legado = await prisma.tentativa.create({ data: { usuarioId: alunoId, questaoId, acertou: false, dicasUsadas: 0 } });
    const r = await iniciarResolucao(alunoId, questaoId);
    await responderResolucao(alunoId, r.id, "0", randomUUID()); await responderResolucao(alunoId, r.id, "0", randomUUID());
    await responderResolucao(alunoId, r.id, "4", randomUUID());
    const finais = await prisma.tentativa.findMany({ where: { usuarioId: alunoId, ...resultadosFinais } });
    expect(finais).toHaveLength(2); expect(finais.some(t => t.id === legado.id && t.resolucaoId === null)).toBe(true);
    expect(finais.reduce((n, t) => n + t.dicasUsadas, 0)).toBe(2);
  });
  it("falha após atualização de XP faz rollback de toda a operação", async () => {
    const r = await iniciarResolucao(alunoId, questaoId);
    // Na criação da tentativa, um inteiro fora do intervalo PostgreSQL falha depois do crédito.
    await prisma.tentativa.create({ data: { usuarioId: alunoId, questaoId, resolucaoId: r.id, ordem: 2147483647, acertou: false } });
    await expect(responderResolucao(alunoId, r.id, "4", randomUUID())).rejects.toThrow();
    expect((await prisma.usuario.findUniqueOrThrow({ where: { id: alunoId } })).xp).toBe(0);
    expect((await prisma.resolucao.findUniqueOrThrow({ where: { id: r.id } })).estado).toBe("ABERTA");
    expect(await prisma.tentativa.count({ where: { resolucaoId: r.id } })).toBe(1);
  });
});

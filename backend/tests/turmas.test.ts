import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
vi.mock("../src/prisma", () => ({ prisma: { turma: { create: vi.fn(), findMany: vi.fn(), findFirst: vi.fn() } } }));
import { app } from "../src/app";
import { prisma } from "../src/prisma";
const m = prisma.turma as any;
const token = (id: string, role = "PROFESSOR") => jwt.sign({ id, role }, process.env.JWT_SECRET!);
const professor = token("professor-1");
const turma = { id: "turma-1", nome: "6º ano A", professorId: "professor-1" };
const outra = { id: "turma-2", nome: "7º ano B", professorId: "professor-2" };
const select = { id: true, nome: true, professorId: true };
beforeEach(() => vi.resetAllMocks());
describe("turmas do professor", () => {
  it("cria turma com nome normalizado e proprietário do token", async () => {
    m.create.mockResolvedValue(turma);
    const r = await request(app).post("/api/turmas").set("Authorization", `Bearer ${professor}`).send({ nome: "  6º ano A  ", professorId: "professor-2" });
    expect(r.status).toBe(201); expect(r.body).toEqual(turma);
    expect(m.create).toHaveBeenCalledWith({ data: { nome: "6º ano A", professorId: "professor-1" }, select });
  });
  it.each([{}, { nome: "" }, { nome: "   " }, { nome: 123 }, { nome: null }])("rejeita nome inválido %j", async body => {
    const r = await request(app).post("/api/turmas").set("Authorization", `Bearer ${professor}`).send(body);
    expect(r.status).toBe(400); expect(m.create).not.toHaveBeenCalled();
  });
  it("lista somente turmas do professor autenticado", async () => {
    m.findMany.mockImplementation(async ({ where }: any) => [turma, outra].filter(t => t.professorId === where.professorId));
    const r = await request(app).get("/api/turmas").set("Authorization", `Bearer ${professor}`);
    expect(r.status).toBe(200); expect(r.body).toEqual([turma]);
    expect(m.findMany).toHaveBeenCalledWith({ where: { professorId: "professor-1" }, orderBy: { nome: "asc" }, select });
  });
  it("retorna lista vazia quando não há turmas", async () => {
    m.findMany.mockResolvedValue([]);
    const r = await request(app).get("/api/turmas").set("Authorization", `Bearer ${professor}`);
    expect(r.status).toBe(200); expect(r.body).toEqual([]);
  });
  it("consulta turma própria apenas com dados básicos", async () => {
    m.findFirst.mockResolvedValue(turma);
    const r = await request(app).get("/api/turmas/turma-1").set("Authorization", `Bearer ${professor}`);
    expect(r.status).toBe(200); expect(r.body).toEqual(turma);
    expect(m.findFirst).toHaveBeenCalledWith({ where: { id: "turma-1", professorId: "professor-1" }, select });
  });
  it("não permite consultar turma de outro professor", async () => {
    m.findFirst.mockImplementation(async ({ where }: any) => [turma, outra].find(t => t.id === where.id && t.professorId === where.professorId) ?? null);
    const r = await request(app).get("/api/turmas/turma-2").set("Authorization", `Bearer ${professor}`);
    expect(r.status).toBe(404); expect(r.body).toEqual({ erro: "Turma não encontrada." });
  });
  it("turma inexistente retorna 404", async () => {
    m.findFirst.mockResolvedValue(null);
    expect((await request(app).get("/api/turmas/inexistente").set("Authorization", `Bearer ${professor}`)).status).toBe(404);
  });
});
describe("autorização em todas as rotas de turmas", () => {
  it.each([["get", "/api/turmas"], ["post", "/api/turmas"], ["get", "/api/turmas/turma-1"]])("bloqueia aluno em %s %s", async (method, path) => {
    const r = await (request(app) as any)[method](path).set("Authorization", `Bearer ${token("aluno-1", "ALUNO")}`).send({ nome: "Turma" });
    expect(r.status).toBe(403);
    expect(m.create).not.toHaveBeenCalled(); expect(m.findMany).not.toHaveBeenCalled(); expect(m.findFirst).not.toHaveBeenCalled();
  });
  it.each([["get", "/api/turmas"], ["post", "/api/turmas"], ["get", "/api/turmas/turma-1"]])("bloqueia acesso sem autenticação em %s %s", async (method, path) => {
    const r = await (request(app) as any)[method](path).send({ nome: "Turma" });
    expect(r.status).toBe(401);
    expect(m.create).not.toHaveBeenCalled(); expect(m.findMany).not.toHaveBeenCalled(); expect(m.findFirst).not.toHaveBeenCalled();
  });
});

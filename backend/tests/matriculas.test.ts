import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { Prisma } from "@prisma/client";
vi.mock("../src/prisma", () => ({ prisma: { turma: { findUnique: vi.fn(), findFirst: vi.fn() }, matricula: { create: vi.fn(), findMany: vi.fn() } } }));
import { app } from "../src/app";
import { prisma } from "../src/prisma";
const t = prisma.turma as any;
const m = prisma.matricula as any;
const id = "6d369de0-3a80-4a26-bb17-691ca33d9650";
const turma = { id, nome: "Turma de teste", professorId: "professor-1" };
const aluno = { id: "aluno-1", nome: "Aluno de teste", email: "aluno@example.test" };
const token = (role: string, usuarioId = role === "ALUNO" ? aluno.id : "professor-1") => jwt.sign({ id: usuarioId, role }, process.env.JWT_SECRET!);
const auth = (r: any, role = "ALUNO", usuarioId?: string) => r.set("Authorization", `Bearer ${token(role, usuarioId)}`);
beforeEach(() => vi.resetAllMocks());
describe("matrículas", () => {
  it("aluno entra em turma válida usando identidade do token", async () => {
    t.findUnique.mockResolvedValue(turma); m.create.mockResolvedValue({ id: "matricula-1" });
    const r = await auth(request(app).post("/api/matriculas")).send({ turmaId: ` ${id} `, alunoId: "outro-aluno" });
    expect(r.status).toBe(201); expect(r.body).toEqual(turma);
    expect(t.findUnique).toHaveBeenCalledWith({ where: { id }, select: { id: true, nome: true, professorId: true } });
    expect(m.create).toHaveBeenCalledWith({ data: { turmaId: id, alunoId: aluno.id }, select: { id: true } });
  });
  it("duplicação concorrente é rejeitada pela restrição única com 409", async () => {
    t.findUnique.mockResolvedValue(turma);
    m.create.mockRejectedValue(new Prisma.PrismaClientKnownRequestError("duplicada", { code: "P2002", clientVersion: "6" }));
    const r = await auth(request(app).post("/api/matriculas")).send({ turmaId: id });
    expect(r.status).toBe(409); expect(r.body.erro).toContain("já está matriculado");
  });
  it("turma inexistente retorna 404 sem criar matrícula", async () => {
    t.findUnique.mockResolvedValue(null);
    expect((await auth(request(app).post("/api/matriculas")).send({ turmaId: id })).status).toBe(404);
    expect(m.create).not.toHaveBeenCalled();
  });
  it("remoção entre consulta e criação retorna 404 controlado", async () => {
    t.findUnique.mockResolvedValue(turma);
    m.create.mockRejectedValue(new Prisma.PrismaClientKnownRequestError("referência", { code: "P2003", clientVersion: "6" }));
    expect((await auth(request(app).post("/api/matriculas")).send({ turmaId: id })).status).toBe(404);
  });
  it.each([{}, { turmaId: "" }, { turmaId: "   " }, { turmaId: "inválido" }, { turmaId: 5 }, { turmaId: null }])("valida entrada %j", async body => {
    expect((await auth(request(app).post("/api/matriculas")).send(body)).status).toBe(400);
    expect(t.findUnique).not.toHaveBeenCalled(); expect(m.create).not.toHaveBeenCalled();
  });
  it("consulta apenas matrículas do aluno autenticado", async () => {
    m.findMany.mockResolvedValue([{ turma }]);
    const r = await auth(request(app).get("/api/matriculas"));
    expect(r.status).toBe(200); expect(r.body).toEqual([turma]);
    expect(m.findMany).toHaveBeenCalledWith({ where: { alunoId: aluno.id }, orderBy: { turma: { nome: "asc" } }, select: { turma: { select: { id: true, nome: true, professorId: true } } } });
  });
  it("aluno sem matrículas recebe lista vazia", async () => {
    m.findMany.mockResolvedValue([]);
    expect((await auth(request(app).get("/api/matriculas"))).body).toEqual([]);
  });
  it.each(["post", "get"])("bloqueia professor em %s /matriculas", async method => {
    expect((await auth((request(app) as any)[method]("/api/matriculas"), "PROFESSOR").send({ turmaId: id })).status).toBe(403);
    expect(m.create).not.toHaveBeenCalled(); expect(m.findMany).not.toHaveBeenCalled();
  });
  it.each(["post", "get"])("bloqueia acesso sem autenticação em %s /matriculas", async method => {
    expect((await (request(app) as any)[method]("/api/matriculas").send({ turmaId: id })).status).toBe(401);
    expect(m.create).not.toHaveBeenCalled(); expect(m.findMany).not.toHaveBeenCalled();
  });
});
describe("alunos da turma", () => {
  const caminho = `/api/turmas/${id}/alunos`;
  it("proprietário lista somente dados básicos dos alunos da turma", async () => {
    t.findFirst.mockResolvedValue({ id }); m.findMany.mockResolvedValue([{ aluno }]);
    const r = await auth(request(app).get(caminho), "PROFESSOR");
    expect(r.status).toBe(200); expect(r.body).toEqual([aluno]);
    expect(t.findFirst).toHaveBeenCalledWith({ where: { id, professorId: "professor-1" }, select: { id: true } });
    expect(m.findMany).toHaveBeenCalledWith({ where: { turmaId: id }, orderBy: { aluno: { nome: "asc" } }, select: { aluno: { select: { id: true, nome: true, email: true } } } });
  });
  it("turma sem alunos retorna lista vazia", async () => {
    t.findFirst.mockResolvedValue({ id }); m.findMany.mockResolvedValue([]);
    expect((await auth(request(app).get(caminho), "PROFESSOR")).body).toEqual([]);
  });
  it("outro professor não consulta os alunos", async () => {
    t.findFirst.mockImplementation(async ({ where }: any) => where.professorId === turma.professorId ? { id } : null);
    expect((await auth(request(app).get(caminho), "PROFESSOR", "professor-2")).status).toBe(404);
    expect(m.findMany).not.toHaveBeenCalled();
  });
  it("turma inexistente não lista alunos", async () => {
    t.findFirst.mockResolvedValue(null);
    expect((await auth(request(app).get(caminho), "PROFESSOR")).status).toBe(404);
    expect(m.findMany).not.toHaveBeenCalled();
  });
  it("identificador inválido retorna 400", async () => {
    expect((await auth(request(app).get("/api/turmas/invalido/alunos"), "PROFESSOR")).status).toBe(400);
    expect(t.findFirst).not.toHaveBeenCalled();
  });
  it("aluno não acessa listagem do professor", async () => {
    expect((await auth(request(app).get(caminho))).status).toBe(403);
    expect(t.findFirst).not.toHaveBeenCalled(); expect(m.findMany).not.toHaveBeenCalled();
  });
  it("sem autenticação não acessa alunos", async () => {
    expect((await request(app).get(caminho)).status).toBe(401);
    expect(t.findFirst).not.toHaveBeenCalled(); expect(m.findMany).not.toHaveBeenCalled();
  });
});

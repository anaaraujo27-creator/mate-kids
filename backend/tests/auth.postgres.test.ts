// Somente o PostgreSQL descartável criado pelo workflow de validação.
import { afterAll, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
vi.mock("../src/prisma", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return { prisma: new PrismaClient({ datasourceUrl: process.env.MATE_KIDS_TEST_DATABASE_URL ?? "postgresql://teste:teste@127.0.0.1:5432/mate_kids_pr6_test" }) };
});
import { prisma } from "../src/prisma";
import { app } from "../src/app";
const executar = process.env.MATE_KIDS_TEST_DATABASE_URL ? describe : describe.skip;
executar("migração e autenticação em PostgreSQL isolado", () => {
  const ids: string[] = [];
  const nomeUsuario = () => `teste_${randomUUID().replace(/-/g, "").slice(0, 20)}`;
  afterAll(async () => { await prisma.usuario.deleteMany({ where: { id: { in: ids } } }); await prisma.$disconnect(); });
  it.each(["ALUNO", "PROFESSOR"])("permite %s sem e-mail e persiste login", async role => {
    const nome = nomeUsuario();
    const c = await request(app).post("/api/auth/cadastro").send({ nome: "Teste", nomeUsuario: nome.toUpperCase(), senha: "senha-teste", role });
    expect(c.status).toBe(201); ids.push(c.body.usuario.id);
    const u = await prisma.usuario.findUniqueOrThrow({ where: { nomeUsuario: nome } });
    expect(u.email).toBeNull(); expect(u.senhaHash).not.toBe("senha-teste");
    const l = await request(app).post("/api/auth/login").send({ identificador: nome, senha: "senha-teste" });
    expect(l.status).toBe(200); expect(l.body.usuario).toMatchObject({ id: u.id, role });
  });
  it("cadastros simultâneos de mesmo usuário produzem 201 e 409", async () => {
    const nome = nomeUsuario(), body = { nome: "Teste", nomeUsuario: nome, senha: "senha-teste", role: "ALUNO" };
    const respostas = await Promise.all([request(app).post("/api/auth/cadastro").send(body), request(app).post("/api/auth/cadastro").send({ ...body, nomeUsuario: nome.toUpperCase() })]);
    expect(respostas.map(r => r.status).sort()).toEqual([201, 409]);
    const u = await prisma.usuario.findUniqueOrThrow({ where: { nomeUsuario: nome } }); ids.push(u.id);
    expect(await prisma.usuario.count({ where: { nomeUsuario: nome } })).toBe(1);
  });
  it.each([['legado-aluno','aluno@example.test','ALUNO'], ['legado-prof','prof@example.test','PROFESSOR']])("conta %s migrada aceita e-mail antigo e novo usuário com mesma senha", async (id, email, role) => {
    const u = await prisma.usuario.findUniqueOrThrow({ where: { id } });
    expect(u.nomeUsuario).toMatch(/^legado_\d+$/); expect(u.email).toBe(email);
    for (const body of [{ email, senha: "senha-legada-teste" }, { identificador: email, senha: "senha-legada-teste" }, { identificador: u.nomeUsuario, senha: "senha-legada-teste" }]) {
      const r = await request(app).post("/api/auth/login").send(body);
      expect(r.status).toBe(200); expect(r.body.usuario).toMatchObject({ id, role, xp: u.xp, nivel: u.nivel });
    }
    expect((await prisma.usuario.findUniqueOrThrow({ where: { id } })).senhaHash).toBe(u.senhaHash);
  });
  it("JWT antigo, matrícula, XP, progresso, tentativas e resolução permanecem utilizáveis", async () => {
    const token = jwt.sign({ id: "legado-aluno", role: "ALUNO" }, process.env.JWT_SECRET!);
    const header = `Bearer ${token}`;
    const turmas = await request(app).get("/api/matriculas").set("Authorization", header);
    expect(turmas.status).toBe(200); expect(turmas.body[0].id).toBe("33333333-3333-4333-8333-333333333333");
    const r = await request(app).get("/api/resolucoes/11111111-1111-4111-8111-111111111111").set("Authorization", header);
    expect(r.status).toBe(200); expect(r.body).toMatchObject({ estado: "ABERTA", dicasUsadas: 1 });
    const u = await prisma.usuario.findUniqueOrThrow({ where: { id: "legado-aluno" } }); expect(u).toMatchObject({ xp: 250, nivel: 3 });
    expect(await prisma.tentativa.count({ where: { usuarioId: u.id } })).toBe(3);
    expect((await prisma.progresso.findFirstOrThrow({ where: { usuarioId: u.id } })).percentual).toBe(25);
    const profToken = jwt.sign({ id: "legado-prof", role: "PROFESSOR" }, process.env.JWT_SECRET!);
    const alunos = await request(app).get("/api/turmas/33333333-3333-4333-8333-333333333333/alunos").set("Authorization", `Bearer ${profToken}`);
    expect(alunos.status).toBe(200); expect(alunos.body[0]).toMatchObject({ id: u.id, nome: u.nome, email: u.email });
  });
});

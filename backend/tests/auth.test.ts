import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
vi.mock("../src/prisma", () => ({ prisma: { usuario: { findUnique: vi.fn(), create: vi.fn() } } }));
import { app } from "../src/app";
import { prisma } from "../src/prisma";
const m = prisma.usuario as any;
const dados = { nome: " Aluno Teste ", nomeUsuario: " Aluno.Teste ", senha: "senha-teste", role: "ALUNO" };
beforeEach(() => vi.resetAllMocks());
describe("autenticação por usuário sem coleta de e-mail", () => {
  it.each(["ALUNO", "PROFESSOR"])("cadastra %s sem e-mail, normaliza usuário e protege senha", async role => {
    m.findUnique.mockResolvedValue(null);
    m.create.mockImplementation(async ({ data }: any) => ({ id: "u1", ...data }));
    const r = await request(app).post("/api/auth/cadastro").send({ ...dados, role, email: "ignorado@example.test" });
    expect(r.status).toBe(201);
    const data = m.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ nome: "Aluno Teste", nomeUsuario: "aluno.teste", role });
    expect(data).not.toHaveProperty("email"); expect(await bcrypt.compare(dados.senha, data.senhaHash)).toBe(true);
    expect(bcrypt.getRounds(data.senhaHash)).toBe(10);
    expect(r.body.usuario).not.toHaveProperty("senhaHash"); expect(r.body.usuario).not.toHaveProperty("email");
    expect(jwt.verify(r.body.token, process.env.JWT_SECRET!)).toMatchObject({ id: "u1", role });
  });
  it.each(["", "ab", "a b", "a@b.test", "1abc", "legado_23", "a".repeat(31)])("rejeita usuário inválido %j", async nomeUsuario => {
    expect((await request(app).post("/api/auth/cadastro").send({ ...dados, nomeUsuario })).status).toBe(400);
    expect(m.create).not.toHaveBeenCalled();
  });
  it.each([{ nome: "  " }, { senha: "123" }, { senha: "á".repeat(37) }, { role: "ADMIN" }, { nomeUsuario: null }])("valida cadastro %j", async alteracao => {
    expect((await request(app).post("/api/auth/cadastro").send({ ...dados, ...alteracao })).status).toBe(400);
  });
  it("rejeita duplicidade normalizada", async () => {
    m.findUnique.mockResolvedValue({ id: "existente" });
    expect((await request(app).post("/api/auth/cadastro").send(dados)).status).toBe(409);
    expect(m.findUnique).toHaveBeenCalledWith({ where: { nomeUsuario: "aluno.teste" } }); expect(m.create).not.toHaveBeenCalled();
  });
  it("trata a corrida de duplicidade P2002", async () => {
    m.findUnique.mockResolvedValue(null); m.create.mockRejectedValue({ code: "P2002" });
    const r = await request(app).post("/api/auth/cadastro").send(dados);
    expect(r.status).toBe(409); expect(r.body.erro).toContain("esse usuário");
  });
  it.each(["ALUNO", "PROFESSOR"])("login %s normaliza usuário e preserva JWT/XP/nível", async role => {
    m.findUnique.mockResolvedValue({ id: "antigo", nome: "Nome", nomeUsuario: "aluno.teste", role, senhaHash: await bcrypt.hash(dados.senha, 10), xp: 250, nivel: 3 });
    const r = await request(app).post("/api/auth/login").send({ identificador: " Aluno.Teste ", senha: dados.senha });
    expect(r.status).toBe(200); expect(r.body.usuario).toMatchObject({ id: "antigo", xp: 250, nivel: 3, role });
    expect(m.findUnique).toHaveBeenCalledWith({ where: { nomeUsuario: "aluno.teste" } });
  });
  it.each(["email", "identificador"])("mantém login legado pelo campo %s", async campo => {
    m.findUnique.mockResolvedValue({ id: "antigo", nomeUsuario: "legado_1", role: "ALUNO", senhaHash: await bcrypt.hash(dados.senha, 10) });
    expect((await request(app).post("/api/auth/login").send({ [campo]: "Antigo@example.test", senha: dados.senha })).status).toBe(200);
    expect(m.findUnique).toHaveBeenCalledWith({ where: { email: "Antigo@example.test" } });
  });
  it("usuário desconhecido e senha incorreta produzem mesmo erro", async () => {
    m.findUnique.mockResolvedValue(null);
    const a = await request(app).post("/api/auth/login").send({ identificador: "teste", senha: "errada" });
    m.findUnique.mockResolvedValue({ senhaHash: await bcrypt.hash("correta", 10) });
    const b = await request(app).post("/api/auth/login").send({ identificador: "teste", senha: "errada" });
    expect(a.status).toBe(401); expect(b.status).toBe(401); expect(a.body).toEqual(b.body);
  });
  it("preserva login de senha legada acima do limite novo de cadastro", async () => {
    const senha = "x".repeat(80);
    m.findUnique.mockResolvedValue({ id: "antigo", nomeUsuario: "legado_1", role: "ALUNO", senhaHash: await bcrypt.hash(senha, 10) });
    expect((await request(app).post("/api/auth/login").send({ identificador: "legado_1", senha })).status).toBe(200);
  });
  it("falha do banco retorna JSON controlado sem revelar detalhes", async () => {
    m.findUnique.mockRejectedValue(new Error("detalhe-privado"));
    const r = await request(app).post("/api/auth/login").send({ identificador: "teste", senha: "senha" });
    expect(r.status).toBe(500); expect(r.headers["content-type"]).toContain("json");
    expect(JSON.stringify(r.body)).not.toContain("detalhe-privado");
  });
  it.each([{}, { identificador: "", senha: "senha" }, { identificador: "teste", email: "x@example.test", senha: "senha" }, { identificador: "teste", senha: "" }])("rejeita login inválido %j", async body => {
    expect((await request(app).post("/api/auth/login").send(body)).status).toBe(400);
  });
});

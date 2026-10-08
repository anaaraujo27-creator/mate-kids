import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import request from "supertest";
vi.mock("../src/prisma", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return { prisma: new PrismaClient({ datasourceUrl: process.env.MATE_KIDS_TEST_DATABASE_URL ?? "postgresql://teste:teste@127.0.0.1:5432/mate_kids_pr6_test" }) };
});
import { prisma } from "../src/prisma";
import { app } from "../src/app";
import { adicionarFracoes, questoesFracoes } from "../prisma/fracoes";
const executar = process.env.MATE_KIDS_TEST_DATABASE_URL ? describe : describe.skip;
executar("MVP completo com dados reais em PostgreSQL isolado", () => {
  const ids: string[] = [], turmas: string[] = [];
  const senha = "somente-teste-123";
  async function conta(role = "ALUNO") {
    const nomeUsuario = `teste_${randomUUID().replace(/-/g, "").slice(0, 20)}`;
    const cadastro = await request(app).post("/api/auth/cadastro").send({ nome: `Teste ${role}`, nomeUsuario, senha, role });
    expect(cadastro.status).toBe(201); ids.push(cadastro.body.usuario.id);
    const login = await request(app).post("/api/auth/login").send({ identificador: nomeUsuario, senha });
    expect(login.status).toBe(200); expect(login.body.usuario.role).toBe(role);
    return { id: cadastro.body.usuario.id, nomeUsuario, token: login.body.token };
  }
  const autorizar = (req: any, conta: any) => req.set("Authorization", `Bearer ${conta.token}`);
  const lista = async (a: any) => (await autorizar(request(app).get("/api/questoes?conteudo=Frações"), a)).body;
  async function responder(a: any, q: any, ajuda = 0) {
    const abertura = await autorizar(request(app).post(`/api/questoes/${q.id}/resolucoes`), a);
    expect(abertura.status).toBe(200);
    for (let i = 0; i < ajuda; i++) {
      const erro = await autorizar(request(app).post(`/api/resolucoes/${abertura.body.id}/responder`), a).send({ resposta: "0", requisicaoId: randomUUID() });
      expect(erro.status).toBe(200); expect(erro.body.dica.ordem).toBe(i + 1);
      expect(erro.body).not.toHaveProperty("respostaCorreta");
    }
    const correta = await prisma.questao.findUniqueOrThrow({ where: { id: q.id } });
    const final = await autorizar(request(app).post(`/api/resolucoes/${abertura.body.id}/responder`), a).send({ resposta: correta.respostaCorreta, requisicaoId: randomUUID() });
    expect(final.status).toBe(200); expect(final.body.estado).toBe("ACERTO");
    return { final, resolucaoId: abertura.body.id };
  }
  beforeAll(async () => { await adicionarFracoes(prisma); });
  afterAll(async () => {
    await prisma.matricula.deleteMany({ where: { alunoId: { in: ids } } });
    await prisma.turma.deleteMany({ where: { id: { in: turmas } } });
    await prisma.tentativa.deleteMany({ where: { usuarioId: { in: ids } } });
    await prisma.resolucao.deleteMany({ where: { usuarioId: { in: ids } } });
    await prisma.usuario.deleteMany({ where: { id: { in: ids } } });
    await prisma.$disconnect();
  });
  it("seed é aditivo e idempotente, com dez questões nos três níveis", async () => {
    const antes = await prisma.questao.count(); await adicionarFracoes(prisma);
    expect(await prisma.questao.count()).toBe(antes);
    expect(questoesFracoes.filter(q => q.dificuldade === "FACIL")).toHaveLength(5);
    expect(questoesFracoes.filter(q => q.dificuldade === "MEDIO")).toHaveLength(3);
    expect(questoesFracoes.filter(q => q.dificuldade === "DIFICIL")).toHaveLength(2);
    expect(questoesFracoes.every(q => q.dicas.length === 3 && !q.dicas.some(d => d.includes(q.resposta)))).toBe(true);
  });
  it("cadastro/login de ambos os perfis, senha protegida e erros JSON", async () => {
    for (const role of ["ALUNO", "PROFESSOR"]) {
      const a = await conta(role);
      const registro = await prisma.usuario.findUniqueOrThrow({ where: { id: a.id } });
      expect(registro.senhaHash).not.toBe(senha);
      const repetido = await request(app).post("/api/auth/cadastro").send({ nome: "Teste", nomeUsuario: a.nomeUsuario, senha, role });
      expect(repetido.status).toBe(409);
      const errado = await request(app).post("/api/auth/login").send({ identificador: a.nomeUsuario, senha: "errada" });
      expect(errado.status).toBe(401); expect(errado.headers["content-type"]).toContain("json");
    }
    expect((await request(app).post("/api/auth/cadastro").send({})).status).toBe(400);
    const jsonInvalido = await request(app).post("/api/auth/cadastro").set("Content-Type", "application/json").send("{");
    expect(jsonInvalido.status).toBe(400); expect(jsonInvalido.headers["content-type"]).toContain("json");
  });
  it("dois alunos da mesma turma recebem caminhos reais diferentes em Frações", async () => {
    const prof = await conta("PROFESSOR"), a = await conta(), b = await conta();
    const turma = await autorizar(request(app).post("/api/turmas"), prof).send({ nome: "Turma de teste Frações" });
    expect(turma.status).toBe(201); turmas.push(turma.body.id);
    for (const aluno of [a, b]) expect((await autorizar(request(app).post("/api/matriculas"), aluno).send({ turmaId: turma.body.id })).status).toBe(201);
    for (let i = 0; i < 3; i++) {
      const q = (await lista(a))[0]; expect(q.dificuldade).toBe("FACIL");
      const { final, resolucaoId } = await responder(a, q, 3);
      expect(final.body.xpGanho).toBe(5);
      expect(await prisma.tentativa.count({ where: { resolucaoId } })).toBe(4);
    }
    expect((await lista(a))[0].dificuldade).toBe("FACIL");
    for (let i = 0; i < 5; i++) {
      const q = (await lista(b))[0]; expect(q.dificuldade).toBe(i < 3 ? "FACIL" : "MEDIO");
      await responder(b, q);
    }
    expect((await lista(b))[0].dificuldade).toBe("DIFICIL");
    expect((await lista(a))[0].dificuldade).toBe("FACIL");
    const progresso = await autorizar(request(app).get("/api/progresso"), b);
    expect(progresso.body.usuario.xp).toBe(70);
    expect(progresso.body.conteudos.find((c: any) => c.nome === "Frações").percentual).toBe(50);
    await responder(b, (await lista(b))[0]);
    const evoluido = await autorizar(request(app).get("/api/progresso"), b);
    expect(evoluido.body.usuario).toMatchObject({ xp: 100, nivel: 2 });
    const alunos = await autorizar(request(app).get(`/api/turmas/${turma.body.id}/alunos`), prof);
    expect(alunos.body.map((u: any) => u.id).sort()).toEqual([a.id, b.id].sort());
    const outro = await conta("PROFESSOR");
    expect((await autorizar(request(app).get(`/api/turmas/${turma.body.id}/alunos`), outro)).status).toBe(404);
    expect((await autorizar(request(app).get(`/api/turmas/${turma.body.id}/alunos`), a)).status).toBe(403);
    const repetida = await autorizar(request(app).post("/api/matriculas"), a).send({ turmaId: turma.body.id });
    expect(repetida.status).toBe(409);
    expect((await autorizar(request(app).get("/api/matriculas"), a)).body[0].id).toBe(turma.body.id);
  }, 20000);
  it("acerto legado real impede novo crédito de XP", async () => {
    const aluno = await conta(), q = (await lista(aluno))[0];
    await prisma.tentativa.create({ data: { usuarioId: aluno.id, questaoId: q.id, acertou: true, dicasUsadas: 0 } });
    expect((await responder(aluno, q)).final.body.xpGanho).toBe(0);
    expect((await prisma.usuario.findUniqueOrThrow({ where: { id: aluno.id } })).xp).toBe(0);
  });
});

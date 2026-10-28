import { afterEach, describe, expect, it } from "vitest";
import express from "express";
import request from "supertest";
import { criarLimitesAuth, saltosProxy } from "../src/middlewares/limiteAuth";
const encerrar: (() => void)[] = [];
function servidor(proxy = 0, janelaMs = 60000) {
  const app = express(); app.set("trust proxy", proxy); app.use(express.json());
  const limites = criarLimitesAuth({ janelaMs, loginIP: 3, loginIdentificador: 2, cadastroIP: 2 }); encerrar.push(limites.encerrar);
  let bcryptChamado = 0;
  app.post("/login", ...limites.login, (req, res) => { bcryptChamado++; res.status(req.body.correta ? 200 : 401).json({ ok: Boolean(req.body.correta) }); });
  app.post("/cadastro", limites.cadastro, (_req, res) => { bcryptChamado++; res.status(201).json({ ok: true }); });
  app.get("/questoes", (_req, res) => res.json([]));
  return { app, chamadas: () => bcryptChamado };
}
afterEach(() => encerrar.splice(0).forEach(f => f()));
describe("proteção contra excesso de autenticação", () => {
  it("bloqueia identificador normalizado antes de novo cálculo de senha, com JSON/Retry-After", async () => {
    const { app, chamadas } = servidor();
    for (const identificador of ["aluno", " ALUNO "]) expect((await request(app).post("/login").send({ identificador })).status).toBe(401);
    const r = await request(app).post("/login").send({ identificador: "Aluno", senha: "nao-registrar" });
    expect(r.status).toBe(429); expect(r.body.erro).toContain("Muitas tentativas"); expect(r.headers["retry-after"]).toBeDefined();
    expect(JSON.stringify(r.body)).not.toContain("nao-registrar"); expect(chamadas()).toBe(2);
  });
  it("trocar identificador não contorna o limite por IP", async () => {
    const { app } = servidor();
    for (const identificador of ["a", "b", "c"]) expect((await request(app).post("/login").send({ identificador })).status).toBe(401);
    expect((await request(app).post("/login").send({ identificador: "d" })).status).toBe(429);
  });
  it("contabiliza cadastro bem-sucedido e bloqueia antes de criar nova conta", async () => {
    const { app, chamadas } = servidor();
    for (let i = 0; i < 2; i++) expect((await request(app).post("/cadastro").send({ role: i ? "PROFESSOR" : "ALUNO" })).status).toBe(201);
    expect((await request(app).post("/cadastro").send({})).status).toBe(429); expect(chamadas()).toBe(2);
  });
  it("login correto não consome o orçamento de falhas", async () => {
    const { app } = servidor();
    for (let i = 0; i < 5; i++) expect((await request(app).post("/login").send({ identificador: "aluno", correta: true })).status).toBe(200);
  });
  it("limites de login/cadastro não bloqueiam questões", async () => {
    const { app } = servidor();
    for (let i = 0; i < 3; i++) await request(app).post("/cadastro").send({});
    expect((await request(app).get("/questoes")).status).toBe(200);
    expect((await request(app).post("/login").send({ identificador: "aluno", correta: true })).status).toBe(200);
  });
  it("orçamento volta após expiração da janela", async () => {
    const { app } = servidor(0, 80);
    for (let i = 0; i < 3; i++) await request(app).post("/cadastro").send({});
    await new Promise(r => setTimeout(r, 100));
    expect((await request(app).post("/cadastro").send({})).status).toBe(201);
  });
  it("identificadores legados pelo campo email também são limitados", async () => {
    const { app } = servidor();
    for (let i = 0; i < 2; i++) await request(app).post("/login").send({ email: "legado@example.test" });
    expect((await request(app).post("/login").send({ identificador: "legado@example.test" })).status).toBe(429);
  });
  it("ignora prefixos falsificados e usa último cliente atrás de uma borda confirmada", async () => {
    const { app } = servidor(1);
    for (let i = 0; i < 3; i++) {
      const r = await request(app).post("/cadastro").set("X-Forwarded-For", `203.0.113.${i}, 198.51.100.20`).send({});
      expect(r.status).toBe(i < 2 ? 201 : 429);
    }
    expect((await request(app).post("/cadastro").set("X-Forwarded-For", "198.51.100.21").send({})).status).toBe(201);
  });
  it("IPv6 da mesma sub-rede não permite rotação para evitar limite", async () => {
    const { app } = servidor(1);
    for (let i = 1; i < 4; i++) expect((await request(app).post("/cadastro").set("X-Forwarded-For", `2001:db8:abcd:12::${i}`).send({})).status).toBe(i < 3 ? 201 : 429);
  });
  it("confiança de proxy é restrita e padrão permanece direto", () => {
    expect(saltosProxy({})).toBe(0); expect(saltosProxy({ TRUST_PROXY_HOPS: "1" })).toBe(1);
    for (const valor of ["true", "2", "-1", "loopback"]) expect(() => saltosProxy({ TRUST_PROXY_HOPS: valor })).toThrow();
  });
});

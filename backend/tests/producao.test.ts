import { describe, expect, it } from "vitest";
import { origemPublica, portaServidor, validarProducao } from "../src/config/producao";
const env = { PUBLIC_ORIGIN: "https://mate-kids.example.test", JWT_SECRET: "segredo-aleatorio-de-teste-com-mais-de-32-caracteres", DATABASE_URL: "postgresql://teste:senha@example.test/demo?sslmode=require" };
describe("configuração segura de produção", () => {
  it("valida somente configuração, sem conectar ou migrar banco", () => expect(validarProducao(env)).toEqual({ origem: env.PUBLIC_ORIGIN }));
  it("aceita origem HTTPS fornecida automaticamente pelo Render", () => expect(origemPublica({ RENDER_EXTERNAL_URL: env.PUBLIC_ORIGIN })).toBe(env.PUBLIC_ORIGIN));
  it("PUBLIC_ORIGIN explícita prevalece sobre URL padrão", () => expect(origemPublica({ PUBLIC_ORIGIN: env.PUBLIC_ORIGIN, RENDER_EXTERNAL_URL: "https://outro.example.test" })).toBe(env.PUBLIC_ORIGIN));
  it.each([undefined, "invalida", "http://example.test", "https://usuario:senha@example.test", "https://example.test/aluno", "https://example.test/?token=teste", "https://example.test/#x"])("rejeita origem inválida %j", origem => expect(() => origemPublica({ PUBLIC_ORIGIN: origem })).toThrow());
  it.each([undefined, "curto", "troque_por_um_segredo_forte_aqui_12345"])("rejeita JWT_SECRET inseguro %j", segredo => expect(() => validarProducao({ ...env, JWT_SECRET: segredo })).toThrow("JWT_SECRET"));
  it.each([undefined, "invalida", "https://teste:senha@example.test/demo", "postgresql://example.test/demo", "postgresql://teste:senha@example.test/demo", "postgresql://teste:senha@example.test/demo?sslmode=disable"])("rejeita banco inválido ou sem TLS %j", banco => {
    try { validarProducao({ ...env, DATABASE_URL: banco }); throw new Error("Não rejeitou"); }
    catch (erro) { expect((erro as Error).message).not.toContain("teste:senha@"); expect((erro as Error).message).toMatch(/DATABASE_URL|TLS/); }
  });
  it("permite smoke test local sem TLS, sem relaxar banco externo", () => expect(validarProducao({ ...env, PUBLIC_ORIGIN: "http://127.0.0.1:5173", DATABASE_URL: "postgresql://teste:senha@127.0.0.1:5432/mate_kids_pr6_test" }).origem).toContain("127.0.0.1"));
  it.each(["0", "65536", "3333x", "-1", "1.5"])("rejeita porta inválida %j", porta => expect(() => portaServidor(porta)).toThrow("PORT"));
  it("converte PORT em número para evitar socket de nome numérico", () => expect(portaServidor("10000")).toBe(10000));
});

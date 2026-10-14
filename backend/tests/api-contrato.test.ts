import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";
function cliente(status: number, texto: string) {
  const fonte = readFileSync(resolve(__dirname, "../../frontend/src/services/api.ts"), "utf8");
  const codigo = ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText;
  const exports: any = {}, fetch = vi.fn().mockResolvedValue({ status, ok: status >= 200 && status < 300, text: async () => texto });
  new Function("exports", "fetch", "localStorage", codigo)(exports, fetch, { getItem: () => null });
  return { ...exports, fetch };
}
describe("contrato da API no frontend", () => {
  it.each([200, 404, 502])("HTML HTTP %s mostra mensagem controlada, sem SyntaxError", async status => {
    const c = cliente(status, '<!DOCTYPE html><html>detalhe privado</html>');
    const erro = await c.api.cadastrar({}).catch((e: any) => e);
    expect(erro).toBeInstanceOf(c.ErroApi); expect(erro.status).toBe(status);
    expect(erro.message).toContain("resposta inesperada"); expect(erro.message).not.toContain("detalhe privado");
  });
  it.each(["", "{", "null", '"texto"'])("resposta inválida %j é controlada", async texto => {
    const c = cliente(500, texto); await expect(c.api.login("a", "b")).rejects.toThrow("resposta inesperada");
  });
  it("erro JSON do backend mantém a mensagem e o HTTP 409", async () => {
    const c = cliente(409, JSON.stringify({ erro: "E-mail já cadastrado." }));
    await expect(c.api.cadastrar({})).rejects.toMatchObject({ status: 409, message: "E-mail já cadastrado." });
  });
  it("falha de rede tem mensagem clara", async () => {
    const c = cliente(200, "{}"); c.fetch.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(c.api.login("a", "b")).rejects.toMatchObject({ status: 0, message: expect.stringContaining("conectar") });
  });
  it("cadastro JSON e filtro Frações usam a API na mesma origem", async () => {
    const c = cliente(201, JSON.stringify({ usuario: { id: "u1" }, token: "token" }));
    expect((await c.api.cadastrar({ nome: "Aluno" })).usuario.id).toBe("u1");
    expect(c.fetch.mock.calls[0][0]).toBe("/api/auth/cadastro");
    await c.api.listarQuestoes("Frações");
    expect(c.fetch.mock.calls[1][0]).toBe("/api/questoes?conteudo=Fra%C3%A7%C3%B5es");
  });
});

describe("contrato de autenticação sem e-mail obrigatório", () => {
  it("envia usuário no cadastro e identificador no login, sem dicas ou e-mail", async () => {
    const c = cliente(200, "{}");
    await c.api.cadastrar({ nome: "Nome", nomeUsuario: "aluno", senha: "senha", role: "ALUNO" });
    expect(JSON.parse(c.fetch.mock.calls[0][1].body)).toEqual({ nome: "Nome", nomeUsuario: "aluno", senha: "senha", role: "ALUNO" });
    await c.api.login("aluno", "senha");
    expect(JSON.parse(c.fetch.mock.calls[1][1].body)).toEqual({ identificador: "aluno", senha: "senha" });
  });
});

describe("limite de autenticação no frontend", () => {
  it("HTTP 429 mantém mensagem clara sem quebrar o parsing", async () => {
    const c = cliente(429, JSON.stringify({ erro: "Muitas tentativas. Aguarde alguns minutos e tente novamente." }));
    await expect(c.api.login("aluno", "senha")).rejects.toMatchObject({ status: 429, message: expect.stringContaining("Muitas tentativas") });
    await expect(c.api.cadastrar({})).rejects.toMatchObject({ status: 429, message: expect.stringContaining("Aguarde") });
  });
});

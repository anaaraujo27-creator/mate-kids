import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";

// Executa o componente real com hooks/JSX em memória, sem dependências novas.
function montar() {
  const estados: any[] = [], refs: any[] = [], efeitos: (() => void)[] = [];
  let indice = 0, indiceRef = 0;
  class ErroApi extends Error { constructor(public status: number) { super("Conflito"); } }
  const aberta = { id: "r1", estado: "ABERTA", dicas: [{ texto: "Dica 1" }] };
  const api = { iniciarResolucao: vi.fn().mockResolvedValue(aberta), responderResolucao: vi.fn().mockRejectedValue(new ErroApi(409)), recuperarResolucao: vi.fn() };
  const atualizarUsuario = vi.fn();
  const hooks = {
    useState: (valor: any) => {
      const i = indice++; if (!(i in estados)) estados[i] = valor;
      return [estados[i], (novo: any) => { estados[i] = typeof novo === "function" ? novo(estados[i]) : novo; }];
    },
    useRef: (valor: any) => { const i = indiceRef++; return refs[i] ??= { current: valor }; },
    useEffect: (efeito: () => void) => { if (!efeitos.length) efeitos.push(efeito); },
  };
  const jsx = (type: any, props: any) => ({ type, props });
  const fonte = readFileSync(resolve(__dirname, "../../frontend/src/QuestaoInterativa.tsx"), "utf8");
  const compilado = ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const exports: any = {};
  new Function("require", "exports", compilado)((nome: string) => {
    if (nome === "react") return hooks;
    if (nome === "react/jsx-runtime") return { jsx, jsxs: jsx };
    if (nome === "./services/api") return { api, ErroApi };
    if (nome === "./contexts/AuthContext") return { useAuth: () => ({ atualizarUsuario }) };
    throw new Error(nome);
  }, exports);
  function render() { indice = 0; indiceRef = 0; return exports.QuestaoInterativa({ questaoId: "q1", enunciado: "Questão", onProximaQuestao: vi.fn() }); }
  function elementos(no: any, tipo: string): any[] {
    if (Array.isArray(no)) return no.flatMap(n => elementos(n, tipo));
    if (!no || typeof no !== "object") return [];
    return [...(no.type === tipo ? [no] : []), ...elementos(no.props?.children, tipo)];
  }
  const flush = async () => { await new Promise<void>(r => setImmediate(r)); };
  return { api, aberta, atualizarUsuario, render, elementos, flush, efeitos };
}

describe("QuestaoInterativa: recuperação de conflito", () => {
  it("api.ts preserva status e mensagem reais do HTTP 409", async () => {
    const fonte = readFileSync(resolve(__dirname, "../../frontend/src/services/api.ts"), "utf8");
    const compilado = ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText;
    const exports: any = {}, fetch = vi.fn().mockResolvedValue({ ok: false, status: 409, text: async () => JSON.stringify({ erro: "Resolução encerrada." }) });
    new Function("exports", "fetch", "localStorage", compilado)(exports, fetch, { getItem: () => "token-teste" });
    const erro = await exports.api.responderResolucao("r1", "7", "req1").catch((e: any) => e);
    expect(erro).toBeInstanceOf(exports.ErroApi); expect(erro.status).toBe(409);
    expect(erro.message).toBe("Resolução encerrada."); expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ resposta: "7", requisicaoId: "req1" });
  });
  it("falha de rede preserva a chave para uma repetição idempotente", async () => {
    const h = montar(); h.render(); h.efeitos[0](); await h.flush();
    h.api.responderResolucao.mockRejectedValueOnce(new Error("Falha de rede")).mockResolvedValueOnce({ acertou: true, xpGanho: 10 });
    h.elementos(h.render(), "input")[0].props.onChange({ target: { value: "7" } });
    await h.elementos(h.render(), "button")[0].props.onClick();
    expect(h.elementos(h.render(), "input")[0].props.disabled).toBe(true);
    await h.elementos(h.render(), "button")[0].props.onClick();
    expect(h.api.responderResolucao.mock.calls[1]).toEqual(h.api.responderResolucao.mock.calls[0]);
    expect(h.api.recuperarResolucao).not.toHaveBeenCalled();
  });
  it.each(["ACERTO", "SEM_ACERTO", "ABERTA"])("409 recupera %s sem repetir resposta/XP", async estado => {
    const h = montar(); h.render(); h.efeitos[0](); await h.flush();
    h.api.recuperarResolucao.mockResolvedValue({ ...h.aberta, estado, dicas: [{ texto: "Dica 1" }, { texto: "Dica 2" }], xpGanho: estado === "ACERTO" ? 6 : null, explicacaoFinal: estado === "SEM_ACERTO" ? "Explicação final" : null });
    h.elementos(h.render(), "input")[0].props.onChange({ target: { value: "7" } });
    await h.elementos(h.render(), "button")[0].props.onClick();
    const tela = h.render(), texto = JSON.stringify(tela);
    expect(h.api.responderResolucao).toHaveBeenCalledTimes(1);
    expect(h.api.recuperarResolucao).toHaveBeenCalledWith("r1");
    expect(h.api.iniciarResolucao).toHaveBeenCalledTimes(1);
    expect(h.atualizarUsuario).not.toHaveBeenCalled(); expect(texto).toContain("Dica 2");
    if (estado === "ABERTA") {
      const input = h.elementos(tela, "input")[0]; expect(input.props.disabled).toBe(false); expect(input.props.value).toBe("");
    } else {
      expect(h.elementos(tela, "input")).toHaveLength(0);
      expect(texto).toContain(estado === "ACERTO" ? "Resposta correta" : "Explicação final");
    }
  });
  it("falha na consulta após 409 mostra erro e libera o campo", async () => {
    const h = montar(); h.render(); h.efeitos[0](); await h.flush();
    h.api.recuperarResolucao.mockRejectedValue(new Error("Rede indisponível"));
    h.elementos(h.render(), "input")[0].props.onChange({ target: { value: "7" } });
    await h.elementos(h.render(), "button")[0].props.onClick();
    const tela = h.render(); expect(JSON.stringify(tela)).toContain("Rede indisponível");
    expect(h.elementos(tela, "input")[0].props.disabled).toBe(false); expect(h.api.responderResolucao).toHaveBeenCalledTimes(1);
  });
  it("botão e Enter simultâneos enviam apenas uma vez", async () => {
    const h = montar(); h.render(); h.efeitos[0](); await h.flush(); h.api.recuperarResolucao.mockResolvedValue(h.aberta);
    h.elementos(h.render(), "input")[0].props.onChange({ target: { value: "7" } });
    const tela = h.render(), envio = h.elementos(tela, "button")[0].props.onClick();
    h.elementos(tela, "input")[0].props.onKeyDown({ key: "Enter" });
    await envio; expect(h.api.responderResolucao).toHaveBeenCalledTimes(1);
  });
});

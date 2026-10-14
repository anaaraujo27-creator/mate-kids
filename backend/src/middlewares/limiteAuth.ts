import { createHash } from "node:crypto";
import { Request } from "express";
import { rateLimit, MemoryStore } from "express-rate-limit";

// Uma instância no MVP. Reinício limpa contadores; múltiplas instâncias exigem store compartilhado.
export function criarLimitesAuth(opcoes: { janelaMs?: number; loginIP?: number; loginIdentificador?: number; cadastroIP?: number } = {}) {
  const stores: MemoryStore[] = [];
  function criar(limite: number, extras = {}) {
    const store = new MemoryStore(); stores.push(store);
    return rateLimit({ windowMs: opcoes.janelaMs ?? 15 * 60 * 1000, limit: limite, store,
      standardHeaders: "draft-8", legacyHeaders: false,
      message: { erro: "Muitas tentativas. Aguarde alguns minutos e tente novamente." },
      ...extras,
    });
  }
  const loginIP = criar(opcoes.loginIP ?? 20, { skipSuccessfulRequests: true });
  const loginIdentificador = criar(opcoes.loginIdentificador ?? 10, {
    skipSuccessfulRequests: true,
    keyGenerator: (req: Request) => {
      const valor = req.body?.identificador ?? req.body?.email;
      const texto = typeof valor === "string" ? valor.trim() : "entrada-invalida";
      // Identificadores normalizados; e-mail legado preserva capitalização do contrato.
      return createHash("sha256").update(texto.includes("@") ? texto : texto.toLowerCase()).digest("hex");
    },
  });
  const cadastroIP = criar(opcoes.cadastroIP ?? 10);
  return { login: [loginIP, loginIdentificador], cadastro: cadastroIP, encerrar: () => stores.forEach(store => store.shutdown()) };
}

export function saltosProxy(env: NodeJS.ProcessEnv = process.env) {
  const valor = env.TRUST_PROXY_HOPS ?? "0";
  if (valor !== "0" && valor !== "1") throw new Error("TRUST_PROXY_HOPS deve ser 0 ou 1; nunca confiar em qualquer proxy.");
  return Number(valor);
}

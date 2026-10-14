// Somente backend. Nunca incluir estas variáveis no bundle Vite.
export function origemPublica(env: NodeJS.ProcessEnv = process.env) {
  const valor = env.PUBLIC_ORIGIN || env.RENDER_EXTERNAL_URL;
  if (!valor) throw new Error("Configure PUBLIC_ORIGIN ou RENDER_EXTERNAL_URL.");
  let url: URL;
  try { url = new URL(valor); } catch { throw new Error("Origem pública inválida."); }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if ((url.protocol !== "https:" && !(local && url.protocol === "http:")) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Origem pública deve ser uma origem HTTPS, sem caminho ou credenciais.");
  }
  return url.origin;
}

export function validarProducao(env: NodeJS.ProcessEnv = process.env) {
  const origem = origemPublica(env);
  const segredo = env.JWT_SECRET;
  if (!segredo || segredo.length < 32 || /troque|exemplo|example/i.test(segredo)) {
    throw new Error("Configure JWT_SECRET com um segredo aleatório de pelo menos 32 caracteres.");
  }
  let banco: URL;
  try { banco = new URL(env.DATABASE_URL || ""); } catch { throw new Error("Configure DATABASE_URL PostgreSQL no backend."); }
  if (!["postgres:", "postgresql:"].includes(banco.protocol) || !banco.username || !banco.password || banco.pathname === "/") {
    throw new Error("DATABASE_URL PostgreSQL incompleta.");
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(banco.hostname);
  if (!local && !["require", "verify-ca", "verify-full"].includes(banco.searchParams.get("sslmode") || "")) {
    throw new Error("A conexão PostgreSQL externa deve exigir TLS (sslmode=require ou verificação mais forte).");
  }
  return { origem };
}

export function portaServidor(valor = process.env.PORT || "3333") {
  if (!/^\d+$/.test(valor) || Number(valor) < 1 || Number(valor) > 65535) throw new Error("PORT inválida.");
  return Number(valor);
}

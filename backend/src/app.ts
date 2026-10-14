import express, { ErrorRequestHandler } from "express";
import cors from "cors";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
import { origemPublica } from "./config/producao";
import { criarLimitesAuth, saltosProxy } from "./middlewares/limiteAuth";

import authRoutes from "./routes/authRoutes";
import questaoRoutes from "./routes/questaoRoutes";
import progressoRoutes from "./routes/progressoRoutes";

import turmaRoutes from "./routes/turmaRoutes";

import matriculaRoutes from "./routes/matriculaRoutes";

import resolucaoRoutes from "./routes/resolucaoRoutes";

export const app = express();

const producao = process.env.NODE_ENV === "production";
const origem = producao ? origemPublica() : undefined;
app.disable("x-powered-by");
app.use((req, res, next) => {
  if (producao) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
    if (req.headers.origin && req.headers.origin !== origem) {
      return res.status(403).json({ erro: "Origem não permitida." });
    }
  }
  next();
});
app.use(cors({ origin: producao ? origem : true }));
app.use(express.json());

app.use("/api", (_req, res, next) => { res.setHeader("Cache-Control", "no-store"); next(); });
if (process.env.NODE_ENV !== "test") {
  app.set("trust proxy", saltosProxy());
  const limites = criarLimitesAuth();
  app.use("/api/auth/login", ...limites.login);
  app.use("/api/auth/cadastro", limites.cadastro);
}
app.use("/api/auth", authRoutes);
app.use("/api/questoes", questaoRoutes);
app.use("/api/progresso", progressoRoutes);
app.use("/api/turmas", turmaRoutes);
app.use("/api/matriculas", matriculaRoutes);
app.use("/api/resolucoes", resolucaoRoutes);

app.get("/api/saude", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api", (_req, res) => {
  res.status(404).json({ erro: "Recurso não encontrado." });
});

// Somente arquivos públicos compilados; não expõe backend, .env ou código-fonte.
if (producao) {
  const publico = resolve(__dirname, "../../../frontend/dist");
  if (!existsSync(resolve(publico, "index.html"))) throw new Error("Frontend compilado ausente. Execute o build de produção completo.");
  app.use(express.static(publico, { dotfiles: "deny", index: false }));
  // API já respondeu acima: rota desconhecida /api nunca recebe HTML da SPA.
  app.get("/{*caminho}", (_req, res) => res.sendFile(resolve(publico, "index.html")));
}

const tratarErro: ErrorRequestHandler = (erro, _req, res, _next) => {
  const entradaInvalida = erro?.type === "entity.parse.failed";
  if (!entradaInvalida) console.error("Falha ao processar requisição da API.");
  res.status(entradaInvalida ? 400 : 500).json({
    erro: entradaInvalida ? "Dados inválidos na requisição." : "Não foi possível concluir a solicitação. Tente novamente.",
  });
};
app.use(tratarErro);

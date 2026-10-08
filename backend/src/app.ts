import express, { ErrorRequestHandler } from "express";
import cors from "cors";

import authRoutes from "./routes/authRoutes";
import questaoRoutes from "./routes/questaoRoutes";
import progressoRoutes from "./routes/progressoRoutes";

import turmaRoutes from "./routes/turmaRoutes";

import matriculaRoutes from "./routes/matriculaRoutes";

import resolucaoRoutes from "./routes/resolucaoRoutes";

export const app = express();

app.use(cors());
app.use(express.json());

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

const tratarErro: ErrorRequestHandler = (erro, _req, res, _next) => {
  const entradaInvalida = erro?.type === "entity.parse.failed";
  if (!entradaInvalida) console.error("Falha ao processar requisição da API.");
  res.status(entradaInvalida ? 400 : 500).json({
    erro: entradaInvalida ? "Dados inválidos na requisição." : "Não foi possível concluir a solicitação. Tente novamente.",
  });
};
app.use(tratarErro);

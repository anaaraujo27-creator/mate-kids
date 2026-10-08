import express from "express";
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

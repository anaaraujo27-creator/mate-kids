// ==========================================================
// CONFIGURAÇÃO DO EXPRESS
// ==========================================================
// Este arquivo monta o app (middlewares + rotas) mas NÃO chama
// app.listen(). Isso é separado de propósito: os testes automatizados
// (pasta tests/) importam esse "app" e simulam requisições HTTP nele
// diretamente, sem precisar abrir uma porta de rede de verdade.
// Quem realmente sobe o servidor é o server.ts.
// ==========================================================

import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes";
import questaoRoutes from "./routes/questaoRoutes";

export const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/questoes", questaoRoutes);

app.get("/api/saude", (_req, res) => {
  res.json({ status: "ok" });
});

import express from "express";
import cors from "cors";

import authRoutes from "./routes/authRoutes";
import questaoRoutes from "./routes/questaoRoutes";
import progressoRoutes from "./routes/progressoRoutes";

export const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/questoes", questaoRoutes);
app.use("/api/progresso", progressoRoutes);

app.get("/api/saude", (_req, res) => {
  res.json({ status: "ok" });
});
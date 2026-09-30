import express from "express";
import cors from "cors";
import authRoutes from "./authRoutes";
import questaoRoutes from "./questaoRoutes";

export const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/questoes", questaoRoutes);

app.get("/api/saude", (_req, res) => {
  res.json({ status: "ok" });
});

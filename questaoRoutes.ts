import { Router } from "express";
import {
  buscarQuestao,
  responderQuestao,
  listarQuestoes,
} from "../controllers/questaoController";
import { autenticar } from "../middlewares/auth";

const router = Router();

// Todas as rotas abaixo passam primeiro pelo middleware "autenticar".
// A rota de listagem ("/") precisa vir ANTES de "/:id", senão o Express
// tentaria interpretar qualquer coisa como um id.
router.get("/", autenticar, listarQuestoes);
router.get("/:id", autenticar, buscarQuestao);
router.post("/:id/responder", autenticar, responderQuestao);

export default router;

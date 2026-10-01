import { Router } from "express";
import {
  buscarQuestao,
  responderQuestao,
  listarQuestoes,
} from "./questaoController";
import { autenticar } from "./auth";

const router = Router();

router.get("/", autenticar, listarQuestoes);
router.get("/:id", autenticar, buscarQuestao);
router.post("/:id/responder", autenticar, responderQuestao);

export default router;

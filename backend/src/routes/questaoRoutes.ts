import { Router } from "express";
import {
  buscarQuestao,
  responderQuestao,
  listarQuestoes,
} from "../controllers/questaoController";
import { autenticar, somenteAluno } from "../middlewares/auth";

const router = Router();

router.get("/", autenticar, somenteAluno, listarQuestoes);
router.get("/:id", autenticar, somenteAluno, buscarQuestao);
router.post("/:id/responder", autenticar, somenteAluno, responderQuestao);

export default router;


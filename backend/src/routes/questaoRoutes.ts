import { Router } from "express";
import {
  buscarQuestao,
  listarQuestoes,
} from "../controllers/questaoController";
import { autenticar, somenteAluno } from "../middlewares/auth";

import { iniciar, responderCompatibilidade } from "../controllers/resolucaoController";

const router = Router();

router.get("/", autenticar, somenteAluno, listarQuestoes);
router.get("/:id", autenticar, somenteAluno, buscarQuestao);
router.post("/:id/responder", autenticar, somenteAluno, responderCompatibilidade);

router.post("/:id/resolucoes", autenticar, somenteAluno, iniciar);

export default router;


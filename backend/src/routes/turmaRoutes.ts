import { Router } from "express";
import { criarTurma, listarTurmas, buscarTurma } from "../controllers/turmaController";
import { autenticar, somenteProfessor } from "../middlewares/auth";

import { listarAlunos } from "../controllers/matriculaController";

const router = Router();
router.use(autenticar, somenteProfessor);
router.post("/", criarTurma);
router.get("/", listarTurmas);
router.get("/:id", buscarTurma);
router.get("/:id/alunos", listarAlunos);
export default router;

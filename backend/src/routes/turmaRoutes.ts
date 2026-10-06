import { Router } from "express";
import { criarTurma, listarTurmas, buscarTurma } from "../controllers/turmaController";
import { autenticar, somenteProfessor } from "../middlewares/auth";

const router = Router();
router.use(autenticar, somenteProfessor);
router.post("/", criarTurma);
router.get("/", listarTurmas);
router.get("/:id", buscarTurma);
export default router;

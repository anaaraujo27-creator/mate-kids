import { Router } from "express";
import { buscarProgresso } from "../controllers/progressoController";
import { autenticar, somenteAluno } from "../middlewares/auth";

const router = Router();

// O aluno só pode consultar o próprio progresso.
router.get("/", autenticar, somenteAluno, buscarProgresso);

export default router;

import { Router } from "express";
import { autenticar, somenteAluno } from "../middlewares/auth";
import { matricular, minhasMatriculas } from "../controllers/matriculaController";

const router = Router();
router.use(autenticar, somenteAluno);
router.post("/", matricular);
router.get("/", minhasMatriculas);
export default router;

import { Router } from "express";
import { autenticar, somenteAluno } from "../middlewares/auth";
import { recuperar, responder } from "../controllers/resolucaoController";
const router = Router();
router.use(autenticar, somenteAluno);
router.get("/:id", recuperar);
router.post("/:id/responder", responder);
export default router;

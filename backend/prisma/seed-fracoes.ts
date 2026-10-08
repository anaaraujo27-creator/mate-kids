import { prisma } from "../src/prisma";
import { adicionarFracoes } from "./fracoes";
adicionarFracoes(prisma)
  .then(() => console.log("Frações: 10 questões e dicas verificadas, sem sobrescrever dados existentes."))
  .catch(() => { console.error("Não foi possível adicionar Frações."); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());

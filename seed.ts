// ==========================================================
// SEED — popula o banco com dados iniciais para teste/demo
// Rodar com: npx tsx prisma/seed.ts
// ==========================================================

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const conteudo = await prisma.conteudo.create({
    data: { nome: "Operações básicas", ordem: 1 },
  });

  await prisma.questao.create({
    data: {
      conteudoId: conteudo.id,
      enunciado: "João tinha R$20 e gastou R$13. Quanto sobrou?",
      tipo: "numerica",
      dificuldade: "FACIL",
      respostaCorreta: "7",
      explicacao:
        "Para saber quanto sobrou, subtraímos o valor gasto do valor inicial: 20 - 13 = 7. Então sobraram R$7.",
      dicas: {
        create: [
          { ordem: 1, texto: "Pense em quanto precisamos retirar dos R$20." },
          { ordem: 2, texto: "Qual operação matemática podemos utilizar?" },
          { ordem: 3, texto: "Precisamos calcular 20 - 13." },
        ],
      },
    },
  });

  console.log("Seed concluído com sucesso.");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

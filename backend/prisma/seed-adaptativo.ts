// ==========================================================
// SEED ADAPTATIVO - MATE KIDS
// Adiciona questões MÉDIO e DIFÍCIL sem duplicar as existentes.
// ==========================================================

import { prisma } from "./../src/prisma";

const questoes = [
  {
    dificuldade: "MEDIO" as const,
    enunciado:
      "Uma escola recebeu 48 livros e distribuiu 19. Quantos livros restaram?",
    resposta: "29",
    explicacao:
      "A escola tinha 48 livros e distribuiu 19. Fazemos 48 - 19 = 29. Restaram 29 livros.",
    dicas: [
      "A quantidade de livros diminuiu.",
      "Quando uma quantidade diminui, usamos subtração.",
      "Calcule 48 - 19.",
    ],
  },
  {
    dificuldade: "MEDIO" as const,
    enunciado:
      "Uma caixa tem 6 pacotes com 8 lápis em cada pacote. Quantos lápis há ao todo?",
    resposta: "48",
    explicacao:
      "São 6 pacotes com 8 lápis em cada um. Fazemos 6 × 8 = 48. Há 48 lápis ao todo.",
    dicas: [
      "Todos os pacotes possuem a mesma quantidade.",
      "Podemos somar 8 seis vezes ou fazer uma multiplicação.",
      "Calcule 6 × 8.",
    ],
  },
  {
    dificuldade: "MEDIO" as const,
    enunciado:
      "Pedro tinha R$100 e gastou R$37. Quanto dinheiro sobrou?",
    resposta: "63",
    explicacao:
      "Pedro começou com R$100 e gastou R$37. Fazemos 100 - 37 = 63. Sobraram R$63.",
    dicas: [
      "O dinheiro de Pedro diminuiu.",
      "Precisamos retirar R$37 de R$100.",
      "Calcule 100 - 37.",
    ],
  },
  {
    dificuldade: "DIFICIL" as const,
    enunciado:
      "Uma biblioteca tinha 120 livros, recebeu 35 e depois emprestou 48. Quantos livros ficaram?",
    resposta: "107",
    explicacao:
      "Primeiro somamos os 35 livros recebidos: 120 + 35 = 155. Depois retiramos os 48 emprestados: 155 - 48 = 107. Ficaram 107 livros.",
    dicas: [
      "Há uma entrada de livros e depois uma saída.",
      "Primeiro descubra quantos livros a biblioteca passou a ter.",
      "Faça 120 + 35 e depois retire 48.",
    ],
  },
  {
    dificuldade: "DIFICIL" as const,
    enunciado:
      "Uma papelaria tem 5 caixas com 24 cadernos em cada uma. Depois vendeu 37 cadernos. Quantos cadernos restaram?",
    resposta: "83",
    explicacao:
      "Primeiro calculamos a quantidade inicial: 5 × 24 = 120. Depois retiramos os 37 vendidos: 120 - 37 = 83. Restaram 83 cadernos.",
    dicas: [
      "Primeiro descubra quantos cadernos havia nas cinco caixas.",
      "Multiplique 5 × 24.",
      "Depois retire os 37 cadernos vendidos.",
    ],
  },
  {
    dificuldade: "DIFICIL" as const,
    enunciado:
      "Uma escola comprou 4 pacotes com 15 canetas em cada um e distribuiu 22 canetas. Quantas canetas sobraram?",
    resposta: "38",
    explicacao:
      "Primeiro calculamos a quantidade comprada: 4 × 15 = 60. Depois retiramos as 22 distribuídas: 60 - 22 = 38. Sobraram 38 canetas.",
    dicas: [
      "Primeiro descubra quantas canetas foram compradas ao todo.",
      "Faça 4 × 15.",
      "Depois retire as 22 canetas distribuídas.",
    ],
  },
];

async function main() {
  const conteudo = await prisma.conteudo.findFirst({
    where: {
      nome: {
        equals: "Operações básicas",
        mode: "insensitive",
      },
    },
    orderBy: {
      ordem: "asc",
    },
  });

  if (!conteudo) {
    throw new Error(
      'Conteúdo "Operações básicas" não encontrado.'
    );
  }

  for (const item of questoes) {
    const existente = await prisma.questao.findFirst({
      where: {
        enunciado: item.enunciado,
      },
    });

    if (existente) {
      continue;
    }

    const questao = await prisma.questao.create({
      data: {
        conteudoId: conteudo.id,
        enunciado: item.enunciado,
        tipo: "numerica",
        dificuldade: item.dificuldade,
        respostaCorreta: item.resposta,
        explicacao: item.explicacao,
      },
    });

    for (const [index, texto] of item.dicas.entries()) {
      await prisma.dica.create({
        data: {
          questaoId: questao.id,
          ordem: index + 1,
          texto,
        },
      });
    }
  }

  console.log(
    "Questões adaptativas adicionadas com sucesso."
  );
}

main()
  .catch((erro) => {
    console.error(erro);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

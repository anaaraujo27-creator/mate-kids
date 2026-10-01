// ==========================================================
// SEED — dados iniciais do Mate Kids
// ==========================================================

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // --------------------------------------------------------
  // CONTEÚDO
  // --------------------------------------------------------

  const conteudo =
    await prisma.conteudo.upsert({
      where: {
        id: "00000000-0000-0000-0000-000000000001",
      },
      update: {},
      create: {
        id: "00000000-0000-0000-0000-000000000001",
        nome: "Operações básicas",
        descricao: "Adição, subtração, multiplicação e divisão.",
        ordem: 1,
      },
    });

  // --------------------------------------------------------
  // QUESTÕES
  // --------------------------------------------------------

  const questoes = [
    {
      enunciado:
        "João tinha R$20 e gastou R$13. Quanto sobrou?",
      resposta: "7",
      explicacao:
        "Para saber quanto sobrou, subtraímos o valor gasto do valor inicial: 20 - 13 = 7. Então sobraram R$7.",
      dicas: [
        "Pense em quanto precisamos retirar dos R$20.",
        "Qual operação matemática podemos utilizar?",
        "Precisamos calcular 20 - 13.",
      ],
    },

    {
      enunciado:
        "Maria tinha 15 figurinhas e ganhou mais 8. Quantas figurinhas ela tem agora?",
      resposta: "23",
      explicacao:
        "Como Maria ganhou mais figurinhas, fazemos uma adição: 15 + 8 = 23. Ela tem 23 figurinhas.",
      dicas: [
        "Maria ganhou mais figurinhas.",
        "Quando juntamos quantidades, qual operação usamos?",
        "Precisamos calcular 15 + 8.",
      ],
    },

    {
      enunciado:
        "Pedro tinha 30 balas e deu 12 para seus amigos. Com quantas balas ele ficou?",
      resposta: "18",
      explicacao:
        "Pedro deu algumas balas, então precisamos subtrair: 30 - 12 = 18. Ele ficou com 18 balas.",
      dicas: [
        "Pedro entregou algumas balas.",
        "Quando retiramos uma quantidade, usamos qual operação?",
        "Precisamos calcular 30 - 12.",
      ],
    },

    {
      enunciado:
        "Uma caixa possui 6 lápis. Quantos lápis existem em 4 caixas iguais?",
      resposta: "24",
      explicacao:
        "Cada caixa possui 6 lápis e temos 4 caixas. Fazemos 6 × 4 = 24. Portanto, existem 24 lápis.",
      dicas: [
        "Temos a mesma quantidade em várias caixas.",
        "Podemos somar 6 quatro vezes.",
        "Precisamos calcular 6 × 4.",
      ],
    },

    {
      enunciado:
        "Ana tinha 50 reais e comprou um livro por 32 reais. Quanto dinheiro sobrou?",
      resposta: "18",
      explicacao:
        "Subtraímos o preço do livro do dinheiro que Ana tinha: 50 - 32 = 18. Sobram R$18.",
      dicas: [
        "Ana gastou parte do dinheiro.",
        "Precisamos retirar o preço do livro do valor inicial.",
        "Calcule 50 - 32.",
      ],
    },

    {
      enunciado:
        "Lucas comprou 3 pacotes com 5 figurinhas em cada um. Quantas figurinhas ele comprou?",
      resposta: "15",
      explicacao:
        "São 3 pacotes com 5 figurinhas cada. Fazemos 3 × 5 = 15. Lucas comprou 15 figurinhas.",
      dicas: [
        "Todos os pacotes possuem a mesma quantidade.",
        "Podemos repetir a quantidade 5 três vezes.",
        "Calcule 3 × 5.",
      ],
    },

    {
      enunciado:
        "Uma professora tem 24 lápis e quer dividir igualmente entre 6 alunos. Quantos lápis cada aluno receberá?",
      resposta: "4",
      explicacao:
        "Precisamos dividir 24 lápis igualmente entre 6 alunos: 24 ÷ 6 = 4. Cada aluno receberá 4 lápis.",
      dicas: [
        "Os lápis serão distribuídos igualmente.",
        "Qual operação usamos para dividir uma quantidade?",
        "Calcule 24 ÷ 6.",
      ],
    },

    {
      enunciado:
        "Carlos tinha 18 carrinhos e ganhou mais 7. Quantos carrinhos ele possui agora?",
      resposta: "25",
      explicacao:
        "Carlos ganhou mais carrinhos, então fazemos uma adição: 18 + 7 = 25.",
      dicas: [
        "Carlos recebeu mais carrinhos.",
        "Estamos juntando duas quantidades.",
        "Calcule 18 + 7.",
      ],
    },

    {
      enunciado:
        "Uma escola tinha 45 alunos em uma atividade. 9 alunos saíram. Quantos alunos permaneceram?",
      resposta: "36",
      explicacao:
        "Como 9 alunos saíram, fazemos uma subtração: 45 - 9 = 36. Permaneceram 36 alunos.",
      dicas: [
        "A quantidade de alunos diminuiu.",
        "Quando uma quantidade diminui, usamos qual operação?",
        "Calcule 45 - 9.",
      ],
    },

    {
      enunciado:
        "Uma professora colocou 7 livros em cada uma de 3 mesas. Quantos livros foram colocados ao todo?",
      resposta: "21",
      explicacao:
        "São 7 livros em cada uma de 3 mesas. Fazemos 7 × 3 = 21. Ao todo são 21 livros.",
      dicas: [
        "Cada mesa possui a mesma quantidade de livros.",
        "Podemos repetir 7 três vezes.",
        "Calcule 7 × 3.",
      ],
    },
  ];

  // --------------------------------------------------------
  // CRIAR QUESTÕES SEM DUPLICAR
  // --------------------------------------------------------

  for (const item of questoes) {
    const existente =
      await prisma.questao.findFirst({
        where: {
          enunciado: item.enunciado,
        },
      });

    if (existente) {
      continue;
    }

    await prisma.questao.create({
      data: {
        conteudoId: conteudo.id,
        enunciado: item.enunciado,
        tipo: "numerica",
        dificuldade: "FACIL",
        respostaCorreta: item.resposta,
        explicacao: item.explicacao,

        dicas: {
          create: item.dicas.map((texto, index) => ({
            ordem: index + 1,
            texto,
          })),
        },
      },
    });
  }

  console.log("✅ Seed concluído com sucesso!");
  console.log(`🧮 ${questoes.length} questões verificadas.`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
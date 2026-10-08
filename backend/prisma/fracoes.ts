import { PrismaClient } from "@prisma/client";

export const CONTEUDO_FRACOES_ID = "00000000-0000-4000-8000-000000000002";
const formato = " Responda no formato a/b, sem espaços.";
export const questoesFracoes = [
  { dificuldade: "FACIL", enunciado: "01. Uma pizza foi dividida em 4 partes iguais. Ana comeu 1 parte. Que fração da pizza ela comeu?", resposta: "1/4", explicacao: "O denominador indica as 4 partes iguais do todo. O numerador indica a 1 parte comida: 1/4.", dicas: ["Pense no todo: em quantas partes iguais a pizza foi dividida?", "O número de partes do todo fica abaixo da barra; as partes comidas ficam acima.", "Monte a fração usando as partes comidas como numerador e o total de partes como denominador."] },
  { dificuldade: "FACIL", enunciado: "02. Uma barra tem 8 pedaços iguais e 3 foram consumidos. Que fração foi consumida?", resposta: "3/8", explicacao: "Dos 8 pedaços iguais, 3 foram consumidos. A fração consumida é 3/8.", dicas: ["Identifique o total de pedaços e a quantidade consumida.", "O total de partes iguais é o denominador; a quantidade consumida é o numerador.", "Escreva a quantidade consumida acima da barra e o total abaixo."] },
  { dificuldade: "FACIL", enunciado: "03. Uma faixa tem 5 partes iguais e 2 estão pintadas. Que fração está pintada?", resposta: "2/5", explicacao: "Há 2 partes pintadas entre 5 partes iguais: 2/5.", dicas: ["Quais partes representam a porção que queremos contar?", "A parte pintada vai no numerador; o total de partes iguais vai no denominador.", "Use o número de partes pintadas acima da barra e o total abaixo."] },
  { dificuldade: "FACIL", enunciado: "04. Uma torta tem 6 fatias iguais. Restou 1 fatia. Que fração da torta restou?", resposta: "1/6", explicacao: "Restou 1 das 6 fatias iguais: 1/6.", dicas: ["A pergunta pede o que restou, não o que foi comido.", "O numerador conta as fatias restantes e o denominador conta todas as fatias do todo.", "Monte a fração com a quantidade restante sobre o total de fatias."] },
  { dificuldade: "FACIL", enunciado: "05. Um retângulo tem 7 partes iguais e 4 estão coloridas. Que fração está colorida?", resposta: "4/7", explicacao: "As 4 partes coloridas pertencem a um todo de 7 partes iguais: 4/7.", dicas: ["Conte a parte colorida e o total de partes do retângulo.", "O denominador deve representar todas as partes iguais, inclusive as sem cor.", "Escreva as partes coloridas no numerador e o total no denominador."] },
  { dificuldade: "MEDIO", enunciado: "06. Simplifique a fração 4/8 até a forma irredutível.", resposta: "1/2", explicacao: "Dividimos numerador e denominador pelo mesmo número, 4: 4÷4=1 e 8÷4=2. A fração irredutível é 1/2.", dicas: ["Simplificar muda a escrita, mas mantém a mesma quantidade.", "Procure um divisor comum do numerador e do denominador.", "Divida os dois pelo maior divisor comum e confira se ainda há divisor comum maior que 1."] },
  { dificuldade: "MEDIO", enunciado: "07. Calcule 1/6 + 2/6. Mantenha o denominador 6, sem simplificar.", resposta: "3/6", explicacao: "As partes têm o mesmo tamanho, pois os denominadores são iguais. Somamos os numeradores: (1+2)/6 = 3/6.", dicas: ["As duas frações usam partes do mesmo tamanho.", "Quando os denominadores são iguais, juntamos as quantidades de partes.", "Some apenas os numeradores e mantenha o denominador pedido no enunciado."] },
  { dificuldade: "MEDIO", enunciado: "08. Calcule 5/7 - 2/7. Mantenha o denominador 7.", resposta: "3/7", explicacao: "Retiramos 2 das 5 partes consideradas, mantendo o tamanho das partes: (5-2)/7 = 3/7.", dicas: ["O tamanho das partes é igual nas duas frações.", "A subtração retira uma quantidade de partes da outra.", "Subtraia os numeradores e mantenha o denominador."] },
  { dificuldade: "DIFICIL", enunciado: "09. Calcule 1/2 + 1/4 e escreva a fração irredutível.", resposta: "3/4", explicacao: "Reescrevemos 1/2 como 2/4. Então 2/4+1/4=3/4, que já é irredutível.", dicas: ["Antes de juntar as partes, elas precisam ter o mesmo tamanho.", "Procure um denominador comum que permita reescrever as duas frações.", "Transforme a metade em quartos, some os numeradores e confira a simplificação."] },
  { dificuldade: "DIFICIL", enunciado: "10. Calcule 3/4 - 1/2 e escreva a fração irredutível.", resposta: "1/4", explicacao: "Reescrevemos 1/2 como 2/4. Subtraímos 3/4-2/4=1/4.", dicas: ["Você não pode retirar partes de tamanhos diferentes sem compará-las.", "Reescreva as frações usando um denominador comum.", "Transforme a metade em quartos, subtraia os numeradores e mantenha o denominador comum."] },
] as const;

// Somente adiciona dados ausentes; nunca altera questões/dicas ou histórico existentes.
export async function adicionarFracoes(prisma: PrismaClient) {
  return prisma.$transaction(async tx => {
    const existente = await tx.conteudo.findFirst({ where: { nome: { equals: "Frações", mode: "insensitive" } }, orderBy: { id: "asc" } });
    const conteudo = existente ?? await tx.conteudo.upsert({ where: { id: CONTEUDO_FRACOES_ID }, update: {}, create: { id: CONTEUDO_FRACOES_ID, nome: "Frações", descricao: "Partes do todo, equivalência e operações com frações.", ordem: 2 } });
    if (conteudo.nome.toLocaleLowerCase("pt-BR") !== "frações") throw new Error("Identificador de Frações já utilizado por outro conteúdo.");
    for (const [i, item] of questoesFracoes.entries()) {
      const id = `00000000-0000-4000-8001-${String(i + 1).padStart(12, "0")}`;
      const anterior = await tx.questao.findUnique({ where: { id } });
      if (anterior && anterior.conteudoId !== conteudo.id) throw new Error("Identificador de questão já utilizado por outro conteúdo.");
      const dados = { conteudoId: conteudo.id, enunciado: item.enunciado + formato, tipo: "numerica", dificuldade: item.dificuldade, respostaCorreta: item.resposta, explicacao: item.explicacao, dicas: { create: item.dicas.map((texto, j) => ({ ordem: j + 1, texto })) } };
      await tx.questao.upsert({ where: { id }, update: {}, create: { id, ...dados } });
    }
    return conteudo;
  });
}

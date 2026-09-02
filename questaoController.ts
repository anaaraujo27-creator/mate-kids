// ==========================================================
// CONTROLLER DE QUESTÕES
// ==========================================================
// Aqui mora a lógica do diferencial do projeto: quando o aluno
// erra, o sistema não entrega a resposta de cara. Ele libera as
// dicas UMA DE CADA VEZ, na ordem cadastrada (ordem 1, 2, 3...).
// Só depois da última dica é que a explicação completa é exibida.
// ==========================================================

import { Request, Response } from "express";
import { prisma } from "../prisma";
import { pontosBase } from "../utils/pontuacao";

// Ordem de severidade usada para ordenar a listagem por dificuldade.
// Não usamos a ordem alfabética (DIFICIL, FACIL, MEDIO) porque ela
// não corresponde à ordem lógica de dificuldade crescente.
const ORDEM_DIFICULDADE: Record<string, number> = {
  FACIL: 0,
  MEDIO: 1,
  DIFICIL: 2,
};

// Lista as questões disponíveis, com filtro opcional por conteúdo
// (?conteudo=Frações). Só devolve os dados necessários para o aluno
// escolher o que responder — nunca a resposta correta ou a explicação.
export async function listarQuestoes(req: Request, res: Response) {
  const { conteudo } = req.query as { conteudo?: string };

  const questoes = await prisma.questao.findMany({
    where: conteudo
      ? { conteudo: { nome: { equals: conteudo, mode: "insensitive" } } }
      : undefined,
    select: {
      id: true,
      enunciado: true,
      dificuldade: true,
      conteudo: { select: { id: true, nome: true } },
    },
  });

  const listagem = questoes
    .map((questao) => ({
      id: questao.id,
      enunciado: questao.enunciado,
      dificuldade: questao.dificuldade,
      conteudo: questao.conteudo,
      pontos: pontosBase(questao.dificuldade),
    }))
    // Ordena por dificuldade (fácil -> difícil) e, dentro da mesma
    // dificuldade, por ordem alfabética do enunciado.
    .sort((a, b) => {
      const diferencaDificuldade =
        ORDEM_DIFICULDADE[a.dificuldade] - ORDEM_DIFICULDADE[b.dificuldade];
      if (diferencaDificuldade !== 0) return diferencaDificuldade;
      return a.enunciado.localeCompare(b.enunciado, "pt-BR");
    });

  return res.json(listagem);
}

// Devolve os dados de UMA questão para o aluno responder. Traz o
// conteúdo (nome) e quantas dicas existem (totalDicas), mas NUNCA o
// texto das dicas nem a resposta correta — isso só é liberado aos
// poucos pela rota POST /:id/responder, conforme o aluno erra.
export async function buscarQuestao(req: Request, res: Response) {
  const { id } = req.params;

  const questao = await prisma.questao.findUnique({
    where: { id },
    select: {
      id: true,
      enunciado: true,
      tipo: true,
      dificuldade: true,
      opcoes: true,
      conteudo: { select: { id: true, nome: true } },
      dicas: { select: { id: true } }, // usado só para contar, nunca para expor o texto
    },
  });

  if (!questao) {
    return res.status(404).json({ erro: "Questão não encontrada." });
  }

  return res.json({
    id: questao.id,
    enunciado: questao.enunciado,
    tipo: questao.tipo,
    dificuldade: questao.dificuldade,
    opcoes: questao.opcoes,
    conteudo: questao.conteudo,
    totalDicas: questao.dicas.length,
  });
}

// Recebe a resposta do aluno e o número de dicas já usadas nessa
// tentativa. Devolve se acertou; se errou, devolve a PRÓXIMA dica
// disponível (ou a explicação completa, se as dicas acabaram).
export async function responderQuestao(req: Request, res: Response) {
  const { id } = req.params;
  const { resposta, dicasUsadas = 0 } = req.body as {
    resposta: string;
    dicasUsadas?: number;
  };

  const questao = await prisma.questao.findUnique({
    where: { id },
    include: { dicas: { orderBy: { ordem: "asc" } } },
  });

  if (!questao) {
    return res.status(404).json({ erro: "Questão não encontrada." });
  }

  const acertou =
    resposta.trim().toLowerCase() === questao.respostaCorreta.trim().toLowerCase();

  if (acertou) {
    await registrarTentativa(req.usuario!.id, questao.id, true, dicasUsadas);
    await concederXp(req.usuario!.id, calcularXp(questao.dificuldade, dicasUsadas));

    return res.json({
      acertou: true,
      mensagem: "Resposta correta! Muito bem.",
    });
  }

  // Errou: existe uma próxima dica ainda não usada?
  const proximaDica = questao.dicas[dicasUsadas];

  if (proximaDica) {
    return res.json({
      acertou: false,
      dica: {
        ordem: proximaDica.ordem,
        texto: proximaDica.texto,
      },
      // dicas.length informa ao frontend se ainda há mais dicas depois desta
      totalDicas: questao.dicas.length,
    });
  }

  // Acabaram as dicas: agora sim mostramos a explicação passo a passo
  await registrarTentativa(req.usuario!.id, questao.id, false, dicasUsadas);

  return res.json({
    acertou: false,
    explicacaoFinal: questao.explicacao,
    respostaCorreta: questao.respostaCorreta,
  });
}

async function registrarTentativa(
  usuarioId: string,
  questaoId: string,
  acertou: boolean,
  dicasUsadas: number
) {
  await prisma.tentativa.create({
    data: { usuarioId, questaoId, acertou, dicasUsadas },
  });
}

// Quanto menos dicas o aluno usar, mais XP ele ganha —
// isso incentiva tentar pensar antes de pedir ajuda.
function calcularXp(dificuldade: string, dicasUsadas: number) {
  const base = pontosBase(dificuldade);
  const penalidade = dicasUsadas * 2;
  return Math.max(base - penalidade, 5);
}

async function concederXp(usuarioId: string, xpGanho: number) {
  const usuario = await prisma.usuario.update({
    where: { id: usuarioId },
    data: { xp: { increment: xpGanho } },
  });

  // Regra simples de nível: a cada 100 XP, sobe 1 nível.
  const novoNivel = Math.floor(usuario.xp / 100) + 1;
  if (novoNivel !== usuario.nivel) {
    await prisma.usuario.update({
      where: { id: usuarioId },
      data: { nivel: novoNivel },
    });
  }
}

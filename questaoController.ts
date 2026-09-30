import { Request, Response } from "express";
import { prisma } from "./prisma";
import { pontosBase } from "./pontuacao";

const ORDEM_DIFICULDADE: Record<string, number> = {
  FACIL: 0,
  MEDIO: 1,
  DIFICIL: 2,
};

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
    .sort((a, b) => {
      const diferencaDificuldade =
        ORDEM_DIFICULDADE[a.dificuldade] - ORDEM_DIFICULDADE[b.dificuldade];
      if (diferencaDificuldade !== 0) return diferencaDificuldade;
      return a.enunciado.localeCompare(b.enunciado, "pt-BR");
    });

  return res.json(listagem);
}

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
      dicas: { select: { id: true } },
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

  const proximaDica = questao.dicas[dicasUsadas];

  if (proximaDica) {
    return res.json({
      acertou: false,
      dica: {
        ordem: proximaDica.ordem,
        texto: proximaDica.texto,
      },
      totalDicas: questao.dicas.length,
    });
  }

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

  const novoNivel = Math.floor(usuario.xp / 100) + 1;
  if (novoNivel !== usuario.nivel) {
    await prisma.usuario.update({
      where: { id: usuarioId },
      data: { nivel: novoNivel },
    });
  }
}

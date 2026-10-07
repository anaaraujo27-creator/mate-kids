// ==========================================================
// CONTROLLER DE PROGRESSO
// ==========================================================

import { Request, Response } from "express";
import { resultadosFinais } from "../services/resolucaoService";
import { prisma } from "../prisma";

export async function buscarProgresso(req: Request, res: Response) {
  const usuarioId = req.usuario!.id;

  const [usuario, tentativas, conteudos] = await Promise.all([
    prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: {
        id: true,
        nome: true,
        xp: true,
        nivel: true,
      },
    }),

    prisma.tentativa.findMany({
      where: { usuarioId, ...resultadosFinais },
      select: {
        questaoId: true,
        acertou: true,
        dicasUsadas: true,
      },
    }),

    prisma.conteudo.findMany({
      orderBy: { ordem: "asc" },
      select: {
        id: true,
        nome: true,
        questoes: {
          select: {
            id: true,
          },
        },
      },
    }),
  ]);

  if (!usuario) {
    return res.status(404).json({
      erro: "Usuário não encontrado.",
    });
  }

  const questoesRespondidas = new Set(
    tentativas.map((tentativa) => tentativa.questaoId)
  );

  const questoesAcertadas = new Set(
    tentativas
      .filter((tentativa) => tentativa.acertou)
      .map((tentativa) => tentativa.questaoId)
  );

  const totalTentativas = tentativas.length;

  const totalAcertos = tentativas.filter(
    (tentativa) => tentativa.acertou
  ).length;

  const totalDicas = tentativas.reduce(
    (total, tentativa) => total + tentativa.dicasUsadas,
    0
  );

  const taxaAcerto =
    totalTentativas > 0
      ? Math.round((totalAcertos / totalTentativas) * 100)
      : 0;

  const progressoPorConteudo = conteudos.map((conteudo) => {
    const totalQuestoes = conteudo.questoes.length;

    const idsDasQuestoes = new Set(
      conteudo.questoes.map((questao) => questao.id)
    );

    const acertadasNoConteudo = [...questoesAcertadas].filter((id) =>
      idsDasQuestoes.has(id)
    ).length;

    const percentual =
      totalQuestoes > 0
        ? Math.min(
            100,
            Math.round((acertadasNoConteudo / totalQuestoes) * 100)
          )
        : 0;

    return {
      id: conteudo.id,
      nome: conteudo.nome,
      percentual,
      questoes: totalQuestoes,
      respondidas: [...questoesRespondidas].filter((id) =>
        idsDasQuestoes.has(id)
      ).length,
      acertadas: acertadasNoConteudo,
    };
  });

  return res.json({
    usuario,
    estatisticas: {
      totalTentativas,
      questoesRespondidas: questoesRespondidas.size,
      totalAcertos,
      taxaAcerto,
      totalDicas,
    },
    conteudos: progressoPorConteudo,
  });
}
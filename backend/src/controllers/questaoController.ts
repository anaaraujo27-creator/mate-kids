// ==========================================================
// CONTROLLER DE QUESTÕES - MATE KIDS
// Sistema de dicas progressivas + seleção adaptativa.
// ==========================================================

import { Request, Response } from "express";
import { prisma } from "../prisma";
import { resultadosFinais } from "../services/resolucaoService";
import { pontosBase } from "../utils/pontuacao";

const ORDEM_DIFICULDADE: Record<string, number> = {
  FACIL: 0,
  MEDIO: 1,
  DIFICIL: 2,
};

type Dificuldade = "FACIL" | "MEDIO" | "DIFICIL";

interface HistoricoTentativa {
  questaoId: string;
  acertou: boolean;
  dicasUsadas: number;
  criadoEm: Date;
  questao: {
    conteudoId: string;
    dificuldade: Dificuldade;
  };
}

export async function listarQuestoes(req: Request, res: Response) {
  const { conteudo } = req.query as { conteudo?: string };

  const questoes = await prisma.questao.findMany({
    where: conteudo
      ? {
          conteudo: {
            nome: {
              equals: conteudo,
              mode: "insensitive",
            },
          },
        }
      : undefined,
    select: {
      id: true,
      enunciado: true,
      dificuldade: true,
      conteudo: {
        select: {
          id: true,
          nome: true,
        },
      },
    },
  });

  const idsQuestoes = questoes.map((q) => q.id);

  const historico: HistoricoTentativa[] =
    idsQuestoes.length > 0
      ? await prisma.tentativa.findMany({
          where: {
            usuarioId: req.usuario!.id,
            ...resultadosFinais,
            questaoId: {
              in: idsQuestoes,
            },
          },
          orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
          select: {
            questaoId: true,
            acertou: true,
            dicasUsadas: true,
            criadoEm: true,
            questao: {
              select: {
                conteudoId: true,
                dificuldade: true,
              },
            },
          },
        })
      : [];

  // Usa a evidência final mais recente de até 5 questões distintas por conteúdo.
  const historicoPorConteudo =
    new Map<string, HistoricoTentativa[]>();
  const questoesConsideradas = new Set<string>();

  for (const tentativa of historico) {
    if (questoesConsideradas.has(tentativa.questaoId)) continue;
    questoesConsideradas.add(tentativa.questaoId);
    const conteudoId = tentativa.questao.conteudoId;
    const atual = historicoPorConteudo.get(conteudoId) ?? [];

    if (atual.length < 5) {
      atual.push(tentativa);
    }

    historicoPorConteudo.set(conteudoId, atual);
  }

  const desempenhoPorConteudo =
    new Map<
      string,
      {
        tentativas: number;
        aproveitamento: number;
        dificuldadeRecomendada: Dificuldade;
      }
    >();

  for (const questao of questoes) {
    const conteudoId = questao.conteudo.id;

    if (desempenhoPorConteudo.has(conteudoId)) {
      continue;
    }

    const tentativas =
      historicoPorConteudo.get(conteudoId) ?? [];

    const desempenho = calcularDesempenho(tentativas);

    const dificuldadeRecomendada =
      calcularDificuldadeRecomendada(
        tentativas.length,
        desempenho
      );

    desempenhoPorConteudo.set(conteudoId, {
      tentativas: tentativas.length,
      aproveitamento: desempenho,
      dificuldadeRecomendada,
    });
  }

  const questoesConcluidas = new Set<string>();

  for (const tentativa of historico) {
    if (tentativa.acertou) {
      questoesConcluidas.add(tentativa.questaoId);
    }
  }

  const listagem = questoes
    .map((questao) => {
      const desempenho =
        desempenhoPorConteudo.get(questao.conteudo.id) ?? {
          tentativas: 0,
          aproveitamento: 0,
          dificuldadeRecomendada: "FACIL" as Dificuldade,
        };

      const dificuldadeAtual =
        questao.dificuldade as Dificuldade;

      const distancia = Math.abs(
        ORDEM_DIFICULDADE[dificuldadeAtual] -
          ORDEM_DIFICULDADE[
            desempenho.dificuldadeRecomendada
          ]
      );

      return {
        id: questao.id,
        enunciado: questao.enunciado,
        dificuldade: questao.dificuldade,
        conteudo: questao.conteudo,
        pontos: pontosBase(questao.dificuldade),

        // Campos usados apenas para ordenar.
        _concluida: questoesConcluidas.has(questao.id),
        _distancia: distancia,
        _aproveitamento: desempenho.aproveitamento,
      };
    })
    .sort((a, b) => {
      // Primeiro: questões que o aluno ainda não concluiu.
      if (a._concluida !== b._concluida) {
        return a._concluida ? 1 : -1;
      }

      // Depois: questão mais próxima do nível recomendado.
      if (a._distancia !== b._distancia) {
        return a._distancia - b._distancia;
      }

      // Em empate, conteúdos com menor aproveitamento primeiro.
      if (a._aproveitamento !== b._aproveitamento) {
        return a._aproveitamento - b._aproveitamento;
      }

      // Ordem final de segurança.
      const diferenca =
        ORDEM_DIFICULDADE[a.dificuldade] -
        ORDEM_DIFICULDADE[b.dificuldade];

      if (diferenca !== 0) {
        return diferenca;
      }

      return a.enunciado.localeCompare(
        b.enunciado,
        "pt-BR"
      );
    })
    .map(
      ({
        _concluida,
        _distancia,
        _aproveitamento,
        ...questao
      }) => questao
    );

  return res.json(listagem);
}

export async function buscarQuestao(
  req: Request,
  res: Response
) {
  const id = String(req.params.id);

  const questao = await prisma.questao.findUnique({
    where: { id },
    select: {
      id: true,
      enunciado: true,
      tipo: true,
      dificuldade: true,
      opcoes: true,
      conteudo: {
        select: {
          id: true,
          nome: true,
        },
      },
      dicas: {
        select: {
          id: true,
        },
      },
    },
  });

  if (!questao) {
    return res.status(404).json({
      erro: "Questão não encontrada.",
    });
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

function calcularDesempenho(
  tentativas: HistoricoTentativa[]
): number {
  if (tentativas.length === 0) {
    return 0;
  }

  let total = 0;

  for (const tentativa of tentativas) {
    if (!tentativa.acertou) {
      continue;
    }

    const aproveitamentoDaTentativa =
      Math.max(
        0.4,
        1 - tentativa.dicasUsadas * 0.2
      );

    total += aproveitamentoDaTentativa;
  }

  return total / tentativas.length;
}

function calcularDificuldadeRecomendada(
  quantidadeTentativas: number,
  desempenho: number
): Dificuldade {
  // O aluno começa sempre pela base.
  if (quantidadeTentativas < 3) {
    return "FACIL";
  }

  // Dificuldade ainda alta para o aluno: reforçar base.
  if (desempenho < 0.5) {
    return "FACIL";
  }

  // Evolução intermediária: subir apenas um nível.
  if (
    desempenho < 0.8 ||
    quantidadeTentativas < 5
  ) {
    return "MEDIO";
  }

  // Domínio consistente: liberar desafios difíceis.
  return "DIFICIL";
}

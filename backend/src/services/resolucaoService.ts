import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../prisma";
import { pontosBase } from "../utils/pontuacao";

export class ErroResolucao extends Error {
  constructor(public status: number, mensagem: string) { super(mensagem); }
}

// Registros legados ou somente a resposta final de cada nova resolução.
export const resultadosFinais: Prisma.TentativaWhereInput = {
  OR: [
    { resolucaoId: null },
    { resolucao: { estado: { not: "ABERTA" } }, resultado: { path: ["final"], equals: true } },
  ],
};

async function bloquearAluno(tx: Prisma.TransactionClient, usuarioId: string) {
  const usuarios = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Usuario" WHERE "id" = ${usuarioId} FOR UPDATE
  `;
  if (!usuarios.length) throw new ErroResolucao(404, "Aluno não encontrado.");
}

export async function iniciarResolucao(usuarioId: string, questaoId: string) {
  return prisma.$transaction(async tx => {
    await bloquearAluno(tx, usuarioId);
    const questao = await tx.questao.findUnique({ where: { id: questaoId }, select: { id: true } });
    if (!questao) throw new ErroResolucao(404, "Questão não encontrada.");
    const aberta = await tx.resolucao.findFirst({ where: { usuarioId, questaoId, estado: "ABERTA" } });
    return aberta ?? tx.resolucao.create({ data: { usuarioId, questaoId } });
  });
}

export async function recuperarResolucao(usuarioId: string, id: string) {
  const resolucao = await prisma.resolucao.findFirst({
    where: { id, usuarioId },
    include: { questao: { include: { dicas: { orderBy: [{ ordem: "asc" }, { id: "asc" }] } } } },
  });
  if (!resolucao) throw new ErroResolucao(404, "Resolução não encontrada.");
  const { questao, ...dados } = resolucao;
  const ultima = await prisma.tentativa.findFirst({ where: { resolucaoId: id }, orderBy: { ordem: "desc" }, select: { resultado: true } });
  const registro = ultima?.resultado as { retorno?: Prisma.JsonObject } | null;
  return {
    ...dados,
    dicas: questao.dicas.slice(0, resolucao.dicasUsadas).map(({ ordem, texto }) => ({ ordem, texto })),
    ...(resolucao.estado === "ACERTO" ? { acertou: true, xpGanho: registro?.retorno?.xpGanho ?? 0 } : {}),
    ...(resolucao.estado === "SEM_ACERTO" ? { explicacaoFinal: questao.explicacao } : {}),
  };
}

export async function responderResolucao(usuarioId: string, id: string, resposta: string, requisicaoId: string, questaoId?: string) {
  const hash = createHash("sha256").update(resposta.trim().toLowerCase()).digest("hex");
  return prisma.$transaction(async tx => {
    // Ordem fixa de bloqueios evita disputa de XP também entre questões distintas.
    await bloquearAluno(tx, usuarioId);
    await tx.$queryRaw`SELECT "id" FROM "Resolucao" WHERE "id" = ${id} AND "usuarioId" = ${usuarioId} FOR UPDATE`;
    const resolucao = await tx.resolucao.findFirst({ where: { id, usuarioId } });
    if (!resolucao || (questaoId && resolucao.questaoId !== questaoId)) throw new ErroResolucao(404, "Resolução não encontrada.");
    const anterior = await tx.tentativa.findUnique({ where: { resolucaoId_requisicaoId: { resolucaoId: id, requisicaoId } } });
    if (anterior) {
      const registro = anterior.resultado as { hash: string; retorno: Prisma.JsonObject };
      if (registro.hash !== hash) throw new ErroResolucao(409, "Este envio já foi usado para outra resposta.");
      const usuario = await tx.usuario.findUnique({ where: { id: usuarioId }, select: { id: true, nome: true, role: true, xp: true, nivel: true } });
      return { ...registro.retorno, usuario };
    }
    if (resolucao.estado !== "ABERTA") throw new ErroResolucao(409, "Esta resolução já foi encerrada.");
    const questao = await tx.questao.findUnique({ where: { id: resolucao.questaoId }, include: { dicas: { orderBy: [{ ordem: "asc" }, { id: "asc" }] } } });
    if (!questao) throw new ErroResolucao(404, "Questão não encontrada.");
    const acertou = resposta.trim().toLowerCase() === questao.respostaCorreta.trim().toLowerCase();
    const dica = acertou ? undefined : questao.dicas[resolucao.dicasUsadas];
    const final = acertou || !dica;
    const estado = acertou ? "ACERTO" : dica ? "ABERTA" : "SEM_ACERTO";
    let xpGanho = 0;
    if (acertou) {
      // Inclui tentativas antigas; todos os créditos deste fluxo usam o bloqueio do aluno.
      const jaAcertou = await tx.tentativa.findFirst({ where: { usuarioId, questaoId: questao.id, acertou: true }, select: { id: true } });
      if (!jaAcertou) {
        xpGanho = Math.max(pontosBase(questao.dificuldade) - resolucao.dicasUsadas * 2, 5);
        const usuario = await tx.usuario.update({ where: { id: usuarioId }, data: { xp: { increment: xpGanho } } });
        const nivel = Math.floor(usuario.xp / 100) + 1;
        if (nivel !== usuario.nivel) await tx.usuario.update({ where: { id: usuarioId }, data: { nivel } });
      }
    }
    const retorno: Prisma.JsonObject = {
      acertou, estado,
      ...(acertou ? { xpGanho, mensagem: xpGanho ? "Resposta correta! Muito bem." : "Você já concluiu esta questão anteriormente!" } :
        dica ? { dica: { ordem: dica.ordem, texto: dica.texto }, totalDicas: questao.dicas.length } :
        { explicacaoFinal: questao.explicacao, respostaCorreta: questao.respostaCorreta }),
    };
    const ultima = await tx.tentativa.findFirst({ where: { resolucaoId: id }, orderBy: { ordem: "desc" }, select: { ordem: true } });
    await tx.tentativa.create({ data: {
      usuarioId, questaoId: questao.id, resolucaoId: id, ordem: (ultima?.ordem ?? 0) + 1,
      requisicaoId, acertou, dicasUsadas: resolucao.dicasUsadas,
      resultado: { hash, final, retorno },
    } });
    await tx.resolucao.update({ where: { id }, data: {
      estado, dicasUsadas: resolucao.dicasUsadas + (dica ? 1 : 0),
      ...(final ? { encerradaEm: new Date() } : {}),
    } });
    const usuario = await tx.usuario.findUnique({ where: { id: usuarioId }, select: { id: true, nome: true, role: true, xp: true, nivel: true } });
    return { ...retorno, usuario };
  });
}

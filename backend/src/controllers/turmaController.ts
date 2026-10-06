import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../prisma";

const turmaSchema = z.object({ nome: z.string().trim().min(1, "Informe o nome da turma.") });
const dadosBasicos = { id: true, nome: true, professorId: true } as const;

export async function criarTurma(req: Request, res: Response) {
  const dados = turmaSchema.safeParse(req.body);
  if (!dados.success) {
    return res.status(400).json({ erro: "Informe um nome válido para a turma." });
  }
  const turma = await prisma.turma.create({
    data: { nome: dados.data.nome, professorId: req.usuario!.id },
    select: dadosBasicos,
  });
  return res.status(201).json(turma);
}

export async function listarTurmas(req: Request, res: Response) {
  const turmas = await prisma.turma.findMany({
    where: { professorId: req.usuario!.id },
    orderBy: { nome: "asc" },
    select: dadosBasicos,
  });
  return res.json(turmas);
}

export async function buscarTurma(req: Request, res: Response) {
  const turma = await prisma.turma.findFirst({
    where: { id: String(req.params.id), professorId: req.usuario!.id },
    select: dadosBasicos,
  });
  if (!turma) {
    return res.status(404).json({ erro: "Turma não encontrada." });
  }
  return res.json(turma);
}

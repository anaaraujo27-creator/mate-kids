import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../prisma";

const identificador = z.string().trim().uuid();
const entrada = z.object({ turmaId: identificador });
const turmaBasica = { id: true, nome: true, professorId: true } as const;

export async function matricular(req: Request, res: Response) {
  const dados = entrada.safeParse(req.body);
  if (!dados.success) return res.status(400).json({ erro: "Informe um identificador válido de turma." });
  const turma = await prisma.turma.findUnique({ where: { id: dados.data.turmaId }, select: turmaBasica });
  if (!turma) return res.status(404).json({ erro: "Turma não encontrada. Confira o identificador com seu professor." });
  try {
    await prisma.matricula.create({ data: { turmaId: turma.id, alunoId: req.usuario!.id }, select: { id: true } });
    return res.status(201).json(turma);
  } catch (erro) {
    if (erro instanceof Prisma.PrismaClientKnownRequestError) {
      if (erro.code === "P2002") return res.status(409).json({ erro: "Você já está matriculado nesta turma." });
      if (erro.code === "P2003") return res.status(404).json({ erro: "Turma ou aluno não encontrado. Atualize a página." });
    }
    throw erro;
  }
}

export async function minhasMatriculas(req: Request, res: Response) {
  const matriculas = await prisma.matricula.findMany({
    where: { alunoId: req.usuario!.id },
    orderBy: { turma: { nome: "asc" } },
    select: { turma: { select: turmaBasica } },
  });
  return res.json(matriculas.map(m => m.turma));
}

export async function listarAlunos(req: Request, res: Response) {
  const id = identificador.safeParse(req.params.id);
  if (!id.success) return res.status(400).json({ erro: "Identificador de turma inválido." });
  const turma = await prisma.turma.findFirst({
    where: { id: id.data, professorId: req.usuario!.id }, select: { id: true },
  });
  if (!turma) return res.status(404).json({ erro: "Turma não encontrada." });
  const matriculas = await prisma.matricula.findMany({
    where: { turmaId: turma.id }, orderBy: { aluno: { nome: "asc" } },
    select: { aluno: { select: { id: true, nome: true, email: true } } },
  });
  return res.json(matriculas.map(m => m.aluno));
}

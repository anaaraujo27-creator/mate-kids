import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../prisma";

const cadastroSchema = z.object({
  nome: z.string().min(2, "Nome muito curto"),
  email: z.string().email("Email inválido"),
  senha: z.string().min(6, "A senha precisa de pelo menos 6 caracteres"),
  role: z.enum(["ALUNO", "PROFESSOR"]),
});

export async function cadastrar(req: Request, res: Response) {
  const dados = cadastroSchema.safeParse(req.body);

  if (!dados.success) {
    return res.status(400).json({ erro: dados.error.issues[0].message });
  }

  const { nome, email, senha, role } = dados.data;

  const jaExiste = await prisma.usuario.findUnique({ where: { email } });
  if (jaExiste) {
    return res.status(409).json({ erro: "Já existe um usuário com esse email." });
  }

  const senhaHash = await bcrypt.hash(senha, 10);

  const usuario = await prisma.usuario.create({
    data: { nome, email, senhaHash, role },
  });

  const token = gerarToken(usuario.id, usuario.role);

  return res.status(201).json({
    usuario: { id: usuario.id, nome: usuario.nome, role: usuario.role },
    token,
  });
}

const loginSchema = z.object({
  email: z.string().email(),
  senha: z.string(),
});

export async function login(req: Request, res: Response) {
  const dados = loginSchema.safeParse(req.body);
  if (!dados.success) {
    return res.status(400).json({ erro: "Email ou senha inválidos." });
  }

  const { email, senha } = dados.data;

  const usuario = await prisma.usuario.findUnique({ where: { email } });
  if (!usuario) {
    return res.status(401).json({ erro: "Email ou senha incorretos." });
  }

  const senhaCorreta = await bcrypt.compare(senha, usuario.senhaHash);
  if (!senhaCorreta) {
    return res.status(401).json({ erro: "Email ou senha incorretos." });
  }

  const token = gerarToken(usuario.id, usuario.role);

  return res.json({
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      role: usuario.role,
      xp: usuario.xp,
      nivel: usuario.nivel,
    },
    token,
  });
}

function gerarToken(id: string, role: string) {
  return jwt.sign({ id, role }, process.env.JWT_SECRET!, { expiresIn: "7d" });
}

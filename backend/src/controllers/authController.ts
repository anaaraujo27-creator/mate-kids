import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../prisma";

const cadastroSchema = z.object({
  nome: z.string().trim().min(2, "Nome muito curto").max(100, "Nome muito longo"),
  nomeUsuario: z.string().trim().toLowerCase()
    .regex(/^[a-z][a-z0-9._-]{2,29}$/, "Usuário: use de 3 a 30 letras, números, ponto, hífen ou sublinhado, começando com letra")
    .refine(nome => !nome.startsWith("legado_"), "Esse prefixo de usuário está reservado"),
  senha: z.string().min(6, "A senha precisa de pelo menos 6 caracteres")
    .refine(senha => Buffer.byteLength(senha, "utf8") <= 72, "A senha deve ter no máximo 72 bytes"),
  role: z.enum(["ALUNO", "PROFESSOR"]),
});

export async function cadastrar(req: Request, res: Response) {
  const dados = cadastroSchema.safeParse(req.body);
  if (!dados.success) return res.status(400).json({ erro: dados.error.issues[0].message });
  const { nome, nomeUsuario, senha, role } = dados.data;
  if (await prisma.usuario.findUnique({ where: { nomeUsuario } })) {
    return res.status(409).json({ erro: "Já existe uma conta com esse usuário." });
  }
  const senhaHash = await bcrypt.hash(senha, 10);
  try {
    // E-mail não é coletado, mesmo se enviado por um cliente antigo.
    const usuario = await prisma.usuario.create({ data: { nome, nomeUsuario, senhaHash, role } });
    return res.status(201).json({
      usuario: { id: usuario.id, nome: usuario.nome, nomeUsuario: usuario.nomeUsuario, role: usuario.role },
      token: gerarToken(usuario.id, usuario.role),
    });
  } catch (erro) {
    // A restrição do banco também protege cadastros simultâneos.
    if (typeof erro === "object" && erro !== null && "code" in erro && erro.code === "P2002") {
      return res.status(409).json({ erro: "Já existe uma conta com esse usuário." });
    }
    throw erro;
  }
}

const loginSchema = z.object({
  identificador: z.string().trim().min(1).max(254).optional(),
  // Ponte para clientes e contas anteriores; cadastros novos não usam e-mail.
  email: z.string().min(1).max(254).optional(),
  senha: z.string().min(1),
}).refine(dados => Boolean(dados.identificador) !== Boolean(dados.email));

export async function login(req: Request, res: Response) {
  const dados = loginSchema.safeParse(req.body);
  if (!dados.success) return res.status(400).json({ erro: "Usuário ou senha inválidos." });
  const { senha } = dados.data;
  const identificador = dados.data.identificador ?? dados.data.email!;
  // Não normaliza e-mails legados: preserva a comparação original, sem aliases ambíguos.
  const where = identificador.includes("@") ? { email: identificador } : { nomeUsuario: identificador.toLowerCase() };
  const usuario = await prisma.usuario.findUnique({ where });
  if (!usuario || !(await bcrypt.compare(senha, usuario.senhaHash))) {
    return res.status(401).json({ erro: "Usuário ou senha incorretos." });
  }
  return res.json({
    usuario: { id: usuario.id, nome: usuario.nome, nomeUsuario: usuario.nomeUsuario, role: usuario.role, xp: usuario.xp, nivel: usuario.nivel },
    token: gerarToken(usuario.id, usuario.role),
  });
}

function gerarToken(id: string, role: string) {
  return jwt.sign({ id, role }, process.env.JWT_SECRET!, { expiresIn: "7d" });
}

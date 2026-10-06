// ==========================================================
// MIDDLEWARE DE AUTENTICAÇÃO
// ==========================================================
// Um "middleware" é uma função que roda ANTES do controller,
// interceptando a requisição. Aqui ele:
//   1. Lê o token JWT enviado no cabeçalho Authorization.
//   2. Verifica se o token é válido (não expirou, não foi forjado).
//   3. Se for válido, extrai o id e o papel (role) do usuário e
//      anexa esses dados em "req.usuario", para os controllers
//      usarem sem precisar consultar o banco de novo.
//   4. Se não for válido, bloqueia o acesso com erro 401.
// ==========================================================

import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

interface PayloadToken {
  id: string;
  role: "ALUNO" | "PROFESSOR";
}

// Extende o tipo Request do Express para aceitar "usuario"
declare global {
  namespace Express {
    interface Request {
      usuario?: PayloadToken;
    }
  }
}

export function autenticar(req: Request, res: Response, next: NextFunction) {
  const cabecalho = req.headers.authorization;

  if (!cabecalho) {
    return res.status(401).json({ erro: "Token não fornecido." });
  }

  // O cabeçalho vem no formato: "Bearer <token>"
  const [, token] = cabecalho.split(" ");

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as PayloadToken;
    req.usuario = payload;
    return next();
  } catch {
    return res.status(401).json({ erro: "Token inválido ou expirado." });
  }
}

// Middleware extra: garante que só PROFESSOR acesse certas rotas
// (ex: cadastrar questão, ver desempenho da turma).
export function somenteProfessor(req: Request, res: Response, next: NextFunction) {
  if (req.usuario?.role !== "PROFESSOR") {
    return res.status(403).json({ erro: "Acesso restrito a professores." });
  }
  return next();
}


export function somenteAluno(req: Request, res: Response, next: NextFunction) {
  if (req.usuario?.role !== "ALUNO") {
    return res.status(403).json({ erro: "Acesso restrito a alunos." });
  }
  return next();
}

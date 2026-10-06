// Envolve páginas que exigem login. Se não houver usuário no
// contexto, redireciona para a tela de login em vez de renderizar
// a página protegida.

import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { ReactNode } from "react";

export function RotaProtegida({ children, perfil }: { children: ReactNode; perfil: "ALUNO" | "PROFESSOR" }) {
  const { usuario } = useAuth();

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (usuario.role !== perfil) {
    return <Navigate to={usuario.role === "PROFESSOR" ? "/professor" : "/aluno"} replace />;
  }

  return <>{children}</>;
}


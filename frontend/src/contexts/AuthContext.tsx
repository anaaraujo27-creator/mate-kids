// ==========================================================
// CONTEXTO DE AUTENTICAÇÃO
// ==========================================================

import { createContext, useContext, useState, ReactNode } from "react";
import { api } from "../services/api";

export interface Usuario {
  id: string;
  nome: string;
  nomeUsuario?: string;
  role: "ALUNO" | "PROFESSOR";
  xp?: number;
  nivel?: number;
}

interface AuthContextType {
  usuario: Usuario | null;
  entrar: (identificador: string, senha: string) => Promise<Usuario>;
  sair: () => void;
  atualizarUsuario: (usuario: Usuario) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    const salvo = localStorage.getItem("@plataforma:usuario");

    return salvo ? JSON.parse(salvo) : null;
  });

  async function entrar(identificador: string, senha: string) {
    const resposta = await api.login(identificador, senha);

    localStorage.setItem("@plataforma:token", resposta.token);
    localStorage.setItem(
      "@plataforma:usuario",
      JSON.stringify(resposta.usuario)
    );

    setUsuario(resposta.usuario);
    return resposta.usuario;
  }

  function atualizarUsuario(usuarioAtualizado: Usuario) {
    localStorage.setItem(
      "@plataforma:usuario",
      JSON.stringify(usuarioAtualizado)
    );

    setUsuario(usuarioAtualizado);
  }

  function sair() {
    localStorage.removeItem("@plataforma:token");
    localStorage.removeItem("@plataforma:usuario");

    setUsuario(null);
  }

  return (
    <AuthContext.Provider
      value={{
        usuario,
        entrar,
        sair,
        atualizarUsuario,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Hook customizado
export function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error(
      "useAuth precisa estar dentro de <AuthProvider>"
    );
  }

  return contexto;
}

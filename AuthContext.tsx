// ==========================================================
// CONTEXTO DE AUTENTICAÇÃO
// ==========================================================
// O React Context evita "prop drilling" (passar o usuário logado
// manualmente por cada componente). Qualquer página, com
// useAuth(), sabe quem está logado e qual o papel (aluno/professor).
// ==========================================================

import { createContext, useContext, useState, ReactNode } from "react";
import { api } from "../services/api";

interface Usuario {
  id: string;
  nome: string;
  role: "ALUNO" | "PROFESSOR";
  xp?: number;
  nivel?: number;
}

interface AuthContextType {
  usuario: Usuario | null;
  entrar: (email: string, senha: string) => Promise<void>;
  sair: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    const salvo = localStorage.getItem("@plataforma:usuario");
    return salvo ? JSON.parse(salvo) : null;
  });

  async function entrar(email: string, senha: string) {
    const resposta = await api.login(email, senha);
    localStorage.setItem("@plataforma:token", resposta.token);
    localStorage.setItem("@plataforma:usuario", JSON.stringify(resposta.usuario));
    setUsuario(resposta.usuario);
  }

  function sair() {
    localStorage.removeItem("@plataforma:token");
    localStorage.removeItem("@plataforma:usuario");
    setUsuario(null);
  }

  return (
    <AuthContext.Provider value={{ usuario, entrar, sair }}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook customizado: em vez de importar useContext + AuthContext em
// toda página, basta chamar useAuth().
export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error("useAuth precisa estar dentro de <AuthProvider>");
  return contexto;
}

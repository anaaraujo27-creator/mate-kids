import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export function NavegacaoAutenticada() {
  const { usuario, sair } = useAuth();
  const navigate = useNavigate();
  return (
    <nav aria-label="Navegação autenticada" className="flex flex-wrap items-center gap-4 mb-6 rounded-2xl bg-white p-4 shadow-sm text-purple-700">
      <Link to="/">Início</Link>
      {usuario?.role === "ALUNO" ? <>
        <Link to="/aluno">Aprender</Link>
        <Link to="/progresso">Meu progresso</Link>
        <Link to="/aluno/turmas">Minhas turmas</Link>
      </> : <>
        <Link to="/professor/turmas">Turmas</Link>
        <span>Desempenho — Em breve</span>
        <span>Atividades — Em breve</span>
      </>}
      <button type="button" className="font-bold" onClick={() => { sair(); navigate("/"); }}>Sair</button>
    </nav>
  );
}

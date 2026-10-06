import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { NavegacaoAutenticada } from "../../components/NavegacaoAutenticada";

export function AreaProfessor() {
  const { usuario } = useAuth();
  return (
    <div className="area-professor">
      <NavegacaoAutenticada />
      <header><div>
        <h1>Olá, {usuario?.nome} 👋</h1>
        <p>Acompanhe aqui os recursos do professor no Mate Kids.</p>
      </div></header>
      <section className="jogos-grid mt-6" aria-label="Recursos do professor">
        {[
          ["Turmas", "Crie e consulte suas turmas."],
          ["Desempenho dos alunos", "Acompanhe a evolução da aprendizagem."],
          ["Atividades", "Prepare atividades para seus alunos."],
        ].map(([titulo, descricao]) => (
          <article className="jogo-card" key={titulo}>
            <h2>{titulo}</h2><p>{descricao}</p>
            {titulo === "Turmas" ? (
              <Link to="/professor/turmas" className="text-purple-700 font-bold">Abrir minhas turmas →</Link>
            ) : <span className="text-purple-700 font-bold">Em breve</span>}
          </article>
        ))}
      </section>
    </div>
  );
}

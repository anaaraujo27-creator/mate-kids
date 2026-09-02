import { useAuth } from "../../contexts/AuthContext";

export function AreaProfessor() {
  const { usuario } = useAuth();

  return (
    <div className="area-professor">
      <h1>Painel do professor {usuario?.nome}</h1>

      {/* Próximas etapas: lista de alunos da turma, gráfico de
          desempenho (Recharts) e ranking de conteúdos com mais erro. */}
    </div>
  );
}

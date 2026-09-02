import { useAuth } from "../../contexts/AuthContext";

export function AreaAluno() {
  const { usuario } = useAuth();

  return (
    <div className="area-aluno">
      <header>
        <h1>Olá, {usuario?.nome}</h1>
        <div className="resumo-gamificacao">
          <span>Nível {usuario?.nivel ?? 1}</span>
          <span>{usuario?.xp ?? 0} XP</span>
        </div>
      </header>

      {/* Aqui entram, em etapas futuras: cards de jogos (Tangram, Quiz,
          Desafios de lógica), lista de conquistas e barra de progresso
          por conteúdo. Este arquivo é o ponto de partida da área do aluno. */}

      <section className="lista-jogos">
        <h2>Jogos disponíveis</h2>
        {/* <CardJogo nome="Tangram virtual" /> etc. */}
      </section>
    </div>
  );
}

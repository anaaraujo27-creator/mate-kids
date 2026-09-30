import { useAuth } from "./AuthContext";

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

      <section className="lista-jogos">
        <h2>Jogos disponíveis</h2>
      </section>
    </div>
  );
}

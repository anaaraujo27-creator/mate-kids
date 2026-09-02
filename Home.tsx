import { Link } from "react-router-dom";

export function Home() {
  return (
    <div className="pagina-home">
      <h1>Mate Kids</h1>
      <p>
        Uma plataforma que ensina matemática através de jogos, desafios e
        explicações passo a passo — em vez de simplesmente dizer se você
        errou, ela te ajuda a descobrir o caminho certo.
      </p>

      <Link to="/cadastro">
        <button>Começar agora</button>
      </Link>

      <section className="apresentacao-jogos">
        <h2>Jogos e atividades</h2>
        <ul>
          <li>Tangram virtual</li>
          <li>Quiz matemático</li>
          <li>Desafios de raciocínio lógico</li>
          <li>Jogo de operações matemáticas</li>
        </ul>
      </section>
    </div>
  );
}

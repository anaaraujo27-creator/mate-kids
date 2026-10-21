import { Link } from "react-router-dom";

export function Home() {
  return (
    <div className="pagina-home">
      <header className="home-header">
        <img
          src="/logo-mate-kids-completa.png"
          alt="Mate Kids - Aprender matemática pode ser divertido!"
          className="home-logo"
        />
      </header>

      <main className="home-conteudo">
        <section className="home-apresentacao">
          <div className="home-texto">
            <span className="home-badge">🎮 Aprenda brincando</span>

            <h1>
              Aprender matemática
              <br />
              pode ser <span>divertido!</span>
            </h1>

            <p>
              Uma plataforma que ensina matemática através de jogos,
              desafios e explicações passo a passo. Em vez de simplesmente
              dizer se você errou, o Mate Kids ajuda você a descobrir o
              caminho certo.
            </p>

            <div className="home-botoes">
              <Link to="/cadastro">
                <button className="botao-principal">
                  🚀 Começar agora
                </button>
              </Link>

              <Link to="/login">
                <button className="botao-secundario">
                  Já tenho uma conta
                </button>
              </Link>
            </div>
          </div>

          <div className="home-destaque">
            <div className="home-card">
              <div className="home-card-icone">🧮</div>

              <h2>Aprenda do seu jeito!</h2>

              <p>
                Resolva desafios, receba dicas e avance no seu ritmo.
              </p>

              <div className="home-simbolos">
                <span>+</span>
                <span>−</span>
                <span>×</span>
                <span>÷</span>
              </div>
            </div>
          </div>
        </section>

        <section className="apresentacao-jogos">
          <div className="secao-titulo">
            <span>✨</span>
            <div>
              <h2>Jogos e atividades</h2>
              <p>Aprenda matemática de uma maneira diferente.</p>
            </div>
          </div>

          <div className="jogos-grid">
            <div className="jogo-card">
              <span className="jogo-icone">🧩</span>
              <h3>Tangram virtual</h3>
              <p>Explore formas e desenvolva seu raciocínio.</p>
            </div>

            <div className="jogo-card">
              <span className="jogo-icone">🎯</span>
              <h3>Quiz matemático</h3>
              <p>Teste seus conhecimentos em desafios divertidos.</p>
            </div>

            <div className="jogo-card">
              <span className="jogo-icone">🧠</span>
              <h3>Raciocínio lógico</h3>
              <p>Resolva problemas e encontre diferentes caminhos.</p>
            </div>

            <div className="jogo-card">
              <span className="jogo-icone">🔢</span>
              <h3>Operações</h3>
              <p>Pratique matemática com desafios interativos.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <p>💜 Mate Kids — Matemática de um jeito divertido!</p>
      </footer>
    </div>
  );
}

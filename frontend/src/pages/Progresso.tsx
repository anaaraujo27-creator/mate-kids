import { NavegacaoAutenticada } from "../components/NavegacaoAutenticada";
import { useEffect, useState } from "react";
import { api } from "../services/api";
import { useAuth } from "../contexts/AuthContext";

interface ConteudoProgresso {
  id: string;
  nome: string;
  percentual: number;
  questoes: number;
  respondidas: number;
  acertadas: number;
}

interface DadosProgresso {
  usuario?: {
    id?: string;
    nome?: string;
    xp?: number;
    nivel?: number;
  };

  estatisticas?: {
    totalTentativas?: number;
    questoesRespondidas?: number;
    totalAcertos?: number;
    taxaAcerto?: number;
    totalDicas?: number;
  };

  conteudos?: ConteudoProgresso[];
}

export function Progresso() {
  const { usuario } = useAuth();

  const [dados, setDados] = useState<DadosProgresso | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    async function carregarProgresso() {
      try {
        setCarregando(true);
        setErro(null);

        const resposta = await api.buscarProgresso();

        console.log("Dados de progresso recebidos:", resposta);

        setDados(resposta);
      } catch (err) {
        console.error("Erro ao carregar progresso:", err);

        setErro(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar seu progresso."
        );
      } finally {
        setCarregando(false);
      }
    }

    carregarProgresso();
  }, []);

  if (carregando) {
    return (
      <main className="pagina-progresso">
      <NavegacaoAutenticada />
        <div className="progresso-container">
          <div className="progresso-carregando">
            <div className="progresso-icone">📊</div>
            <h1>Carregando seu progresso...</h1>
            <p>Estamos preparando seus resultados.</p>
          </div>
        </div>
      </main>
    );
  }

  if (erro) {
    return (
      <main className="pagina-progresso">
      <NavegacaoAutenticada />
        <div className="progresso-container">
          <div className="progresso-erro">
            <div className="progresso-icone">⚠️</div>

            <h1>Não foi possível carregar o progresso</h1>

            <p>{erro}</p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="botao-progresso"
            >
              Tentar novamente
            </button>
          </div>
        </div>
      </main>
    );
  }

  const estatisticas = dados?.estatisticas ?? {};

  const questoesRespondidas = Number(
    estatisticas.questoesRespondidas ?? 0
  );

  const acertos = Number(
    estatisticas.totalAcertos ?? 0
  );

  const taxaAcerto = Number(
    estatisticas.taxaAcerto ?? 0
  );

  const dicasUsadas = Number(
    estatisticas.totalDicas ?? 0
  );

  const nome =
    dados?.usuario?.nome ??
    usuario?.nome ??
    "Aluno";

  const xp = Number(
    dados?.usuario?.xp ??
    usuario?.xp ??
    0
  );

  const nivel = Number(
    dados?.usuario?.nivel ??
    usuario?.nivel ??
    1
  );

  const listaConteudos = Array.isArray(dados?.conteudos)
    ? dados.conteudos
    : [];

  return (
    <main className="pagina-progresso">
      <NavegacaoAutenticada />
      <div className="progresso-container">

        <header className="progresso-header">
          <div>
            <h1>📊 Meu progresso</h1>

            <p>
              Olá, {nome}! Continue aprendendo e evoluindo!
            </p>
          </div>

          <div className="progresso-badges">
            <span className="progresso-badge">
              ⭐ {xp} XP
            </span>

            <span className="progresso-badge">
              🏆 Nível {nivel}
            </span>
          </div>
        </header>

        <section className="progresso-estatisticas">

          <div className="estatistica-card">
            <span className="estatistica-icone">
              📝
            </span>

            <strong>
              {questoesRespondidas}
            </strong>

            <span>
              Questões respondidas
            </span>
          </div>

          <div className="estatistica-card">
            <span className="estatistica-icone">
              🎯
            </span>

            <strong>
              {acertos}
            </strong>

            <span>
              Acertos
            </span>
          </div>

          <div className="estatistica-card">
            <span className="estatistica-icone">
              📈
            </span>

            <strong>
              {taxaAcerto}%
            </strong>

            <span>
              Taxa de acerto
            </span>
          </div>

          <div className="estatistica-card">
            <span className="estatistica-icone">
              💡
            </span>

            <strong>
              {dicasUsadas}
            </strong>

            <span>
              Dicas utilizadas
            </span>
          </div>

        </section>

        <section className="progresso-conteudos">

          <h2>
            📚 Seu progresso por conteúdo
          </h2>

          {listaConteudos.length === 0 ? (
            <div className="sem-conteudos">
              <div>📖</div>

              <h3>
                Nenhum conteúdo iniciado ainda
              </h3>

              <p>
                Responda algumas questões para começar
                a acompanhar seu progresso.
              </p>
            </div>
          ) : (
            <div className="lista-progresso">

              {listaConteudos.map((conteudo) => {

                const total = Number(
                  conteudo.questoes ?? 0
                );

                const respondidas = Number(
                  conteudo.respondidas ?? 0
                );

                const acertadas = Number(
                  conteudo.acertadas ?? 0
                );

                const percentual = Math.max(
                  0,
                  Math.min(
                    100,
                    Number(conteudo.percentual ?? 0)
                  )
                );

                return (
                  <article
                    className="conteudo-progresso"
                    key={conteudo.id}
                  >

                    <div className="conteudo-progresso-topo">

                      <strong>
                        {conteudo.nome}
                      </strong>

                      <span>
                        {percentual}%
                      </span>

                    </div>

                    <div className="barra-progresso">

                      <div
                        className="barra-progresso-preenchida"
                        style={{
                          width: `${percentual}%`,
                        }}
                      />

                    </div>

                    <p>
                      {acertadas} acertos de{" "}
                      {respondidas} questões respondidas
                    </p>

                    <small>
                      {total} questões disponíveis
                    </small>

                  </article>
                );
              })}

            </div>
          )}

        </section>

      </div>
    </main>
  );
}

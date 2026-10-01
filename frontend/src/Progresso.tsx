import { useEffect, useState } from "react";
import { api } from "../services/api";

interface ProgressoConteudo {
  id: string;
  nome: string;
  totalQuestoes: number;
  questoesRespondidas: number;
  acertos: number;
  percentual: number;
}

interface DadosProgresso {
  usuario: {
    nome: string;
    xp: number;
    nivel: number;
  };
  resumo: {
    questoesRespondidas: number;
    acertos: number;
    taxaAcerto: number;
    dicasUsadas: number;
  };
  porConteudo: ProgressoConteudo[];
}

export function Progresso() {
  const [dados, setDados] = useState<DadosProgresso | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    async function carregarProgresso() {
      try {
        const resposta = await api.buscarProgresso();
        setDados(resposta);
      } catch (err) {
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
      <main
        style={{
          minHeight: "100vh",
          background: "#f8fafc",
          padding: "40px 20px",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div
          style={{
            maxWidth: "900px",
            margin: "0 auto",
            textAlign: "center",
            padding: "80px 20px",
          }}
        >
          <div style={{ fontSize: "42px", marginBottom: "15px" }}>📊</div>
          <h2 style={{ margin: 0, color: "#1e293b" }}>
            Carregando seu progresso...
          </h2>
          <p style={{ color: "#64748b" }}>
            Estamos preparando suas informações.
          </p>
        </div>
      </main>
    );
  }

  if (erro || !dados) {
    return (
      <main
        style={{
          minHeight: "100vh",
          background: "#f8fafc",
          padding: "40px 20px",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div
          style={{
            maxWidth: "700px",
            margin: "0 auto",
            background: "#ffffff",
            borderRadius: "20px",
            padding: "35px",
            textAlign: "center",
            boxShadow: "0 8px 25px rgba(15, 23, 42, 0.08)",
          }}
        >
          <div style={{ fontSize: "45px" }}>😕</div>
          <h2 style={{ color: "#1e293b" }}>
            Não conseguimos carregar seu progresso
          </h2>
          <p style={{ color: "#64748b" }}>
            {erro || "Tente atualizar a página."}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#f8fafc",
        padding: "35px 20px 60px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: "1000px",
          margin: "0 auto",
        }}
      >
        {/* Cabeçalho */}
        <header
          style={{
            background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
            color: "#ffffff",
            borderRadius: "24px",
            padding: "30px",
            marginBottom: "25px",
            boxShadow: "0 10px 30px rgba(99, 102, 241, 0.22)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "20px",
              flexWrap: "wrap",
            }}
          >
            <div>
              <div
                style={{
                  fontSize: "15px",
                  opacity: 0.9,
                  marginBottom: "7px",
                }}
              >
                📊 Meu progresso
              </div>

              <h1
                style={{
                  margin: 0,
                  fontSize: "30px",
                }}
              >
                Continue aprendendo, {dados.usuario.nome}! 👋
              </h1>

              <p
                style={{
                  margin: "10px 0 0",
                  opacity: 0.9,
                  fontSize: "16px",
                }}
              >
                Cada desafio é uma nova oportunidade de aprender.
              </p>
            </div>

            <div
              style={{
                display: "flex",
                gap: "10px",
                flexWrap: "wrap",
              }}
            >
              <div
                style={{
                  background: "rgba(255,255,255,0.18)",
                  borderRadius: "14px",
                  padding: "12px 18px",
                  fontWeight: "bold",
                }}
              >
                ⭐ {dados.usuario.xp} XP
              </div>

              <div
                style={{
                  background: "rgba(255,255,255,0.18)",
                  borderRadius: "14px",
                  padding: "12px 18px",
                  fontWeight: "bold",
                }}
              >
                🏆 Nível {dados.usuario.nivel}
              </div>
            </div>
          </div>
        </header>

        {/* Indicadores */}
        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
            gap: "16px",
            marginBottom: "30px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "18px",
              padding: "22px",
              boxShadow: "0 5px 18px rgba(15, 23, 42, 0.06)",
            }}
          >
            <div style={{ fontSize: "28px" }}>📝</div>
            <div
              style={{
                color: "#64748b",
                marginTop: "8px",
                fontSize: "14px",
              }}
            >
              Questões respondidas
            </div>
            <strong
              style={{
                display: "block",
                fontSize: "28px",
                color: "#1e293b",
                marginTop: "4px",
              }}
            >
              {dados.resumo.questoesRespondidas}
            </strong>
          </div>

          <div
            style={{
              background: "#ffffff",
              borderRadius: "18px",
              padding: "22px",
              boxShadow: "0 5px 18px rgba(15, 23, 42, 0.06)",
            }}
          >
            <div style={{ fontSize: "28px" }}>🎯</div>
            <div
              style={{
                color: "#64748b",
                marginTop: "8px",
                fontSize: "14px",
              }}
            >
              Acertos
            </div>
            <strong
              style={{
                display: "block",
                fontSize: "28px",
                color: "#1e293b",
                marginTop: "4px",
              }}
            >
              {dados.resumo.acertos}
            </strong>
          </div>

          <div
            style={{
              background: "#ffffff",
              borderRadius: "18px",
              padding: "22px",
              boxShadow: "0 5px 18px rgba(15, 23, 42, 0.06)",
            }}
          >
            <div style={{ fontSize: "28px" }}>📈</div>
            <div
              style={{
                color: "#64748b",
                marginTop: "8px",
                fontSize: "14px",
              }}
            >
              Taxa de acerto
            </div>
            <strong
              style={{
                display: "block",
                fontSize: "28px",
                color: "#1e293b",
                marginTop: "4px",
              }}
            >
              {dados.resumo.taxaAcerto}%
            </strong>
          </div>

          <div
            style={{
              background: "#ffffff",
              borderRadius: "18px",
              padding: "22px",
              boxShadow: "0 5px 18px rgba(15, 23, 42, 0.06)",
            }}
          >
            <div style={{ fontSize: "28px" }}>💡</div>
            <div
              style={{
                color: "#64748b",
                marginTop: "8px",
                fontSize: "14px",
              }}
            >
              Dicas utilizadas
            </div>
            <strong
              style={{
                display: "block",
                fontSize: "28px",
                color: "#1e293b",
                marginTop: "4px",
              }}
            >
              {dados.resumo.dicasUsadas}
            </strong>
          </div>
        </section>

        {/* Progresso por conteúdo */}
        <section
          style={{
            background: "#ffffff",
            borderRadius: "22px",
            padding: "28px",
            boxShadow: "0 6px 22px rgba(15, 23, 42, 0.07)",
          }}
        >
          <div style={{ marginBottom: "25px" }}>
            <h2
              style={{
                margin: 0,
                color: "#1e293b",
                fontSize: "23px",
              }}
            >
              📚 Seu progresso por conteúdo
            </h2>

            <p
              style={{
                margin: "7px 0 0",
                color: "#64748b",
              }}
            >
              Veja quanto você já avançou em cada assunto.
            </p>
          </div>

          {dados.porConteudo.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "35px 10px",
                color: "#64748b",
              }}
            >
              <div style={{ fontSize: "40px" }}>📚</div>
              <p>
                Você ainda não respondeu questões suficientes para mostrar
                seu progresso.
              </p>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "22px",
              }}
            >
              {dados.porConteudo.map((conteudo) => {
                const percentual = Math.min(
                  100,
                  Math.max(0, conteudo.percentual)
                );

                return (
                  <div key={conteudo.id}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "15px",
                        marginBottom: "9px",
                      }}
                    >
                      <div>
                        <strong
                          style={{
                            color: "#1e293b",
                            fontSize: "17px",
                          }}
                        >
                          {conteudo.nome}
                        </strong>

                        <div
                          style={{
                            color: "#64748b",
                            fontSize: "13px",
                            marginTop: "4px",
                          }}
                        >
                          {conteudo.questoesRespondidas} de{" "}
                          {conteudo.totalQuestoes} questões respondidas
                          {" • "}
                          {conteudo.acertos} acertos
                        </div>
                      </div>

                      <strong
                        style={{
                          color: "#6366f1",
                          fontSize: "18px",
                        }}
                      >
                        {percentual}%
                      </strong>
                    </div>

                    <div
                      style={{
                        height: "12px",
                        background: "#e2e8f0",
                        borderRadius: "999px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${percentual}%`,
                          height: "100%",
                          background:
                            "linear-gradient(90deg, #6366f1, #8b5cf6)",
                          borderRadius: "999px",
                          transition: "width 0.5s ease",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Mensagem final */}
        <div
          style={{
            marginTop: "22px",
            background: "#eef2ff",
            borderRadius: "18px",
            padding: "20px",
            textAlign: "center",
            color: "#4338ca",
          }}
        >
          🌟 <strong>Continue assim!</strong> No Mate Kids, aprender é uma
          jornada. Cada questão respondida ajuda você a evoluir.
        </div>
      </div>
    </main>
  );
}
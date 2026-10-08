import { NavegacaoAutenticada } from "../../components/NavegacaoAutenticada";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { api } from "../../services/api";
import { QuestaoInterativa } from "../../QuestaoInterativa";

interface Questao {
  id: string;
  enunciado: string;
  dificuldade: string;
  pontos: number;
  conteudo: {
    id: string;
    nome: string;
  };
}

export function AreaAluno() {
  const { usuario } = useAuth();
  const [parametros] = useSearchParams();
  const conteudo = parametros.get("conteudo") || undefined;

  const [questoes, setQuestoes] = useState<Questao[]>([]);
  const [questaoAtual, setQuestaoAtual] = useState<Questao | null>(null);
  const [numeroDesafio, setNumeroDesafio] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [carregandoProxima, setCarregandoProxima] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function carregarQuestoes(): Promise<Questao[]> {
    return api.listarQuestoes(conteudo);
  }

  useEffect(() => {
    let ativo = true;
    async function iniciar() {
      try {
        setCarregando(true);
        setErro(null);
        setNumeroDesafio(1);
        setQuestaoAtual(null);

        const resposta = await carregarQuestoes();
        if (!ativo) return;
        setQuestoes(resposta);
        setQuestaoAtual(resposta[0] ?? null);
      } catch (err) {
        if (!ativo) return;
        console.error("Erro ao carregar questões:", err);
        setErro(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar as questões."
        );
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    iniciar();
    return () => { ativo = false; };
  }, [conteudo]);

  async function proximaQuestao() {
    try {
      setCarregandoProxima(true);
      setErro(null);

      const resposta = await carregarQuestoes();
      setQuestoes(resposta);

      if (resposta.length === 0) {
        setQuestaoAtual(null);
        return;
      }

      // O backend já reordenou a lista usando o histórico
      // atualizado do aluno. Aqui escolhemos uma questão
      // diferente da anterior sempre que possível.
      const novaQuestao =
        resposta.find(
          (questao) =>
            questao.id !== questaoAtual?.id
        ) ?? resposta[0];

      setQuestaoAtual(novaQuestao);
      setNumeroDesafio((atual) => atual + 1);
    } catch (err) {
      console.error(
        "Erro ao carregar próxima questão:",
        err
      );

      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar a próxima questão."
      );
    } finally {
      setCarregandoProxima(false);
    }
  }

  if (carregando) {
    return (
      <div className="area-aluno">
      <NavegacaoAutenticada />
        <section className="lista-jogos">
          <div className="questao-card">
            <h2>🧠 Preparando seu desafio...</h2>
            <p>
              Estamos analisando seu nível para escolher
              uma atividade adequada.
            </p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="area-aluno">
      <NavegacaoAutenticada />
      <header>
        <div>
          <h1>Olá, {usuario?.nome} 👋</h1>
          <p
            style={{
              marginTop: "6px",
              color: "#64748b",
            }}
          >
            O Mate Kids adapta os desafios ao seu desempenho.
          </p>
          <div className="home-botoes">
            <Link className="botao-principal" to="/aluno?conteudo=Frações">Estudar Frações</Link>
            {conteudo && <Link className="botao-secundario" to="/aluno">Todos os conteúdos</Link>}
          </div>
        </div>

        <div className="resumo-gamificacao">
          <span>🏆 Nível {usuario?.nivel ?? 1}</span>
          <span>⭐ {usuario?.xp ?? 0} XP</span>
        </div>
      </header>

      <section className="lista-jogos">
        <h2>🎮 Desafio de matemática</h2>

        {erro && (
          <div className="questao-erro">
            Não foi possível carregar as questões: {erro}
          </div>
        )}

        {!erro && questoes.length === 0 && (
          <div className="questao-card">
            <h3>📚 Nenhuma questão disponível</h3>
            <p>
              Ainda não há atividades cadastradas para este conteúdo.
            </p>
          </div>
        )}

        {questaoAtual && (
          <>
            <div className="questao-info">
              <span>
                📚 {questaoAtual.conteudo.nome}
              </span>

              <span>
                ⭐ {questaoAtual.pontos} pontos
              </span>

              <span>
                🎯 {questaoAtual.dificuldade}
              </span>
            </div>

            <div
              style={{
                textAlign: "center",
                marginTop: "14px",
                marginBottom: "8px",
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  padding: "7px 14px",
                  borderRadius: "999px",
                  background: "#f3e8ff",
                  color: "#7c3aed",
                  fontSize: "14px",
                  fontWeight: "700",
                }}
              >
                🧠 Desafio adaptativo
              </span>
            </div>

            <p
              style={{
                textAlign: "center",
                color: "#64748b",
                marginTop: "10px",
              }}
            >
              Desafio {numeroDesafio}
            </p>

            {carregandoProxima ? (
              <div
                className="questao-card"
                style={{
                  marginTop: "16px",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    fontSize: "32px",
                    marginBottom: "8px",
                  }}
                >
                  🧠
                </div>

                <strong>
                  Analisando seu desempenho...
                </strong>

                <p
                  style={{
                    marginTop: "6px",
                    color: "#64748b",
                  }}
                >
                  Escolhendo um desafio para você.
                </p>
              </div>
            ) : (
              <QuestaoInterativa
                key={questaoAtual.id}
                questaoId={questaoAtual.id}
                enunciado={questaoAtual.enunciado}
                onProximaQuestao={proximaQuestao}
              />
            )}
          </>
        )}
      </section>
    </div>
  );
}

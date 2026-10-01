// ==========================================================
// QUESTÃO INTERATIVA — coração do diferencial do projeto
// ==========================================================

import { useState } from "react";
import { api } from "./services/api";
import { useAuth } from "./contexts/AuthContext";

interface Props {
  questaoId: string;
  enunciado: string;
  onProximaQuestao: () => void;
}

export function QuestaoInterativa({
  questaoId,
  enunciado,
  onProximaQuestao,
}: Props) {
  const { atualizarUsuario } = useAuth();

  const [resposta, setResposta] = useState("");
  const [dicasMostradas, setDicasMostradas] = useState<string[]>([]);
  const [explicacaoFinal, setExplicacaoFinal] = useState<string | null>(null);
  const [acertou, setAcertou] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [xpGanho, setXpGanho] = useState<number | null>(null);

  async function handleResponder() {
    if (!resposta.trim()) return;

    setCarregando(true);

    try {
      const resultado = await api.responderQuestao(
        questaoId,
        resposta,
        dicasMostradas.length
      );

      if (resultado.acertou) {
        setAcertou(true);

        if (resultado.usuario) {
          atualizarUsuario(resultado.usuario);
        }

        if (typeof resultado.xpGanho === "number") {
          setXpGanho(resultado.xpGanho);
        }
      } else if (resultado.dica) {
        setDicasMostradas((atual) => [
          ...atual,
          resultado.dica.texto,
        ]);

        setResposta("");
      } else if (resultado.explicacaoFinal) {
        setExplicacaoFinal(resultado.explicacaoFinal);
      }
    } catch (err) {
      console.error("Erro ao responder questão:", err);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="questao-card">
      <p className="questao-enunciado">
        {enunciado}
      </p>

      {/* Dicas progressivas */}
      {dicasMostradas.map((texto, indice) => (
        <div
          key={indice}
          className="questao-dica"
        >
          Dica {indice + 1}: {texto}
        </div>
      ))}

      {/* Resposta correta */}
      {acertou && (
        <div className="questao-sucesso">
          <strong>🎉 Resposta correta! Muito bem.</strong>

          {xpGanho !== null && (
            <p>
              ⭐ Você ganhou <strong>{xpGanho} XP!</strong>
            </p>
          )}

          <button
            onClick={onProximaQuestao}
            style={{
              marginTop: "12px",
              background: "#2563eb",
              color: "white",
              border: "none",
              borderRadius: "10px",
              padding: "10px 18px",
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            ➡️ Próxima questão
          </button>
        </div>
      )}

      {/* Explicação final */}
      {explicacaoFinal && (
        <div className="questao-explicacao">
          <strong>Resolução passo a passo:</strong>
          <p>{explicacaoFinal}</p>

          <button
            onClick={onProximaQuestao}
            style={{
              marginTop: "12px",
              background: "#2563eb",
              color: "white",
              border: "none",
              borderRadius: "10px",
              padding: "10px 18px",
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            ➡️ Próxima questão
          </button>
        </div>
      )}

      {/* Campo de resposta */}
      {!acertou && !explicacaoFinal && (
        <div className="questao-input-area">
          <input
            value={resposta}
            onChange={(e) => setResposta(e.target.value)}
            placeholder="Digite sua resposta"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleResponder();
              }
            }}
          />

          <button
            onClick={handleResponder}
            disabled={carregando}
          >
            {carregando ? "Verificando..." : "Responder"}
          </button>
        </div>
      )}
    </div>
  );
}
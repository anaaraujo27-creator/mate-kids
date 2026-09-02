// ==========================================================
// QUESTÃO INTERATIVA — coração do diferencial do projeto
// ==========================================================
// Fluxo:
//   1. Aluno digita uma resposta e clica em "Responder".
//   2. Se acertou -> mostra mensagem de sucesso e ganha XP.
//   3. Se errou -> o backend devolve UMA dica por vez (a próxima
//      disponível). O componente guarda a lista de dicas já
//      mostradas e vai empilhando na tela.
//   4. Quando as dicas acabam, o backend devolve a explicação
//      passo a passo completa, encerrando a questão.
// A resposta certa NUNCA é entregue de imediato — sempre passa
// pelo caminho de dicas primeiro.
// ==========================================================

import { useState } from "react";
import { api } from "../services/api";

interface Props {
  questaoId: string;
  enunciado: string;
}

export function QuestaoInterativa({ questaoId, enunciado }: Props) {
  const [resposta, setResposta] = useState("");
  const [dicasMostradas, setDicasMostradas] = useState<string[]>([]);
  const [explicacaoFinal, setExplicacaoFinal] = useState<string | null>(null);
  const [acertou, setAcertou] = useState(false);
  const [carregando, setCarregando] = useState(false);

  async function handleResponder() {
    if (!resposta.trim()) return;
    setCarregando(true);

    try {
      const resultado = await api.responderQuestao(
        questaoId,
        resposta,
        dicasMostradas.length // quantas dicas já foram usadas nessa tentativa
      );

      if (resultado.acertou) {
        setAcertou(true);
      } else if (resultado.dica) {
        // Empilha a nova dica na lista de dicas já exibidas
        setDicasMostradas((atual) => [...atual, resultado.dica.texto]);
        setResposta(""); // limpa o campo para nova tentativa
      } else if (resultado.explicacaoFinal) {
        setExplicacaoFinal(resultado.explicacaoFinal);
      }
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="questao-card">
      <p className="questao-enunciado">{enunciado}</p>

      {/* Lista de dicas já reveladas, em ordem */}
      {dicasMostradas.map((texto, indice) => (
        <div key={indice} className="questao-dica">
          Dica {indice + 1}: {texto}
        </div>
      ))}

      {acertou && (
        <div className="questao-sucesso">Resposta correta! Muito bem.</div>
      )}

      {explicacaoFinal && (
        <div className="questao-explicacao">
          <strong>Resolução passo a passo:</strong>
          <p>{explicacaoFinal}</p>
        </div>
      )}

      {/* Enquanto não acertou e ainda não chegou na explicação final,
          o aluno pode continuar tentando */}
      {!acertou && !explicacaoFinal && (
        <div className="questao-input-area">
          <input
            value={resposta}
            onChange={(e) => setResposta(e.target.value)}
            placeholder="Digite sua resposta"
          />
          <button onClick={handleResponder} disabled={carregando}>
            {carregando ? "Verificando..." : "Responder"}
          </button>
        </div>
      )}
    </div>
  );
}

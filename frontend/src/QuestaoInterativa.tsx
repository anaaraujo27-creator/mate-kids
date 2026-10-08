// ==========================================================
// QUESTÃO INTERATIVA — coração do diferencial do projeto
// ==========================================================

import { useEffect, useRef, useState } from "react";
import { api, ErroApi, ResolucaoAluno } from "./services/api";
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
  const [carregando, setCarregando] = useState(true);
  const [resolucaoId, setResolucaoId] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [retomada, setRetomada] = useState(0);
  const ocupado = useRef(true);
  const envio = useRef<{ resposta: string; requisicaoId: string } | null>(null);
  const [xpGanho, setXpGanho] = useState<number | null>(null);

  function restaurarResolucao(dados: ResolucaoAluno) {
    setResolucaoId(dados.id);
    setDicasMostradas(dados.dicas.map(dica => dica.texto));
    setAcertou(dados.estado === "ACERTO");
    setExplicacaoFinal(dados.explicacaoFinal ?? null);
    setXpGanho(dados.xpGanho ?? null);
  }

  useEffect(() => {
    let ativo = true;
    ocupado.current = true; setCarregando(true); setErro(null);
    api.iniciarResolucao(questaoId).then(dados => {
      if (!ativo) return;
      restaurarResolucao(dados);
    }).catch(e => {
      if (ativo) setErro(e instanceof Error ? e.message : "Não foi possível retomar a questão.");
    }).finally(() => {
      if (ativo) { ocupado.current = false; setCarregando(false); }
    });
    return () => { ativo = false; };
  }, [questaoId, retomada]);

  async function handleResponder() {
    if (ocupado.current || !resolucaoId || acertou || explicacaoFinal || !resposta.trim()) return;
    ocupado.current = true; setCarregando(true); setErro(null);
    // Em falha de rede, o próximo envio reutiliza a mesma operação e resposta.
    envio.current ??= { resposta, requisicaoId: crypto.randomUUID() };
    try {
      const resultado = await api.responderResolucao(resolucaoId, envio.current.resposta, envio.current.requisicaoId);
      envio.current = null;
      if (resultado.usuario) atualizarUsuario(resultado.usuario);
      if (resultado.acertou) {
        setAcertou(true);
        if (typeof resultado.xpGanho === "number") setXpGanho(resultado.xpGanho);
      } else if (resultado.dica) {
        setDicasMostradas(atual => [...atual, resultado.dica.texto]);
        setResposta("");
      } else if (resultado.explicacaoFinal) {
        setExplicacaoFinal(resultado.explicacaoFinal);
      }
    } catch (e) {
      if (e instanceof ErroApi && e.status === 409) {
        // Consulta o estado real: não repete o POST nem inicia outra resolução.
        envio.current = null;
        try {
          restaurarResolucao(await api.recuperarResolucao(resolucaoId));
          setResposta("");
        } catch (falha) {
          setErro(falha instanceof Error ? falha.message : "Não foi possível recuperar a questão.");
        }
      } else {
        setErro(e instanceof Error ? e.message : "Não foi possível enviar. Tente novamente.");
      }
    } finally {
      ocupado.current = false; setCarregando(false);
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

      {erro && <div role="alert" className="questao-erro">
        {erro}
        {!resolucaoId && <button onClick={() => setRetomada(n => n + 1)} disabled={carregando}>Tentar novamente</button>}
      </div>}

      {/* Campo de resposta */}
      {!acertou && !explicacaoFinal && (
        <div className="questao-input-area">
          <input
            disabled={carregando || !resolucaoId || !!envio.current}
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
            disabled={carregando || !resolucaoId}
          >
            {carregando ? "Verificando..." : "Responder"}
          </button>
        </div>
      )}
    </div>
  );
}

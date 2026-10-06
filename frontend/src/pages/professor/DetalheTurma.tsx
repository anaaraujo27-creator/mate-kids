import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { NavegacaoAutenticada } from "../../components/NavegacaoAutenticada";
import { api, Turma } from "../../services/api";

export function DetalheTurma() {
  const { id } = useParams();
  const [turma, setTurma] = useState<Turma | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    let ativo = true;
    setCarregando(true); setErro(null); setTurma(null);
    if (!id) { setErro("Turma não encontrada."); setCarregando(false); return; }
    api.buscarTurma(id)
      .then(dados => { if (ativo) setTurma(dados); })
      .catch(e => { if (ativo) setErro(e instanceof Error ? e.message : "Não foi possível carregar a turma."); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [id, tentativa]);
  return (
    <main className="area-professor">
      <NavegacaoAutenticada />
      <Link to="/professor/turmas" className="text-purple-700 font-bold">← Minhas Turmas</Link>
      <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm break-words" aria-busy={carregando}>
        {carregando ? <p role="status">Carregando turma...</p> : erro ? <>
          <p role="alert" className="text-red-700">{erro}</p>
          <button type="button" className="mt-3 text-purple-700 font-bold" onClick={() => setTentativa(t => t + 1)}>Tentar novamente</button>
        </> : turma && <>
          <h1 className="text-2xl font-bold text-purple-700">{turma.nome}</h1>
          <p className="mt-3">Esta é sua turma no Mate Kids.</p>
          <p className="mt-2 text-slate-600">A matrícula de alunos estará disponível em uma próxima etapa.</p>
        </>}
      </section>
    </main>
  );
}

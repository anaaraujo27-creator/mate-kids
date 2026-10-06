import { FormEvent, useEffect, useState } from "react";
import { NavegacaoAutenticada } from "../../components/NavegacaoAutenticada";
import { api, Turma } from "../../services/api";

export function MinhasTurmasAluno() {
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [identificador, setIdentificador] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erroLista, setErroLista] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    let ativo = true;
    setCarregando(true); setErroLista(null);
    api.minhasTurmas().then(dados => { if (ativo) setTurmas(dados); })
      .catch(e => { if (ativo) setErroLista(e instanceof Error ? e.message : "Não foi possível carregar suas turmas."); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [tentativa]);
  async function entrar(evento: FormEvent) {
    evento.preventDefault(); setErro(null); setSucesso(null);
    if (!identificador.trim()) { setErro("Informe o identificador da turma."); return; }
    setEnviando(true);
    try {
      const turma = await api.matricular(identificador.trim());
      setSucesso(`Você entrou na turma ${turma.nome}!`); setIdentificador("");
      setTentativa(t => t + 1);
    } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível entrar na turma."); }
    finally { setEnviando(false); }
  }
  return <main className="area-professor">
    <NavegacaoAutenticada />
    <h1 className="text-2xl font-bold text-purple-700">Minhas turmas</h1>
    <form onSubmit={entrar} className="my-6 rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold text-purple-700">Entrar em uma turma</h2>
      <p className="my-3">Peça ao seu professor o identificador da turma.</p>
      <label htmlFor="turma-id" className="block font-bold">Identificador da turma</label>
      <input id="turma-id" value={identificador} onChange={e => setIdentificador(e.target.value)} required disabled={enviando} autoCapitalize="none" autoCorrect="off" className="mt-2 w-full rounded-xl border border-purple-200 p-3" />
      <button disabled={enviando} className="mt-4 rounded-xl bg-purple-700 px-5 py-3 font-bold text-white disabled:opacity-50">{enviando ? "Entrando..." : "Entrar na turma"}</button>
      {erro && <p role="alert" className="mt-3 text-red-700">{erro}</p>}
      {sucesso && <p role="status" className="mt-3 text-purple-700">{sucesso}</p>}
    </form>
    <section aria-busy={carregando}>
      {carregando ? <p role="status">Carregando suas turmas...</p> : erroLista ? <>
        <p role="alert" className="text-red-700">{erroLista}</p>
        <button onClick={() => setTentativa(t => t + 1)} className="mt-3 font-bold text-purple-700">Tentar novamente</button>
      </> : turmas.length === 0 ? <p className="rounded-2xl bg-white p-6">Você ainda não participa de uma turma. Use o identificador recebido do professor para começar.</p> :
        <div className="jogos-grid">{turmas.map(t => <article key={t.id} className="jogo-card break-words"><h2 className="text-xl font-bold text-purple-700">{t.nome}</h2><p>Você está matriculado nesta turma.</p></article>)}</div>}
    </section>
  </main>;
}

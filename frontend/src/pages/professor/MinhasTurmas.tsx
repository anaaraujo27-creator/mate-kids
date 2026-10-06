import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { NavegacaoAutenticada } from "../../components/NavegacaoAutenticada";
import { api, Turma } from "../../services/api";

export function MinhasTurmas() {
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [nome, setNome] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [criando, setCriando] = useState(false);
  const [erroLista, setErroLista] = useState<string | null>(null);
  const [erroCriacao, setErroCriacao] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  async function carregarTurmas() {
    setCarregando(true);
    setErroLista(null);
    try { setTurmas(await api.listarTurmas()); }
    catch (erro) { setErroLista(erro instanceof Error ? erro.message : "Não foi possível carregar suas turmas."); }
    finally { setCarregando(false); }
  }

  useEffect(() => { void carregarTurmas(); }, []);

  async function criar(e: FormEvent) {
    e.preventDefault();
    if (criando || carregando) return;
    setErroCriacao(null);
    setSucesso(null);
    if (!nome.trim()) { setErroCriacao("Informe o nome da turma."); return; }
    setCriando(true);
    try {
      const turma = await api.criarTurma(nome.trim());
      setNome("");
      setSucesso(`Turma ${turma.nome} criada com sucesso!`);
      // Reconsulta a API para manter ordenação e estado real da lista.
      await carregarTurmas();
    } catch (erro) {
      setErroCriacao(erro instanceof Error ? erro.message : "Não foi possível criar a turma.");
    } finally { setCriando(false); }
  }

  return (
    <main className="area-professor">
      <NavegacaoAutenticada />
      <header><div><h1>Minhas Turmas</h1><p>Crie e organize suas turmas no Mate Kids.</p></div></header>
      <form onSubmit={criar} className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-purple-700 mb-4">Nova turma</h2>
        <label htmlFor="nome-turma" className="block font-semibold">Nome da turma</label>
        <div className="flex flex-col sm:flex-row gap-3 mt-2">
          <input id="nome-turma" value={nome} onChange={e => setNome(e.target.value)} required
            placeholder="Ex.: 6º ano A" disabled={criando}
            className="w-full min-w-0 rounded-xl border border-purple-200 p-3 focus:outline-purple-500" />
          <button type="submit" disabled={criando || carregando}
            className="rounded-xl bg-purple-600 text-white font-bold px-6 py-3 disabled:opacity-50 whitespace-nowrap">
            {criando ? "Criando..." : "Criar turma"}
          </button>
        </div>
        {erroCriacao && <p role="alert" className="mt-3 text-red-700">{erroCriacao}</p>}
        {sucesso && <p role="status" className="mt-3 text-purple-700">{sucesso}</p>}
      </form>
      <section className="mt-6" aria-label="Lista de turmas" aria-busy={carregando}>
        {carregando ? <p role="status">Carregando suas turmas...</p> : erroLista ? (
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p role="alert" className="text-red-700">{erroLista}</p>
            <button type="button" onClick={() => void carregarTurmas()} className="mt-3 text-purple-700 font-bold">Tentar novamente</button>
          </div>
        ) : turmas.length === 0 ? (
          <div className="rounded-2xl bg-white p-6 shadow-sm text-center">
            <h2 className="text-xl font-bold text-purple-700">Sua primeira turma começa aqui!</h2>
            <p className="mt-2">Você ainda não tem turmas. Use o formulário acima para criar uma.</p>
          </div>
        ) : <div className="jogos-grid">
          {turmas.map(turma => (
            <article key={turma.id} className="jogo-card break-words">
              <h2>{turma.nome}</h2>
              <Link to={`/professor/turmas/${encodeURIComponent(turma.id)}`} className="text-purple-700 font-bold">Ver turma →</Link>
            </article>
          ))}
        </div>}
      </section>
    </main>
  );
}

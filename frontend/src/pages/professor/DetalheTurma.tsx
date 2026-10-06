import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { NavegacaoAutenticada } from "../../components/NavegacaoAutenticada";
import { api, Turma, AlunoMatriculado } from "../../services/api";

export function DetalheTurma() {
  const { id } = useParams();
  const [turma, setTurma] = useState<Turma | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [alunos, setAlunos] = useState<AlunoMatriculado[]>([]);
  const [carregandoAlunos, setCarregandoAlunos] = useState(true);
  const [erroAlunos, setErroAlunos] = useState<string | null>(null);
  const [tentativaAlunos, setTentativaAlunos] = useState(0);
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
  useEffect(() => {
    let ativo = true;
    setAlunos([]); setErroAlunos(null); setCarregandoAlunos(true);
    if (!turma) return () => { ativo = false; };
    api.listarAlunosTurma(turma.id).then(dados => { if (ativo) setAlunos(dados); })
      .catch(e => { if (ativo) setErroAlunos(e instanceof Error ? e.message : "Não foi possível carregar os alunos."); })
      .finally(() => { if (ativo) setCarregandoAlunos(false); });
    return () => { ativo = false; };
  }, [turma, tentativaAlunos]);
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
          <p className="mt-3 text-slate-600">Compartilhe este identificador com os alunos para que entrem na turma:</p>
          <code className="mt-2 block select-all break-all rounded-xl bg-purple-50 p-3">{turma.id}</code>
          <section className="mt-6" aria-busy={carregandoAlunos}>
            <h2 className="text-xl font-bold text-purple-700">Alunos matriculados</h2>
            {carregandoAlunos ? <p role="status">Carregando alunos...</p> : erroAlunos ? <>
              <p role="alert" className="mt-3 text-red-700">{erroAlunos}</p>
              <button type="button" className="mt-3 font-bold text-purple-700" onClick={() => setTentativaAlunos(t => t + 1)}>Tentar novamente</button>
            </> : alunos.length === 0 ? <p className="mt-3">Ainda não há alunos matriculados. Compartilhe o identificador da turma para começar.</p> :
              <ul className="mt-3 space-y-3">{alunos.map(aluno => <li key={aluno.id} className="rounded-xl bg-purple-50 p-4 break-words"><p className="font-bold">{aluno.nome}</p><p>{aluno.email}</p></li>)}</ul>}
          </section>
        </>}
      </section>
    </main>
  );
}

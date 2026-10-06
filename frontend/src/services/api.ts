const BASE_URL = "/api";

function pegarToken() {
  return localStorage.getItem("@plataforma:token");
}

async function requisicao(
  caminho: string,
  opcoes: RequestInit = {}
) {
  const token = pegarToken();

  const resposta = await fetch(`${BASE_URL}${caminho}`, {
    ...opcoes,
    headers: {
      "Content-Type": "application/json",
      ...(token
        ? { Authorization: `Bearer ${token}` }
        : {}),
      ...opcoes.headers,
    },
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro na requisição.");
  }

  return dados;
}

export interface Turma {
  id: string;
  nome: string;
  professorId: string;
}

export interface AlunoMatriculado { id: string; nome: string; email: string; }

export const api = {
  minhasTurmas: (): Promise<Turma[]> => requisicao("/matriculas"),
  matricular: (turmaId: string): Promise<Turma> => requisicao("/matriculas", { method: "POST", body: JSON.stringify({ turmaId }) }),
  listarAlunosTurma: (id: string): Promise<AlunoMatriculado[]> => requisicao(`/turmas/${encodeURIComponent(id)}/alunos`),
  listarTurmas: (): Promise<Turma[]> => requisicao("/turmas"),
  criarTurma: (nome: string): Promise<Turma> => requisicao("/turmas", {
    method: "POST",
    body: JSON.stringify({ nome }),
  }),
  buscarTurma: (id: string): Promise<Turma> => requisicao(`/turmas/${encodeURIComponent(id)}`),

  login: (email: string, senha: string) =>
    requisicao("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, senha }),
    }),

  listarQuestoes: () =>
    requisicao("/questoes"),

  cadastrar: (dados: {
    nome: string;
    email: string;
    senha: string;
    role: string;
  }) =>
    requisicao("/auth/cadastro", {
      method: "POST",
      body: JSON.stringify(dados),
    }),

  buscarQuestao: (id: string) =>
    requisicao(`/questoes/${id}`),

  responderQuestao: (
    id: string,
    resposta: string,
    dicasUsadas: number
  ) =>
    requisicao(`/questoes/${id}/responder`, {
      method: "POST",
      body: JSON.stringify({
        resposta,
        dicasUsadas,
      }),
    }),

  buscarProgresso: () =>
    requisicao("/progresso"),
};

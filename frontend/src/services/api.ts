const BASE_URL = "/api";

export class ErroApi extends Error {
  constructor(mensagem: string, public readonly status: number) {
    super(mensagem);
  }
}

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
    throw new ErroApi(dados.erro || "Erro na requisição.", resposta.status);
  }

  return dados;
}

export interface ResolucaoAluno {
  id: string;
  questaoId: string;
  estado: "ABERTA" | "ACERTO" | "SEM_ACERTO";
  dicasUsadas: number;
  dicas: { ordem: number; texto: string }[];
  acertou?: boolean;
  xpGanho?: number;
  explicacaoFinal?: string;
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

  iniciarResolucao: (questaoId: string): Promise<ResolucaoAluno> =>
    requisicao(`/questoes/${encodeURIComponent(questaoId)}/resolucoes`, { method: "POST" }),
  recuperarResolucao: (id: string): Promise<ResolucaoAluno> => requisicao(`/resolucoes/${encodeURIComponent(id)}`),
  responderResolucao: (id: string, resposta: string, requisicaoId: string) =>
    requisicao(`/resolucoes/${encodeURIComponent(id)}/responder`, {
      method: "POST", body: JSON.stringify({ resposta, requisicaoId }),
    }),

  buscarProgresso: () =>
    requisicao("/progresso"),
};

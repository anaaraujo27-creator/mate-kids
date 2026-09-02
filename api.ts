// ==========================================================
// SERVIÇO DE API
// ==========================================================
// Centraliza todas as chamadas HTTP ao backend. Assim, se a URL
// da API mudar, ou se precisarmos anexar o token em toda
// requisição, mexemos em UM lugar só, não em cada página.
// ==========================================================

const BASE_URL = "http://localhost:3333/api";

function pegarToken() {
  return localStorage.getItem("@plataforma:token");
}

async function requisicao(caminho: string, opcoes: RequestInit = {}) {
  const token = pegarToken();

  const resposta = await fetch(`${BASE_URL}${caminho}`, {
    ...opcoes,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opcoes.headers,
    },
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro na requisição.");
  }

  return dados;
}

export const api = {
  login: (email: string, senha: string) =>
    requisicao("/auth/login", { method: "POST", body: JSON.stringify({ email, senha }) }),

  cadastrar: (dados: { nome: string; email: string; senha: string; role: string }) =>
    requisicao("/auth/cadastro", { method: "POST", body: JSON.stringify(dados) }),

  buscarQuestao: (id: string) => requisicao(`/questoes/${id}`),

  responderQuestao: (id: string, resposta: string, dicasUsadas: number) =>
    requisicao(`/questoes/${id}/responder`, {
      method: "POST",
      body: JSON.stringify({ resposta, dicasUsadas }),
    }),
};

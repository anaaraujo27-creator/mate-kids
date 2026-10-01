// ==========================================================
// PONTUAÇÃO POR DIFICULDADE
// ==========================================================
// Centraliza os valores de pontos base por nível de dificuldade.
// É usado em dois lugares:
//   1. Na listagem de questões (GET /api/questoes), para o aluno
//      saber quanto vale cada questão antes de responder.
//   2. No cálculo de XP ganho ao acertar (questaoController),
//      que parte desse valor base e aplica a penalidade por dica.
// Manter isso em um único arquivo evita que os dois lugares fiquem
// com números diferentes se a regra mudar no futuro.
// ==========================================================

const PONTOS_BASE: Record<string, number> = {
  FACIL: 10,
  MEDIO: 20,
  DIFICIL: 30,
};

export function pontosBase(dificuldade: string): number {
  return PONTOS_BASE[dificuldade] ?? 10;
}

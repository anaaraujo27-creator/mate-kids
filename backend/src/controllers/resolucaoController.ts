import { Request, Response } from "express";
import { z } from "zod";
import { ErroResolucao, iniciarResolucao, recuperarResolucao, responderResolucao } from "../services/resolucaoService";

const identificador = z.string().uuid();
const respostaSchema = z.object({ resposta: z.string().trim().min(1), requisicaoId: identificador }).strict();
async function executar(res: Response, acao: () => Promise<unknown>) {
  try { return res.json(await acao()); }
  catch (e) {
    if (e instanceof ErroResolucao) return res.status(e.status).json({ erro: e.message });
    console.error("Falha ao processar resolução.");
    return res.status(500).json({ erro: "Não foi possível processar a resolução. Tente novamente." });
  }
}
export async function iniciar(req: Request, res: Response) {
  const id = identificador.safeParse(req.params.id);
  if (!id.success) return res.status(400).json({ erro: "Identificador de questão inválido." });
  return executar(res, async () => {
    const resolucao = await iniciarResolucao(req.usuario!.id, id.data);
    return recuperarResolucao(req.usuario!.id, resolucao.id);
  });
}
export async function recuperar(req: Request, res: Response) {
  const id = identificador.safeParse(req.params.id);
  if (!id.success) return res.status(400).json({ erro: "Identificador de resolução inválido." });
  return executar(res, () => recuperarResolucao(req.usuario!.id, id.data));
}
export async function responder(req: Request, res: Response) {
  const id = identificador.safeParse(req.params.id);
  const dados = respostaSchema.safeParse(req.body);
  if (!id.success || !dados.success) return res.status(400).json({ erro: "Resposta ou identificadores inválidos. A quantidade de dicas é controlada pelo servidor." });
  return executar(res, () => responderResolucao(req.usuario!.id, id.data, dados.data.resposta, dados.data.requisicaoId));
}
// Mantém a URL anterior sem permitir que o contrato antigo contorne o controle.
export async function responderCompatibilidade(req: Request, res: Response) {
  const dados = respostaSchema.extend({ resolucaoId: identificador }).safeParse(req.body);
  if (!dados.success) return res.status(400).json({ erro: "Inicie uma resolução e envie resolucaoId e requisicaoId. Não envie dicasUsadas." });
  return executar(res, () => responderResolucao(req.usuario!.id, dados.data.resolucaoId, dados.data.resposta, dados.data.requisicaoId, String(req.params.id)));
}

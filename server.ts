// ==========================================================
// PONTO DE ENTRADA DO SERVIDOR
// ==========================================================
// Só é responsável por carregar as variáveis de ambiente e subir
// o servidor HTTP na porta configurada. A configuração do Express
// em si (middlewares e rotas) vive em app.ts.
// ==========================================================

import "dotenv/config";
import { app } from "./app";

const PORTA = process.env.PORT || 3333;
app.listen(PORTA, () => {
  console.log(`Servidor rodando em http://localhost:${PORTA}`);
});

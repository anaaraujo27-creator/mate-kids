// ==========================================================
// PONTO DE ENTRADA DO SERVIDOR
// ==========================================================
// Só é responsável por carregar as variáveis de ambiente e subir
// o servidor HTTP na porta configurada. A configuração do Express
// em si (middlewares e rotas) vive em app.ts.
// ==========================================================

import "dotenv/config";
import { app } from "./app";

import { portaServidor, validarProducao } from "./config/producao";

if (process.env.NODE_ENV === "production") validarProducao();
const PORTA = portaServidor();
app.listen(PORTA, "0.0.0.0", () => {
  console.log(`Servidor iniciado na porta ${PORTA}`);
});


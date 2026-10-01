// Roda antes de todos os testes. O middleware de autenticação (auth.ts)
// depende de process.env.JWT_SECRET para validar o token, então
// precisamos garantir que ela exista no ambiente de teste.
process.env.JWT_SECRET = "segredo_de_teste";

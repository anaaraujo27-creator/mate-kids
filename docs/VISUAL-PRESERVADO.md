# Visual personalizado recuperado no PR #10

Fontes: Login(1).tsx, Cadastro(1).tsx e index(2).css enviados em 21/10/2026. O CSS foi copiado integralmente, sem remover estilos de Home/aluno/professor/progresso. As classes, elementos decorativos e disposição das duas telas foram preservados. Mudanças de identificação: email/setEmail → nomeUsuario ou identificador; cadastro envia nomeUsuario e Login usa AuthContext/API novos; input text/autocomplete e validação 3–30 caracteres. O backend e as regras de autenticação/XP/adaptação não foram substituídos pelos anexos antigos.

## Logos

A imagem original do repositório foi inspecionada e conferida pelo blob Git `6db9f42d9e6f2699568b0aa09833322fc5d50974`. Possui 1774×887 pixels RGBA e as duas versões lado a lado. O original frontend/public/logo-mate-kids.png permanece inalterado.

Derivados por recorte sem redimensionar, redesenhar, mudar textos/cores ou remover o canal alfa:

- logo-mate-kids-completa.png: região (0,24)–(1215,850), 1215×826. Home, Login e Cadastro usam esta imagem, com livros, lápis e slogan.
- logo-mate-kids-icone.png: região (1240,192)–(1740,692), 500×500, centralizada em canvas transparente de 512×512 com margem de 6 pixels. Usada em favicon e apple-touch-icon.

Foi verificado que os pixels dentro dos recortes são exatamente os do original. A imagem anexada foi usada como referência para reconhecer as duas variantes; os PNGs derivam do original do GitHub, preservando sua qualidade. Nenhuma imagem foi gerada por IA nesta etapa.

## Validação

A CI testa cadastro/login de ALUNO/PROFESSOR usando os rótulos do formulário personalizado, sem alterar o design para satisfazer seletores antigos. Testa também Frações, dicas/retomada, adaptação, XP/níveis/progresso, turmas/matrículas e rate limiting.

O teste visual separado abre Home/Login/Cadastro em 390×844 e 1366×900, verifica carregamento das logos, ausência de overflow horizontal, painel de boas-vindas visível no desktop/oculto no celular, símbolos/estrelas e seleção de perfis. Capturas das páginas públicas, sem senhas ou dados de contas, ficam no artefato mate-kids-visual da execução do GitHub Actions. A leitura humana das capturas complementa os checks automáticos. Resultado final registrado no PR #10 e na sua execução de CI, sem contar teste não executado como aprovado.

## Publicação

Nenhum merge/deploy autorizado nesta etapa. Render respondeu à consulta de workspaces, mas exige confirmação do workspace “mate kids” antes de consultar serviços. Neon ainda não conectado. Não foi criado serviço/banco nem solicitado pagamento. É necessário conectar Neon, confirmar o destino Render e autorizar explicitamente integração/publicação depois da revisão.

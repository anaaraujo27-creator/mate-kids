# Versão integrada para revisão do TCO

Atualização de 21/10/2026: Login, Cadastro e CSS personalizados foram recuperados dos anexos e integrados nesta mesma branch. Consulte VISUAL-PRESERVADO.md. A recuperação descrita abaixo registra o procedimento anterior, já concluído; não é mais um bloqueador. Render exige confirmação do workspace e Neon ainda precisa de conexão antes da publicação autorizada.

Esta branch incorpora PR #8 (`fb3ac8f0f7ec153cb5ff4f3731d3f4a860169502`) e PR #9 (`21e0fb7012077829029aea82f534f84d4064aac3`) sobre main `c4431656bd093b645ec29cccedd3b4f1bf9c261b`. Não é merge na main. Os PRs originais não foram fechados/modificados. A única sobreposição era o teste de navegador: preservados tanto os novos campos de usuário quanto a parametrização da URL para testar produção. Não reaplicar os patches depois de aprovar a versão combinada.

## Conteúdo

- Nome de exibição, usuário único e senha; novas contas sem e-mail; alias de e-mail legado preservado.
- Migração não destrutiva de usuário; nenhuma alteração nos IDs/hashes/XP/progresso/resoluções/turmas/matrículas. Nunca executada no banco atual.
- Frontend compilado servido pelo Express na mesma origem de /api; Render/Neon preparados, sem serviços criados por esta branch.
- Rate limiting com express-rate-limit 8.7.1: por IP 20 falhas de login/15 min, por identificador 10 falhas/15 min, por IP 10 envios de cadastro/15 min. Login correto não consome falhas. API retorna 429 JSON com Retry-After e mensagem que o frontend existente exibe.
- Contadores separados de login/cadastro; questões não são limitadas. Identificadores armazenados em hash no contador, sem senha/token. Não é bloqueio persistente de conta; e-mail legado e usuário são aliases distintos.
- TRUST_PROXY_HOPS=0 por padrão. Modelo Render usa 1 apenas atrás de uma borda confirmada; conferir topologia e cabeçalhos no serviço real. Nunca usar true, confiar em qualquer proxy ou aceitar IP do frontend como parâmetro. Contadores em memória são adequados à instância única de demonstração; reinício zera limites, múltiplas instâncias exigem store compartilhado. IP compartilhado por uma escola compartilha orçamento: ajustar futuramente com testes.
- API usa Cache-Control: no-store; JWT_SECRET/DATABASE_URL ficam exclusivamente no backend. Sem redesign, novo conteúdo ou alteração adaptativa/XP.

## Preservação visual obrigatória, sem terminal

O ambiente acessível ao Codex não monta /workspaces/mate-kids do Codespaces. Os arquivos enviados ao GitHub são visíveis, mas não é possível afirmar que incluem o visual local. A versão integrada usa os arquivos conhecidos, sem sobrescrever o Codespaces. Integração final/publicação do visual desejado ficam condicionadas à recuperação abaixo.

1. Abrir seu Codespaces e o Explorador de arquivos (barra lateral esquerda).
2. Em frontend/src/pages, clicar com botão direito em Login.tsx → Download; repetir em Cadastro.tsx.
3. Em frontend/src, fazer Download de index.css.
4. Se o fundo/logo personalizado usar imagens locais, baixar somente os arquivos correspondentes de frontend/public ou frontend/src/assets. Não mandar a pasta inteira, .env, tokens, dump ou banco.
5. Anexar os arquivos aqui. O Codex poderá comparar classes/layout e aplicar só as mudanças de identificação e API, preservando o visual, criando commit revisável e repetindo testes.

Isso é recuperação de informação inacessível, não pedido para editar ou rodar comandos. Nenhum reset/clean/stash/checkout é necessário. Se os arquivos já estiverem publicados, informar a branch/commit exatos em vez de baixar; o Codex consegue lê-los pelo GitHub.

CSP restringe imagens/fontes a self/data; recursos externos personalizados precisam ser identificados e permitidos explicitamente se necessário. Não remover a proteção de scripts para contornar um problema de imagem.

## Publicação assistida

Render e Neon precisam estar conectados antes de criar/inspecionar serviços. A preparação de código não fornece credenciais nem aceita condições em nome do usuário. Usar somente plano gratuito e projeto Neon NOVO exclusivo de demonstração, sem cópia dos dados antigos/reais. Confirmar ID/projeto/conexão e ausência de tabelas antes de aplicar migrações, criar apenas questões/dicas reais de Frações e contas fictícias.

Após recuperar o visual, revisar o PR integrado e obter autorização para integrar na main. Depois revisar o destino de hospedagem e obter a autorização necessária para publicação. Não mesclar os mesmos conteúdos novamente pelos PRs antigos. O Codex deverá validar o endereço HTTPS real e os fluxos aluno/professor em celular e desktop antes de declarar sucesso; CI local não é prova de deploy.

Download do código: GitHub → branch da versão aprovada → Code → Download ZIP. Para o código publicado, usar a branch/commit efetivamente implantados, não uma main antiga.

## Testes e riscos

A CI usa PostgreSQL 16 descartável, aplica migrações com dados legados sintéticos e compara snapshots. Inclui concorrência/idempotência/rollback, cadastro/login dos dois perfis, regressões, Prisma validate/generate e builds. O navegador executa os fluxos completos com Vite e com Express de produção, seguido de excesso de login/cadastro nos endpoints reais. Não usa banco do usuário.

Alertas de dependências restantes estão em DEPENDENCIAS-SEGURANCA.md. Nenhuma versão principal foi atualizada. Render gratuito adormece; preparar/ensaiar o aquecimento antes da fala. Link público, TLS/Neon, topologia do proxy e visual personalizado ainda exigem validação no destino real. Não publicar dados de alunos nem apresentar o MVP como garantia completa de segurança/LGPD.

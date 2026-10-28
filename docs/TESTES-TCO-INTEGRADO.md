# Relatório técnico da versão integrada

Atualização visual de 21/10/2026: os anexos personalizados foram recuperados. O PR #10 acrescenta teste visual e capturas de Home/Login/Cadastro em celular e desktop; consulte VISUAL-PRESERVADO.md e a execução do commit mais recente para o resultado final. O registro inicial abaixo permanece como histórico, não como comprovação de um deploy.

Primeira validação conjunta: commit c871bafa83841a2d8e08396f1e01feaca5d179f8; [execução aprovada](https://github.com/anaaraujo27-creator/mate-kids/actions/runs/38559148759). Resultados executados, não estimados:

| Verificação | Resultado |
| --- | --- |
| Testes automatizados completos | 223 aprovados, zero falhas/skip na CI; 207 normais + 16 PostgreSQL |
| Testes novos de rate limiting | 10 aprovados; bloqueio antes de processamento, orçamento, expiração, proxies/IPv6 e separação de rotas |
| Frontend HTTP 429 | Contrato de API preserva mensagem clara de espera |
| Seis testes PostgreSQL de resolução | Concorrência de abertura/acerto/erro, idempotência, histórico legado e rollback aprovados |
| Autenticação PostgreSQL | Seis aprovados: ambos os perfis sem e-mail, duplicidade simultânea, acesso legado por e-mail/usuário, hashes/XP/relacionamentos |
| Fluxos MVP PostgreSQL | Quatro aprovados: seed aditivo, autenticação, caminhos reais distintos, XP legado |
| Migrações | Aplicadas somente em serviço PostgreSQL 16 NOVO e descartável; comparação de snapshots preservou usuários, hashes/XP/níveis, tentativas, resoluções, progresso, conteúdos, turmas, matrículas e conquistas existentes de teste |
| Prisma validate/generate | Aprovados |
| Builds backend/frontend e verificação de credenciais | Aprovados; npm start encontra dist/src/server.js |
| Navegador real, proxy Vite e produção Express | Cadastro/login dos dois perfis, erro não JSON, matrícula persistida, dicas/retomada, adaptação FACIL→MEDIO→DIFICIL, XP/nível/progresso, turma/professor e recuperação 409 aprovados |
| Smoke produção | SPA/deep links, assets, API JSON, CORS restrito, headers e ausência de credenciais aprovados |
| Excesso nos endpoints reais | HTTP 429 JSON/Retry-After em login/cadastro, saúde preservada |

A CI adicional executa o fluxo completo também em viewport desktop 1366×900, além do padrão celular 390×844. Conferir a execução do último commit no PR #10 para seu resultado, sem extrapolar a validação inicial acima.

A auditoria permanece com seis entradas no backend e onze no frontend; rate limiter não adicionou alerta detectado. Não significa que todas as dependências estejam sem vulnerabilidades. Detalhes em DEPENDENCIAS-SEGURANCA.md.

## O que não foi validado

- Nenhum endereço público Render foi criado ou testado; não há deploy concluído.
- Não houve conexão a banco real de desenvolvimento/produção ou importação de alunos.
- Personalizações locais não publicadas no Codespaces estão inacessíveis. A CI testa a versão conhecida do GitHub; não atesta o visual local personalizado.
- Topologia/IP da borda Render, TLS/conexão Neon, limitações da conta/plano e latência do link precisam ser verificados no destino real.

A recuperação visual e conexão das contas externas são necessárias antes da autorização da integração/publicação. Passos sem terminal em REVISAO-INTEGRADA-TCO.md. Até lá, main e PRs originais permanecem intactos.

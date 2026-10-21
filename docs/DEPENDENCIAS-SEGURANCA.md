# Dependências: avaliação para publicação (14/10/2026)

Auditoria executada com `npm audit --json` nos dois projetos e `npm audit --omit=dev --json`. Os números são entradas de dependências vulneráveis, incluindo agregadores/transitivos; não são uma contagem de CVEs distintos. A auditoria consulta o registro npm e pode mudar quando surgem avisos. Não foi usado `npm audit fix --force`.

| Projeto | Antes, instalação completa | Depois, instalação completa | Depois, omitindo dev |
| --- | --- | --- | --- |
| Backend | 8: 3 críticas, 4 altas, 1 moderada | 6: 2 críticas, 3 altas, 1 moderada | 3 altas |
| Frontend | 12: 7 altas, 5 moderadas | 11: 6 altas, 5 moderadas | 2 moderadas |

## Correções pequenas aplicadas

- `proxy-addr` 2.0.7 → 2.0.8, transitivo do Express: [GHSA-jqcg-44mw-7w3h](https://github.com/advisories/GHSA-jqcg-44mw-7w3h), IP spoofing em certas configurações de trust subnet IPv6. Só lockfile mudou. `trust proxy` continua desativado; não configurar `true` ou confiar em cabeçalhos enviados por qualquer cliente.
- `source-map-js` 1.2.1 → 1.2.2 nos dois lockfiles: [GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q), negação de serviço ao processar offsets em source maps. Só lockfiles mudaram; nenhum parser recebe source maps de alunos.

## Alertas restantes e exposição

| Dependência/caminho | Avisos | Avaliação do uso atual |
| --- | --- | --- |
| Prisma / @prisma/config / deepmerge-ts | Alta: [GHSA-ggr8-5vv4-36mx](https://github.com/advisories/GHSA-ggr8-5vv4-36mx), stack exhaustion em grafos recursivos | Auditoria omit-dev ainda inclui esse caminho pela instalação/peer do Prisma. Configuração de CLI/build é controlada, não fornecida por requisições de alunos. Não declarar alerta resolvido. Planejar correção compatível de Prisma; a sugestão automática pode trocar versão principal/regredir. |
| Vitest / tinypool / @vitest/mocker | Críticas e moderada: [GHSA-5gmw-xhrv-c9v3](https://github.com/advisories/GHSA-5gmw-xhrv-c9v3), [GHSA-85c8-ppgw-ccpr](https://github.com/advisories/GHSA-85c8-ppgw-ccpr), [GHSA-82fw-gwwq-j7x9](https://github.com/advisories/GHSA-82fw-gwwq-j7x9) | Ferramentas de teste; nenhum servidor Vitest é publicado. Usar somente testes/código confiáveis em runner descartável, sem segredos de produção. Upgrade grande exige PR próprio. |
| Vite / esbuild | Altas/moderada: [GHSA-4w7w-66w2-5vf9](https://github.com/advisories/GHSA-4w7w-66w2-5vf9), [GHSA-v6wh-96g9-6wx3](https://github.com/advisories/GHSA-v6wh-96g9-6wx3), [GHSA-fx2h-pf6j-xcff](https://github.com/advisories/GHSA-fx2h-pf6j-xcff), [GHSA-67mh-4wv8-2f99](https://github.com/advisories/GHSA-67mh-4wv8-2f99) | Afetam ferramentas/servidor de desenvolvimento. Publicação usa somente assets compilados e Express, sem Vite dev/preview público. Não deixar porta de dev pública como alternativa ao deploy. |
| Tailwind / chokidar / fast-glob / micromatch / braces / postcss-nested / postcss-selector-parser | Altas/moderadas: [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm), [GHSA-rj75-hqrm-r3gf](https://github.com/advisories/GHSA-rj75-hqrm-r3gf) | Build usa arquivos/seletores do próprio repositório, não padrões submetidos por usuários. Troca para Tailwind 4 afetaria o visual e não foi feita. |
| React Router / react-router-dom | Moderadas: [GHSA-wrjc-x8rr-h8h6](https://github.com/advisories/GHSA-wrjc-x8rr-h8h6), [GHSA-337j-9hxr-rhxg](https://github.com/advisories/GHSA-337j-9hxr-rhxg) | Entradas permanecem no frontend de produção. App é BrowserRouter sem SSR/hidratação de erros; destinos de Link/navigate são locais fixos, com IDs de turma codificados. Não aceita returnUrl/redirecionamento fornecido pelo usuário. Esses caminhos de exploração não foram identificados no código atual, mas isso não resolve a dependência. A versão corrigida indicada pelo audit exige atualização principal; planejar PR/testes dedicados. |

O modelo limita exposição das ferramentas, não transforma dependências vulneráveis em seguras. Antes de uso com pessoas/dados reais ou publicação contínua, tratar os upgrades pendentes e proteção de login/cadastro contra abuso. A versão combinada possui rate limiting por IP e por identificador, com contadores em memória para uma instância; não elimina ataques distribuídos ou substitui store compartilhado. Infraestrutura gratuita pode ser esgotada por acessos; não confiar em CORS para impedir ataques.

## Verificação repetível

```bash
npm audit --prefix backend
npm audit --omit=dev --prefix backend
npm audit --prefix frontend
npm audit --omit=dev --prefix frontend
```

Código de saída não zero é esperado enquanto os avisos acima existirem; não significa que os testes/builds falharam. Registrar novos avisos e investigar antes de publicar. Nunca atualizar versões principais automaticamente na véspera do TCO.

Produção usa CSP sem scripts inline, nosniff, bloqueio de iframe, CORS explícito e TLS do banco externo. JWT continua em localStorage por compatibilidade; não é garantia completa contra XSS. JSON de erros não inclui credenciais. Scripts de build verificam valores de JWT_SECRET/DATABASE_URL e URLs PostgreSQL nos arquivos compilados; só `frontend/dist` é servido. Nenhum .env real, dump, senha, token ou dados de alunos integra este PR. Essa verificação não audita todo o histórico Git nem comprova conformidade integral com LGPD.

## Reconsulta em 21/10/2026, etapa de recuperação visual

Sem mudança de dependências nesta etapa, npm audit agora retorna sete entradas no backend (duas críticas, quatro altas, uma moderada) e onze no frontend (seis altas, cinco moderadas). O novo registro no backend é Vite transitivo das ferramentas de teste, relacionado a launch-editor/Windows: GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw e GHSA-587h-7wmj-h5pm. Isso atualiza a contagem histórica acima; não foi introduzida dependência nova pela integração visual. Produção continua em Express/Linux com assets compilados, sem Vite/launch-editor público. Não é declaração de ausência de risco: manter os upgrades de ferramentas em etapa dedicada e nunca expor o servidor de desenvolvimento. Nenhum upgrade principal foi realizado.

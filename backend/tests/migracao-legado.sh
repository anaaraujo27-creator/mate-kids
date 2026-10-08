#!/usr/bin/env bash
set -euo pipefail
# Exclusivo para serviço/contêiner NOVO e descartável. Não usa reset/db push.
test "${MATE_KIDS_ISOLATED_PG:-}" = 1
export DATABASE_URL="${MATE_KIDS_TEST_DATABASE_URL:?Banco isolado obrigatório}"
node -e 'const u=new URL(process.env.DATABASE_URL); if(u.hostname!=="127.0.0.1" || u.pathname!=="/mate_kids_pr6_test") process.exit(1)'
command -v psql >/dev/null
sql() { psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 "$@"; }
test "$(sql -Atc "SELECT count(*) FROM information_schema.tables WHERE table_schema='public'")" = 0
sql < prisma/migrations/20260903173424_inicial/migration.sql
npx prisma migrate resolve --applied 20260903173424_inicial
hash=$(node -e 'process.stdout.write(require("bcryptjs").hashSync("senha-legada-teste",10))')
sql -v senha_hash="$hash" <<'SQL'
INSERT INTO "Usuario" ("id","nome","email","senhaHash","role","xp","nivel") VALUES
 ('legado-aluno','Aluno teste','aluno@example.test',:'senha_hash','ALUNO',250,3),
 ('legado-prof','Professor teste','prof@example.test',:'senha_hash','PROFESSOR',0,1);
INSERT INTO "Conteudo" ("id","nome") VALUES ('legado-conteudo','Conteúdo teste');
INSERT INTO "Questao" ("id","conteudoId","enunciado","tipo","respostaCorreta","explicacao")
 VALUES ('legado-questao','legado-conteudo','2+2','numerica','4','Teste');
INSERT INTO "Dica" ("id","questaoId","ordem","texto") VALUES ('legado-dica','legado-questao',1,'Dica teste');
INSERT INTO "Tentativa" ("id","usuarioId","questaoId","acertou","dicasUsadas") VALUES
 ('legado-erro','legado-aluno','legado-questao',false,1),
 ('legado-acerto','legado-aluno','legado-questao',true,1);
INSERT INTO "Progresso" ("id","usuarioId","conteudoId","percentual") VALUES ('legado-progresso','legado-aluno','legado-conteudo',25);
INSERT INTO "Turma" ("id","nome","professorId") VALUES ('33333333-3333-4333-8333-333333333333','Turma teste','legado-prof');
INSERT INTO "Matricula" ("id","turmaId","alunoId") VALUES ('legado-matricula','33333333-3333-4333-8333-333333333333','legado-aluno');
INSERT INTO "Conquista" ("id","nome","descricao","criterio") VALUES ('legado-conquista','Teste','Teste','Teste');
INSERT INTO "ConquistaUsuario" ("id","usuarioId","conquistaId") VALUES ('legado-cu','legado-aluno','legado-conquista');
SQL
snapshot() {
  for tabela in Usuario Conteudo Questao Dica Tentativa Progresso Turma Matricula Conquista ConquistaUsuario; do
    if [ "$tabela" = Tentativa ]; then
      sql -Atc 'SELECT jsonb_agg(to_jsonb(t) - ARRAY['"'"'resolucaoId'"'"','"'"'ordem'"'"','"'"'requisicaoId'"'"','"'"'resultado'"'"'] ORDER BY id) FROM "Tentativa" t'
    else
      sql -Atc "SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM \"$tabela\" t"
    fi
  done
}
antes=$(snapshot)
sql < prisma/migrations/20261007001000_resolucao_confiavel/migration.sql
npx prisma migrate resolve --applied 20261007001000_resolucao_confiavel
test "$antes" = "$(snapshot)"
sql <<'SQL'
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM "Tentativa" WHERE "resolucaoId" IS NOT NULL OR "ordem" IS NOT NULL OR "requisicaoId" IS NOT NULL OR "resultado" IS NOT NULL)
 THEN RAISE EXCEPTION 'Legado foi vinculado indevidamente'; END IF;
 IF EXISTS (SELECT 1 FROM "Resolucao") THEN RAISE EXCEPTION 'Resoluções históricas foram criadas'; END IF;
 IF (SELECT count(*) FROM pg_indexes WHERE schemaname='public' AND indexname IN ('Tentativa_resolucaoId_ordem_key','Tentativa_resolucaoId_requisicaoId_key','Resolucao_aberta_usuario_questao_key')) <> 3
 THEN RAISE EXCEPTION 'Índices esperados ausentes'; END IF;
END $$;
SQL
# Dados atuais de resolução também devem sobreviver à migração de autenticação.
sql <<'SQL'
INSERT INTO "Resolucao" ("id","usuarioId","questaoId","estado","dicasUsadas")
 VALUES ('11111111-1111-4111-8111-111111111111','legado-aluno','legado-questao','ABERTA',1);
INSERT INTO "Tentativa" ("id","usuarioId","questaoId","acertou","dicasUsadas","resolucaoId","ordem","requisicaoId")
 VALUES ('resposta-atual','legado-aluno','legado-questao',false,1,'11111111-1111-4111-8111-111111111111',1,'22222222-2222-4222-8222-222222222222');
SQL
snapshot_auth() {
  for tabela in Usuario Conteudo Questao Dica Tentativa Progresso Turma Matricula Conquista ConquistaUsuario Resolucao; do
    if [ "$tabela" = Usuario ]; then
      sql -Atc 'SELECT jsonb_agg(to_jsonb(t) - '"'"'nomeUsuario'"'"' ORDER BY id) FROM "Usuario" t'
    else
      sql -Atc "SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM \"$tabela\" t"
    fi
  done
}
antes_auth=$(snapshot_auth)
npx prisma migrate deploy
npx prisma migrate status
test "$antes_auth" = "$(snapshot_auth)"
sql <<'SQL'
DO $$ BEGIN
 IF (SELECT count(*) FROM "Usuario" WHERE "nomeUsuario" LIKE 'legado_%') <> 2
 THEN RAISE EXCEPTION 'Usuários legados não receberam identificadores'; END IF;
 IF (SELECT count(DISTINCT "nomeUsuario") FROM "Usuario") <> 2
 THEN RAISE EXCEPTION 'Identificadores duplicados'; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname='Usuario_nomeUsuario_key')
 THEN RAISE EXCEPTION 'Restrição única ausente'; END IF;
END $$;
SQL
echo 'Migrações e preservação integral de dados legados e resoluções: APROVADAS' 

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
sql <<'SQL'
INSERT INTO "Usuario" ("id","nome","email","senhaHash","role","xp","nivel") VALUES
 ('legado-aluno','Aluno teste','aluno@example.test','fixture','ALUNO',250,3),
 ('legado-prof','Professor teste','prof@example.test','fixture','PROFESSOR',0,1);
INSERT INTO "Conteudo" ("id","nome") VALUES ('legado-conteudo','Conteúdo teste');
INSERT INTO "Questao" ("id","conteudoId","enunciado","tipo","respostaCorreta","explicacao")
 VALUES ('legado-questao','legado-conteudo','2+2','numerica','4','Teste');
INSERT INTO "Dica" ("id","questaoId","ordem","texto") VALUES ('legado-dica','legado-questao',1,'Dica teste');
INSERT INTO "Tentativa" ("id","usuarioId","questaoId","acertou","dicasUsadas") VALUES
 ('legado-erro','legado-aluno','legado-questao',false,1),
 ('legado-acerto','legado-aluno','legado-questao',true,1);
INSERT INTO "Progresso" ("id","usuarioId","conteudoId","percentual") VALUES ('legado-progresso','legado-aluno','legado-conteudo',25);
INSERT INTO "Turma" ("id","nome","professorId") VALUES ('legado-turma','Turma teste','legado-prof');
INSERT INTO "Matricula" ("id","turmaId","alunoId") VALUES ('legado-matricula','legado-turma','legado-aluno');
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
npx prisma migrate deploy
npx prisma migrate status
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
echo 'Migração e preservação de todos os campos legados: APROVADAS'

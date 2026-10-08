-- Preserva IDs, e-mails legados, hashes e todas as relações existentes.
ALTER TABLE "Usuario" ADD COLUMN "nomeUsuario" TEXT;
WITH antigos AS (
  SELECT "id", 'legado_' || ROW_NUMBER() OVER (ORDER BY "criadoEm", "id")::text AS nome
  FROM "Usuario"
)
UPDATE "Usuario" u SET "nomeUsuario" = a.nome FROM antigos a WHERE u."id" = a."id";
ALTER TABLE "Usuario" ALTER COLUMN "nomeUsuario" SET NOT NULL;
ALTER TABLE "Usuario" ALTER COLUMN "email" DROP NOT NULL;
CREATE UNIQUE INDEX "Usuario_nomeUsuario_key" ON "Usuario"("nomeUsuario");

-- CreateEnum
CREATE TYPE "EstadoResolucao" AS ENUM ('ABERTA', 'ACERTO', 'SEM_ACERTO');

-- AlterTable
ALTER TABLE "Tentativa" ADD COLUMN     "ordem" INTEGER,
ADD COLUMN     "requisicaoId" TEXT,
ADD COLUMN     "resolucaoId" TEXT,
ADD COLUMN     "resultado" JSONB;

-- CreateTable
CREATE TABLE "Resolucao" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "questaoId" TEXT NOT NULL,
    "estado" "EstadoResolucao" NOT NULL DEFAULT 'ABERTA',
    "dicasUsadas" INTEGER NOT NULL DEFAULT 0,
    "iniciadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "encerradaEm" TIMESTAMP(3),

    CONSTRAINT "Resolucao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Resolucao_usuarioId_questaoId_estado_idx" ON "Resolucao"("usuarioId", "questaoId", "estado");

-- CreateIndex
CREATE UNIQUE INDEX "Tentativa_resolucaoId_ordem_key" ON "Tentativa"("resolucaoId", "ordem");

-- CreateIndex
CREATE UNIQUE INDEX "Tentativa_resolucaoId_requisicaoId_key" ON "Tentativa"("resolucaoId", "requisicaoId");

-- AddForeignKey
ALTER TABLE "Tentativa" ADD CONSTRAINT "Tentativa_resolucaoId_fkey" FOREIGN KEY ("resolucaoId") REFERENCES "Resolucao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resolucao" ADD CONSTRAINT "Resolucao_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resolucao" ADD CONSTRAINT "Resolucao_questaoId_fkey" FOREIGN KEY ("questaoId") REFERENCES "Questao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Uma resolução aberta por aluno e questão, sem limitar práticas encerradas.
CREATE UNIQUE INDEX "Resolucao_aberta_usuario_questao_key"
ON "Resolucao" ("usuarioId", "questaoId") WHERE "estado" = 'ABERTA';

-- Acompanhamento dos relatos por protocolo: colunas novas (opcionais) e tabela de tratativas.
ALTER TABLE "Relato" ADD COLUMN "protocolo" TEXT;
ALTER TABLE "Relato" ADD COLUMN "responsavel" TEXT;
ALTER TABLE "Relato" ADD COLUMN "prazo" DATE;
ALTER TABLE "Relato" ADD COLUMN "classificacao" TEXT;
ALTER TABLE "Relato" ADD COLUMN "concluidoEm" TIMESTAMP(3);
ALTER TABLE "Relato" ADD COLUMN "atualizadoEm" TIMESTAMP(3);
CREATE UNIQUE INDEX "Relato_protocolo_key" ON "Relato"("protocolo");

CREATE TABLE "RelatoTratativa" (
    "id" TEXT NOT NULL,
    "relatoId" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "paraAutor" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT,
    "autorNome" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RelatoTratativa_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "RelatoTratativa_relatoId_idx" ON "RelatoTratativa"("relatoId");
ALTER TABLE "RelatoTratativa" ADD CONSTRAINT "RelatoTratativa_relatoId_fkey" FOREIGN KEY ("relatoId") REFERENCES "Relato"("id") ON DELETE CASCADE ON UPDATE CASCADE;

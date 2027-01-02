-- Diário de Campo SST: tabela nova. Nada existente é alterado ou apagado.
CREATE TABLE "DiarioCampo" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "dataFim" DATE,
    "local" TEXT,
    "responsavel" TEXT NOT NULL,
    "soDoResponsavel" BOOLEAN NOT NULL DEFAULT false,
    "incluir" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "complementos" JSONB NOT NULL DEFAULT '{}',
    "fotos" JSONB NOT NULL DEFAULT '[]',
    "versao" INTEGER NOT NULL DEFAULT 0,
    "emitidoEm" TIMESTAMP(3),
    "pendentesNaEmissao" INTEGER,
    "criadoPorNome" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiarioCampo_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DiarioCampo_empresaId_data_idx" ON "DiarioCampo"("empresaId", "data");

ALTER TABLE "DiarioCampo" ADD CONSTRAINT "DiarioCampo_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

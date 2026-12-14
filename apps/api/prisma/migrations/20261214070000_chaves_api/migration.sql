-- Chaves da API aberta (folha, ERP, RH). Só tabela nova; nada existente muda.
CREATE TABLE "ChaveApi" (
    "id" TEXT NOT NULL,
    "consultoriaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "prefixo" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "ultimoUso" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ChaveApi_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ChaveApi_hash_key" ON "ChaveApi"("hash");
CREATE INDEX "ChaveApi_consultoriaId_idx" ON "ChaveApi"("consultoriaId");
ALTER TABLE "ChaveApi" ADD CONSTRAINT "ChaveApi_consultoriaId_fkey" FOREIGN KEY ("consultoriaId") REFERENCES "Consultoria"("id") ON DELETE CASCADE ON UPDATE CASCADE;

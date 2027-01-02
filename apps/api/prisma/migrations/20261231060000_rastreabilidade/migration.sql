-- Rastreabilidade dos documentos: só colunas novas (todas opcionais) e índices. Nada é apagado.
ALTER TABLE "DocumentoEmitido" ADD COLUMN "hash" TEXT;
ALTER TABLE "DocumentoEmitido" ADD COLUMN "consultoriaId" TEXT;
ALTER TABLE "DocumentoEmitido" ADD COLUMN "empresaId" TEXT;
ALTER TABLE "DocumentoEmitido" ADD COLUMN "serie" TEXT;
ALTER TABLE "DocumentoEmitido" ADD COLUMN "substituidoPor" TEXT;
ALTER TABLE "DocumentoEmitido" ADD COLUMN "substituidoEm" TIMESTAMP(3);
ALTER TABLE "DocumentoEmitido" ADD COLUMN "revogadoEm" TIMESTAMP(3);
ALTER TABLE "DocumentoEmitido" ADD COLUMN "motivoRevogacao" TEXT;
ALTER TABLE "DocumentoEmitido" ADD COLUMN "revogadoPor" TEXT;
CREATE INDEX "DocumentoEmitido_consultoriaId_serie_idx" ON "DocumentoEmitido"("consultoriaId", "serie");
CREATE INDEX "DocumentoEmitido_empresaId_idx" ON "DocumentoEmitido"("empresaId");
ALTER TABLE "Arquivo" ADD COLUMN "codigoValidacao" TEXT;

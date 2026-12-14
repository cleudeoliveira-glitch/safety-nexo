ALTER TABLE "EntregaEpi" ADD COLUMN "idEnvio" TEXT;
CREATE UNIQUE INDEX "EntregaEpi_idEnvio_key" ON "EntregaEpi"("idEnvio");
ALTER TABLE "Apr" ADD COLUMN "idEnvio" TEXT;
CREATE UNIQUE INDEX "Apr_idEnvio_key" ON "Apr"("idEnvio");
ALTER TABLE "Dds" ADD COLUMN "idEnvio" TEXT;
CREATE UNIQUE INDEX "Dds_idEnvio_key" ON "Dds"("idEnvio");
ALTER TABLE "Inspecao" ADD COLUMN "idEnvio" TEXT;
CREATE UNIQUE INDEX "Inspecao_idEnvio_key" ON "Inspecao"("idEnvio");

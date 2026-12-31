-- Carteirinha digital do colaborador (só acrescenta colunas; nada é apagado nem alterado).
ALTER TABLE "Colaborador" ADD COLUMN "carteirinhaToken" TEXT;
ALTER TABLE "Colaborador" ADD COLUMN "carteirinhaEmitidaEm" TIMESTAMP(3);
ALTER TABLE "Colaborador" ADD COLUMN "carteirinhaFoto" BOOLEAN NOT NULL DEFAULT false;
CREATE UNIQUE INDEX "Colaborador_carteirinhaToken_key" ON "Colaborador"("carteirinhaToken");

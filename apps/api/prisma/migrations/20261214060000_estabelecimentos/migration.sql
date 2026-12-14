CREATE TABLE "Estabelecimento" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "cnpj" TEXT,
    "endereco" TEXT,
    "numFuncionarios" INTEGER NOT NULL DEFAULT 0,
    "grauRisco" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Estabelecimento_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Estabelecimento_empresaId_idx" ON "Estabelecimento"("empresaId");
CREATE UNIQUE INDEX "Estabelecimento_empresaId_nome_key" ON "Estabelecimento"("empresaId", "nome");
ALTER TABLE "Estabelecimento" ADD CONSTRAINT "Estabelecimento_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

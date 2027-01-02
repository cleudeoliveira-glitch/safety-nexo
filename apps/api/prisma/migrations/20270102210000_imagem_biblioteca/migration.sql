CREATE TABLE "ImagemBiblioteca" (
    "id" TEXT NOT NULL,
    "material" TEXT NOT NULL,
    "slide" INTEGER NOT NULL,
    "caminho" TEXT NOT NULL,
    "nomeOriginal" TEXT NOT NULL,
    "situacao" TEXT NOT NULL DEFAULT 'em-revisao',
    "legenda" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revisadoEm" TIMESTAMP(3),
    "revisadoPor" TEXT,
    CONSTRAINT "ImagemBiblioteca_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ImagemBiblioteca_material_situacao_idx" ON "ImagemBiblioteca"("material", "situacao");

CREATE TABLE "FotoMaterial" (
    "id" TEXT NOT NULL,
    "consultoriaId" TEXT NOT NULL,
    "material" TEXT NOT NULL,
    "slide" INTEGER NOT NULL,
    "caminho" TEXT NOT NULL,
    "legenda" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FotoMaterial_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "FotoMaterial_consultoriaId_material_slide_key" ON "FotoMaterial"("consultoriaId", "material", "slide");
CREATE INDEX "FotoMaterial_consultoriaId_material_idx" ON "FotoMaterial"("consultoriaId", "material");

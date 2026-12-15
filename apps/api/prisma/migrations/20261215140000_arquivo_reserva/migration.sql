-- Reserva de arquivos no banco: usada só quando o Supabase Storage recusa a chave do servidor.
-- Assim a foto, a logo ou o PDF do cliente não se perde e ele não vê erro. Quando o Storage volta,
-- o motor passa os arquivos daqui para lá e apaga a linha. Só tabela nova; nada existente muda.
CREATE TABLE "ArquivoReserva" (
    "caminho" TEXT NOT NULL,
    "conteudo" BYTEA NOT NULL,
    "mime" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ArquivoReserva_pkey" PRIMARY KEY ("caminho")
);
ALTER TABLE "ArquivoReserva" ENABLE ROW LEVEL SECURITY;

-- CreateTable
CREATE TABLE "CEXCursosExcecaoFrequencia" (
    "CEXCodigo" SERIAL NOT NULL,
    "INSInstituicaoCodigo" INTEGER NOT NULL,
    "CEXCurso" TEXT NOT NULL,
    "CEXSerie" TEXT NOT NULL,
    "CEXTurma" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CEXCursosExcecaoFrequencia_pkey" PRIMARY KEY ("CEXCodigo")
);

-- CreateTable
CREATE TABLE "PEXPessoaExcecaoFrequencia" (
    "PEXCodigo" SERIAL NOT NULL,
    "INSInstituicaoCodigo" INTEGER NOT NULL,
    "PESCodigo" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PEXPessoaExcecaoFrequencia_pkey" PRIMARY KEY ("PEXCodigo")
);

-- CreateIndex
CREATE INDEX "CEXCursosExcecaoFrequencia_INSInstituicaoCodigo_idx" ON "CEXCursosExcecaoFrequencia"("INSInstituicaoCodigo");

-- CreateIndex
CREATE UNIQUE INDEX "CEXCursosExcecaoFrequencia_INSInstituicaoCodigo_CEXCurso_CE_key" ON "CEXCursosExcecaoFrequencia"("INSInstituicaoCodigo", "CEXCurso", "CEXSerie", "CEXTurma");

-- CreateIndex
CREATE INDEX "PEXPessoaExcecaoFrequencia_INSInstituicaoCodigo_idx" ON "PEXPessoaExcecaoFrequencia"("INSInstituicaoCodigo");

-- CreateIndex
CREATE UNIQUE INDEX "PEXPessoaExcecaoFrequencia_INSInstituicaoCodigo_PESCodigo_key" ON "PEXPessoaExcecaoFrequencia"("INSInstituicaoCodigo", "PESCodigo");

-- AddForeignKey
ALTER TABLE "CEXCursosExcecaoFrequencia" ADD CONSTRAINT "CEXCursosExcecaoFrequencia_INSInstituicaoCodigo_fkey" FOREIGN KEY ("INSInstituicaoCodigo") REFERENCES "INSInstituicao"("INSCodigo") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PEXPessoaExcecaoFrequencia" ADD CONSTRAINT "PEXPessoaExcecaoFrequencia_INSInstituicaoCodigo_fkey" FOREIGN KEY ("INSInstituicaoCodigo") REFERENCES "INSInstituicao"("INSCodigo") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PEXPessoaExcecaoFrequencia" ADD CONSTRAINT "PEXPessoaExcecaoFrequencia_PESCodigo_fkey" FOREIGN KEY ("PESCodigo") REFERENCES "PESPessoa"("PESCodigo") ON DELETE CASCADE ON UPDATE CASCADE;


import { PrismaService } from '../common/prisma/prisma.service';

/**
 * PESCodigo que nunca são enviados ao ERP: pessoas em PEXPessoaExcecaoFrequencia
 * mais alunos com matrícula ativa nas turmas de CEXCursosExcecaoFrequencia.
 * Espelho de resolveExcludedPessoaCodigos em worker/src/erp-frequency/implantacao.util.ts
 * (worker e API não compartilham código) — mudar os dois juntos.
 */
export async function resolveExcludedPessoaCodigos(
  prisma: PrismaService,
  instituicaoCodigo: number,
): Promise<number[]> {
  const [pessoas, turmas] = await Promise.all([
    prisma.pEXPessoaExcecaoFrequencia.findMany({
      where: { INSInstituicaoCodigo: instituicaoCodigo },
      select: { PESCodigo: true },
    }),
    prisma.cEXCursosExcecaoFrequencia.findMany({
      where: { INSInstituicaoCodigo: instituicaoCodigo },
      select: { CEXCurso: true, CEXSerie: true, CEXTurma: true },
    }),
  ]);

  const excluidos = new Set(pessoas.map((p) => p.PESCodigo));
  if (turmas.length > 0) {
    const matriculas = await prisma.mATMatricula.findMany({
      where: {
        INSInstituicaoCodigo: instituicaoCodigo,
        MATAtivo: true,
        OR: turmas.map((t) => ({ MATCurso: t.CEXCurso, MATSerie: t.CEXSerie, MATTurma: t.CEXTurma })),
      },
      select: { PESCodigo: true },
      distinct: ['PESCodigo'],
    });
    for (const m of matriculas) excluidos.add(m.PESCodigo);
  }
  return [...excluidos];
}

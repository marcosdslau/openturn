import { PrismaClient } from '@prisma/client';
import { ImplantacaoFiltro } from './erp-frequency.types';

/**
 * Resolve quais PESCodigo estão liberados para envio ao ERP com base no
 * filtro de implantação (turmas pioneiras).
 *
 * Retorna null quando não há restrição de turma a aplicar (implantação
 * desativada — o piso de data, se houver, é aplicado separadamente pelo
 * provider). Retorna um array (possivelmente vazio) de PESCodigo quando a
 * implantação está ativa — array vazio = nenhum aluno liberado.
 */
/**
 * PESCodigo que nunca são enviados ao ERP: pessoas em PEXPessoaExcecaoFrequencia
 * mais alunos com matrícula ativa nas turmas de CEXCursosExcecaoFrequencia.
 * Espelho em webapi/src/registro-diario/excecao-envio-frequencia.util.ts (lançamento manual).
 */
export async function resolveExcludedPessoaCodigos(
  prisma: PrismaClient,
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

/**
 * Filtro Prisma de PESCodigo combinando a lista de liberados (implantação; null = sem
 * restrição) com a de excluídos. Retorna {} quando não há nada a filtrar.
 */
export function pessoaCodigoWhere(
  allowed: number[] | null,
  excluidos: number[],
): { PESCodigo?: { in?: number[]; notIn?: number[] } } {
  if (allowed === null && excluidos.length === 0) return {};
  return {
    PESCodigo: {
      ...(allowed !== null && { in: allowed }),
      ...(excluidos.length > 0 && { notIn: excluidos }),
    },
  };
}

export async function resolveAllowedPessoaCodigos(
  prisma: PrismaClient,
  instituicaoCodigo: number,
  filtro: ImplantacaoFiltro | undefined,
): Promise<number[] | null> {
  if (!filtro?.ativo) return null;
  if (filtro.combinacoes.length === 0) return [];

  const matriculas = await prisma.mATMatricula.findMany({
    where: {
      INSInstituicaoCodigo: instituicaoCodigo,
      MATAtivo: true,
      OR: filtro.combinacoes.map((c) => ({
        MATCurso: c.curso,
        MATSerie: c.serie,
        MATTurma: c.turma,
      })),
    },
    select: { PESCodigo: true },
    distinct: ['PESCodigo'],
  });

  return matriculas.map((m) => m.PESCodigo);
}

import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
import { pessoaCodigoWhere, resolveExcludedPessoaCodigos } from './implantacao.util';

// Aplica o filtro como o Prisma faria (in E notIn).
function aplica(where: ReturnType<typeof pessoaCodigoWhere>, pessoas: number[]): number[] {
  const f = where.PESCodigo;
  return pessoas.filter((p) => (!f?.in || f.in.includes(p)) && (!f?.notIn || !f.notIn.includes(p)));
}

async function main() {
  // A=1 excluído pela turma, B=2 excluído individualmente, C=3 fora da lista.
  const fakePrisma = {
    pEXPessoaExcecaoFrequencia: { findMany: async () => [{ PESCodigo: 2 }] },
    cEXCursosExcecaoFrequencia: {
      findMany: async () => [{ CEXCurso: 'EF', CEXSerie: '1º', CEXTurma: 'A' }],
    },
    mATMatricula: { findMany: async () => [{ PESCodigo: 1 }, { PESCodigo: 2 }] },
  } as unknown as PrismaClient;

  const excluidos = await resolveExcludedPessoaCodigos(fakePrisma, 103);
  assert.deepEqual(excluidos.sort(), [1, 2]);

  // Sem implantação: só C é enviado.
  assert.deepEqual(aplica(pessoaCodigoWhere(null, excluidos), [1, 2, 3]), [3]);
  // Com implantação liberando A e C: a exceção vence, só C.
  assert.deepEqual(aplica(pessoaCodigoWhere([1, 3], excluidos), [1, 2, 3]), [3]);
  // Sem exceção e sem implantação: nenhum filtro.
  assert.deepEqual(pessoaCodigoWhere(null, []), {});
  // Implantação sem exceção mantém o comportamento anterior.
  assert.deepEqual(pessoaCodigoWhere([5], []), { PESCodigo: { in: [5] } });

  console.log('excecao-envio-frequencia selftest OK');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

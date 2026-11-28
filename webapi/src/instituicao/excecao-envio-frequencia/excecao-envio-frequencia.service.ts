import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ReplaceExcecaoEnvioFrequenciaDto } from './excecao-envio-frequencia.dto';

@Injectable()
export class ExcecaoEnvioFrequenciaService {
  constructor(private prisma: PrismaService) {}

  async find(instituicaoCodigo: number) {
    const [turmas, pessoas] = await Promise.all([
      this.prisma.cEXCursosExcecaoFrequencia.findMany({
        where: { INSInstituicaoCodigo: instituicaoCodigo },
        select: { CEXCurso: true, CEXSerie: true, CEXTurma: true },
        orderBy: [{ CEXCurso: 'asc' }, { CEXSerie: 'asc' }, { CEXTurma: 'asc' }],
      }),
      this.prisma.pEXPessoaExcecaoFrequencia.findMany({
        where: { INSInstituicaoCodigo: instituicaoCodigo },
        select: { PESCodigo: true, pessoa: { select: { PESNome: true } } },
        orderBy: { pessoa: { PESNome: 'asc' } },
      }),
    ]);
    return {
      turmas: turmas.map((t) => ({ curso: t.CEXCurso, serie: t.CEXSerie, turma: t.CEXTurma })),
      pessoas: pessoas.map((p) => ({ PESCodigo: p.PESCodigo, PESNome: p.pessoa.PESNome })),
    };
  }

  async replace(instituicaoCodigo: number, dto: ReplaceExcecaoEnvioFrequenciaDto) {
    const chave = (c: { curso: string; serie: string; turma: string }) =>
      `${c.curso}\u0000${c.serie}\u0000${c.turma}`;
    const turmas = [...new Map(dto.turmas.map((c) => [chave(c), c])).values()];
    const pessoas = [...new Set(dto.pessoas)];

    // Só aceita pessoas desta instituição.
    if (pessoas.length > 0) {
      const validas = await this.prisma.pESPessoa.count({
        where: { PESCodigo: { in: pessoas }, INSInstituicaoCodigo: instituicaoCodigo },
      });
      if (validas !== pessoas.length) {
        throw new BadRequestException('Há pessoas que não pertencem a esta instituição');
      }
    }

    await this.prisma.$transaction([
      this.prisma.cEXCursosExcecaoFrequencia.deleteMany({
        where: { INSInstituicaoCodigo: instituicaoCodigo },
      }),
      this.prisma.cEXCursosExcecaoFrequencia.createMany({
        data: turmas.map((c) => ({
          INSInstituicaoCodigo: instituicaoCodigo,
          CEXCurso: c.curso,
          CEXSerie: c.serie,
          CEXTurma: c.turma,
        })),
      }),
      this.prisma.pEXPessoaExcecaoFrequencia.deleteMany({
        where: { INSInstituicaoCodigo: instituicaoCodigo },
      }),
      this.prisma.pEXPessoaExcecaoFrequencia.createMany({
        data: pessoas.map((PESCodigo) => ({ INSInstituicaoCodigo: instituicaoCodigo, PESCodigo })),
      }),
    ]);

    return this.find(instituicaoCodigo);
  }
}

import { IsArray, IsInt, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CursoImplantacaoItemDto } from '../cursos-implantacao/cursos-implantacao.dto';

export class ReplaceExcecaoEnvioFrequenciaDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CursoImplantacaoItemDto)
  turmas: CursoImplantacaoItemDto[];

  @IsArray()
  @IsInt({ each: true })
  pessoas: number[];
}

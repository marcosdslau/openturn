import { Body, Controller, Get, Param, ParseIntPipe, Put, UseGuards } from '@nestjs/common';
import { GrupoAcesso } from '@prisma/client';
import { ExcecaoEnvioFrequenciaService } from './excecao-envio-frequencia.service';
import { ReplaceExcecaoEnvioFrequenciaDto } from './excecao-envio-frequencia.dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RolesGuard } from '../../auth/roles.guard';
import { Roles } from '../../auth/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(GrupoAcesso.SUPER_ROOT, GrupoAcesso.SUPER_ADMIN)
@Controller('instituicao/:instituicaoCodigo/excecao-envio-frequencia')
export class ExcecaoEnvioFrequenciaController {
  constructor(private readonly service: ExcecaoEnvioFrequenciaService) {}

  @Get()
  find(@Param('instituicaoCodigo', ParseIntPipe) instituicaoCodigo: number) {
    return this.service.find(instituicaoCodigo);
  }

  @Put()
  replace(
    @Param('instituicaoCodigo', ParseIntPipe) instituicaoCodigo: number,
    @Body() dto: ReplaceExcecaoEnvioFrequenciaDto,
  ) {
    return this.service.replace(instituicaoCodigo, dto);
  }
}

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../common/prisma/prisma.module';
import { ExcecaoEnvioFrequenciaService } from './excecao-envio-frequencia.service';
import { ExcecaoEnvioFrequenciaController } from './excecao-envio-frequencia.controller';

@Module({
  imports: [PrismaModule],
  providers: [ExcecaoEnvioFrequenciaService],
  controllers: [ExcecaoEnvioFrequenciaController],
})
export class ExcecaoEnvioFrequenciaModule {}

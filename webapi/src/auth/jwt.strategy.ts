import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthService, JwtPayload } from './auth.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'openturn_super_secret_key',
    });
  }

  // Acessos vêm do banco (não do token) para que mudanças de grupo/vínculo valham sem relogar.
  // shortcut: 1 query por requisição autenticada; trocar por cache Redis curto se pesar no profiling.
  async validate(payload: JwtPayload) {
    const acessos = await this.authService.loadAcessos(payload.sub);
    if (!acessos) throw new UnauthorizedException('Usuário não encontrado');
    return {
      userId: payload.sub,
      email: payload.email,
      nome: payload.nome,
      acessos,
      activeScope: payload.activeScope,
    };
  }
}

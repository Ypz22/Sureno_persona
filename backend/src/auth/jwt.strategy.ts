import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { DataSource } from 'typeorm';

interface JwtPayload {
  sub: string;
  username: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService, private readonly db: DataSource) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload) {
    if (!payload?.sub || !payload.username) {
      throw new UnauthorizedException('Token inválido');
    }

    const usuarios: Array<{
      id_usuario: string;
      username: string;
      estado: boolean;
      correo_verificado: boolean;
    }> = await this.db.query(
      `SELECT id_usuario, username, estado, correo_verificado
       FROM usuario WHERE id_usuario = $1 LIMIT 1`,
      [payload.sub],
    );
    const usuario = usuarios[0];
    if (!usuario || !usuario.estado || !usuario.correo_verificado) {
      throw new UnauthorizedException('Cuenta inactiva o no verificada');
    }

    const asignaciones: Array<{ nombre: string }> = await this.db.query(
      `SELECT r.nombre
       FROM usuario_rol ur
       JOIN rol r ON r.id_rol = ur.id_rol
       WHERE ur.id_usuario = $1 AND ur.estado = TRUE AND r.estado = TRUE`,
      [usuario.id_usuario],
    );

    return {
      id_usuario: usuario.id_usuario,
      username: usuario.username,
      roles: asignaciones.map(({ nombre }) => nombre),
    };
  }
}

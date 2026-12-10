import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { Usuario } from './entities/usuario.entity';
import { UsuarioRol } from './entities/usuario-rol.entity';
import { VerificacionUsuario } from './entities/verificacion-usuario.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';
import { CodigoService } from './codigo.service';
import { MailService } from './mail.service';
import { RolesGuard } from './roles.guard';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([Usuario, UsuarioRol, VerificacionUsuario]),
    // COMPLETAR MANUALMENTE EN PASO JWT: PassportModule y JwtModule.registerAsync
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }]),
  ],
  controllers: [AuthController],
  providers: [AuthService, CodigoService, MailService, JwtStrategy, RolesGuard,
    { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AuthModule {}

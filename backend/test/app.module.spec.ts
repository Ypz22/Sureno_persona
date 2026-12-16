import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { PersonaController } from '../src/persona/persona.controller';
import { RolController } from '../src/rol/rol.controller';
import { UsuarioRolController } from '../src/usuario-rol/usuario-rol.controller';

describe('AppModule', () => {
  it.each([
    {
      config: {},
      expected: { host: 'localhost', port: 5434, username: 'biblioteca', database: 'biblioteca_db' },
    },
    {
      config: {
        DB_HOST: 'db.test', DB_PORT: 5435, POSTGRES_USER: 'test_user',
        POSTGRES_PASSWORD: 'test_password', POSTGRES_DB: 'test_db',
      },
      expected: {
        host: 'db.test', port: 5435, username: 'test_user',
        password: 'test_password', database: 'test_db',
      },
    },
  ])('registra los modulos y configura PostgreSQL con $expected', async ({ config, expected }) => {
    const values: Record<string, string | number | undefined> = config;
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ConfigService)
      .useValue({
        get: (key: string, fallback?: unknown) => values[key] ?? fallback,
        getOrThrow: (key: string) => values[key] ?? 'test-jwt-secret',
      })
      .overrideProvider(DataSource)
      .useValue({ entityMetadatas: [], options: { type: 'postgres' }, getRepository: () => ({}) })
      .compile();

    try {
      expect(modulo.get('TypeOrmModuleOptions')).toMatchObject({
        ...expected, type: 'postgres', autoLoadEntities: true, synchronize: false,
      });
      expect(modulo.get(PersonaController)).toBeInstanceOf(PersonaController);
      expect(modulo.get(RolController)).toBeInstanceOf(RolController);
      expect(modulo.get(UsuarioRolController)).toBeInstanceOf(UsuarioRolController);
      const jwt = modulo.get(JwtService);
      const token = await jwt.signAsync({ sub: 'test-user', username: 'test_user' });
      const payload = jwt.verify<{ iat: number; exp: number }>(token);
      expect(payload.exp - payload.iat).toBe(1800);
    } finally {
      await modulo.close();
    }
  });
});

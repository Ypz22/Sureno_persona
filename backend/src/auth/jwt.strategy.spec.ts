import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  const config = { getOrThrow: () => 'jwt-test-secret' };
  const db = { query: jest.fn() };
  let strategy: JwtStrategy;

  beforeEach(() => {
    jest.clearAllMocks();
    strategy = new JwtStrategy(config as unknown as ConfigService, db as unknown as DataSource);
  });

  it('rechaza un payload que no tiene subject o username', async () => {
    await expect(strategy.validate({ sub: '', username: 'ana' })).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(strategy.validate({ sub: 'user-1', username: '' })).rejects.toBeInstanceOf(UnauthorizedException);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('rechaza un usuario inexistente', async () => {
    db.query.mockResolvedValueOnce([]);
    await expect(strategy.validate({ sub: 'user-1', username: 'ana' }))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });

  it.each([
    ['inactivo', { estado: false, correo_verificado: true }],
    ['con correo sin verificar', { estado: true, correo_verificado: false }],
  ])('rechaza un usuario %s', async (_caso, flags) => {
    db.query.mockResolvedValueOnce([{ id_usuario: 'user-1', username: 'ana', ...flags }]);
    await expect(strategy.validate({ sub: 'user-1', username: 'ana' }))
      .rejects.toBeInstanceOf(UnauthorizedException);
    expect(db.query).toHaveBeenCalledTimes(1);
  });

  it('devuelve roles actuales activos del usuario', async () => {
    db.query
      .mockResolvedValueOnce([{ id_usuario: 'user-1', username: 'ana', estado: true, correo_verificado: true }])
      .mockResolvedValueOnce([{ nombre: 'LECTOR' }, { nombre: 'ADMINISTRADOR' }]);
    await expect(strategy.validate({ sub: 'user-1', username: 'ana' })).resolves.toEqual({
      id_usuario: 'user-1', username: 'ana', roles: ['LECTOR', 'ADMINISTRADOR'],
    });
  });

  it('devuelve una lista vacía si no tiene roles activos', async () => {
    db.query
      .mockResolvedValueOnce([{ id_usuario: 'user-1', username: 'ana', estado: true, correo_verificado: true }])
      .mockResolvedValueOnce([]);
    await expect(strategy.validate({ sub: 'user-1', username: 'ana' })).resolves.toMatchObject({ roles: [] });
  });
});

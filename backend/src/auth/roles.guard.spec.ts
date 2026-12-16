import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const reflector = { getAllAndOverride: jest.fn() };
  const guard = new RolesGuard(reflector as unknown as Reflector);
  const context = (user?: { roles?: string[] }) => ({
    getHandler: () => 'handler',
    getClass: () => 'class',
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as unknown as ExecutionContext;

  beforeEach(() => jest.clearAllMocks());

  it('permite la ruta si no declara roles', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    expect(guard.canActivate(context())).toBe(true);
  });

  it('permite la ruta si la lista de roles está vacía', () => {
    reflector.getAllAndOverride.mockReturnValue([]);
    expect(guard.canActivate(context())).toBe(true);
  });

  it('permite al usuario que tiene uno de los roles requeridos', () => {
    reflector.getAllAndOverride.mockReturnValue(['ADMINISTRADOR', 'GESTOR']);
    expect(guard.canActivate(context({ roles: ['LECTOR', 'ADMINISTRADOR'] }))).toBe(true);
  });

  it('deniega el acceso si el usuario carece de los roles requeridos', () => {
    reflector.getAllAndOverride.mockReturnValue(['ADMINISTRADOR']);
    expect(() => guard.canActivate(context({ roles: ['LECTOR'] })))
      .toThrow(ForbiddenException);
  });

  it('deniega el acceso si el request no tiene usuario', () => {
    reflector.getAllAndOverride.mockReturnValue(['ADMINISTRADOR']);
    expect(() => guard.canActivate(context())).toThrow(ForbiddenException);
  });
});

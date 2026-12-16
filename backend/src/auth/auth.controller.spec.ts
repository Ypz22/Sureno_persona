import { AuthController } from './auth.controller';

describe('AuthController', () => {
  const service = {
    registrar: jest.fn(), verificar: jest.fn(), reenviar: jest.fn(),
    login: jest.fn(), listarUsuarios: jest.fn(),
  };
  let controller: AuthController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new AuthController(service as never);
  });

  it('delega el registro al servicio', () => {
    const dto = { username: 'ana' } as never;
    controller.registro(dto);
    expect(service.registrar).toHaveBeenCalledWith(dto);
  });

  it('delega la verificación al servicio', () => {
    const dto = { username: 'ana', codigo: '123456' } as never;
    controller.verificar(dto);
    expect(service.verificar).toHaveBeenCalledWith(dto);
  });

  it('reenvía un código para el username solicitado', () => {
    controller.reenviar({ username: 'ana' } as never);
    expect(service.reenviar).toHaveBeenCalledWith('ana');
  });

  it('delega el login al servicio', () => {
    const dto = { username: 'ana', password: 'clave' } as never;
    controller.login(dto);
    expect(service.login).toHaveBeenCalledWith(dto);
  });

  it('devuelve el usuario autenticado del request', () => {
    const user = { id_usuario: 'user-1' };
    expect(controller.perfil({ user })).toBe(user);
  });

  it('delega la lista administrativa al servicio', () => {
    controller.usuarios();
    expect(service.listarUsuarios).toHaveBeenCalledTimes(1);
  });
});

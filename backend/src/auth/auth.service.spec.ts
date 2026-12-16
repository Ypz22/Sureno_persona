import { BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import { DataSource } from 'typeorm';
import { Persona } from '../persona/entities/persona.entity';
import { AuthService } from './auth.service';
import { CodigoService } from './codigo.service';
import { MailService } from './mail.service';
import { Usuario } from './entities/usuario.entity';
import { UsuarioRol } from './entities/usuario-rol.entity';
import { VerificacionUsuario } from './entities/verificacion-usuario.entity';

jest.mock('bcryptjs', () => ({ hash: jest.fn(), compare: jest.fn() }));

describe('AuthService', () => {
  const manager = {
    findOne: jest.fn(),
    query: jest.fn(),
    create: jest.fn((_entity, value) => value),
    save: jest.fn(),
    update: jest.fn(),
    getRepository: jest.fn(),
  };
  const db = {
    transaction: jest.fn((work: (transactionManager: typeof manager) => unknown) => work(manager)),
    query: jest.fn(),
  };
  const usuarios = { findOneBy: jest.fn() };
  const jwt = { signAsync: jest.fn() };
  const codigo = {
    generar: jest.fn(() => '123456'),
    resumen: jest.fn(() => 'hash-123456'),
    coincide: jest.fn(),
  };
  const mail = { enviarCodigo: jest.fn() };
  let service: AuthService;

  const registro = {
    nombres: 'Ana', apellidos: 'Prueba', identificacion: 'ID-001',
    correo: 'ana@example.test', username: 'ana_001', password: 'ClaveSegura2026!',
  };
  const pendingUser = {
    id_usuario: 'user-1', id_persona: 'persona-1', username: registro.username,
    correo_verificado: false, estado: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    manager.findOne.mockResolvedValue(undefined);
    manager.query.mockResolvedValue([{ id_rol: 'rol-lector' }]);
    manager.save.mockImplementation(async (entity, value) => {
      if (entity === Persona) return { ...value, id_persona: 'persona-1' };
      if (entity === Usuario) return { ...value, id_usuario: 'user-1' };
      return value;
    });
    manager.update.mockResolvedValue(undefined);
    db.transaction.mockImplementation((work) => work(manager));
    usuarios.findOneBy.mockResolvedValue(undefined);
    jwt.signAsync.mockResolvedValue('jwt-token');
    codigo.coincide.mockReturnValue(true);
    mail.enviarCodigo.mockResolvedValue(undefined);
    (hash as jest.Mock).mockResolvedValue('bcrypt-hash');
    (compare as jest.Mock).mockResolvedValue(true);
    service = new AuthService(
      db as unknown as DataSource,
      usuarios as never,
      jwt as unknown as JwtService,
      codigo as unknown as CodigoService,
      mail as unknown as MailService,
    );
  });

  it('registra las entidades en una transacción y envía el código', async () => {
    const result = await service.registrar(registro as never);
    expect(result).toMatchObject({ id_usuario: 'user-1', verificado: false, correo_enviado: true });
    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(manager.save).toHaveBeenCalledWith(Persona, expect.objectContaining({ telefono: null }));
    expect(manager.save).toHaveBeenCalledWith(Usuario, expect.objectContaining({ password_hash: 'bcrypt-hash' }));
    expect(manager.save).toHaveBeenCalledWith(UsuarioRol, expect.objectContaining({ id_rol: 'rol-lector' }));
    expect(manager.save).toHaveBeenCalledWith(VerificacionUsuario, expect.objectContaining({ intentos: 0, usado: false }));
    expect(mail.enviarCodigo).toHaveBeenCalledWith(registro.correo, '123456');
  });

  it('conserva el teléfono cuando se proporciona al registrar', async () => {
    await service.registrar({ ...registro, telefono: '0991234567' } as never);
    expect(manager.save).toHaveBeenCalledWith(Persona, expect.objectContaining({ telefono: '0991234567' }));
  });

  it('informa si falla el envío del código después del registro', async () => {
    mail.enviarCodigo.mockRejectedValue(new Error('SMTP no disponible'));
    const result = await service.registrar(registro as never);
    expect(result).toMatchObject({ correo_enviado: false });
    expect(result.mensaje).toContain('/auth/reenviar');
  });

  it('rechaza una identificación duplicada', async () => {
    manager.findOne.mockResolvedValueOnce({ id_persona: 'existente' });
    await expect(service.registrar(registro as never)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza un nombre de usuario duplicado', async () => {
    manager.findOne.mockResolvedValueOnce(undefined).mockResolvedValueOnce({ id_usuario: 'existente' });
    await expect(service.registrar(registro as never)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza el registro si no está creado el rol lector', async () => {
    manager.query.mockResolvedValueOnce([]);
    await expect(service.registrar(registro as never)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('convierte conflictos únicos de PostgreSQL en HTTP 409', async () => {
    (db.transaction as jest.Mock).mockRejectedValueOnce(
      Object.assign(new Error('duplicate'), { code: '23505' }),
    );
    await expect(service.registrar(registro as never)).rejects.toBeInstanceOf(ConflictException);
  });

  it('devuelve respuesta genérica al reenviar para un usuario inexistente', async () => {
    await expect(service.reenviar('desconocido')).resolves.toHaveProperty('mensaje');
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it('no reenvía códigos a una cuenta ya verificada', async () => {
    usuarios.findOneBy.mockResolvedValue({ ...pendingUser, correo_verificado: true });
    await service.reenviar(registro.username);
    expect(mail.enviarCodigo).not.toHaveBeenCalled();
  });

  it('invalida códigos anteriores y envía uno nuevo al correo de la persona', async () => {
    usuarios.findOneBy.mockResolvedValue(pendingUser);
    manager.findOne.mockResolvedValue({ correo: registro.correo });
    await service.reenviar(registro.username);
    expect(manager.update).toHaveBeenCalledWith(
      VerificacionUsuario, { id_usuario: 'user-1', usado: false }, { usado: true },
    );
    expect(mail.enviarCodigo).toHaveBeenCalledWith(registro.correo, '123456');
  });

  it('no envía si el usuario pendiente no tiene correo de persona', async () => {
    usuarios.findOneBy.mockResolvedValue(pendingUser);
    manager.findOne.mockResolvedValue(undefined);
    await service.reenviar(registro.username);
    expect(mail.enviarCodigo).not.toHaveBeenCalled();
  });

  it.each([
    ['usuario inexistente', undefined],
    ['usuario ya verificado', { ...pendingUser, correo_verificado: true }],
  ])('rechaza la verificación para %s', async (_caso, usuario) => {
    manager.findOne.mockResolvedValueOnce(usuario);
    await expect(service.verificar({ username: registro.username, codigo: '123456' } as never))
      .rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza una verificación sin código activo', async () => {
    const queryBuilder = {
      where: jest.fn().mockReturnThis(), orderBy: jest.fn().mockReturnThis(),
      setLock: jest.fn().mockReturnThis(), getOne: jest.fn().mockResolvedValue(undefined),
    };
    manager.findOne.mockResolvedValueOnce(pendingUser);
    manager.getRepository.mockReturnValue({ createQueryBuilder: () => queryBuilder });
    await expect(service.verificar({ username: registro.username, codigo: '123456' } as never))
      .rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza un código después de cinco intentos', async () => {
    await expectVerificationFailure({ intentos: 5, vence_en: new Date(Date.now() + 60_000) });
    expect(codigo.coincide).not.toHaveBeenCalled();
  });

  it('rechaza un código vencido', async () => {
    await expectVerificationFailure({ intentos: 0, vence_en: new Date(Date.now() - 1) });
    expect(codigo.coincide).not.toHaveBeenCalled();
  });

  it('incrementa los intentos cuando el código no coincide', async () => {
    codigo.coincide.mockReturnValue(false);
    const verificacion = { intentos: 2, vence_en: new Date(Date.now() + 60_000), codigo_hash: 'hash' };
    await expectVerificationFailure(verificacion);
    expect(verificacion.intentos).toBe(3);
    expect(manager.save).toHaveBeenCalledWith(verificacion);
  });

  it('marca como usada la verificación correcta y activa el correo', async () => {
    const verificacion = { intentos: 0, vence_en: new Date(Date.now() + 60_000), codigo_hash: 'hash', usado: false };
    const usuario = { ...pendingUser };
    manager.findOne.mockResolvedValueOnce(usuario);
    manager.getRepository.mockReturnValue({
      createQueryBuilder: () => ({
        where: jest.fn().mockReturnThis(), orderBy: jest.fn().mockReturnThis(),
        setLock: jest.fn().mockReturnThis(), getOne: jest.fn().mockResolvedValue(verificacion),
      }),
    });
    await expect(service.verificar({ username: registro.username, codigo: '123456' } as never))
      .resolves.toHaveProperty('mensaje', 'Correo verificado; ya puede iniciar sesión');
    expect(verificacion.usado).toBe(true);
    expect(usuario.correo_verificado).toBe(true);
    expect(manager.save).toHaveBeenNthCalledWith(1, verificacion);
    expect(manager.save).toHaveBeenNthCalledWith(2, usuario);
  });

  it('rechaza credenciales de usuario inexistente o contraseña incorrecta', async () => {
    await expect(service.login({ username: 'nadie', password: 'x' } as never))
      .rejects.toBeInstanceOf(UnauthorizedException);
    usuarios.findOneBy.mockResolvedValue({ ...pendingUser, password_hash: 'hash' });
    (compare as jest.Mock).mockResolvedValue(false);
    await expect(service.login({ username: registro.username, password: 'mal' } as never))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });

  it.each([
    ['inactivo', { estado: false, correo_verificado: true }],
    ['sin verificar', { estado: true, correo_verificado: false }],
  ])('rechaza un usuario %s aunque la contraseña sea correcta', async (_caso, flags) => {
    usuarios.findOneBy.mockResolvedValue({ ...pendingUser, password_hash: 'hash', ...flags });
    await expect(service.login({ username: registro.username, password: 'ClaveSegura2026!' } as never))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('firma y devuelve un token para una cuenta activa verificada', async () => {
    usuarios.findOneBy.mockResolvedValue({
      ...pendingUser, password_hash: 'hash', correo_verificado: true,
    });
    await expect(service.login({ username: registro.username, password: 'ClaveSegura2026!' } as never))
      .resolves.toEqual({ access_token: 'jwt-token', token_type: 'Bearer', expires_in: '30m' });
    expect(jwt.signAsync).toHaveBeenCalledWith({ sub: 'user-1', username: registro.username });
  });

  it('lista usuarios sin exponer credenciales', async () => {
    db.query.mockResolvedValue([{ id_usuario: 'user-1', username: registro.username }]);
    await expect(service.listarUsuarios()).resolves.toEqual([
      { id_usuario: 'user-1', username: registro.username },
    ]);
    expect(db.query.mock.calls[0][0]).not.toContain('password_hash');
  });

  async function expectVerificationFailure(verificacion: Record<string, unknown>) {
    manager.findOne.mockResolvedValueOnce(pendingUser);
    manager.getRepository.mockReturnValue({
      createQueryBuilder: () => ({
        where: jest.fn().mockReturnThis(), orderBy: jest.fn().mockReturnThis(),
        setLock: jest.fn().mockReturnThis(), getOne: jest.fn().mockResolvedValue(verificacion),
      }),
    });
    await expect(service.verificar({ username: registro.username, codigo: '123456' } as never))
      .rejects.toBeInstanceOf(BadRequestException);
  }
});

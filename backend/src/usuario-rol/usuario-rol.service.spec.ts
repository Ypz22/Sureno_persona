import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { UsuarioRol } from './entities/usuario-rol.entity';
import { UsuarioRolService } from './usuario-rol.service';

describe('UsuarioRolService', () => {
  let service: UsuarioRolService;
  const assignment: UsuarioRol = {
    id_usuario_rol: '1554f312-04c5-491c-a272-bf735b7617ec',
    id_usuario: 'b31d391c-5c3b-47a6-958e-d760273f1b8e',
    id_rol: '7f2fb8bb-83ef-4b0c-943b-0347ce263d15',
    fecha_asignacion: new Date('2026-12-01T12:00:00Z'),
    estado: true,
  };
  const dto = { id_usuario: assignment.id_usuario, id_rol: assignment.id_rol };
  const repo = { create: jest.fn(), save: jest.fn(), find: jest.fn(), findOneBy: jest.fn(), remove: jest.fn() };
  const dbError = (code: string) => new QueryFailedError('SQL', [], Object.assign(new Error('database error'), { code }));

  beforeEach(async () => {
    jest.clearAllMocks();
    Object.assign(assignment, { id_usuario: dto.id_usuario, id_rol: dto.id_rol, estado: true });
    const module: TestingModule = await Test.createTestingModule({ providers: [UsuarioRolService, { provide: getRepositoryToken(UsuarioRol), useValue: repo }] }).compile();
    service = module.get(UsuarioRolService);
  });

  it('UR01: asigna un rol a un usuario', async () => {
    repo.create.mockReturnValue(assignment); repo.save.mockResolvedValue(assignment);
    await expect(service.create(dto)).resolves.toEqual(assignment);
    expect(repo.create).toHaveBeenCalledWith(dto);
  });
  it('UR02: rechaza una pareja usuario-rol duplicada', async () => {
    repo.create.mockReturnValue(assignment); repo.save.mockRejectedValue(dbError('23505'));
    await expect(service.create(dto)).rejects.toBeInstanceOf(ConflictException);
  });
  it('UR03: rechaza una referencia a usuario o rol inexistente', async () => {
    repo.create.mockReturnValue(assignment); repo.save.mockRejectedValue(dbError('23503'));
    await expect(service.create(dto)).rejects.toBeInstanceOf(BadRequestException);
  });
  it('UR04: lista asignaciones', async () => {
    repo.find.mockResolvedValue([assignment]);
    await expect(service.findAll()).resolves.toEqual([assignment]);
  });
  it('UR05: consulta una asignación existente', async () => {
    repo.findOneBy.mockResolvedValue(assignment);
    await expect(service.findOne(assignment.id_usuario_rol)).resolves.toEqual(assignment);
  });
  it('UR06: responde no encontrado para una asignación inexistente', async () => {
    repo.findOneBy.mockResolvedValue(null);
    await expect(service.findOne(assignment.id_usuario_rol)).rejects.toBeInstanceOf(NotFoundException);
  });
  it('UR07: actualiza el estado de una asignación', async () => {
    repo.findOneBy.mockResolvedValue(assignment); repo.save.mockImplementation(async (value: UsuarioRol) => value);
    await expect(service.update(assignment.id_usuario_rol, { estado: false })).resolves.toMatchObject({ estado: false });
  });
  it('UR08: no actualiza una asignación inexistente', async () => {
    repo.findOneBy.mockResolvedValue(null);
    await expect(service.update(assignment.id_usuario_rol, { estado: false })).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
  });
  it('UR09: elimina una asignación existente', async () => {
    repo.findOneBy.mockResolvedValue(assignment); repo.remove.mockResolvedValue(assignment);
    await expect(service.remove(assignment.id_usuario_rol)).resolves.toBeUndefined();
    expect(repo.remove).toHaveBeenCalledWith(assignment);
  });
  it('UR10: no elimina una asignación inexistente', async () => {
    repo.findOneBy.mockResolvedValue(null);
    await expect(service.remove(assignment.id_usuario_rol)).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.remove).not.toHaveBeenCalled();
  });
  it('UR11: propaga errores inesperados del repositorio', async () => {
    const repositoryError = new Error('database unavailable');
    repo.create.mockReturnValue(assignment); repo.save.mockRejectedValue(repositoryError);
    await expect(service.create(dto)).rejects.toBe(repositoryError);
  });

  it('UR12: propaga errores SQL no relacionados con restricciones al crear', async () => {
    const error = dbError('08006');
    repo.create.mockReturnValue(assignment);
    repo.save.mockRejectedValue(error);
    await expect(service.create(dto)).rejects.toBe(error);
  });

  it.each([
    [dbError('23505'), ConflictException],
    [dbError('23503'), BadRequestException],
  ])('UR13: traduce restricciones PostgreSQL al actualizar (%s)', async (error, exception) => {
    repo.findOneBy.mockResolvedValue(assignment);
    repo.save.mockRejectedValue(error);
    await expect(service.update(assignment.id_usuario_rol, { estado: false }))
      .rejects.toBeInstanceOf(exception);
  });

  it.each([new Error('database unavailable'), dbError('08006')])(
    'UR14: conserva errores inesperados al actualizar (%s)', async (error) => {
      repo.findOneBy.mockResolvedValue(assignment);
      repo.save.mockRejectedValue(error);
      await expect(service.update(assignment.id_usuario_rol, { estado: false })).rejects.toBe(error);
    },
  );
});

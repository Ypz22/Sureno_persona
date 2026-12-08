import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { Rol } from './entities/rol.entity';
import { RolService } from './rol.service';

describe('RolService', () => {
  let service: RolService;
  const rol: Rol = { id_rol: '7f2fb8bb-83ef-4b0c-943b-0347ce263d15', nombre: 'Operador', descripcion: 'Gestión del sistema', estado: true };
  const dto = { nombre: rol.nombre, descripcion: rol.descripcion };
  const repo = { create: jest.fn(), save: jest.fn(), find: jest.fn(), findOneBy: jest.fn(), remove: jest.fn() };
  const dbError = (code: string) => new QueryFailedError('SQL', [], Object.assign(new Error('database error'), { code }));

  beforeEach(async () => {
    jest.clearAllMocks();
    Object.assign(rol, { nombre: 'Operador', descripcion: 'Gestión del sistema', estado: true });
    const module: TestingModule = await Test.createTestingModule({ providers: [RolService, { provide: getRepositoryToken(Rol), useValue: repo }] }).compile();
    service = module.get(RolService);
  });

  it('R01: crea un rol', async () => {
    repo.create.mockReturnValue(rol); repo.save.mockResolvedValue(rol);
    await expect(service.create(dto)).resolves.toEqual(rol);
    expect(repo.create).toHaveBeenCalledWith(dto);
  });
  it('R02: rechaza nombre duplicado al crear', async () => {
    repo.create.mockReturnValue(rol); repo.save.mockRejectedValue(dbError('23505'));
    await expect(service.create(dto)).rejects.toBeInstanceOf(ConflictException);
  });
  it('R03: lista roles', async () => {
    repo.find.mockResolvedValue([rol]);
    await expect(service.findAll()).resolves.toEqual([rol]);
  });
  it('R04: consulta un rol existente', async () => {
    repo.findOneBy.mockResolvedValue(rol);
    await expect(service.findOne(rol.id_rol)).resolves.toEqual(rol);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: rol.id_rol });
  });
  it('R05: responde no encontrado para un UUID inexistente', async () => {
    repo.findOneBy.mockResolvedValue(null);
    await expect(service.findOne(rol.id_rol)).rejects.toBeInstanceOf(NotFoundException);
  });
  it('R06: actualiza un rol', async () => {
    repo.findOneBy.mockResolvedValue(rol); repo.save.mockImplementation(async (value: Rol) => value);
    await expect(service.update(rol.id_rol, { descripcion: 'Operación bibliotecaria' })).resolves.toMatchObject({ descripcion: 'Operación bibliotecaria' });
  });
  it('R07: no actualiza un rol inexistente', async () => {
    repo.findOneBy.mockResolvedValue(null);
    await expect(service.update(rol.id_rol, { estado: false })).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
  });
  it('R08: rechaza nombre duplicado al actualizar', async () => {
    repo.findOneBy.mockResolvedValue(rol); repo.save.mockRejectedValue(dbError('23505'));
    await expect(service.update(rol.id_rol, { nombre: 'Cliente' })).rejects.toBeInstanceOf(ConflictException);
  });
  it('R09: elimina físicamente un rol sin asignaciones', async () => {
    repo.findOneBy.mockResolvedValue(rol); repo.remove.mockResolvedValue(rol);
    await expect(service.remove(rol.id_rol)).resolves.toBeUndefined();
    expect(repo.remove).toHaveBeenCalledWith(rol);
  });
  it('R10: no elimina un rol inexistente', async () => {
    repo.findOneBy.mockResolvedValue(null);
    await expect(service.remove(rol.id_rol)).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.remove).not.toHaveBeenCalled();
  });
  it('R11: impide eliminar un rol referenciado por asignaciones', async () => {
    repo.findOneBy.mockResolvedValue(rol); repo.remove.mockRejectedValue(dbError('23503'));
    await expect(service.remove(rol.id_rol)).rejects.toBeInstanceOf(ConflictException);
  });

  it.each([new Error('database unavailable'), dbError('23503')])(
    'R12: propaga errores no relacionados con duplicados al crear (%s)',
    async (error) => {
      repo.create.mockReturnValue(rol);
      repo.save.mockRejectedValue(error);

      await expect(service.create(dto)).rejects.toBe(error);
    },
  );

  it.each([new Error('database unavailable'), dbError('23503')])(
    'R13: propaga errores no relacionados con duplicados al actualizar (%s)',
    async (error) => {
      repo.findOneBy.mockResolvedValue(rol);
      repo.save.mockRejectedValue(error);

      await expect(service.update(rol.id_rol, { estado: false })).rejects.toBe(error);
    },
  );

  it.each([new Error('database unavailable'), dbError('23505')])(
    'R14: propaga errores no relacionados con asignaciones al eliminar (%s)',
    async (error) => {
      repo.findOneBy.mockResolvedValue(rol);
      repo.remove.mockRejectedValue(error);

      await expect(service.remove(rol.id_rol)).rejects.toBe(error);
    },
  );
});

import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { QueryFailedError } from 'typeorm';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';
import { Rol } from './entities/rol.entity';
import { RolesService } from './roles.service';

type RolRepositoryMock = {
  create: jest.Mock<(dto: CreateRolDto) => Rol>;
  save: jest.Mock<(rol: Rol) => Promise<Rol>>;
  find: jest.Mock<() => Promise<Rol[]>>;
  findOneBy: jest.Mock<(criteria: { id_rol: string }) => Promise<Rol | null>>;
  remove: jest.Mock<(rol: Rol) => Promise<Rol>>;
};

describe('RolesService', () => {
  let service: RolesService;
  let repo: RolRepositoryMock;

  const idRol = '550e8400-e29b-41d4-a716-446655440000';
  const dto: CreateRolDto = {
    codigo: 'ADMIN',
    nombre: 'Administrador',
    descripcion: 'Acceso administrativo',
  };

  const crearRol = (): Rol => ({
    id_rol: idRol,
    codigo: dto.codigo,
    nombre: dto.nombre,
    descripcion: dto.descripcion ?? null,
  });

  const errorConsulta = (code: string): QueryFailedError & { code: string } => {
    const driverError = Object.assign(new Error(`Error de base de datos ${code}`), {
      code,
    });
    return Object.assign(
      new QueryFailedError('INSERT INTO rol', [], driverError),
      { code },
    );
  };

  beforeEach(async () => {
    repo = {
      create: jest.fn<(dto: CreateRolDto) => Rol>(),
      save: jest.fn<(rol: Rol) => Promise<Rol>>(),
      find: jest.fn<() => Promise<Rol[]>>(),
      findOneBy: jest.fn<(criteria: { id_rol: string }) => Promise<Rol | null>>(),
      remove: jest.fn<(rol: Rol) => Promise<Rol>>(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolesService,
        { provide: getRepositoryToken(Rol), useValue: repo },
      ],
    }).compile();

    service = module.get<RolesService>(RolesService);
  });

  it('C01: crea y guarda un rol', async () => {
    // Arrange
    const rol = crearRol();
    repo.create.mockReturnValue(rol);
    repo.save.mockResolvedValue(rol);

    // Act
    const resultado = await service.create(dto);

    // Assert
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(rol);
    expect(resultado).toBe(rol);
  });

  it('C02: convierte un nombre duplicado al crear en conflicto', async () => {
    const rol = crearRol();
    repo.create.mockReturnValue(rol);
    repo.save.mockRejectedValue(errorConsulta('23505'));

    await expect(service.create(dto)).rejects.toThrow(ConflictException);
  });

  it('C03: propaga otros errores al crear', async () => {
    const rol = crearRol();
    const error = errorConsulta('23503');
    repo.create.mockReturnValue(rol);
    repo.save.mockRejectedValue(error);

    await expect(service.create(dto)).rejects.toBe(error);
  });

  it('C04: devuelve todos los roles', async () => {
    const roles = [crearRol()];
    repo.find.mockResolvedValue(roles);

    await expect(service.findAll()).resolves.toBe(roles);
    expect(repo.find).toHaveBeenCalledTimes(1);
  });

  it('C05: devuelve un rol existente por UUID', async () => {
    const rol = crearRol();
    repo.findOneBy.mockResolvedValue(rol);

    await expect(service.findOne(idRol)).resolves.toBe(rol);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: idRol });
  });

  it('C06: rechaza un UUID de rol que no existe', async () => {
    repo.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(idRol)).rejects.toThrow(NotFoundException);
  });

  it('C07: actualiza y guarda un rol existente', async () => {
    const rol = crearRol();
    const updateDto: UpdateRolDto = { nombre: 'Coordinador' };
    repo.findOneBy.mockResolvedValue(rol);
    repo.save.mockResolvedValue(rol);

    await expect(service.update(idRol, updateDto)).resolves.toBe(rol);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: idRol });
    expect(rol.nombre).toBe('Coordinador');
    expect(repo.save).toHaveBeenCalledWith(rol);
  });

  it('C08: rechaza actualizar un rol inexistente', async () => {
    repo.findOneBy.mockResolvedValue(null);

    await expect(service.update(idRol, { nombre: 'Coordinador' })).rejects.toThrow(
      NotFoundException,
    );
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('C09: convierte un nombre duplicado al actualizar en conflicto', async () => {
    const rol = crearRol();
    repo.findOneBy.mockResolvedValue(rol);
    repo.save.mockRejectedValue(errorConsulta('23505'));

    await expect(service.update(idRol, { nombre: 'Otro rol' })).rejects.toThrow(
      ConflictException,
    );
  });

  it('C10: propaga otros errores al actualizar', async () => {
    const rol = crearRol();
    const error = new Error('Fallo de persistencia');
    repo.findOneBy.mockResolvedValue(rol);
    repo.save.mockRejectedValue(error);

    await expect(service.update(idRol, { nombre: 'Otro rol' })).rejects.toBe(error);
  });

  it('C11: elimina un rol existente', async () => {
    const rol = crearRol();
    repo.findOneBy.mockResolvedValue(rol);
    repo.remove.mockResolvedValue(rol);

    await expect(service.remove(idRol)).resolves.toBeUndefined();
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: idRol });
    expect(repo.remove).toHaveBeenCalledWith(rol);
  });

  it('C12: convierte una eliminación restringida por usuario_rol en conflicto', async () => {
    const rol = crearRol();
    repo.findOneBy.mockResolvedValue(rol);
    repo.remove.mockRejectedValue(errorConsulta('23503'));

    await expect(service.remove(idRol)).rejects.toThrow(ConflictException);
  });

  it('C13: propaga otros errores al eliminar', async () => {
    const rol = crearRol();
    const error = new Error('Fallo de persistencia');
    repo.findOneBy.mockResolvedValue(rol);
    repo.remove.mockRejectedValue(error);

    await expect(service.remove(idRol)).rejects.toBe(error);
  });
});

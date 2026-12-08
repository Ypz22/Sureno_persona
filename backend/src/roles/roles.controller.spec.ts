import { describe, expect, it, jest } from '@jest/globals';
import { RolesController } from './roles.controller';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';
import { Rol } from './entities/rol.entity';
import { RolesService } from './roles.service';

describe('RolesController', () => {
  const idRol = '550e8400-e29b-41d4-a716-446655440000';
  const rol: Rol = {
    id_rol: idRol,
    codigo: 'ADMIN',
    nombre: 'Administrador',
    descripcion: null,
  };
  const createDto: CreateRolDto = {
    codigo: rol.codigo,
    nombre: rol.nombre,
    descripcion: rol.descripcion,
  };
  const updateDto: UpdateRolDto = { nombre: 'Coordinador' };

  const createService = () => {
    const service = {
      create: jest.fn<(dto: CreateRolDto) => Promise<Rol>>(),
      findAll: jest.fn<() => Promise<Rol[]>>(),
      findOne: jest.fn<(id: string) => Promise<Rol>>(),
      update: jest.fn<(id: string, dto: UpdateRolDto) => Promise<Rol>>(),
      remove: jest.fn<(id: string) => Promise<void>>(),
    };
    return {
      service,
      controller: new RolesController(service as unknown as RolesService),
    };
  };

  it('delega la creación al servicio', async () => {
    const { service, controller } = createService();
    service.create.mockResolvedValue(rol);

    await expect(controller.create(createDto)).resolves.toBe(rol);
    expect(service.create).toHaveBeenCalledWith(createDto);
  });

  it('delega la consulta de todos los roles al servicio', async () => {
    const { service, controller } = createService();
    service.findAll.mockResolvedValue([rol]);

    await expect(controller.findAll()).resolves.toEqual([rol]);
    expect(service.findAll).toHaveBeenCalledTimes(1);
  });

  it('delega la consulta por UUID al servicio', async () => {
    const { service, controller } = createService();
    service.findOne.mockResolvedValue(rol);

    await expect(controller.findOne(idRol)).resolves.toBe(rol);
    expect(service.findOne).toHaveBeenCalledWith(idRol);
  });

  it('delega la actualización al servicio', async () => {
    const { service, controller } = createService();
    service.update.mockResolvedValue(rol);

    await expect(controller.update(idRol, updateDto)).resolves.toBe(rol);
    expect(service.update).toHaveBeenCalledWith(idRol, updateDto);
  });

  it('delega la eliminación al servicio', async () => {
    const { service, controller } = createService();
    service.remove.mockResolvedValue(undefined);

    await expect(controller.remove(idRol)).resolves.toBeUndefined();
    expect(service.remove).toHaveBeenCalledWith(idRol);
  });
});

import 'reflect-metadata';
import { describe, expect, it } from '@jest/globals';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';
import { RolesController } from './roles.controller';
import { RolesModule } from './roles.module';
import { RolesService } from './roles.service';

describe('DTOs de roles', () => {
  it('acepta un rol válido con descripción opcional', async () => {
    const dto = plainToInstance(CreateRolDto, {
      codigo: 'ADMIN',
      nombre: 'Administrador',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rechaza código o nombre vacíos, no textuales o demasiado largos', async () => {
    const dto = plainToInstance(CreateRolDto, {
      codigo: 'C'.repeat(41),
      nombre: 3,
      descripcion: 7,
    });

    const errors = await validate(dto);
    const constraints = Object.fromEntries(
      errors.map((error) => [
        error.property,
        Object.keys(error.constraints ?? {}),
      ]),
    );
    expect(constraints.codigo).toContain('maxLength');
    expect(constraints.nombre).toContain('isString');
    expect(constraints.descripcion).toContain('isString');
  });

  it('requiere código y nombre al crear', async () => {
    const errors = await validate(plainToInstance(CreateRolDto, {}));

    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['codigo', 'nombre']),
    );
  });

  it('permite una actualización parcial válida', async () => {
    const dto = plainToInstance(UpdateRolDto, { nombre: 'Coordinador' });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('permite una actualización vacía y valida los límites de sus campos', async () => {
    await expect(
      validate(plainToInstance(UpdateRolDto, {})),
    ).resolves.toHaveLength(0);

    const dto = plainToInstance(UpdateRolDto, {
      codigo: 'C'.repeat(41),
      nombre: 'N'.repeat(81),
    });
    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['codigo', 'nombre']),
    );
  });
});

describe('RolesModule metadata', () => {
  it('registra el repositorio, controlador y servicio de roles', () => {
    const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, RolesModule);
    const controllers = Reflect.getMetadata(
      MODULE_METADATA.CONTROLLERS,
      RolesModule,
    );
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      RolesModule,
    );

    expect(imports).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ module: TypeOrmModule }),
      ]),
    );
    expect(controllers).toEqual([RolesController]);
    expect(providers).toEqual([RolesService]);
  });
});

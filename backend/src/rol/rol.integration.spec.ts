import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken, TypeOrmModule } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CreateRolDto } from './dto/create-rol.dto';
import { Rol } from './entities/rol.entity';
import { RolService } from './rol.service';

describe('RolService - Integracion con PostgreSQL', () => {
  let modulo: TestingModule | undefined;
  let service: RolService;
  let repo: Repository<Rol>;
  let dataSource: DataSource;

  const idInexistente = '00000000-0000-4000-8000-000000000001';
  const ejemplo = (): CreateRolDto => ({
    nombre: 'Operador',
    descripcion: 'Gestion del sistema',
  });

  beforeAll(async () => {
    const password = process.env.DB_TEST_PASSWORD;
    if (!password) throw new Error('Falta DB_TEST_PASSWORD');

    modulo = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: '127.0.0.1',
          port: Number(process.env.DB_TEST_PORT ?? 5435),
          username: 'biblioteca_test',
          password,
          database: 'biblioteca_test_db',
          schema: 'rol_integration_test',
          entities: [Rol],
          synchronize: false,
          retryAttempts: 1,
        }),
        TypeOrmModule.forFeature([Rol]),
      ],
      providers: [RolService],
    }).compile();

    service = modulo.get(RolService);
    repo = modulo.get<Repository<Rol>>(getRepositoryToken(Rol));
    dataSource = modulo.get(DataSource);
    await dataSource.query('CREATE SCHEMA IF NOT EXISTS rol_integration_test');
    await dataSource.synchronize();

    // Reproduce la FK de database/01_schema.sql en un esquema exclusivo de pruebas.
    // No necesita crear usuarios: se comprueba solo la referencia a Rol.
    await dataSource.query(`
      CREATE TABLE IF NOT EXISTS rol_integration_test.usuario_rol (
        id_usuario_rol uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        id_usuario uuid NOT NULL,
        id_rol uuid NOT NULL,
        fecha_asignacion timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        estado boolean NOT NULL DEFAULT true,
        CONSTRAINT uq_usuario_rol UNIQUE (id_usuario, id_rol),
        CONSTRAINT fk_usuario_rol_rol FOREIGN KEY (id_rol)
          REFERENCES rol_integration_test.rol(id_rol)
      )
    `);
  }, 30000);

  beforeEach(async () => {
    await dataSource.query(
      'TRUNCATE TABLE rol_integration_test.usuario_rol, rol_integration_test.rol',
    );
  });

  afterAll(async () => {
    await modulo?.close();
  });

  it('RI01: guarda un rol con UUID y estado activo por defecto', async () => {
    const creado = await service.create(ejemplo());
    expect(creado.id_rol).toEqual(expect.any(String));
    expect(await repo.findOneBy({ id_rol: creado.id_rol })).toMatchObject({
      nombre: 'Operador',
      descripcion: 'Gestion del sistema',
      estado: true,
    });
    expect(await repo.count()).toBe(1);
  });

  it('RI02: rechaza un nombre duplicado sin insertar otro rol', async () => {
    await service.create(ejemplo());
    await expect(service.create(ejemplo())).rejects.toBeInstanceOf(ConflictException);
    expect(await repo.count()).toBe(1);
  });

  it('RI03: lista los roles guardados', async () => {
    const operador = await service.create(ejemplo());
    const lector = await service.create({ nombre: 'Lector' });
    const listado = await service.findAll();
    expect(listado).toHaveLength(2);
    expect(listado).toEqual(expect.arrayContaining([
      expect.objectContaining({ id_rol: operador.id_rol, nombre: 'Operador' }),
      expect.objectContaining({ id_rol: lector.id_rol, nombre: 'Lector' }),
    ]));
  });

  it('RI04: consulta un rol por su UUID', async () => {
    const creado = await service.create(ejemplo());
    expect(await service.findOne(creado.id_rol)).toMatchObject({
      id_rol: creado.id_rol,
      nombre: 'Operador',
    });
  });

  it('RI05: responde no encontrado al consultar un UUID inexistente', async () => {
    await expect(service.findOne(idInexistente)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('RI06: persiste la actualizacion sin modificar el nombre', async () => {
    const creado = await service.create(ejemplo());
    await service.update(creado.id_rol, { descripcion: 'Solo consulta', estado: false });
    expect(await repo.findOneBy({ id_rol: creado.id_rol })).toMatchObject({
      nombre: 'Operador',
      descripcion: 'Solo consulta',
      estado: false,
    });
  });

  it('RI07: rechaza renombrar a un nombre duplicado y conserva los datos', async () => {
    await service.create(ejemplo());
    const lector = await service.create({ nombre: 'Lector' });
    await expect(service.update(lector.id_rol, { nombre: 'Operador' }))
      .rejects.toBeInstanceOf(ConflictException);
    expect(await repo.findOneBy({ id_rol: lector.id_rol })).toMatchObject({ nombre: 'Lector' });
    expect(await repo.count()).toBe(2);
  });

  it('RI08: no crea un rol al actualizar un UUID inexistente', async () => {
    await expect(service.update(idInexistente, { estado: false }))
      .rejects.toBeInstanceOf(NotFoundException);
    expect(await repo.count()).toBe(0);
  });

  it('RI09: elimina fisicamente un rol sin asignaciones', async () => {
    const creado = await service.create(ejemplo());
    await service.remove(creado.id_rol);
    expect(await repo.findOneBy({ id_rol: creado.id_rol })).toBeNull();
    expect(await repo.count()).toBe(0);
  });

  it('RI10: responde no encontrado al eliminar un UUID inexistente', async () => {
    await expect(service.remove(idInexistente)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('RI11: impide borrar un rol referenciado y conserva su asignacion', async () => {
    const creado = await service.create(ejemplo());
    await dataSource.query(
      'INSERT INTO rol_integration_test.usuario_rol (id_usuario, id_rol) VALUES ($1, $2)',
      [idInexistente, creado.id_rol],
    );
    await expect(service.remove(creado.id_rol)).rejects.toBeInstanceOf(ConflictException);
    expect(await repo.findOneBy({ id_rol: creado.id_rol })).not.toBeNull();
    const asignaciones: { id_rol: string }[] = await dataSource.query(
      'SELECT id_rol FROM rol_integration_test.usuario_rol WHERE id_rol = $1',
      [creado.id_rol],
    );
    expect(asignaciones).toEqual([{ id_rol: creado.id_rol }]);
  });
});

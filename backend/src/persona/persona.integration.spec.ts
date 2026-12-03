import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { Persona } from './entities/persona.entity';
import { PersonaService } from './persona.service';

describe('PersonaService - Integracion', () => {
  let modulo: TestingModule;
  let service: PersonaService;
  let repo: Repository<Persona>;

  const ejemplo = (): CreatePersonaDto => ({
    nombres: 'Ana',
    apellidos: 'Perez',
    identificacion: '1712345678',
    correo: 'ana@example.com',
    telefono: '0991234567',
    estado: true,
  });

  beforeAll(async () => {
    const password = process.env.DB_TEST_PASSWORD;

    if (!password) {
      throw new Error('Falta DB_TEST_PASSWORD');
    }

    modulo = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: '127.0.0.1',
          port: 5435,
          username: 'biblioteca_test',
          password,
          database: 'biblioteca_test_db',
          entities: [Persona],
          synchronize: true,
          retryAttempts: 1,
        }),
        TypeOrmModule.forFeature([Persona]),
      ],
      providers: [PersonaService],
    }).compile();

    service = modulo.get<PersonaService>(PersonaService);
    repo = modulo.get<Repository<Persona>>(getRepositoryToken(Persona));
  }, 30000);

  beforeEach(async () => {
    await repo.clear();
  });

  afterAll(async () => {
    if (modulo) {
      await modulo.close();
    }
  });

  it('I01: guarda persona en PostgreSQL', async () => {
    const dto = ejemplo();
    const resultado = await service.create(dto);
    const guardado = await repo.findOneBy({
      id_persona: resultado.id_persona,
    });

    expect(resultado.id_persona).toBeDefined();
    expect(guardado).not.toBeNull();
    expect(guardado).toMatchObject({
      nombres: dto.nombres,
      apellidos: dto.apellidos,
      identificacion: dto.identificacion,
      correo: dto.correo,
      telefono: dto.telefono,
      estado: dto.estado,
    });
    expect(await repo.count()).toBe(1);
  });

  it('I02: convierte una identificacion duplicada en ConflictException', async () => {
    const dto = ejemplo();
    await service.create(dto);

    const duplicado = {
      ...dto,
      nombres: 'Maria',
      correo: 'maria@example.com',
    };

    await expect(service.create(duplicado)).rejects.toBeInstanceOf(
      ConflictException,
    );
    await expect(service.create(duplicado)).rejects.toThrow(
      'La identificación ya está registrada',
    );

    expect(await repo.count()).toBe(1);
  });
});

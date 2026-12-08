import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { QueryFailedError } from 'typeorm';
import { PersonaService } from './persona.service';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { UpdatePersonaDto } from './dto/update-persona.dto';
import { Persona } from './entities/persona.entity';

type PersonaRepositoryMock = {
  create: jest.Mock<(dto: CreatePersonaDto) => Persona>;
  save: jest.Mock<(persona: Persona) => Promise<Persona>>;
  find: jest.Mock<() => Promise<Persona[]>>;
  findOneBy: jest.Mock<
    (criteria: { id_persona: string }) => Promise<Persona | null>
  >;
  remove: jest.Mock<(persona: Persona) => Promise<Persona>>;
};

describe('PersonaService', () => {
  let service: PersonaService;
  let repo: PersonaRepositoryMock;

  const idPersona = '550e8400-e29b-41d4-a716-446655440000';
  const dto: CreatePersonaDto = {
    nombres: 'Ana',
    apellidos: 'Pérez',
    identificacion: '0102030405',
    correo: 'ana@example.com',
    telefono: null,
    estado: true,
  };

  const crearPersona = (): Persona => ({
    id_persona: idPersona,
    nombres: dto.nombres,
    apellidos: dto.apellidos,
    identificacion: dto.identificacion,
    correo: dto.correo,
    telefono: dto.telefono ?? null,
    estado: dto.estado ?? true,
  });

  const errorConsulta = (code: string): QueryFailedError & { code: string } => {
    const driverError = Object.assign(new Error(`Error de base de datos ${code}`), {
      code,
    });
    return Object.assign(
      new QueryFailedError('INSERT INTO persona', [], driverError),
      { code },
    );
  };

  beforeEach(async () => {
    repo = {
      create: jest.fn<(dto: CreatePersonaDto) => Persona>(),
      save: jest.fn<(persona: Persona) => Promise<Persona>>(),
      find: jest.fn<() => Promise<Persona[]>>(),
      findOneBy:
        jest.fn<
          (criteria: { id_persona: string }) => Promise<Persona | null>
        >(),
      remove: jest.fn<(persona: Persona) => Promise<Persona>>(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PersonaService,
        { provide: getRepositoryToken(Persona), useValue: repo },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  it('C01: crea y guarda una persona', async () => {
    // Arrange
    const persona = crearPersona();
    repo.create.mockReturnValue(persona);
    repo.save.mockResolvedValue(persona);

    // Act
    const resultado = await service.create(dto);

    // Assert
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(persona);
    expect(resultado).toBe(persona);
  });

  it('C02: rechaza una identificación duplicada al crear', async () => {
    // Arrange
    const persona = crearPersona();
    repo.create.mockReturnValue(persona);
    repo.save.mockRejectedValue(errorConsulta('23505'));

    // Act & Assert
    await expect(service.create(dto)).rejects.toThrow(ConflictException);
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(persona);
  });

  it('C03: propaga otro error de base de datos al crear', async () => {
    // Arrange
    const persona = crearPersona();
    const error = errorConsulta('23503');
    repo.create.mockReturnValue(persona);
    repo.save.mockRejectedValue(error);

    // Act & Assert
    await expect(service.create(dto)).rejects.toBe(error);
  });

  it('C04: devuelve todas las personas', async () => {
    // Arrange
    const personas = [crearPersona()];
    repo.find.mockResolvedValue(personas);

    // Act
    const resultado = await service.findAll();

    // Assert
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(resultado).toBe(personas);
  });

  it('C05: devuelve una persona existente por su UUID', async () => {
    // Arrange
    const persona = crearPersona();
    repo.findOneBy.mockResolvedValue(persona);

    // Act
    const resultado = await service.findOne(idPersona);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: idPersona });
    expect(resultado).toBe(persona);
  });

  it('C06: rechaza un ID que no existe', async () => {
    // Arrange
    repo.findOneBy.mockResolvedValue(null);

    // Act & Assert
    await expect(service.findOne(idPersona)).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: idPersona });
  });

  it('C07: actualiza y guarda una persona existente', async () => {
    // Arrange
    const persona = crearPersona();
    const updateDto: UpdatePersonaDto = { nombres: 'Ana María' };
    repo.findOneBy.mockResolvedValue(persona);
    repo.save.mockResolvedValue(persona);

    // Act
    const resultado = await service.update(idPersona, updateDto);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: idPersona });
    expect(repo.save).toHaveBeenCalledWith(persona);
    expect(persona.nombres).toBe('Ana María');
    expect(resultado).toBe(persona);
  });

  it('C08: convierte una identificación duplicada al actualizar', async () => {
    // Arrange
    const persona = crearPersona();
    const updateDto: UpdatePersonaDto = { identificacion: '9999999999' };
    repo.findOneBy.mockResolvedValue(persona);
    repo.save.mockRejectedValue(errorConsulta('23505'));

    // Act & Assert
    await expect(service.update(idPersona, updateDto)).rejects.toThrow(
      ConflictException,
    );
    expect(repo.save).toHaveBeenCalledWith(persona);
  });

  it('C09: propaga otro error al actualizar', async () => {
    // Arrange
    const persona = crearPersona();
    const error = new Error('Fallo de persistencia');
    const updateDto: UpdatePersonaDto = { nombres: 'Ana María' };
    repo.findOneBy.mockResolvedValue(persona);
    repo.save.mockRejectedValue(error);

    // Act & Assert
    await expect(service.update(idPersona, updateDto)).rejects.toBe(error);
    expect(repo.save).toHaveBeenCalledWith(persona);
  });

  it('C10: elimina una persona existente', async () => {
    // Arrange
    const persona = crearPersona();
    repo.findOneBy.mockResolvedValue(persona);
    repo.remove.mockResolvedValue(persona);

    // Act
    const resultado = await service.remove(idPersona);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: idPersona });
    expect(repo.remove).toHaveBeenCalledWith(persona);
    expect(resultado).toBeUndefined();
  });
});

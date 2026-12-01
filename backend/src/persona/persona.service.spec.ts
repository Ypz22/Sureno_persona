import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { PersonaService } from './persona.service';
import { Persona } from './entities/persona.entity';
import { CreatePersonaDto } from './dto/create-persona.dto';

describe('PersonaService', () => {
  let service: PersonaService;
  let repo: {
    create: jest.Mock<(dto: CreatePersonaDto) => Persona>;
    save: jest.Mock<(persona: Persona) => Promise<Persona>>;
    findOneBy: jest.Mock<
      (criteria: { id_persona: string }) => Promise<Persona | null>
    >;
  };

  const idPersona = '550e8400-e29b-41d4-a716-446655440000';
  const dto: CreatePersonaDto = {
    nombres: 'Ana',
    apellidos: 'Pérez',
    identificacion: '0102030405',
    correo: 'ana@example.com',
    telefono: null,
    estado: true,
  };
  const persona: Persona = {
    id_persona: idPersona,
    nombres: dto.nombres,
    apellidos: dto.apellidos,
    identificacion: dto.identificacion,
    correo: dto.correo,
    telefono: dto.telefono ?? null,
    estado: dto.estado ?? true,
  };

  beforeEach(async () => {
    repo = {
      create: jest.fn<(dto: CreatePersonaDto) => Persona>(),
      save: jest.fn<(persona: Persona) => Promise<Persona>>(),
      findOneBy:
        jest.fn<
          (criteria: { id_persona: string }) => Promise<Persona | null>
        >(),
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
    repo.create.mockReturnValue(persona);
    repo.save.mockResolvedValue(persona);

    // Act
    const resultado = await service.create(dto);

    // Assert
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(persona);
    expect(resultado).toBe(persona);
  });

  it('C06: rechaza un ID que no existe', async () => {
    // Arrange
    repo.findOneBy.mockResolvedValue(null);

    // Act & Assert
    await expect(service.findOne(idPersona)).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: idPersona });
  });
});

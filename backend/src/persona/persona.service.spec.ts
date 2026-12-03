import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { UpdatePersonaDto } from './dto/update-persona.dto';
import { Persona } from './entities/persona.entity';
import { PersonaService } from './persona.service';

describe('PersonaService', () => {
  let service: PersonaService;

  const persona: Persona = {
    id_persona: '550e8400-e29b-41d4-a716-446655440000',
    nombres: 'Ana',
    apellidos: 'Perez',
    identificacion: '1720856433',
    correo: 'ana.prueba@example.com',
    telefono: '0991234567',
    estado: true,
  };

  const createPersonaDto: CreatePersonaDto = {
    nombres: persona.nombres,
    apellidos: persona.apellidos,
    identificacion: persona.identificacion,
    correo: persona.correo,
    telefono: persona.telefono,
  };

  const repo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    remove: jest.fn(),
  };

  const duplicateIdentificationError = () => {
    const driverError = Object.assign(new Error('duplicate key'), { code: '23505' });
    return new QueryFailedError('INSERT INTO persona', [], driverError);
  };

  const otherQueryError = () => {
    const driverError = Object.assign(new Error('foreign key violation'), { code: '23503' });
    return new QueryFailedError('INSERT INTO persona', [], driverError);
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    Object.assign(persona, {
      nombres: 'Ana',
      apellidos: 'Perez',
      identificacion: '1720856433',
      correo: 'ana.prueba@example.com',
      telefono: '0991234567',
      estado: true,
    });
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
    const result = await service.create(createPersonaDto);

    // Assert
    expect(repo.create).toHaveBeenCalledWith(createPersonaDto);
    expect(repo.save).toHaveBeenCalledWith(persona);
    expect(result).toEqual({ ...persona, nombres: 'ASSERTION_TEMPORAL_INCORRECTA' });
  });

  it('C02: rechaza una identificación duplicada al crear', async () => {
    // Arrange
    repo.create.mockReturnValue(persona);
    repo.save.mockRejectedValue(duplicateIdentificationError());

    // Act
    const result = service.create(createPersonaDto);

    // Assert
    await expect(result).rejects.toBeInstanceOf(ConflictException);
  });

  it('C02a: vuelve a propagar errores inesperados al crear', async () => {
    const error = new Error('database unavailable');
    repo.create.mockReturnValue(persona);
    repo.save.mockRejectedValue(error);

    await expect(service.create(createPersonaDto)).rejects.toBe(error);
  });

  it('C02b: vuelve a propagar errores de consulta que no son duplicados al crear', async () => {
    const error = otherQueryError();
    repo.create.mockReturnValue(persona);
    repo.save.mockRejectedValue(error);

    await expect(service.create(createPersonaDto)).rejects.toBe(error);
  });

  it('C03: devuelve el listado de personas', async () => {
    // Arrange
    repo.find.mockResolvedValue([persona]);

    // Act
    const result = await service.findAll();

    // Assert
    expect(result).toEqual([persona]);
    expect(repo.find).toHaveBeenCalledTimes(1);
  });

  it('C04: devuelve una persona existente por UUID', async () => {
    // Arrange
    repo.findOneBy.mockResolvedValue(persona);

    // Act
    const result = await service.findOne(persona.id_persona);

    // Assert
    expect(result).toEqual(persona);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: persona.id_persona });
  });

  it('C05: actualiza los datos de una persona existente', async () => {
    // Arrange
    const updateDto: UpdatePersonaDto = { telefono: '0989898980' };
    repo.findOneBy.mockResolvedValue(persona);
    repo.save.mockImplementation(async (updated: Persona) => updated);

    // Act
    const result = await service.update(persona.id_persona, updateDto);

    // Assert
    expect(result.telefono).toBe('0989898980');
    expect(repo.save).toHaveBeenCalledWith(persona);
  });

  it('C06: rechaza un UUID inexistente', async () => {
    // Arrange
    repo.findOneBy.mockResolvedValue(null);

    // Act
    const result = service.findOne(persona.id_persona);

    // Assert
    await expect(result).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: persona.id_persona });
  });

  it('C07: rechaza la actualización de una persona inexistente', async () => {
    // Arrange
    repo.findOneBy.mockResolvedValue(null);

    // Act
    const result = service.update(persona.id_persona, { telefono: '0989898980' });

    // Assert
    await expect(result).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('C08: rechaza una identificación duplicada al actualizar', async () => {
    // Arrange
    repo.findOneBy.mockResolvedValue(persona);
    repo.save.mockRejectedValue(duplicateIdentificationError());

    // Act
    const result = service.update(persona.id_persona, { identificacion: '1720000000' });

    // Assert
    await expect(result).rejects.toBeInstanceOf(ConflictException);
  });

  it('C08a: vuelve a propagar errores inesperados al actualizar', async () => {
    const error = new Error('database unavailable');
    repo.findOneBy.mockResolvedValue(persona);
    repo.save.mockRejectedValue(error);

    await expect(service.update(persona.id_persona, { telefono: '0989898980' })).rejects.toBe(error);
  });

  it('C08b: vuelve a propagar errores de consulta que no son duplicados al actualizar', async () => {
    const error = otherQueryError();
    repo.findOneBy.mockResolvedValue(persona);
    repo.save.mockRejectedValue(error);

    await expect(service.update(persona.id_persona, { telefono: '0989898980' })).rejects.toBe(error);
  });

  it('C09: elimina físicamente una persona existente', async () => {
    // Arrange
    repo.findOneBy.mockResolvedValue(persona);
    repo.remove.mockResolvedValue(persona);

    // Act
    await service.remove(persona.id_persona);

    // Assert
    expect(repo.remove).toHaveBeenCalledWith(persona);
  });

  it('C10: rechaza la eliminación de una persona inexistente', async () => {
    // Arrange
    repo.findOneBy.mockResolvedValue(null);

    // Act
    const result = service.remove(persona.id_persona);

    // Assert
    await expect(result).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.remove).not.toHaveBeenCalled();
  });
});

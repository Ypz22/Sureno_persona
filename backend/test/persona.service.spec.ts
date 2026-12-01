import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Persona } from '../src/persona/entities/persona.entity';
import { PersonaService } from '../src/persona/persona.service';

describe('PersonaService', () => {
  let service: PersonaService;
  const repo = {
    create: jest.fn((data) => data), save: jest.fn(), find: jest.fn(),
    findOneBy: jest.fn(), remove: jest.fn(),
  };
  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [PersonaService, { provide: getRepositoryToken(Persona), useValue: repo }],
    }).compile();
    service = module.get(PersonaService);
  });
  it('creates a person', async () => {
    const input = { nombres: 'Ana' };
    repo.save.mockResolvedValue(input);
    await expect(service.create(input as never)).resolves.toEqual(input);
  });
  it('lists people', async () => {
    repo.find.mockResolvedValue([]);
    await expect(service.findAll()).resolves.toEqual([]);
  });
  it('returns 404 for missing person', async () => {
    repo.findOneBy.mockResolvedValue(null);
    await expect(service.findOne('uuid')).rejects.toBeInstanceOf(NotFoundException);
  });
});

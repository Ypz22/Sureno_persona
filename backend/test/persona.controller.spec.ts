import { Test, TestingModule } from '@nestjs/testing';
import { PersonaController } from '../src/persona/persona.controller';
import { PersonaService } from '../src/persona/persona.service';

describe('PersonaController', () => {
  let controller: PersonaController;
  const service = { create: jest.fn(), findAll: jest.fn(), findOne: jest.fn(), update: jest.fn(), remove: jest.fn() };
  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PersonaController], providers: [{ provide: PersonaService, useValue: service }],
    }).compile();
    controller = module.get(PersonaController);
  });
  it('delegates list to service', async () => {
    service.findAll.mockResolvedValue([]);
    await expect(controller.findAll()).resolves.toEqual([]);
    expect(service.findAll).toHaveBeenCalled();
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from '../src/app.controller';
import { AppService } from '../src/app.service';

describe('AppController', () => {
  let controller: AppController;
  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AppController], providers: [AppService],
    }).compile();
    controller = module.get<AppController>(AppController);
  });
  it('returns the application greeting', () => {
    expect(controller.getHello()).toBe('Sistema Bibliotecario');
  });
});

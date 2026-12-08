import { INestApplication, ValidationPipe } from '@nestjs/common';

jest.mock('@nestjs/core', () => ({
  ...jest.requireActual('@nestjs/core'),
  NestFactory: { create: jest.fn() },
}));

describe('Arranque del backend', () => {
  const originalPort = process.env.PORT;

  afterEach(() => {
    if (originalPort === undefined) delete process.env.PORT;
    else process.env.PORT = originalPort;
  });

  it.each([
    { port: undefined, expected: 3000 },
    { port: '4000', expected: '4000' },
  ])('escucha en $expected y aplica validacion global', async ({ port, expected }) => {
    if (port === undefined) delete process.env.PORT;
    else process.env.PORT = port;
    const app = { useGlobalPipes: jest.fn(), listen: jest.fn().mockResolvedValue(undefined) };

    await jest.isolateModulesAsync(async () => {
      const { NestFactory } = await import('@nestjs/core');
      jest.mocked(NestFactory.create).mockResolvedValue(app as unknown as INestApplication);
      await import('../src/main');
    });

    expect(app.listen).toHaveBeenCalledWith(expected);
    const pipe = app.useGlobalPipes.mock.calls[0][0] as ValidationPipe;
    const { CreateRolDto } = await import('../src/rol/dto/create-rol.dto');
    const metadata = { type: 'body' as const, metatype: CreateRolDto };
    await expect(pipe.transform({ nombre: 'Operador', desconocido: true }, metadata))
      .rejects.toThrow();
    expect(await pipe.transform({ nombre: 'Operador' }, metadata)).toBeInstanceOf(CreateRolDto);
  });
});

import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AuthGuard } from '@nestjs/passport';
import * as request from 'supertest';
import { RolesGuard } from '../src/auth/roles.guard';
import { PersonaController } from '../src/persona/persona.controller';
import { PersonaService } from '../src/persona/persona.service';
import { RolController } from '../src/rol/rol.controller';
import { RolService } from '../src/rol/rol.service';
import { UsuarioRolController } from '../src/usuario-rol/usuario-rol.controller';
import { UsuarioRolService } from '../src/usuario-rol/usuario-rol.service';

const id = '550e8400-e29b-41d4-a716-446655440000';
const resources = [
  {
    path: 'persona', token: PersonaService,
    dto: { nombres: 'Ana', apellidos: 'Perez', identificacion: '1712345678', correo: 'ana@example.com' },
    idField: 'id_persona',
  },
  { path: 'rol', token: RolService, dto: { nombre: 'Operador' }, idField: 'id_rol' },
  {
    path: 'usuario-rol', token: UsuarioRolService,
    dto: { id_usuario: id, id_rol: id }, idField: 'id_usuario_rol',
  },
];

describe.each(resources)('API /$path', ({ path, dto, idField }) => {
  let app: INestApplication;
  const service = {
    create: jest.fn(), findAll: jest.fn(), findOne: jest.fn(),
    update: jest.fn(), remove: jest.fn(),
  };
  const saved = { ...dto, [idField]: id, estado: true };

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      controllers: [PersonaController, RolController, UsuarioRolController],
      providers: resources.map((resource) => ({
        provide: resource.token, useValue: service,
      })),
    })
      .overrideGuard(AuthGuard('jwt')).useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard).useValue({ canActivate: () => true })
      .compile();
    app = modulo.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  beforeEach(() => jest.resetAllMocks());
  afterAll(async () => { await app.close(); });

  it('POST entrega el DTO al servicio y devuelve el recurso creado', async () => {
    service.create.mockResolvedValue(saved);
    await request(app.getHttpServer()).post(`/${path}`).send(dto).expect(201, saved);
    expect(service.create).toHaveBeenCalledWith(expect.objectContaining(dto));
  });

  it('GET devuelve la lista del servicio', async () => {
    service.findAll.mockResolvedValue([saved]);
    await request(app.getHttpServer()).get(`/${path}`).expect(200, [saved]);
  });

  it('GET por UUID consulta el recurso solicitado', async () => {
    service.findOne.mockResolvedValue(saved);
    await request(app.getHttpServer()).get(`/${path}/${id}`).expect(200, saved);
    expect(service.findOne).toHaveBeenCalledWith(id);
  });

  it('PATCH entrega UUID y cambios al servicio', async () => {
    service.update.mockResolvedValue({ ...saved, estado: false });
    await request(app.getHttpServer()).patch(`/${path}/${id}`)
      .send({ estado: false }).expect(200, { ...saved, estado: false });
    expect(service.update).toHaveBeenCalledWith(id, expect.objectContaining({ estado: false }));
  });

  it('DELETE elimina el UUID solicitado', async () => {
    service.remove.mockResolvedValue(undefined);
    await request(app.getHttpServer()).delete(`/${path}/${id}`).expect(200);
    expect(service.remove).toHaveBeenCalledWith(id);
  });

  it('rechaza UUID invalidos antes de consultar el servicio', async () => {
    await request(app.getHttpServer()).get(`/${path}/invalido`).expect(400);
    expect(service.findOne).not.toHaveBeenCalled();
  });

  it('rechaza campos adicionales y cuerpos incompletos antes de crear', async () => {
    await request(app.getHttpServer()).post(`/${path}`).send({ ...dto, inesperado: true }).expect(400);
    await request(app.getHttpServer()).post(`/${path}`).send({}).expect(400);
    expect(service.create).not.toHaveBeenCalled();
  });
});

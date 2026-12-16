import { getMetadataArgsStorage } from 'typeorm';
import { Usuario } from './usuario.entity';
import { UsuarioRol } from './usuario-rol.entity';
import { VerificacionUsuario } from './verificacion-usuario.entity';

describe('Entidades de autenticación', () => {
  it.each([
    [Usuario, 'fecha_creacion'],
    [UsuarioRol, 'fecha_asignacion'],
    [VerificacionUsuario, 'fecha_creacion'],
  ])('define la fecha predeterminada de %s en PostgreSQL', (entity, property) => {
    const column = getMetadataArgsStorage().columns.find(
      ({ target, propertyName }) => target === entity && propertyName === property,
    );
    expect(column?.options.default).toBeInstanceOf(Function);
    expect((column?.options.default as () => string)()).toBe('CURRENT_TIMESTAMP');
  });
});

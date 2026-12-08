import { DataSource } from 'typeorm';
import { UsuarioRol } from '../src/usuario-rol/entities/usuario-rol.entity';

class MetadataDataSource extends DataSource {
  prepareMetadata() { return this.buildMetadatas(); }
}

it('configura fecha_asignacion con una fecha generada por PostgreSQL', async () => {
  const dataSource = new MetadataDataSource({ type: 'postgres', entities: [UsuarioRol] });
  await dataSource.prepareMetadata();
  const column = dataSource.getMetadata(UsuarioRol).findColumnWithPropertyName('fecha_asignacion');
  expect(column).toBeDefined();
  expect(dataSource.driver.normalizeDefault(column!)).toBe('now()');
});

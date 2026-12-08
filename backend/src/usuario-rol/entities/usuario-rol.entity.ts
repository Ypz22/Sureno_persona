import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('usuario_rol')
export class UsuarioRol {
  @PrimaryGeneratedColumn('uuid')
  id_usuario_rol!: string;

  @Column({ type: 'uuid' })
  id_usuario!: string;

  @Column({ type: 'uuid' })
  id_rol!: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_asignacion!: Date;

  @Column({ type: 'boolean', default: true })
  estado!: boolean;
}

import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreateUsuarioRolDto } from './dto/create-usuario-rol.dto';
import { UpdateUsuarioRolDto } from './dto/update-usuario-rol.dto';
import { UsuarioRol } from './entities/usuario-rol.entity';

type PostgresError = QueryFailedError & { code?: string };

@Injectable()
export class UsuarioRolService {
  constructor(@InjectRepository(UsuarioRol) private readonly usuarioRolRepository: Repository<UsuarioRol>) {}

  create(dto: CreateUsuarioRolDto): Promise<UsuarioRol> {
    return this.usuarioRolRepository.save(this.usuarioRolRepository.create(dto)).catch((error: unknown) => {
      this.handleConstraintError(error);
      throw error;
    });
  }

  findAll(): Promise<UsuarioRol[]> { return this.usuarioRolRepository.find(); }

  async findOne(id: string): Promise<UsuarioRol> {
    const assignment = await this.usuarioRolRepository.findOneBy({ id_usuario_rol: id });
    if (!assignment) throw new NotFoundException(`Asignación ${id} no encontrada`);
    return assignment;
  }

  async update(id: string, dto: UpdateUsuarioRolDto): Promise<UsuarioRol> {
    const assignment = await this.findOne(id);
    Object.assign(assignment, dto);
    try { return await this.usuarioRolRepository.save(assignment); }
    catch (error) {
      this.handleConstraintError(error);
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    const assignment = await this.findOne(id);
    await this.usuarioRolRepository.remove(assignment);
  }

  private handleConstraintError(error: unknown): void {
    if (!(error instanceof QueryFailedError)) return;
    const code = (error as PostgresError).code;
    if (code === '23505') throw new ConflictException('Esta pareja usuario-rol ya está asignada');
    if (code === '23503') throw new BadRequestException('El usuario o el rol indicado no existe');
  }
}

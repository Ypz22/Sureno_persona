import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';
import { Rol } from './entities/rol.entity';

type PostgresError = QueryFailedError & { code?: string };

@Injectable()
export class RolService {
  constructor(@InjectRepository(Rol) private readonly rolRepository: Repository<Rol>) {}

  create(dto: CreateRolDto): Promise<Rol> {
    return this.rolRepository.save(this.rolRepository.create(dto)).catch((error: unknown) => {
      if (error instanceof QueryFailedError && (error as PostgresError).code === '23505') {
        throw new ConflictException('Ya existe un rol con ese nombre');
      }
      throw error;
    });
  }

  findAll(): Promise<Rol[]> { return this.rolRepository.find(); }

  async findOne(id: string): Promise<Rol> {
    const rol = await this.rolRepository.findOneBy({ id_rol: id });
    if (!rol) throw new NotFoundException(`Rol ${id} no encontrado`);
    return rol;
  }

  async update(id: string, dto: UpdateRolDto): Promise<Rol> {
    const rol = await this.findOne(id);
    Object.assign(rol, dto);
    try { return await this.rolRepository.save(rol); }
    catch (error) {
      if (error instanceof QueryFailedError && (error as PostgresError).code === '23505') {
        throw new ConflictException('Ya existe un rol con ese nombre');
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    const rol = await this.findOne(id);
    try { await this.rolRepository.remove(rol); }
    catch (error) {
      if (error instanceof QueryFailedError && (error as PostgresError).code === '23503') {
        throw new ConflictException('No se puede eliminar un rol que tiene asignaciones');
      }
      throw error;
    }
  }
}

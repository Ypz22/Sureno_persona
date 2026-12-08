import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';
import { Rol } from './entities/rol.entity';

@Injectable()
export class RolesService {
  constructor(@InjectRepository(Rol) private readonly rolRepository: Repository<Rol>) {}

  create(dto: CreateRolDto): Promise<Rol> {
    return this.rolRepository.save(this.rolRepository.create(dto)).catch((error: unknown) => {
      if (this.isUniqueViolation(error)) throw new ConflictException('El nombre del rol ya está registrado');
      throw error;
    });
  }

  findAll(): Promise<Rol[]> {
    return this.rolRepository.find();
  }

  async findOne(id: string): Promise<Rol> {
    const rol = await this.rolRepository.findOneBy({ id_rol: id });
    if (!rol) throw new NotFoundException(`Rol ${id} no encontrado`);
    return rol;
  }

  async update(id: string, dto: UpdateRolDto): Promise<Rol> {
    const rol = await this.findOne(id);
    Object.assign(rol, dto);
    try {
      return await this.rolRepository.save(rol);
    } catch (error) {
      if (this.isUniqueViolation(error)) throw new ConflictException('El nombre del rol ya está registrado');
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    const rol = await this.findOne(id);
    try {
      await this.rolRepository.remove(rol);
    } catch (error) {
      if (this.isForeignKeyViolation(error)) {
        throw new ConflictException('No se puede eliminar el rol porque está asignado a un usuario');
      }
      throw error;
    }
  }

  private isUniqueViolation(error: unknown): boolean {
    return error instanceof QueryFailedError && (error as QueryFailedError & { code?: string }).code === '23505';
  }

  private isForeignKeyViolation(error: unknown): boolean {
    return error instanceof QueryFailedError && (error as QueryFailedError & { code?: string }).code === '23503';
  }
}

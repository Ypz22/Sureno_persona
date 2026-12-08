import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { UpdatePersonaDto } from './dto/update-persona.dto';
import { Persona } from './entities/persona.entity';

@Injectable()
export class PersonaService {
  constructor(@InjectRepository(Persona) private readonly personaRepository: Repository<Persona>) {}

  create(dto: CreatePersonaDto): Promise<Persona> {
    return this.personaRepository.save(this.personaRepository.create(dto)).catch((error: unknown) => {
      if (error instanceof QueryFailedError && (error as QueryFailedError & { code?: string }).code === '23505') {
        throw new ConflictException('La identificación ya está registrada');
      }
      throw error;
    });
  }

  findAll(): Promise<Persona[]> { return this.personaRepository.find(); }

  async findOne(id: string): Promise<Persona> {
    const persona = await this.personaRepository.findOneBy({ id_persona: id });
    if (!persona) throw new NotFoundException(`Persona ${id} no encontrada`);
    return persona;
  }

  async update(id: string, dto: UpdatePersonaDto): Promise<Persona> {
    const persona = await this.findOne(id);
    Object.assign(persona, dto);
    try { return await this.personaRepository.save(persona); }
    catch (error) {
      if (error instanceof QueryFailedError && (error as QueryFailedError & { code?: string }).code === '23505') {
        throw new ConflictException('La identificación ya está registrada');
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    const persona = await this.findOne(id);
    await this.personaRepository.remove(persona);
  }
}

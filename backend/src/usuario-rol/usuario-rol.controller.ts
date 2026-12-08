import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { CreateUsuarioRolDto } from './dto/create-usuario-rol.dto';
import { UpdateUsuarioRolDto } from './dto/update-usuario-rol.dto';
import { UsuarioRolService } from './usuario-rol.service';

@Controller('usuario-rol')
export class UsuarioRolController {
  constructor(private readonly usuarioRolService: UsuarioRolService) {}
  @Post() create(@Body() dto: CreateUsuarioRolDto) { return this.usuarioRolService.create(dto); }
  @Get() findAll() { return this.usuarioRolService.findAll(); }
  @Get(':id') findOne(@Param('id', new ParseUUIDPipe()) id: string) { return this.usuarioRolService.findOne(id); }
  @Patch(':id') update(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: UpdateUsuarioRolDto) { return this.usuarioRolService.update(id, dto); }
  @Delete(':id') remove(@Param('id', new ParseUUIDPipe()) id: string) { return this.usuarioRolService.remove(id); }
}

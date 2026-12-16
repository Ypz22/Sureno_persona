import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';
import { RolService } from './rol.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@Controller('rol')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('ADMINISTRADOR')
export class RolController {
  constructor(private readonly rolService: RolService) {}
  @Post() create(@Body() dto: CreateRolDto) { return this.rolService.create(dto); }
  @Get() findAll() { return this.rolService.findAll(); }
  @Get(':id') findOne(@Param('id', new ParseUUIDPipe()) id: string) { return this.rolService.findOne(id); }
  @Patch(':id') update(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: UpdateRolDto) { return this.rolService.update(id, dto); }
  @Delete(':id') remove(@Param('id', new ParseUUIDPipe()) id: string) { return this.rolService.remove(id); }
}

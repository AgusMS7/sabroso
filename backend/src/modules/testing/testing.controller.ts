import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/decorator/roles.guard';
import { Roles } from '../auth/decorator/roles.decorator';
import { SeedingService } from '../../common/services/seeding.service';

@ApiTags('Testing')
@Controller()
export class TestingController {
  constructor(private readonly seedingService: SeedingService) {}

  @Get('public')
  @ApiOperation({ summary: 'Endpoint público para testing de conectividad' })
  @ApiResponse({ status: 200, description: 'Conexión exitosa' })
  async getPublic(): Promise<{ message: string }> {
    return { message: 'Public endpoint working - Backend is connected' };
  }

  @Get('admin-only')
  @ApiOperation({
    summary: 'Endpoint protegido para testing de autenticación admin',
  })
  @ApiResponse({ status: 200, description: 'Acceso autorizado para admin' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async getAdminOnly(): Promise<{ message: string }> {
    return { message: 'Admin authentication working correctly' };
  }

  @Post('seed-data')
  @ApiOperation({ summary: 'Crear datos de prueba en la base de datos' })
  @ApiResponse({
    status: 200,
    description: 'Datos de prueba creados exitosamente',
  })
  async seedData(): Promise<{ message: string }> {
    await this.seedingService.seedDefaultData();
    return { message: 'Test data seeded successfully' };
  }
}

import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/decorator/roles.guard';
import { Roles } from '../auth/decorator/roles.decorator';

@ApiTags('Testing')
@Controller()
export class TestingController {

  @Get('public')
  @ApiOperation({ summary: 'Endpoint público para testing de conectividad' })
  @ApiResponse({ status: 200, description: 'Conexión exitosa' })
  async getPublic(): Promise<{ message: string }> {
    return { message: 'Public endpoint working - Backend is connected' };
  }

  @Get('admin-only')
  @ApiOperation({ summary: 'Endpoint protegido para testing de autenticación admin' })
  @ApiResponse({ status: 200, description: 'Acceso autorizado para admin' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async getAdminOnly(): Promise<{ message: string }> {
    return { message: 'Admin authentication working correctly' };
  }
}

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { BaseService } from './base.service';
import { Base } from './base.entity';
import { PaginationDto } from '../dtos/pagination-common.dto';
import {
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { DeepPartial } from 'typeorm';

export abstract class BaseController<
  T extends Base,
  CreateDto extends DeepPartial<T>,
  UpdateDto extends DeepPartial<T>,
> {
  constructor(
    protected readonly baseService: BaseService<T, CreateDto, UpdateDto>,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new resource' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Resource created successfully',
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Bad request' })
  async create(@Body() createDto: CreateDto): Promise<T> {
    return await this.baseService.create(createDto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get all resources with pagination' })
  @ApiQuery({
    name: 'page',
    type: Number,
    required: false,
    description: 'Page number (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    type: Number,
    required: false,
    description: 'Limit per page (default: 10)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resources retrieved successfully',
  })
  async findAll(@Query() paginationDto: PaginationDto) {
    return await this.baseService.findAll(paginationDto);
  }

  @Get('with-deleted')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get all resources including deleted ones with pagination',
  })
  @ApiQuery({
    name: 'page',
    type: Number,
    required: false,
    description: 'Page number (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    type: Number,
    required: false,
    description: 'Limit per page (default: 10)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resources retrieved successfully',
  })
  async findAllWithDeleted(@Query() paginationDto: PaginationDto) {
    return await this.baseService.findAllIncludeDeletes(paginationDto);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get resource by ID' })
  @ApiParam({ name: 'id', description: 'Resource ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  async findOne(@Param('id') id: string): Promise<T> {
    return await this.baseService.findOne(id);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update resource by ID' })
  @ApiParam({ name: 'id', description: 'Resource ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Bad request' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateDto,
  ): Promise<T> {
    return await this.baseService.update(id, updateDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft delete resource by ID' })
  @ApiParam({ name: 'id', description: 'Resource ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource soft deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  async softRemove(@Param('id') id: string): Promise<{ message: string }> {
    const result = await this.baseService.softRemove(id);
    return { message: result };
  }

  @Delete('permanent/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Permanently delete resource by ID' })
  @ApiParam({ name: 'id', description: 'Resource ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource permanently deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  async remove(@Param('id') id: string): Promise<{ message: string }> {
    const result = await this.baseService.remove(id);
    return { message: result };
  }

  @Put('restore/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore a soft-deleted resource by ID' })
  @ApiParam({ name: 'id', description: 'Resource ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource restored successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  async restore(@Param('id') id: string): Promise<T> {
    return await this.baseService.restore(id);
  }
}

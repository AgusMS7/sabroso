import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Empresa } from '../../domain/entities/empresa.entity';
import { LoggerService } from './logger.service';

@Injectable()
export class SeedingService implements OnModuleInit {
  constructor(
    @InjectRepository(Empresa)
    private readonly empresaRepository: Repository<Empresa>,
    private readonly logger: LoggerService,
  ) {}

  async onModuleInit() {
    await this.seedDefaultData();
  }

  async seedDefaultData() {
    try {
      // Check if default enterprise already exists
      const existingEmpresa = await this.empresaRepository.findOne({
        where: {},
        order: { createdAt: 'ASC' },
      });

      if (!existingEmpresa) {
        this.logger.log(
          'Creating default enterprise data...',
          'SeedingService',
        );

        const defaultEmpresa = this.empresaRepository.create({
          nombre: 'Sabroso Restaurant',
          razonSocial: 'Sabroso S.A.',
          cuil: '30-12345678-9',
          email: 'info@sabroso.com',
          telefono: '+54 351 123-4567',
          sitioWeb: 'https://sabroso.com',
          descripcion: 'Restaurante de comida gourmet con los mejores sabores',
        });

        await this.empresaRepository.save(defaultEmpresa);
        this.logger.log(
          'Default enterprise created successfully',
          'SeedingService',
        );
      } else {
        this.logger.log('Default enterprise already exists', 'SeedingService');
      }
    } catch (error) {
      this.logger.error(
        'Error creating default enterprise data',
        (error as Error).stack || '',
        'SeedingService',
      );
    }
  }
}

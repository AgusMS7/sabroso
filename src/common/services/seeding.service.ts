import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Empresa } from '../../domain/entities/empresa.entity';
import { Sucursal } from '../../domain/entities/sucursal.entity';
import { DomicilioSucursal } from '../../domain/entities/domicilio-sucursal.entity';
import { LoggerService } from './logger.service';

@Injectable()
export class SeedingService implements OnModuleInit {
  constructor(
    @InjectRepository(Empresa)
    private readonly empresaRepository: Repository<Empresa>,
    @InjectRepository(Sucursal)
    private readonly sucursalRepository: Repository<Sucursal>,
    @InjectRepository(DomicilioSucursal)
    private readonly domicilioSucursalRepository: Repository<DomicilioSucursal>,
    private readonly logger: LoggerService,
  ) {}

  async onModuleInit() {
    await this.seedDefaultData();
  }

  async seedDefaultData() {
    try {
      // Check if default enterprise already exists
      let defaultEmpresa = await this.empresaRepository.findOne({
        where: {},
        order: { createdAt: 'ASC' },
      });

      if (!defaultEmpresa) {
        this.logger.log(
          'Creating default enterprise data...',
          'SeedingService',
        );

        defaultEmpresa = this.empresaRepository.create({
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

      // Check if default sucursal already exists
      const existingSucursal = await this.sucursalRepository.findOne({
        where: {},
        order: { createdAt: 'ASC' },
      });

      if (!existingSucursal) {
        this.logger.log(
          'Creating default sucursal data...',
          'SeedingService',
        );

        // Create domicilio first
        const defaultDomicilio = this.domicilioSucursalRepository.create({
          calle: 'Magallanes',
          numero: '2590',
          localidad: 'Guaymallén',
          codigoPostal: '5519',
          numeroDpto: 1,
          pisoDpto: 1,
        });

        const savedDomicilio = await this.domicilioSucursalRepository.save(defaultDomicilio);

        // Create sucursal
        const defaultSucursal = this.sucursalRepository.create({
          nombre: 'Sucursal Centro',
          horarioApertura: '08:00:00',
          horarioCierre: '23:00:00',
          activa: true,
          idEmpresa: defaultEmpresa.id,
        });

        const savedSucursal = await this.sucursalRepository.save(defaultSucursal);

        // Update domicilio with sucursal reference
        savedDomicilio.idSucursal = savedSucursal.id;
        await this.domicilioSucursalRepository.save(savedDomicilio);

        this.logger.log(
          'Default sucursal created successfully',
          'SeedingService',
        );
      } else {
        this.logger.log('Default sucursal already exists', 'SeedingService');
      }
    } catch (error) {
      this.logger.error(
        'Error creating default data',
        (error as Error).stack || '',
        'SeedingService',
      );
    }
  }
}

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
      const empresas = await this.empresaRepository.find({
        order: { createdAt: 'ASC' },
        take: 1,
      });
      let defaultEmpresa = empresas.length > 0 ? empresas[0] : null;

      if (!defaultEmpresa) {
        this.logger.log(
          'Creating default enterprise data...',
          'SeedingService',
        );

        defaultEmpresa = this.empresaRepository.create({
          nombre: 'Sabroso UTN',
          razonSocial: 'Sabroso S.A.',
          cuil: '30123456789',
          email: 'info@sabroso.com',
          telefono: '+54 351 123-4567',
          sitioWeb: 'https://sabroso.com',
          descripcion: 'Empresa de prueba UTN',
          logoUrl: 'https://media.istockphoto.com/id/962353378/es/vector/icono-de-la-línea-de-comida-rápida.jpg?s=612x612&w=0&k=20&c=Cwpt-q18AddBFbP0QXPrECC9VlUYK1CDtnXnr6k7a5A=',
        });

        await this.empresaRepository.save(defaultEmpresa);
        this.logger.log(
          'Default enterprise created successfully',
          'SeedingService',
        );
      } else {
        this.logger.log('Default enterprise already exists', 'SeedingService');
      }

      // Check if default sucursal exists
      const existingSucursales = await this.sucursalRepository.count();

      if (existingSucursales === 0) {
        this.logger.log(
          'Creating default sucursal...',
          'SeedingService',
        );

        // Create sucursal FIRST
        const sucursal = this.sucursalRepository.create({
          nombre: 'Sucursal Principal',
          horarioApertura: '08:00:00',
          horarioCierre: '23:00:00',
          activa: true,
          idEmpresa: defaultEmpresa.id,
        });

        const savedSucursal = await this.sucursalRepository.save(sucursal);

        // THEN create domicilio with sucursal ID
        const domicilio = this.domicilioSucursalRepository.create({
          calle: 'Magallanes',
          numero: '2590',
          localidad: 'Guaymallén',
          codigoPostal: '5519',
          numeroDpto: 1,
          pisoDpto: 1,
          idSucursal: savedSucursal.id, // Assign sucursal ID immediately
        });

        await this.domicilioSucursalRepository.save(domicilio);

        this.logger.log(
          'Default sucursal and domicilio created successfully',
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
      throw error;
    }
  }
}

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

      // Check how many sucursales exist
      const existingSucursales = await this.sucursalRepository.count();

      if (existingSucursales < 2) {
        this.logger.log(
          `Creating sucursales (existing: ${existingSucursales})...`,
          'SeedingService',
        );

        // Create first sucursal if it doesn't exist
        if (existingSucursales === 0) {
          // Create domicilio for first sucursal
          const domicilio1 = this.domicilioSucursalRepository.create({
            calle: 'Magallanes',
            numero: '2590',
            localidad: 'Guaymallén',
            codigoPostal: '5519',
            numeroDpto: 1,
            pisoDpto: 1,
          });

          const savedDomicilio1 = await this.domicilioSucursalRepository.save(domicilio1);

          // Create first sucursal
          const sucursal1 = this.sucursalRepository.create({
            nombre: 'Sucursal Principal',
            horarioApertura: '08:00:00',
            horarioCierre: '23:00:00',
            activa: true,
            idEmpresa: defaultEmpresa.id,
          });

          const savedSucursal1 = await this.sucursalRepository.save(sucursal1);

          // Update domicilio with sucursal reference
          savedDomicilio1.idSucursal = savedSucursal1.id;
          await this.domicilioSucursalRepository.save(savedDomicilio1);

          this.logger.log(
            'First sucursal created successfully',
            'SeedingService',
          );
        }

        // Create second sucursal
        const domicilio2 = this.domicilioSucursalRepository.create({
          calle: 'Calleprueba',
          numero: '12',
          localidad: 'Mendoza',
          codigoPostal: '5500',
          numeroDpto: 3,
          pisoDpto: 2,
        });

        const savedDomicilio2 = await this.domicilioSucursalRepository.save(domicilio2);

        const sucursal2 = this.sucursalRepository.create({
          nombre: 'Sucursal Segunda',
          horarioApertura: '08:01:00',
          horarioCierre: '21:00:00',
          activa: true,
          idEmpresa: defaultEmpresa.id,
        });

        const savedSucursal2 = await this.sucursalRepository.save(sucursal2);

        // Update domicilio with sucursal reference
        savedDomicilio2.idSucursal = savedSucursal2.id;
        await this.domicilioSucursalRepository.save(savedDomicilio2);

        this.logger.log(
          'Second sucursal created successfully',
          'SeedingService',
        );
      } else {
        this.logger.log(`Found ${existingSucursales} sucursales, no need to create more`, 'SeedingService');
      }

      // Log final count
      const finalCount = await this.sucursalRepository.count();
      this.logger.log(`Total sucursales in database: ${finalCount}`, 'SeedingService');

    } catch (error) {
      this.logger.error(
        'Error creating default data',
        (error as Error).stack || '',
        'SeedingService',
      );
      throw error; // Re-throw para que el endpoint devuelva error si falla
    }
  }
}

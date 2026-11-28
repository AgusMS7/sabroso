import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MenuController } from './menu.controller';
import { MenuService } from './menu.service';
import { Menu } from '../../domain/entities/menu.entity';
import { MenuItem } from '../../domain/entities/menu-item.entity';
import { SucursalGuard } from 'src/common/guards/sucursal.guard';
import { Sucursal } from 'src/domain/entities/sucursal.entity';
import { SucursalModule } from '../sucursal/sucursal.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Menu, MenuItem, Sucursal]),
    forwardRef(() => SucursalModule),
  ],
  controllers: [MenuController],
  providers: [MenuService, SucursalGuard],
  exports: [MenuService],
})
export class MenuModule {}

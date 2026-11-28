import { Module, forwardRef } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ArticuloInsumo } from "src/domain/entities/articulo-insumo.entity";
import { Sucursal } from "src/domain/entities/sucursal.entity";
import { DomicilioSucursal } from "src/domain/entities/domicilio-sucursal.entity";
import { ArticuloInsumoController } from "./articulo-insumo.controller";
import { ArticuloInsumoService } from "./articulo-insumo.service";
import { UnidadMedida } from "src/domain/entities/unidad-medida.entity";
import { RubroArticulo } from "src/domain/entities/rubro-articulo.entity";
import { ArticuloManufacturado } from "src/domain/entities/articulo-manufacturado.entity";
import { DetalleArticuloManufacturado } from "src/domain/entities/detalle-articulo-manufacturado.entity";
import { Promocion } from "src/domain/entities/promocion.entity";
import { PromocionDetalle } from "src/domain/entities/promocion-detalle.entity";
import { CargaStockInsumo } from "src/domain/entities/carga-stock-insumo.entity";
import { RubroArticuloModule } from "../rubro-articulo/rubro-articulo.module";
import { UnidadMedidaModule } from "../unidad-medida/unidad-medida.module";
import { CargaStockInsumoService } from "../carga-stock-insumo/carga-stock-insumo.service";
import { ImagenService } from "src/common/services/imagen.service";
import { SucursalGuard } from "src/common/guards/sucursal.guard";
import { SucursalService } from "../sucursal/sucursal.service";

@Module({
    imports: [
        TypeOrmModule.forFeature([
            ArticuloInsumo,
            UnidadMedida,
            RubroArticulo,
            ArticuloManufacturado,
            DetalleArticuloManufacturado,
            Promocion,
            PromocionDetalle,
            CargaStockInsumo,
            Sucursal,
            DomicilioSucursal
        ]),
        forwardRef(() => RubroArticuloModule),
        forwardRef(() => UnidadMedidaModule)
    ],
    controllers: [ArticuloInsumoController],
    providers: [ArticuloInsumoService, CargaStockInsumoService, ImagenService, SucursalGuard, SucursalService],
    exports: [ArticuloInsumoService]
})
export class ArticuloInsumoModule {}

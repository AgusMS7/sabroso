import { Module, forwardRef } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ArticuloInsumo } from "src/domain/entities/articulo-insumo.entity";
import { ArticuloInsumoController } from "./articulo-insumo.controller";
import { ArticuloInsumoService } from "./articulo-insumo.service";
import { UnidadMedida } from "src/domain/entities/unidad-medida.entity";
import { RubroArticulo } from "src/domain/entities/rubro-articulo.entity";
import { ArticuloManufacturado } from "src/domain/entities/articulo-manufacturado.entity";
import { DetalleArticuloManufacturado } from "src/domain/entities/detalle-articulo-manufacturado.entity";
import { CargaStockInsumo } from "src/domain/entities/carga-stock-insumo.entity";
import { RubroArticuloModule } from "../rubro-articulo/rubro-articulo.module";
import { UnidadMedidaModule } from "../unidad-medida/unidad-medida.module";
import { CargaStockInsumoService } from "../carga-stock-insumo/carga-stock-insumo.service";
import { ImagenService } from "src/common/services/imagen.service";

@Module({
    imports: [
        TypeOrmModule.forFeature([
            ArticuloInsumo,
            UnidadMedida,
            RubroArticulo,
            ArticuloManufacturado,
            DetalleArticuloManufacturado,
            CargaStockInsumo
        ]),
        forwardRef(() => RubroArticuloModule),
        forwardRef(() => UnidadMedidaModule)
    ],
    controllers: [ArticuloInsumoController],
    providers: [ArticuloInsumoService, CargaStockInsumoService, ImagenService],
    exports: [ArticuloInsumoService]
})
export class ArticuloInsumoModule {}
import { Module, forwardRef } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ArticuloManufacturado } from "src/domain/entities";
import { ArticuloManufacturadoService } from "./articulo-manufacturado.service";
import { ArticuloManufacturadoController } from "./articulo-manufacturado.controller";
import { DetalleArticuloManufacturado } from "src/domain/entities/detalle-articulo-manufacturado.entity";
import { ArticuloInsumo } from "src/domain/entities/articulo-insumo.entity";
import { RubroArticulo } from "src/domain/entities/rubro-articulo.entity";
import { DetallePedido } from "src/domain/entities/detalle-pedido.entity";
import { Pedido } from "src/domain/entities/pedido.entity";
import { Promocion } from "src/domain/entities/promocion.entity";
import { PromocionDetalle } from "src/domain/entities/promocion-detalle.entity";
import { ArticuloInsumoModule } from "../articulo-insumo/articulo-insumo.module";
import { RubroArticuloModule } from "../rubro-articulo/rubro-articulo.module";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/decorator/roles.guard";
import { ImagenService } from "src/common/services/imagen.service";
import { Categoria } from "src/domain/entities/categoria.entity";
import { DetalleArticuloManufacturadoModule } from "../detalle-articulo-manufacturado/detalle-articulo-manufacturado.module";
import { SucursalGuard } from "src/common/guards/sucursal.guard";
import { Sucursal } from "src/domain/entities/sucursal.entity";
import { SucursalModule } from "../sucursal/sucursal.module";

@Module({
    imports: [
        TypeOrmModule.forFeature([
            ArticuloManufacturado,
            DetalleArticuloManufacturado,
            ArticuloInsumo,
            RubroArticulo,
            DetallePedido,
            Pedido,
            Categoria,
            Sucursal,
            Promocion,
            PromocionDetalle
        ]),
        forwardRef(() => ArticuloInsumoModule),
        forwardRef(() => RubroArticuloModule),
        forwardRef(() => DetalleArticuloManufacturadoModule),
        forwardRef(() => SucursalModule)
    ],
    controllers: [ArticuloManufacturadoController],
    providers: [
        ArticuloManufacturadoService,
        JwtAuthGuard,
        RolesGuard,
        SucursalGuard,
        ImagenService
    ],
    exports: [ArticuloManufacturadoService]
})
export class ArticuloManufacturadoModule {}

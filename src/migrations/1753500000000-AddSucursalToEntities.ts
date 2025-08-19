import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSucursalToEntities1753500000000 implements MigrationInterface {
    name = 'AddSucursalToEntities1753500000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Agregar columnas sucursal_id a las entidades necesarias
        await queryRunner.query(`
            ALTER TABLE "categoria" 
            ADD COLUMN "id_sucursal" uuid
        `);

        await queryRunner.query(`
            ALTER TABLE "rubro_articulo" 
            ADD COLUMN "id_sucursal" uuid
        `);

        await queryRunner.query(`
            ALTER TABLE "articulo_insumo" 
            ADD COLUMN "id_sucursal" uuid
        `);

        await queryRunner.query(`
            ALTER TABLE "articulo_manufacturado" 
            ADD COLUMN "id_sucursal" uuid
        `);

        await queryRunner.query(`
            ALTER TABLE "carga_stock_insumo" 
            ADD COLUMN "id_sucursal" uuid
        `);

        await queryRunner.query(`
            ALTER TABLE "pedido" 
            ADD COLUMN "id_sucursal" uuid
        `);

        // Agregar foreign keys
        await queryRunner.query(`
            ALTER TABLE "categoria"
            ADD CONSTRAINT "FK_categoria_sucursal"
            FOREIGN KEY ("id_sucursal")
            REFERENCES "sucursal"("id")
            ON DELETE NO ACTION
            ON UPDATE NO ACTION
        `);

        await queryRunner.query(`
            ALTER TABLE "rubro_articulo"
            ADD CONSTRAINT "FK_rubro_articulo_sucursal"
            FOREIGN KEY ("id_sucursal")
            REFERENCES "sucursal"("id")
            ON DELETE NO ACTION
            ON UPDATE NO ACTION
        `);

        await queryRunner.query(`
            ALTER TABLE "articulo_insumo"
            ADD CONSTRAINT "FK_articulo_insumo_sucursal"
            FOREIGN KEY ("id_sucursal")
            REFERENCES "sucursal"("id")
            ON DELETE NO ACTION
            ON UPDATE NO ACTION
        `);

        await queryRunner.query(`
            ALTER TABLE "articulo_manufacturado"
            ADD CONSTRAINT "FK_articulo_manufacturado_sucursal"
            FOREIGN KEY ("id_sucursal")
            REFERENCES "sucursal"("id")
            ON DELETE NO ACTION
            ON UPDATE NO ACTION
        `);

        await queryRunner.query(`
            ALTER TABLE "carga_stock_insumo"
            ADD CONSTRAINT "FK_carga_stock_insumo_sucursal"
            FOREIGN KEY ("id_sucursal")
            REFERENCES "sucursal"("id")
            ON DELETE NO ACTION
            ON UPDATE NO ACTION
        `);

        await queryRunner.query(`
            ALTER TABLE "pedido"
            ADD CONSTRAINT "FK_pedido_sucursal"
            FOREIGN KEY ("id_sucursal")
            REFERENCES "sucursal"("id")
            ON DELETE NO ACTION
            ON UPDATE NO ACTION
        `);

        // Crear índices para mejorar performance en consultas por sucursal
        await queryRunner.query(`
            CREATE INDEX "IDX_categoria_sucursal" ON "categoria" ("id_sucursal")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_rubro_articulo_sucursal" ON "rubro_articulo" ("id_sucursal")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_articulo_insumo_sucursal" ON "articulo_insumo" ("id_sucursal")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_articulo_manufacturado_sucursal" ON "articulo_manufacturado" ("id_sucursal")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_carga_stock_insumo_sucursal" ON "carga_stock_insumo" ("id_sucursal")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_pedido_sucursal" ON "pedido" ("id_sucursal")
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Eliminar índices
        await queryRunner.query(`DROP INDEX "IDX_categoria_sucursal"`);
        await queryRunner.query(`DROP INDEX "IDX_rubro_articulo_sucursal"`);
        await queryRunner.query(`DROP INDEX "IDX_articulo_insumo_sucursal"`);
        await queryRunner.query(`DROP INDEX "IDX_articulo_manufacturado_sucursal"`);
        await queryRunner.query(`DROP INDEX "IDX_carga_stock_insumo_sucursal"`);
        await queryRunner.query(`DROP INDEX "IDX_pedido_sucursal"`);

        // Eliminar foreign keys
        await queryRunner.query(`ALTER TABLE "categoria" DROP CONSTRAINT "FK_categoria_sucursal"`);
        await queryRunner.query(`ALTER TABLE "rubro_articulo" DROP CONSTRAINT "FK_rubro_articulo_sucursal"`);
        await queryRunner.query(`ALTER TABLE "articulo_insumo" DROP CONSTRAINT "FK_articulo_insumo_sucursal"`);
        await queryRunner.query(`ALTER TABLE "articulo_manufacturado" DROP CONSTRAINT "FK_articulo_manufacturado_sucursal"`);
        await queryRunner.query(`ALTER TABLE "carga_stock_insumo" DROP CONSTRAINT "FK_carga_stock_insumo_sucursal"`);
        await queryRunner.query(`ALTER TABLE "pedido" DROP CONSTRAINT "FK_pedido_sucursal"`);

        // Eliminar columnas
        await queryRunner.query(`ALTER TABLE "categoria" DROP COLUMN "id_sucursal"`);
        await queryRunner.query(`ALTER TABLE "rubro_articulo" DROP COLUMN "id_sucursal"`);
        await queryRunner.query(`ALTER TABLE "articulo_insumo" DROP COLUMN "id_sucursal"`);
        await queryRunner.query(`ALTER TABLE "articulo_manufacturado" DROP COLUMN "id_sucursal"`);
        await queryRunner.query(`ALTER TABLE "carga_stock_insumo" DROP COLUMN "id_sucursal"`);
        await queryRunner.query(`ALTER TABLE "pedido" DROP COLUMN "id_sucursal"`);
    }
}

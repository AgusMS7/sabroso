import { MigrationInterface, QueryRunner } from "typeorm";

export class AddMissingDomicilioSucursalColumns1751489329425 implements MigrationInterface {
    name = 'AddMissingDomicilioSucursalColumns1751489329425'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check if columns already exist before adding them
        const tableExists = await queryRunner.hasTable("domicilio_sucursal");
        if (!tableExists) {
            console.log("Table domicilio_sucursal does not exist, skipping migration");
            return;
        }

        // Add codigo_postal column
        const hasCodigoPostal = await queryRunner.hasColumn("domicilio_sucursal", "codigo_postal");
        if (!hasCodigoPostal) {
            await queryRunner.query(`ALTER TABLE "domicilio_sucursal" ADD COLUMN "codigo_postal" varchar(4) NOT NULL DEFAULT '0000'`);
            await queryRunner.query(`ALTER TABLE "domicilio_sucursal" ALTER COLUMN "codigo_postal" DROP DEFAULT`);
        }

        // Add numero_vivienda column
        const hasNumeroVivienda = await queryRunner.hasColumn("domicilio_sucursal", "numero_vivienda");
        if (!hasNumeroVivienda) {
            await queryRunner.query(`ALTER TABLE "domicilio_sucursal" ADD COLUMN "numero_vivienda" integer`);
        }

        // Add piso_vivienda column
        const hasPisoVivienda = await queryRunner.hasColumn("domicilio_sucursal", "piso_vivienda");
        if (!hasPisoVivienda) {
            await queryRunner.query(`ALTER TABLE "domicilio_sucursal" ADD COLUMN "piso_vivienda" integer`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop the added columns if they exist
        const hasCodigoPostal = await queryRunner.hasColumn("domicilio_sucursal", "codigo_postal");
        if (hasCodigoPostal) {
            await queryRunner.query(`ALTER TABLE "domicilio_sucursal" DROP COLUMN "codigo_postal"`);
        }

        const hasNumeroVivienda = await queryRunner.hasColumn("domicilio_sucursal", "numero_vivienda");
        if (hasNumeroVivienda) {
            await queryRunner.query(`ALTER TABLE "domicilio_sucursal" DROP COLUMN "numero_vivienda"`);
        }

        const hasPisoVivienda = await queryRunner.hasColumn("domicilio_sucursal", "piso_vivienda");
        if (hasPisoVivienda) {
            await queryRunner.query(`ALTER TABLE "domicilio_sucursal" DROP COLUMN "piso_vivienda"`);
        }
    }
}

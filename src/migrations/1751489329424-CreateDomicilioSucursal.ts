import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateDomicilioSucursal1751489329424 implements MigrationInterface {
    name = 'CreateDomicilioSucursal1751489329424'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "domicilio_sucursal" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP,
                "calle" character varying NOT NULL,
                "numero" character varying NOT NULL,
                "localidad" character varying NOT NULL,
                "id_sucursal" uuid NOT NULL,
                CONSTRAINT "PK_domicilio_sucursal" PRIMARY KEY ("id")
            )
        `);

        await queryRunner.query(`
            ALTER TABLE "domicilio_sucursal"
            ADD CONSTRAINT "FK_domicilio_sucursal_sucursal"
            FOREIGN KEY ("id_sucursal")
            REFERENCES "sucursal"("id")
            ON DELETE NO ACTION
            ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "domicilio_sucursal" DROP CONSTRAINT "FK_domicilio_sucursal_sucursal"
        `);
        await queryRunner.query(`
            DROP TABLE "domicilio_sucursal"
        `);
    }
}

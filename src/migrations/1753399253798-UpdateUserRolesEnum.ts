import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateUserRolesEnum1753399253798 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Agregar nuevos valores al enum users_role_enum
        await queryRunner.query(`
            ALTER TYPE users_role_enum ADD VALUE IF NOT EXISTS 'cajero';
        `);

        await queryRunner.query(`
            ALTER TYPE users_role_enum ADD VALUE IF NOT EXISTS 'cocinero';
        `);

        await queryRunner.query(`
            ALTER TYPE users_role_enum ADD VALUE IF NOT EXISTS 'logistica';
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Nota: PostgreSQL no permite eliminar valores de un enum directamente
        // Si se necesita revertir, habría que recrear el enum completo
        console.log('Para revertir esta migración, se necesitaría recrear completamente el enum');
    }

}

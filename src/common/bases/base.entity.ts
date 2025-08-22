import { ApiProperty } from "@nestjs/swagger";
import { PrimaryGeneratedColumn, DeleteDateColumn, CreateDateColumn, UpdateDateColumn } from "typeorm";

export abstract class Base {
    @PrimaryGeneratedColumn('uuid')
    @ApiProperty({ example: '50436717-8608-4bff-bf41-373f14a8b888' })
    id: string;
  
    @DeleteDateColumn({
      name: 'deleted_at',
      type: 'timestamp',
    })
    @ApiProperty({ example: null })
    deletedAt!: string;

    @CreateDateColumn({
      name: 'created_at',
      type: 'timestamp',
    })
    createdAt!: string;

    @UpdateDateColumn({
      name: 'updated_at',
      type: 'timestamp',
    })
    @ApiProperty({ description: 'Fecha de la última actualización del registro.' })
    updatedAt!: string;
  }

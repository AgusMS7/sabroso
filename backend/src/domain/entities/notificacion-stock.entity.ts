import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { ArticuloInsumo } from './articulo-insumo.entity';

/**
 * Entidad creada para resolver error: no existe la relación «notificaciones_stock»
 * Se asume que existía/estaba previsto un trigger que inserta registros de cambios de stock.
 * Estructura mínima para no romper el UPDATE sobre articulo_insumo.
 * Ajustar columnas si se requiere más información en el futuro.
 */
@Entity('notificaciones_stock')
export class NotificacionStock {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ArticuloInsumo, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'articulo_insumo_id' })
  articuloInsumo: ArticuloInsumo;

  @Column({ name: 'articulo_insumo_id' })
  articuloInsumoId: string;

  // Tipo de evento: DESCUENTO, DEVOLUCION, AJUSTE, CARGA, etc.
  @Column({ type: 'varchar', length: 30, default: 'DESCUENTO' })
  tipoEvento: string;

  // Se hace nullable porque el trigger externo está insertando NULL
  @Column({ type: 'int', nullable: true })
  stockAnterior?: number;

  @Column({ type: 'int', nullable: true })
  stockNuevo?: number;

  @Column({ type: 'int', nullable: true })
  variacion?: number; // stockNuevo - stockAnterior (para consultas rápidas)

  @Column({ type: 'varchar', length: 200, nullable: true })
  origen: string; // Ej: 'Pedido:UUID', 'CargaManual', etc.

  // Mensaje descriptivo opcional (parece ser requerido por lógica existente que intenta insertar este campo)
  @Column({ type: 'text', nullable: true })
  mensaje?: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Columna requerida por trigger existente
  @Column({
    type: 'timestamp',
    name: 'fecha_notificacion',
    nullable: true,
    default: () => 'CURRENT_TIMESTAMP',
  })
  fechaNotificacion?: Date;

  // Tipo de notificación (ej: STOCK_MINIMO, DESCUENTO, ALERTA)
  @Column({
    type: 'varchar',
    name: 'tipo_notificacion',
    length: 40,
    nullable: true,
  })
  tipoNotificacion?: string;
}

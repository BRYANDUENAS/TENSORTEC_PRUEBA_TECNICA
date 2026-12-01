import { ApiProperty } from '@nestjs/swagger';
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

@Entity({ name: 'products' })
@Unique('uq_products_sku', ['sku'])
@Check('ck_products_price_positive', '"price" > 0')
@Check('ck_products_stock_non_negative', '"stock" >= 0')
export class Product {
  @ApiProperty({ example: 1 })
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @ApiProperty({ example: 'TEC-001' })
  @Column({ type: 'varchar', length: 50 })
  sku!: string;

  @ApiProperty({ example: 'Teclado mecánico' })
  @Column({ type: 'varchar', length: 150 })
  name!: string;

  // PostgreSQL devuelve los numeric como texto para no perder precisión;
  // el transformer lo expone como número en la API.
  @ApiProperty({ example: 59.9 })
  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: {
      to: (value: number) => value,
      from: (value: string) => Number(value),
    },
  })
  price!: number;

  @ApiProperty({ example: 25 })
  @Column({ type: 'integer', default: 0 })
  stock!: number;

  @ApiProperty({ example: '2026-12-01T15:00:00.000Z' })
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}

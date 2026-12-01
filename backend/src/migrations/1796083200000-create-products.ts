import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProducts1796083200000 implements MigrationInterface {
  name = 'CreateProducts1796083200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS products (
        id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        sku         varchar(50)    NOT NULL,
        name        varchar(150)   NOT NULL,
        price       numeric(12, 2) NOT NULL,
        stock       integer        NOT NULL DEFAULT 0,
        created_at  timestamptz    NOT NULL DEFAULT now(),
        CONSTRAINT uq_products_sku UNIQUE (sku),
        CONSTRAINT ck_products_price_positive CHECK (price > 0),
        CONSTRAINT ck_products_stock_non_negative CHECK (stock >= 0)
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS products');
  }
}

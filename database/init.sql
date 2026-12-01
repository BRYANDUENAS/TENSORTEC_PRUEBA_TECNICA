-- Script de creación de la tabla de productos (PostgreSQL).
-- Es equivalente a la migración backend/src/migrations/1796083200000-create-products.ts,
-- que la API ejecuta automáticamente al arrancar. Este script queda como alternativa manual:
--   psql -U inventory -d inventory -f database/init.sql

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
);

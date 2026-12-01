import { Product } from './product.entity';
import { SortField, SortOrder } from './dto/query-products.dto';

export interface ProductData {
  sku: string;
  name: string;
  price: number;
  stock: number;
}

export interface ProductFilter {
  q?: string;
  sort?: SortField;
  order?: SortOrder;
  page?: number;
  limit?: number;
}

export interface ProductPage {
  items: Product[];
  /** Total de productos que cumplen el filtro (sin paginar). */
  total: number;
}

/** La base de datos rechazó el registro porque el sku ya existe. */
export class DuplicateSkuError extends Error {
  constructor(public readonly sku: string) {
    super(`Ya existe un producto con el sku "${sku}"`);
  }
}

/**
 * Contrato de acceso a datos. El servicio depende de esta abstracción y no de
 * TypeORM, lo que permite sustituirla por un repositorio simulado en las pruebas.
 * Es una clase abstracta (y no una interfaz) para poder usarla como token de
 * inyección de dependencias de NestJS.
 */
export abstract class ProductsRepository {
  abstract findAll(filter?: ProductFilter): Promise<ProductPage>;
  abstract findById(id: number): Promise<Product | null>;
  abstract findBySku(sku: string): Promise<Product | null>;
  /** @throws DuplicateSkuError si el sku ya existe */
  abstract create(data: ProductData): Promise<Product>;
  /** @throws DuplicateSkuError si el sku ya pertenece a otro producto */
  abstract update(id: number, data: ProductData): Promise<Product | null>;
  /** Devuelve false si el producto no existía. */
  abstract delete(id: number): Promise<boolean>;
}

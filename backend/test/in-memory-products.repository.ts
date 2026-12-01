import { Product } from '../src/products/product.entity';
import {
  DuplicateSkuError,
  ProductData,
  ProductFilter,
  ProductPage,
  ProductsRepository,
} from '../src/products/products.repository';

/**
 * Repositorio en memoria que cumple el mismo contrato que el de TypeORM.
 * Permite probar la API por HTTP sin levantar PostgreSQL.
 */
export class InMemoryProductsRepository extends ProductsRepository {
  private products: Product[] = [];
  private nextId = 1;

  findAll(filter: ProductFilter = {}): Promise<ProductPage> {
    const { q, sort = 'createdAt', order = 'desc', page = 1, limit } = filter;
    const direction = order === 'asc' ? 1 : -1;

    const matches = this.products
      .filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => {
        const [x, y] = [a[sort], b[sort]];
        const bySort = x < y ? -1 : x > y ? 1 : 0;
        return (bySort || a.id - b.id) * direction;
      });

    const items = limit
      ? matches.slice((page - 1) * limit, page * limit)
      : matches;
    return Promise.resolve({
      items: items.map((p) => ({ ...p })),
      total: matches.length,
    });
  }

  findById(id: number): Promise<Product | null> {
    const product = this.products.find((p) => p.id === id);
    return Promise.resolve(product ? { ...product } : null);
  }

  findBySku(sku: string): Promise<Product | null> {
    const product = this.products.find((p) => p.sku === sku);
    return Promise.resolve(product ? { ...product } : null);
  }

  create(data: ProductData): Promise<Product> {
    if (this.products.some((p) => p.sku === data.sku)) {
      return Promise.reject(new DuplicateSkuError(data.sku));
    }
    const product: Product = {
      id: this.nextId++,
      ...data,
      createdAt: new Date(),
    };
    this.products.push(product);
    return Promise.resolve({ ...product });
  }

  update(id: number, data: ProductData): Promise<Product | null> {
    const product = this.products.find((p) => p.id === id);
    if (!product) return Promise.resolve(null);
    if (this.products.some((p) => p.sku === data.sku && p.id !== id)) {
      return Promise.reject(new DuplicateSkuError(data.sku));
    }
    Object.assign(product, data);
    return Promise.resolve({ ...product });
  }

  delete(id: number): Promise<boolean> {
    const before = this.products.length;
    this.products = this.products.filter((p) => p.id !== id);
    return Promise.resolve(this.products.length < before);
  }
}

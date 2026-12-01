import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Product } from '../products/product.entity';
import { ProductsRepository } from '../products/products.repository';

export interface ProductStock {
  id: number;
  sku: string;
  name: string;
  stock: number;
}

export interface InventoryStats {
  totalProducts: number;
  /** Suma del stock de todos los productos. */
  totalUnits: number;
  /** Suma de price * stock. */
  inventoryValue: number;
  lowStockThreshold: number;
  /** Productos con stock <= umbral (incluye los agotados). */
  lowStockCount: number;
  outOfStockCount: number;
  /** Los 10 productos con menos stock entre los que están bajo el umbral. */
  lowStock: ProductStock[];
  /** Los 10 productos con más stock. */
  topStock: ProductStock[];
  priceRanges: { label: string; count: number }[];
}

const PRICE_RANGES: { label: string; max: number }[] = [
  { label: 'Hasta $10', max: 10 },
  { label: '$10 – $50', max: 50 },
  { label: '$50 – $100', max: 100 },
  { label: '$100 – $500', max: 500 },
  { label: 'Más de $500', max: Infinity },
];

@Injectable()
export class StatsService {
  private readonly lowStockThreshold: number;

  constructor(
    private readonly repository: ProductsRepository,
    config: ConfigService,
  ) {
    const threshold = Number(config.get('LOW_STOCK_THRESHOLD') ?? 5);
    this.lowStockThreshold =
      Number.isFinite(threshold) && threshold >= 0 ? threshold : 5;
  }

  async getStats(): Promise<InventoryStats> {
    // Para el tamaño de este inventario se calcula en memoria: es simple de
    // leer y de probar. Con muchos productos convendría agregarlo en SQL.
    const { items } = await this.repository.findAll();

    const lowStock = items
      .filter((p) => p.stock <= this.lowStockThreshold)
      .sort((a, b) => a.stock - b.stock);

    return {
      totalProducts: items.length,
      totalUnits: items.reduce((sum, p) => sum + p.stock, 0),
      inventoryValue: round2(
        items.reduce((sum, p) => sum + p.price * p.stock, 0),
      ),
      lowStockThreshold: this.lowStockThreshold,
      lowStockCount: lowStock.length,
      outOfStockCount: items.filter((p) => p.stock === 0).length,
      lowStock: lowStock.slice(0, 10).map(toProductStock),
      topStock: [...items]
        .sort((a, b) => b.stock - a.stock)
        .slice(0, 10)
        .map(toProductStock),
      priceRanges: countByPriceRange(items),
    };
  }
}

function countByPriceRange(items: Product[]) {
  const counts = PRICE_RANGES.map(({ label }) => ({ label, count: 0 }));
  for (const product of items) {
    const index = PRICE_RANGES.findIndex(({ max }) => product.price <= max);
    counts[index].count++;
  }
  return counts;
}

function toProductStock({ id, sku, name, stock }: Product): ProductStock {
  return { id, sku, name, stock };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ProductData,
  ProductsRepository,
} from '../products/products.repository';

const SAMPLE_PRODUCTS: ProductData[] = [
  { sku: 'TEC-001', name: 'Teclado mecánico RGB', price: 59.9, stock: 25 },
  { sku: 'MOU-001', name: 'Mouse inalámbrico', price: 18.5, stock: 60 },
  { sku: 'MON-024', name: 'Monitor 24" Full HD', price: 139.0, stock: 12 },
  { sku: 'MON-027', name: 'Monitor 27" QHD', price: 289.99, stock: 4 },
  { sku: 'LAP-014', name: 'Laptop 14" Core i5', price: 749.0, stock: 7 },
  { sku: 'LAP-016', name: 'Laptop 16" Ryzen 7', price: 1099.0, stock: 3 },
  { sku: 'AUD-001', name: 'Audífonos Bluetooth', price: 34.9, stock: 40 },
  { sku: 'AUD-002', name: 'Audífonos con micrófono', price: 22.0, stock: 0 },
  { sku: 'CAM-001', name: 'Cámara web 1080p', price: 45.0, stock: 18 },
  { sku: 'USB-032', name: 'Memoria USB 32 GB', price: 6.5, stock: 150 },
  { sku: 'USB-128', name: 'Memoria USB 128 GB', price: 14.9, stock: 85 },
  { sku: 'SSD-500', name: 'Disco SSD 500 GB', price: 52.0, stock: 30 },
  { sku: 'SSD-1TB', name: 'Disco SSD 1 TB', price: 89.0, stock: 5 },
  { sku: 'RAM-016', name: 'Memoria RAM 16 GB DDR4', price: 41.5, stock: 22 },
  { sku: 'CAB-HDM', name: 'Cable HDMI 2 m', price: 7.9, stock: 120 },
  { sku: 'CAB-USC', name: 'Cable USB-C 1 m', price: 5.5, stock: 2 },
  { sku: 'IMP-001', name: 'Impresora multifunción', price: 179.0, stock: 6 },
  { sku: 'ROU-AX1', name: 'Router Wi-Fi 6', price: 68.0, stock: 14 },
  { sku: 'SIL-ERG', name: 'Silla ergonómica', price: 215.0, stock: 9 },
  { sku: 'PAD-XL1', name: 'Mousepad XL', price: 12.0, stock: 0 },
];

/**
 * Carga productos de ejemplo al arrancar para que el listado y el dashboard
 * tengan datos desde el primer momento. Solo actúa si SEED_ON_START=true y la
 * tabla está vacía, por lo que nunca pisa datos reales.
 */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly repository: ProductsRepository,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (this.config.get('SEED_ON_START') !== 'true') return;

    const { total } = await this.repository.findAll({ limit: 1 });
    if (total > 0) return;

    for (const product of SAMPLE_PRODUCTS) {
      await this.repository.create(product);
    }
    this.logger.log(`Se cargaron ${SAMPLE_PRODUCTS.length} productos demo`);
  }
}

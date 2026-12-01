import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, QueryFailedError, Repository } from 'typeorm';
import { Product } from './product.entity';
import {
  DuplicateSkuError,
  ProductData,
  ProductFilter,
  ProductPage,
  ProductsRepository,
} from './products.repository';

const PG_UNIQUE_VIOLATION = '23505';

@Injectable()
export class TypeOrmProductsRepository extends ProductsRepository {
  constructor(
    @InjectRepository(Product) private readonly repo: Repository<Product>,
  ) {
    super();
  }

  async findAll(filter: ProductFilter = {}): Promise<ProductPage> {
    const { q, sort = 'createdAt', order = 'desc', page = 1, limit } = filter;

    const [items, total] = await this.repo.findAndCount({
      where: q ? { name: ILike(`%${escapeLike(q)}%`) } : {},
      // El id desempata para que la paginación sea estable.
      order: { [sort]: order, id: order },
      skip: limit ? (page - 1) * limit : undefined,
      take: limit,
    });
    return { items, total };
  }

  findById(id: number): Promise<Product | null> {
    return this.repo.findOneBy({ id });
  }

  findBySku(sku: string): Promise<Product | null> {
    return this.repo.findOneBy({ sku });
  }

  async create(data: ProductData): Promise<Product> {
    return this.saveOrThrowDuplicate(this.repo.create(data), data.sku);
  }

  async update(id: number, data: ProductData): Promise<Product | null> {
    const product = await this.repo.findOneBy({ id });
    if (!product) return null;
    return this.saveOrThrowDuplicate(Object.assign(product, data), data.sku);
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.repo.delete({ id });
    return (result.affected ?? 0) > 0;
  }

  /**
   * El servicio ya valida el sku antes de guardar, pero dos peticiones
   * simultáneas podrían pasar esa validación a la vez. La restricción UNIQUE
   * de la base es la garantía final y aquí se traduce a un error de dominio.
   */
  private async saveOrThrowDuplicate(
    product: Product,
    sku: string,
  ): Promise<Product> {
    try {
      return await this.repo.save(product);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === PG_UNIQUE_VIOLATION
      ) {
        throw new DuplicateSkuError(sku);
      }
      throw error;
    }
  }
}

/** Evita que % y _ escritos por el usuario actúen como comodines de LIKE. */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}

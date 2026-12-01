import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product } from './product.entity';
import {
  DuplicateSkuError,
  ProductPage,
  ProductsRepository,
} from './products.repository';

@Injectable()
export class ProductsService {
  constructor(private readonly repository: ProductsRepository) {}

  findAll(query: QueryProductsDto = {}): Promise<ProductPage> {
    return this.repository.findAll(query);
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.repository.findById(id);
    if (!product) throw this.notFound(id);
    return product;
  }

  async create(dto: CreateProductDto): Promise<Product> {
    if (await this.repository.findBySku(dto.sku)) {
      throw this.duplicateSku(dto.sku);
    }
    return this.translateDuplicate(() => this.repository.create(dto));
  }

  async update(id: number, dto: UpdateProductDto): Promise<Product> {
    await this.findOne(id);

    // El sku puede repetirse solo si es el del mismo producto que se edita.
    const sameSku = await this.repository.findBySku(dto.sku);
    if (sameSku && sameSku.id !== id) throw this.duplicateSku(dto.sku);

    const updated = await this.translateDuplicate(() =>
      this.repository.update(id, dto),
    );
    // Pudo eliminarse entre la comprobación y la actualización.
    if (!updated) throw this.notFound(id);
    return updated;
  }

  async remove(id: number): Promise<void> {
    const deleted = await this.repository.delete(id);
    if (!deleted) throw this.notFound(id);
  }

  private async translateDuplicate<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (error instanceof DuplicateSkuError) {
        throw this.duplicateSku(error.sku);
      }
      throw error;
    }
  }

  private notFound(id: number): NotFoundException {
    return new NotFoundException(`No existe un producto con id ${id}`);
  }

  private duplicateSku(sku: string): ConflictException {
    return new ConflictException(`Ya existe un producto con el sku "${sku}"`);
  }
}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from './product.entity';
import { ProductsController } from './products.controller';
import { ProductsRepository } from './products.repository';
import { ProductsService } from './products.service';
import { TypeOrmProductsRepository } from './typeorm-products.repository';

@Module({
  imports: [TypeOrmModule.forFeature([Product])],
  controllers: [ProductsController],
  providers: [
    ProductsService,
    // Quien pida ProductsRepository recibe la implementación de TypeORM.
    { provide: ProductsRepository, useClass: TypeOrmProductsRepository },
  ],
  exports: [ProductsService, ProductsRepository],
})
export class ProductsModule {}

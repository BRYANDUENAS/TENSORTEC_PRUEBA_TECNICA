import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { CreateProductDto } from './dto/create-product.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product } from './product.entity';
import { ProductsService } from './products.service';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly service: ProductsService) {}

  @Post()
  @ApiOperation({ summary: 'Crear producto' })
  @ApiCreatedResponse({ type: Product })
  @ApiBadRequestResponse({ description: 'Datos de entrada inválidos' })
  @ApiConflictResponse({ description: 'El sku ya existe' })
  create(@Body() dto: CreateProductDto): Promise<Product> {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar productos',
    description:
      'Devuelve un arreglo de productos. Búsqueda opcional por nombre con ?q=. ' +
      'Admite orden y paginación opcionales; el total sin paginar se envía en ' +
      'la cabecera X-Total-Count.',
  })
  @ApiOkResponse({ type: [Product] })
  async findAll(
    @Query() query: QueryProductsDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<Product[]> {
    const { items, total } = await this.service.findAll(query);
    res.setHeader('X-Total-Count', total);
    return items;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ver un producto' })
  @ApiOkResponse({ type: Product })
  @ApiNotFoundResponse({ description: 'El producto no existe' })
  findOne(@Param('id', ParseIntPipe) id: number): Promise<Product> {
    return this.service.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar producto' })
  @ApiOkResponse({ type: Product })
  @ApiBadRequestResponse({ description: 'Datos de entrada inválidos' })
  @ApiNotFoundResponse({ description: 'El producto no existe' })
  @ApiConflictResponse({ description: 'El sku pertenece a otro producto' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
  ): Promise<Product> {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar producto' })
  @ApiNoContentResponse({ description: 'Producto eliminado' })
  @ApiNotFoundResponse({ description: 'El producto no existe' })
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.service.remove(id);
  }
}

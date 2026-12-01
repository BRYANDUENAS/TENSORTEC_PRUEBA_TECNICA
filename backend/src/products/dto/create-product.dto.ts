import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

// Con stopAtFirstError se informa un solo mensaje por campo. class-validator
// evalúa los decoradores de abajo hacia arriba, por eso la regla más básica
// (obligatorio / tipo) va al final de cada grupo.
export class CreateProductDto {
  @ApiProperty({
    example: 'TEC-001',
    description: 'Código único del producto. Se guarda en mayúsculas.',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @MaxLength(50, { message: 'sku no puede superar los 50 caracteres' })
  @IsString({ message: 'sku debe ser un texto' })
  @IsNotEmpty({ message: 'sku es obligatorio' })
  sku!: string;

  @ApiProperty({ example: 'Teclado mecánico' })
  @Transform(trim)
  @MaxLength(150, { message: 'name no puede superar los 150 caracteres' })
  @IsString({ message: 'name debe ser un texto' })
  @IsNotEmpty({ message: 'name es obligatorio' })
  name!: string;

  @ApiProperty({ example: 59.9, description: 'Debe ser mayor a 0' })
  @Max(9_999_999_999.99, { message: 'price es demasiado grande' })
  @IsPositive({ message: 'price debe ser mayor a 0' })
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'price debe ser un número con máximo 2 decimales' },
  )
  price!: number;

  @ApiProperty({ example: 25, description: 'Entero, no puede ser negativo' })
  @Max(2_147_483_647, { message: 'stock es demasiado grande' })
  @Min(0, { message: 'stock no puede ser negativo' })
  @IsInt({ message: 'stock debe ser un número entero' })
  stock!: number;
}

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateProductDto } from '../src/products/dto/create-product.dto';

const valid = { sku: 'TEC-001', name: 'Teclado', price: 59.9, stock: 10 };

/** Devuelve los nombres de los campos que no pasan la validación. */
async function invalidFields(payload: object): Promise<string[]> {
  const errors = await validate(plainToInstance(CreateProductDto, payload));
  return errors.map((error) => error.property);
}

describe('CreateProductDto (validación de entrada)', () => {
  it('acepta un producto válido', async () => {
    expect(await invalidFields(valid)).toEqual([]);
  });

  it('acepta stock 0', async () => {
    expect(await invalidFields({ ...valid, stock: 0 })).toEqual([]);
  });

  it.each([
    ['negativo', -1],
    ['decimal', 1.5],
    ['texto', '10'],
  ])('rechaza stock %s', async (_caso, stock) => {
    expect(await invalidFields({ ...valid, stock })).toEqual(['stock']);
  });

  it.each([
    ['cero', 0],
    ['negativo', -5],
    ['con más de 2 decimales', 1.999],
    ['texto', '59.9'],
  ])('rechaza price %s', async (_caso, price) => {
    expect(await invalidFields({ ...valid, price })).toEqual(['price']);
  });

  it.each([
    ['ausente', undefined],
    ['vacío', ''],
    ['solo espacios', '   '],
  ])('rechaza name %s', async (_caso, name) => {
    expect(await invalidFields({ ...valid, name })).toEqual(['name']);
  });

  it.each([
    ['ausente', undefined],
    ['solo espacios', '   '],
  ])('rechaza sku %s', async (_caso, sku) => {
    expect(await invalidFields({ ...valid, sku })).toEqual(['sku']);
  });

  it('normaliza el sku: sin espacios y en mayúsculas', () => {
    const dto = plainToInstance(CreateProductDto, { ...valid, sku: ' tec-9 ' });
    expect(dto.sku).toBe('TEC-9');
  });
});

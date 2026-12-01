import { ConflictException, NotFoundException } from '@nestjs/common';
import { Product } from '../src/products/product.entity';
import {
  DuplicateSkuError,
  ProductsRepository,
} from '../src/products/products.repository';
import { ProductsService } from '../src/products/products.service';

const product = (overrides: Partial<Product> = {}): Product => ({
  id: 1,
  sku: 'TEC-001',
  name: 'Teclado',
  price: 59.9,
  stock: 10,
  createdAt: new Date('2026-12-01T00:00:00Z'),
  ...overrides,
});

const input = { sku: 'TEC-001', name: 'Teclado', price: 59.9, stock: 10 };

describe('ProductsService (repositorio simulado)', () => {
  let repository: jest.Mocked<ProductsRepository>;
  let service: ProductsService;

  beforeEach(() => {
    repository = {
      findAll: jest.fn(),
      findById: jest.fn(),
      findBySku: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    service = new ProductsService(repository);
  });

  describe('create', () => {
    it('guarda el producto cuando el sku está libre', async () => {
      repository.findBySku.mockResolvedValue(null);
      repository.create.mockResolvedValue(product());

      await expect(service.create(input)).resolves.toEqual(product());
      expect(repository.create).toHaveBeenCalledWith(input);
    });

    it('rechaza con 409 si el sku ya existe y no llega a guardar', async () => {
      repository.findBySku.mockResolvedValue(product());

      await expect(service.create(input)).rejects.toThrow(ConflictException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('traduce a 409 el duplicado detectado por la base de datos (carrera)', async () => {
      repository.findBySku.mockResolvedValue(null);
      repository.create.mockRejectedValue(new DuplicateSkuError('TEC-001'));

      await expect(service.create(input)).rejects.toThrow(ConflictException);
    });

    it('no oculta errores que no son de sku duplicado', async () => {
      repository.findBySku.mockResolvedValue(null);
      repository.create.mockRejectedValue(new Error('conexión perdida'));

      await expect(service.create(input)).rejects.toThrow('conexión perdida');
    });
  });

  describe('findOne', () => {
    it('devuelve el producto si existe', async () => {
      repository.findById.mockResolvedValue(product());

      await expect(service.findOne(1)).resolves.toEqual(product());
    });

    it('rechaza con 404 si no existe', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('pasa el filtro de búsqueda al repositorio', async () => {
      repository.findAll.mockResolvedValue({ items: [product()], total: 1 });

      const result = await service.findAll({ q: 'tecl' });

      expect(repository.findAll).toHaveBeenCalledWith({ q: 'tecl' });
      expect(result.total).toBe(1);
    });
  });

  describe('update', () => {
    it('actualiza conservando su propio sku', async () => {
      const changes = { ...input, stock: 3 };
      repository.findById.mockResolvedValue(product());
      repository.findBySku.mockResolvedValue(product());
      repository.update.mockResolvedValue(product({ stock: 3 }));

      await expect(service.update(1, changes)).resolves.toMatchObject({
        stock: 3,
      });
      expect(repository.update).toHaveBeenCalledWith(1, changes);
    });

    it('rechaza con 404 si el producto no existe', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.update(99, input)).rejects.toThrow(
        NotFoundException,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('rechaza con 409 si el sku pertenece a otro producto', async () => {
      repository.findById.mockResolvedValue(product({ id: 1, sku: 'TEC-001' }));
      repository.findBySku.mockResolvedValue(
        product({ id: 2, sku: 'MOU-001' }),
      );

      await expect(
        service.update(1, { ...input, sku: 'MOU-001' }),
      ).rejects.toThrow(ConflictException);
      expect(repository.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('elimina un producto existente', async () => {
      repository.delete.mockResolvedValue(true);

      await expect(service.remove(1)).resolves.toBeUndefined();
      expect(repository.delete).toHaveBeenCalledWith(1);
    });

    it('rechaza con 404 si el producto no existe', async () => {
      repository.delete.mockResolvedValue(false);

      await expect(service.remove(99)).rejects.toThrow(NotFoundException);
    });
  });
});

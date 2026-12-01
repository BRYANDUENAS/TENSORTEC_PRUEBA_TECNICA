import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../src/app.setup';
import { Product } from '../src/products/product.entity';
import { ProductsController } from '../src/products/products.controller';
import { ProductsRepository } from '../src/products/products.repository';
import { ProductsService } from '../src/products/products.service';
import { InMemoryProductsRepository } from './in-memory-products.repository';

const keyboard = { sku: 'TEC-001', name: 'Teclado', price: 59.9, stock: 10 };
const mouse = { sku: 'MOU-001', name: 'Mouse', price: 18.5, stock: 60 };

/**
 * Pruebas por HTTP: controlador, validación, servicio y filtro de errores
 * reales; solo el acceso a datos se reemplaza por un repositorio en memoria.
 */
describe('API /api/products', () => {
  let app: INestApplication<App>;

  // Aplicación nueva (y repositorio vacío) en cada prueba: no comparten datos.
  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        ProductsService,
        { provide: ProductsRepository, useClass: InMemoryProductsRepository },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(() => app.close());

  const api = () => request(app.getHttpServer());
  const create = async (payload: object): Promise<Product> =>
    (await api().post('/api/products').send(payload).expect(201))
      .body as Product;
  const list = async (query = ''): Promise<Product[]> =>
    (await api().get(`/api/products${query}`).expect(200)).body as Product[];

  // --- Los 5 casos exigidos por el enunciado ---

  it('1. crear un producto válido → 201', async () => {
    const response = await api().post('/api/products').send(keyboard);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject(keyboard);
    expect(response.body).toHaveProperty('id');
    expect(response.body).toHaveProperty('createdAt');
  });

  it('2a. crear con price en 0 → 400', async () => {
    const response = await api()
      .post('/api/products')
      .send({ ...keyboard, price: 0 });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      statusCode: 400,
      message: expect.stringContaining('price debe ser mayor a 0') as string,
    });
    expect(await list()).toHaveLength(0);
  });

  it('2b. crear sin name → 400', async () => {
    const response = await api()
      .post('/api/products')
      .send({ sku: 'TEC-001', price: 59.9, stock: 10 });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      message: expect.stringContaining('name es obligatorio') as string,
    });
    expect(await list()).toHaveLength(0);
  });

  it('3. crear con sku repetido → 409', async () => {
    await create(keyboard);

    const response = await api()
      .post('/api/products')
      .send({ ...mouse, sku: keyboard.sku });

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({
      statusCode: 409,
      message: 'Ya existe un producto con el sku "TEC-001"',
    });
    expect(await list()).toHaveLength(1);
  });

  it('4. consultar un id que no existe → 404', async () => {
    const response = await api().get('/api/products/999');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      statusCode: 404,
      message: 'No existe un producto con id 999',
    });
  });

  it('5. actualizar y luego eliminar → se refleja en el listado', async () => {
    const created = await create(keyboard);
    await create(mouse);

    const updated = await api()
      .put(`/api/products/${created.id}`)
      .send({ ...keyboard, name: 'Teclado mecánico', stock: 3 });
    expect(updated.status).toBe(200);

    expect(await list()).toContainEqual(
      expect.objectContaining({
        id: created.id,
        name: 'Teclado mecánico',
        stock: 3,
      }),
    );

    await api().delete(`/api/products/${created.id}`).expect(204);

    const remaining = await list();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].sku).toBe(mouse.sku);
    await api().get(`/api/products/${created.id}`).expect(404);
  });

  // --- Casos adicionales ---

  it('crear con stock negativo → 400', async () => {
    const response = await api()
      .post('/api/products')
      .send({ ...keyboard, stock: -1 });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      message: expect.stringContaining('stock no puede ser negativo') as string,
    });
  });

  it('crear con un campo desconocido → 400', async () => {
    await api()
      .post('/api/products')
      .send({ ...keyboard, admin: true })
      .expect(400);
  });

  it('el sku se compara sin distinguir mayúsculas ni espacios → 409', async () => {
    await create(keyboard);

    await api()
      .post('/api/products')
      .send({ ...mouse, sku: '  tec-001 ' })
      .expect(409);
  });

  it('buscar con ?q= filtra por nombre sin distinguir mayúsculas', async () => {
    await create(keyboard);
    await create(mouse);

    const found = await list('?q=TECL');

    expect(found.map((p) => p.sku)).toEqual(['TEC-001']);
  });

  it('paginar devuelve la página pedida y el total en X-Total-Count', async () => {
    await create(keyboard);
    await create(mouse);

    const response = await api().get(
      '/api/products?sort=name&order=asc&limit=1&page=2',
    );

    expect(response.status).toBe(200);
    expect(response.headers['x-total-count']).toBe('2');
    expect((response.body as Product[]).map((p) => p.name)).toEqual([
      'Teclado',
    ]);
  });

  it('actualizar con el sku de otro producto → 409', async () => {
    await create(keyboard);
    const second = await create(mouse);

    await api()
      .put(`/api/products/${second.id}`)
      .send({ ...mouse, sku: keyboard.sku })
      .expect(409);
  });

  it('actualizar o eliminar un id que no existe → 404', async () => {
    await api().put('/api/products/999').send(keyboard).expect(404);
    await api().delete('/api/products/999').expect(404);
  });

  it('un id que no es numérico → 400', async () => {
    await api().get('/api/products/abc').expect(400);
  });
});

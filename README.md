# Inventario — CRUD de productos

Prueba técnica (Desarrollador Fullstack): API REST en **TypeScript** para administrar los productos de un inventario, con un frontend web, un dashboard de indicadores y un asistente con IA.

| Capa | Tecnología |
|---|---|
| API | NestJS 11 · TypeScript · TypeORM |
| Base de datos | PostgreSQL 18 (migración + script SQL) |
| Pruebas | Jest + Supertest (`npm test`) |
| Frontend | Angular 21 · Angular Material · Chart.js |
| Asistente IA | Google Gemini (opcional) |
| Infraestructura | Docker Compose |

![Listado de productos](docs/screenshots/productos.png)

| Dashboard | Asistente |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Asistente](docs/screenshots/asistente.png) |

## Inicio rápido con Docker

Requisito: Docker Desktop.

```bash
cp .env.example .env        # opcional: todos los valores tienen un valor por defecto
docker compose up --build
```

| Qué | URL |
|---|---|
| Aplicación web | http://localhost:8080 |
| Swagger (documentación interactiva) | http://localhost:3000/api/docs |
| API | http://localhost:3000/api |

Al arrancar, la API crea la tabla con la migración y, si está vacía, carga 20 productos de ejemplo (`SEED_ON_START=true`).

Si algún puerto está ocupado, cámbialo en `.env` (`WEB_PORT`, `API_PUBLISHED_PORT`, `DB_PUBLISHED_PORT`).

## Configuración (`.env`)

Copia `.env.example` como `.env` en la raíz. Lo usan tanto Docker Compose como la API en ejecución local.

| Variable | Descripción | Por defecto |
|---|---|---|
| `DB_HOST`, `DB_PORT` | Host y puerto de PostgreSQL (ejecución local; en Docker se usa el servicio `db`) | `localhost`, `5432` |
| `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Credenciales y nombre de la base | `inventory` |
| `PORT` | Puerto de la API | `3000` |
| `LOW_STOCK_THRESHOLD` | Un producto tiene "stock bajo" si su stock es menor o igual a este valor | `5` |
| `SEED_ON_START` | Carga productos de ejemplo si la tabla está vacía | `true` |
| `GEMINI_API_KEY` | API key de Gemini para el asistente. **Opcional**: sin ella todo funciona y el chat no se muestra. Se obtiene en https://aistudio.google.com/apikey | vacío |
| `GEMINI_MODEL` | Modelo de Gemini | `gemini-2.5-flash` |
| `WEB_PORT`, `API_PUBLISHED_PORT`, `DB_PUBLISHED_PORT` | Puertos que publica Docker Compose | `8080`, `3000`, `5432` |

## Ejecución local (sin Docker para la API y el frontend)

Requisitos: Node.js 22 y un PostgreSQL accesible (por ejemplo, solo la base con `docker compose up db`).

```bash
npm run install:all     # instala dependencias de backend y frontend
cp .env.example .env    # ajusta DB_* si hace falta

npm run start:api       # API en http://localhost:3000 (ejecuta la migración al iniciar)
npm run start:web       # frontend en http://localhost:4200 (proxy de /api hacia la API)
```

### Base de datos

La tabla se crea de dos formas equivalentes:

- **Migración** (automática al iniciar la API): [backend/src/migrations/1796083200000-create-products.ts](backend/src/migrations/1796083200000-create-products.ts)
- **Script SQL** (manual): [database/init.sql](database/init.sql)

## Pruebas

```bash
npm test                # desde la raíz (o desde backend/)
```

No necesitan base de datos: 48 pruebas en 4 archivos dentro de [backend/test](backend/test).

| Archivo | Qué cubre |
|---|---|
| `products.e2e-spec.ts` | Los 5 casos del enunciado **por HTTP** (201, 400, 409, 404, actualizar + eliminar reflejado en el listado), más búsqueda, paginación y otros errores. Usa la aplicación real con un repositorio en memoria. |
| `products.service.spec.ts` | Lógica del servicio con el repositorio simulado: sku duplicado, reglas de actualización y de borrado. |
| `create-product.dto.spec.ts` | Validación de entrada: stock, price, name y sku. |
| `assistant.service.spec.ts` | Asistente con `fetch` simulado: sin API key, recorte de historial y errores de Gemini. |

## API

| Método | Ruta | Descripción | Respuestas |
|---|---|---|---|
| POST | `/api/products` | Crear producto | 201 · 400 · 409 |
| GET | `/api/products` | Listar. Opcionales: `?q=` (nombre), `sort`, `order`, `page`, `limit` | 200 |
| GET | `/api/products/:id` | Ver un producto | 200 · 404 |
| PUT | `/api/products/:id` | Actualizar producto | 200 · 400 · 404 · 409 |
| DELETE | `/api/products/:id` | Eliminar producto | 204 · 404 |
| GET | `/api/stats` | Indicadores para el dashboard | 200 |
| GET | `/api/assistant` | Indica si el asistente está habilitado | 200 |
| POST | `/api/assistant/chat` | Pregunta al asistente | 200 · 429 · 502 · 503 |
| GET | `/api/health` | Estado de la API y la base | 200 · 503 |

Reglas: `sku` obligatorio y único (409 si se repite), `name` obligatorio, `price` mayor a 0, `stock` entero no negativo, 404 si el producto no existe.

Todos los errores tienen el mismo formato:

```json
{
  "statusCode": 409,
  "error": "CONFLICT",
  "message": "Ya existe un producto con el sku \"TEC-001\"",
  "path": "/api/products",
  "timestamp": "2026-12-01T15:27:48.878Z"
}
```

### Probar con Postman

La colección [postman/Inventario.postman_collection.json](postman/Inventario.postman_collection.json) trae las 22 peticiones listas, con ejemplos y comprobaciones automáticas del código de respuesta.

1. En Postman: **Import** → seleccionar el archivo.
2. Con el sistema levantado, ejecutar las peticiones en orden o toda la colección con **Run collection**.

"Crear producto" genera un SKU único y guarda el id en la variable `productId`, que usan las peticiones siguientes; por eso la colección se puede ejecutar varias veces seguidas. Si la API no está en el puerto 3000, se cambia la variable `baseUrl`.

| Carpeta | Qué prueba |
|---|---|
| 1. Estado | Healthcheck de la API y la base |
| 2. Productos (CRUD) | Crear, ver, listar, buscar, paginar y actualizar |
| 3. Validaciones y errores | 409 por sku repetido, 400 por price, name, stock o sku inválidos, 404 por id inexistente |
| 4. Eliminar y comprobar | Eliminar y verificar que ya no aparece en el listado |
| 5. Dashboard | Indicadores del inventario |
| 6. Asistente (IA) | Estado del asistente y una pregunta de ejemplo |

Como alternativa, [requests.http](requests.http) trae peticiones equivalentes para la extensión REST Client de VS Code.

## Estructura

```
backend/src/
  products/
    products.controller.ts          rutas HTTP
    products.service.ts             reglas de negocio (404, 409)
    products.repository.ts          contrato de acceso a datos
    typeorm-products.repository.ts  implementación con PostgreSQL
    dto/                            validación de entrada
    product.entity.ts
  stats/        indicadores del dashboard
  assistant/    asistente con Gemini
  health/       healthcheck
  seed/         datos de ejemplo
  migrations/   creación de la tabla
  common/       filtro global de errores
backend/test/   pruebas
frontend/src/app/
  core/         servicios HTTP, modelos, interceptor de errores
  features/     products (listado + formulario) y dashboard
  layout/       chat del asistente
database/init.sql
postman/        colección para probar la API
docker-compose.yml
```

## Decisiones tomadas por el desarrollador 

Se eligió **NestJS** porque su estructura de controlador, servicio e inyección de dependencias resuelve de forma natural la separación de rutas, lógica y acceso a datos que pide el enunciado. El servicio no depende de TypeORM sino de un contrato (`ProductsRepository`); eso permite que las pruebas reemplacen la base por un repositorio en memoria y que `npm test` corra sin PostgreSQL, ejercitando igualmente el controlador, la validación y el filtro de errores reales por HTTP. La validación vive en los DTO (`class-validator`) y se ejecuta antes de llegar al servicio; las mismas reglas se refuerzan en la base con restricciones `UNIQUE` y `CHECK`, y una violación de unicidad por peticiones simultáneas también se traduce a 409. El esquema se crea con una migración (nunca con `synchronize`) y se entrega además el script SQL equivalente. `PUT` reemplaza el recurso completo, por lo que exige los mismos campos que la creación. El `sku` se normaliza a mayúsculas y sin espacios para que `tec-001` y `TEC-001` no convivan como productos distintos. El listado siempre devuelve un arreglo, como pide el enunciado; la paginación es opcional y el total viaja en la cabecera `X-Total-Count` para no cambiar la forma de la respuesta. Los indicadores del dashboard se calculan en memoria por simplicidad, suficiente para este volumen; con un inventario grande se moverían a consultas agregadas en SQL.

El **asistente** es de solo lectura: el backend le entrega a Gemini una foto del inventario dentro del prompt y el modelo solo puede responder a partir de ella, sin acceso a la base ni capacidad de ejecutar acciones. Es opcional por diseño: sin `GEMINI_API_KEY` la aplicación funciona completa y el chat no aparece. La API key solo existe en el servidor y nunca llega al navegador ni al repositorio.

## Uso de IA

Se utilizó **Claude Code** como asistente de desarrollo. Registro de para qué se usó:

1. **Análisis del enunciado y planificación.** Se proporcionó a Claude Code informacion del flujo de la prueba para analizar los requisitos. Antes de escribir código se le solicitó elaborar un plan de trabajo, definir el stack tecnológico y las skills/herramientas a utilizar, y proponer funcionalidades adicionales al alcance mínimo se establecio que como punto de partida se agregara tambien un asistente con IA y gráficos estadísticos ademas de documentacion mediante swagger. Se definió construir el backend con NestJS, ya que se adapta a lo solicitado en la evaluación por su uso de TypeScript.
2. **Definición del stack y del alcance.** Con la IA se acordó el stack (NestJS, PostgreSQL 18, Angular y Docker Compose) y los extras a incluir: asistente con IA, dashboard con gráficos y documentación Swagger. La IA propuso además integración continua con GitHub Actions, un archivo de peticiones de ejemplo y exportación a Excel, que se aceptaron. El plan se revisó y aprobó antes de implementar.
3. **Asistente de inventario.** Se indicó a la IA reutilizar la lógica de integración con Gemini de un proyecto propio anterior (llamada HTTP directa, contexto de datos dentro del prompt y manejo de historial). La IA analizó ese proyecto y adaptó la lógica de C# a NestJS y Angular.
4. **Implementación.** A partir del plan aprobado, la IA generó el código del backend (módulos, validaciones, migración y manejo de errores), el frontend (listado, formulario, dashboard y chat), las pruebas automatizadas y la configuración de Docker.
5. **Verificación y documentación.** La IA ejecutó las pruebas, el linter y la compilación, levantó el sistema con Docker Compose y probó el flujo completo en el navegador, corrigiendo los detalles encontrados. También redactó este README; cada registro de esta sección fue revisado y aprobado por el autor antes de incluirse.
6. **Exportación a Excel.** Se pidió a la IA reemplazar la exportación CSV por un archivo Excel real, con cabecera con formato, tipos de dato correctos y filtros activados.
7. **Rediseño de la interfaz.** Se solicitó a la IA redactar el prompt para generar un diseño minimalista alineado con la identidad de Tensortec en Claude Design. Con el diseño resultante (pantallas, estados y hoja de estilos), la IA adaptó el frontend de Angular sin modificar la funcionalidad.
8. **Colección de Postman.** Se solicitó a la IA generar el archivo JSON importable en Postman con las peticiones a todos los endpoints, con ejemplos listos para ejecutar directamente.


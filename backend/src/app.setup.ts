import { INestApplication, ValidationPipe } from '@nestjs/common';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

/**
 * Configuración HTTP común. Vive fuera de main.ts para que las pruebas
 * levanten la aplicación exactamente igual que en producción.
 */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.enableCors({ exposedHeaders: ['X-Total-Count'] });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // descarta propiedades que no están en el DTO
      forbidNonWhitelisted: true, // ...y responde 400 si llegan
      transform: true, // convierte el body/query a instancias del DTO
      stopAtFirstError: true, // un solo mensaje por campo
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
}

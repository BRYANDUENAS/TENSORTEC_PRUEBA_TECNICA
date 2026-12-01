import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AssistantModule } from './assistant/assistant.module';
import { HealthController } from './health/health.controller';
import { CreateProducts1796083200000 } from './migrations/1796083200000-create-products';
import { Product } from './products/product.entity';
import { ProductsModule } from './products/products.module';
import { SeedService } from './seed/seed.service';
import { StatsModule } from './stats/stats.module';

@Module({
  imports: [
    // Lee el .env del backend o el de la raíz del repositorio (el mismo que
    // usa Docker Compose). Las variables de entorno reales tienen prioridad.
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '../.env'] }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('DB_HOST') ?? 'localhost',
        port: Number(config.get('DB_PORT') ?? 5432),
        username: config.get<string>('DB_USER') ?? 'inventory',
        password: config.get<string>('DB_PASSWORD') ?? 'inventory',
        database: config.get<string>('DB_NAME') ?? 'inventory',
        entities: [Product],
        // El esquema lo crean las migraciones, nunca "synchronize".
        synchronize: false,
        migrations: [CreateProducts1796083200000],
        migrationsRun: true,
      }),
    }),
    ProductsModule,
    StatsModule,
    AssistantModule,
  ],
  controllers: [HealthController],
  providers: [SeedService],
})
export class AppModule {}

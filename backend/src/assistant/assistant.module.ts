import { Module } from '@nestjs/common';
import { ProductsModule } from '../products/products.module';
import { StatsModule } from '../stats/stats.module';
import { AssistantController } from './assistant.controller';
import { AssistantService } from './assistant.service';
import { GeminiClient } from './gemini.client';

@Module({
  imports: [ProductsModule, StatsModule],
  controllers: [AssistantController],
  providers: [AssistantService, GeminiClient],
})
export class AssistantModule {}

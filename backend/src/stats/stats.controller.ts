import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InventoryStats, StatsService } from './stats.service';

@ApiTags('stats')
@Controller('stats')
export class StatsController {
  constructor(private readonly service: StatsService) {}

  @Get()
  @ApiOperation({
    summary: 'Indicadores del inventario',
    description:
      'Totales, valor del inventario, productos con stock bajo y ' +
      'distribución por rango de precio. Alimenta el dashboard.',
  })
  getStats(): Promise<InventoryStats> {
    return this.service.getStats();
  }
}

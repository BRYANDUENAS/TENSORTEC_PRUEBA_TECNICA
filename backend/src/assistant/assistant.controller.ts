import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AssistantService } from './assistant.service';
import { ChatDto } from './dto/chat.dto';

@ApiTags('assistant')
@Controller('assistant')
export class AssistantController {
  constructor(private readonly service: AssistantService) {}

  @Get()
  @ApiOperation({
    summary: 'Indica si el asistente está habilitado y sugiere preguntas',
  })
  info(): { enabled: boolean; suggestions: string[] } {
    return this.service.info();
  }

  @Post('chat')
  @HttpCode(200)
  @ApiOperation({ summary: 'Pregunta al asistente sobre el inventario' })
  @ApiResponse({ status: 200, description: 'Respuesta del asistente' })
  @ApiResponse({ status: 429, description: 'Límite de consultas alcanzado' })
  @ApiResponse({ status: 502, description: 'Falló el servicio de IA' })
  @ApiResponse({ status: 503, description: 'Asistente no configurado' })
  async chat(@Body() dto: ChatDto): Promise<{ reply: string }> {
    return { reply: await this.service.chat(dto.message, dto.history) };
  }
}

import {
  BadGatewayException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface AssistantTurn {
  fromUser: boolean;
  text: string;
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

const TIMEOUT_MS = 40_000;

/**
 * Cliente mínimo de la API REST de Gemini (generateContent), sin SDK:
 * es una sola petición HTTP y así no se agrega otra dependencia.
 */
@Injectable()
export class GeminiClient {
  private readonly logger = new Logger(GeminiClient.name);
  private readonly apiKey: string;
  private readonly model: string;

  constructor(config: ConfigService) {
    this.apiKey = (config.get<string>('GEMINI_API_KEY') ?? '').trim();
    this.model =
      (config.get<string>('GEMINI_MODEL') ?? '').trim() || 'gemini-2.5-flash';
  }

  get isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  async ask(
    systemPrompt: string,
    conversation: AssistantTurn[],
  ): Promise<string> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`;
    const body = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: conversation.map((turn) => ({
        role: turn.fromUser ? 'user' : 'model',
        parts: [{ text: turn.text }],
      })),
      // Temperatura baja: se quieren respuestas apegadas a los datos.
      generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
    };

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.apiKey,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      this.logger.warn(`No se pudo contactar a Gemini: ${String(error)}`);
      throw new BadGatewayException(
        'No se pudo contactar al servicio de IA. Intenta de nuevo.',
      );
    }

    if (response.status === 429) {
      throw new HttpException(
        'Se alcanzó el límite de consultas del asistente. Intenta en unos minutos.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (!response.ok) {
      const detail = (await response.text().catch(() => '')).slice(0, 300);
      this.logger.warn(`Gemini respondió ${response.status}: ${detail}`);
      throw new BadGatewayException(
        'El servicio de IA devolvió un error. Intenta de nuevo.',
      );
    }

    const data = (await response.json().catch(() => ({}))) as GeminiResponse;
    const reply = (data.candidates?.[0]?.content?.parts ?? [])
      .map((part) => part.text ?? '')
      .join('')
      .trim();

    if (!reply) {
      throw new BadGatewayException(
        'El servicio de IA no devolvió una respuesta. Intenta de nuevo.',
      );
    }
    return reply;
  }
}

import { HttpException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AssistantService } from '../src/assistant/assistant.service';
import { GeminiClient } from '../src/assistant/gemini.client';
import { StatsService } from '../src/stats/stats.service';
import { InMemoryProductsRepository } from './in-memory-products.repository';

interface GeminiRequest {
  systemInstruction: { parts: { text: string }[] };
  contents: { role: string; parts: { text: string }[] }[];
}

const geminiReply = (text: string, status = 200) =>
  new Response(
    JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }),
    { status },
  );

async function buildService(apiKey: string): Promise<AssistantService> {
  const config = new ConfigService({ GEMINI_API_KEY: apiKey });
  const repository = new InMemoryProductsRepository();
  await repository.create({
    sku: 'TEC-001',
    name: 'Teclado',
    price: 50,
    stock: 2,
  });
  return new AssistantService(
    new GeminiClient(config),
    repository,
    new StatsService(repository, config),
  );
}

describe('AssistantService (fetch simulado)', () => {
  let fetchMock: jest.SpiedFunction<typeof fetch>;

  /** Cuerpo de la petición que se envió a Gemini. */
  const sentBody = (): GeminiRequest =>
    JSON.parse(fetchMock.mock.calls[0][1]?.body as string) as GeminiRequest;

  beforeEach(() => {
    fetchMock = jest.spyOn(globalThis, 'fetch');
  });

  afterEach(() => jest.restoreAllMocks());

  it('sin API key informa que está deshabilitado y responde 503 sin llamar a Gemini', async () => {
    const service = await buildService('');

    expect(service.info()).toEqual({ enabled: false, suggestions: [] });
    await expect(service.chat('hola')).rejects.toThrow(
      ServiceUnavailableException,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('envía el inventario en el prompt y devuelve la respuesta del modelo', async () => {
    fetchMock.mockResolvedValue(geminiReply(' Hay 1 producto. '));
    const service = await buildService('clave-de-prueba');

    await expect(service.chat('¿Cuántos productos hay?')).resolves.toBe(
      'Hay 1 producto.',
    );

    const prompt = sentBody().systemInstruction.parts[0].text;
    expect(prompt).toContain('"sku":"TEC-001"');
    expect(prompt).toContain('"valorInventario":100');
    expect(sentBody().contents).toEqual([
      { role: 'user', parts: [{ text: '¿Cuántos productos hay?' }] },
    ]);
  });

  it('recorta el historial a 10 mensajes y lo hace empezar por el usuario', async () => {
    fetchMock.mockResolvedValue(geminiReply('ok'));
    const service = await buildService('clave-de-prueba');
    // 13 mensajes alternados; el recorte a 10 deja primero uno del asistente.
    const history = Array.from({ length: 13 }, (_, i) => ({
      role: i % 2 === 0 ? ('user' as const) : ('assistant' as const),
      text: `mensaje ${i}`,
    }));

    await service.chat('pregunta actual', history);

    const { contents } = sentBody();
    expect(contents).toHaveLength(10); // 9 del historial + la pregunta actual
    expect(contents[0]).toEqual({
      role: 'user',
      parts: [{ text: 'mensaje 4' }],
    });
    expect(contents[1].role).toBe('model');
    expect(contents.at(-1)?.parts[0].text).toBe('pregunta actual');
  });

  it('propaga el 429 de Gemini como límite de consultas', async () => {
    fetchMock.mockResolvedValue(geminiReply('', 429));
    const service = await buildService('clave-de-prueba');

    await expect(service.chat('hola')).rejects.toMatchObject({ status: 429 });
  });

  it.each([
    ['Gemini responde 500', () => Promise.resolve(geminiReply('', 500))],
    ['la respuesta llega vacía', () => Promise.resolve(geminiReply('  '))],
    ['falla la red', () => Promise.reject(new Error('sin conexión'))],
  ])('responde 502 cuando %s', async (_caso, outcome) => {
    fetchMock.mockImplementation(outcome);
    const service = await buildService('clave-de-prueba');

    const error = await service.chat('hola').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(502);
  });
});

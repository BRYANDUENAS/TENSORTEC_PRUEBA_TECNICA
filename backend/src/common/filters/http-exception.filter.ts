import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

interface ErrorBody {
  statusCode: number;
  error: string;
  /** Mensaje legible para mostrar al usuario. */
  message: string;
  /** Detalle por campo cuando falla la validación. */
  details?: string[];
  path: string;
  timestamp: string;
}

/**
 * Da a todos los errores de la API el mismo formato JSON, sea cual sea su
 * origen (validación, reglas de negocio o fallos inesperados).
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Ocurrió un error inesperado';
    let details: string[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const payload = exception.getResponse();
      const raw =
        typeof payload === 'string'
          ? payload
          : (payload as { message?: string | string[] }).message;

      if (Array.isArray(raw)) {
        // ValidationPipe devuelve un mensaje por cada regla incumplida.
        details = raw;
        message = raw.join('; ');
      } else if (raw) {
        message = raw;
      }
    } else {
      // No se expone el detalle interno al cliente; queda en el log.
      this.logger.error(
        `${request.method} ${request.url}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const body: ErrorBody = {
      statusCode: status,
      error: HttpStatus[status] ?? 'ERROR',
      message,
      ...(details ? { details } : {}),
      path: request.url,
      timestamp: new Date().toISOString(),
    };
    response.status(status).json(body);
  }
}

import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../shared/toast';
import { ApiError } from './models';

/**
 * Muestra en un aviso el mensaje de error que devuelve la API, para que
 * ningún fallo pase en silencio. El error se vuelve a lanzar por si la
 * pantalla necesita reaccionar (por ejemplo, marcar un campo del formulario).
 */
export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const toast = inject(ToastService);

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      toast.error(describe(error));
      return throwError(() => error);
    }),
  );
};

function describe(error: HttpErrorResponse): string {
  if (error.status === 0) return 'No se pudo conectar con el servidor.';
  const body = error.error as Partial<ApiError> | null;
  return body?.message ?? `Error inesperado (${error.status}).`;
}

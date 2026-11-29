import { HttpErrorResponse } from '@angular/common/http';
import { catchError, throwError, MonoTypeOperatorFunction } from 'rxjs';

// deja como error el mensaje que envia el backend o uno generico
export const manejarErrorHttp = <T>(): MonoTypeOperatorFunction<T> =>
  catchError((error: HttpErrorResponse) =>
    throwError(
      () =>
        new Error(
          [0, 502, 503, 504].includes(error.status)
            ? 'No se pudo conectar con el servidor. Inténtalo nuevamente.'
            : typeof error.error?.error === 'string'
              ? error.error.error
              : 'No se pudo completar la solicitud. Intenta nuevamente.',
        ),
    ),
  );

import { Component, Injectable, inject } from '@angular/core';
import {
  MAT_SNACK_BAR_DATA,
  MatSnackBar,
  MatSnackBarRef,
} from '@angular/material/snack-bar';

type ToastKind = 'success' | 'deleted' | 'error';

interface ToastData {
  kind: ToastKind;
  message: string;
}

const ICONS: Record<ToastKind, string> = {
  success: 'ph-fill ph-check-circle',
  deleted: 'ph-fill ph-trash',
  error: 'ph-fill ph-warning-circle',
};

/** Contenido del aviso: icono según el tipo, mensaje y "Cerrar" en errores. */
@Component({
  selector: 'app-toast',
  template: `
    <div class="toast" [class.with-action]="data.kind === 'error'">
      <i [class]="icon + ' ' + data.kind" aria-hidden="true"></i>
      <span class="message">{{ data.message }}</span>
      @if (data.kind === 'error') {
        <button type="button" (click)="ref.dismiss()">Cerrar</button>
      }
    </div>
  `,
  styles: `
    .toast {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: min(300px, 80vw);
      padding: 12px 16px;
      font-size: 14px;
      color: #fff;
    }
    .toast.with-action {
      padding: 8px 8px 8px 16px;
    }
    i {
      font-size: 20px;
    }
    i.success {
      color: #4ade80;
    }
    i.deleted {
      color: #cbd5e1;
    }
    i.error {
      color: #f87171;
    }
    .message {
      flex: 1;
    }
    button {
      height: 32px;
      padding: 0 12px;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: #93b4f0;
      font: 600 13px var(--tt-font);
      cursor: pointer;
    }
    button:hover {
      background: rgb(255 255 255 / 8%);
    }
  `,
})
export class Toast {
  protected readonly data = inject<ToastData>(MAT_SNACK_BAR_DATA);
  protected readonly ref = inject(MatSnackBarRef);
  protected readonly icon = ICONS[this.data.kind];
}

/** Avisos breves: confirmaciones (4 s) y errores (6 s, con botón Cerrar). */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly snackBar = inject(MatSnackBar);

  success(message: string): void {
    this.show('success', message, 4000);
  }

  deleted(message: string): void {
    this.show('deleted', message, 4000);
  }

  error(message: string): void {
    this.show('error', message, 6000);
  }

  private show(kind: ToastKind, message: string, duration: number): void {
    this.snackBar.openFromComponent(Toast, {
      data: { kind, message } satisfies ToastData,
      duration,
      panelClass: 'tt-toast',
      verticalPosition: 'bottom',
    });
  }
}

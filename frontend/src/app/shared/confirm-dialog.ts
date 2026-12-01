import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

export interface ConfirmData {
  name: string;
  sku: string;
}

/** Confirmación de eliminación. Se cierra con true solo si el usuario acepta. */
@Component({
  selector: 'app-confirm-dialog',
  template: `
    <div class="icon" aria-hidden="true"><i class="ph ph-trash"></i></div>
    <div>
      <h2>¿Eliminar este producto?</h2>
      <p>
        Vas a eliminar <strong>{{ data.name }}</strong>
        <span class="sku">{{ data.sku }}</span
        >. Esta acción no se puede deshacer.
      </p>
    </div>
    <footer>
      <button type="button" class="btn btn-secondary" (click)="ref.close(false)">
        Cancelar
      </button>
      <button type="button" class="btn btn-danger" (click)="ref.close(true)">
        <i class="ph ph-trash" aria-hidden="true"></i>
        Eliminar
      </button>
    </footer>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 24px;
    }
    .icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--tt-out-bg);
      color: var(--tt-out-fg);
      font-size: 22px;
    }
    h2 {
      font-size: 18px;
      font-weight: 600;
      color: var(--tt-text-strong);
    }
    p {
      margin-top: 8px;
      line-height: 1.55;
      color: var(--tt-text-2);
      text-wrap: pretty;
    }
    strong {
      font-weight: 600;
      color: var(--tt-text-strong);
    }
    .sku {
      padding: 1px 6px;
      border-radius: 6px;
      background: var(--tt-divider);
      color: var(--tt-text);
      font-family: var(--tt-font-mono);
      font-size: 13px;
    }
    footer {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      margin-top: 8px;
    }
    @media (max-width: 767px) {
      footer {
        flex-direction: column-reverse;
      }
      footer .btn {
        width: 100%;
        height: 48px;
      }
    }
  `,
})
export class ConfirmDialog {
  protected readonly data = inject<ConfirmData>(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<ConfirmDialog, boolean>);
}

import { Component, computed, input, output } from '@angular/core';

export interface PageChange {
  pageIndex: number;
  pageSize: number;
}

/**
 * Paginador: tamaño de página, rango mostrado y botones de página.
 * No guarda estado propio; avisa el cambio y la pantalla decide.
 */
@Component({
  selector: 'app-paginator',
  template: `
    <label class="size">
      <span class="size-label">Productos por página</span>
      <span class="control">
        <select
          aria-label="Productos por página"
          [value]="pageSize()"
          (change)="changeSize($any($event.target).value)"
        >
          @for (option of pageSizeOptions(); track option) {
            <option [value]="option" [selected]="option === pageSize()">
              {{ option }}
            </option>
          }
        </select>
      </span>
    </label>

    <span class="range num">{{ range() }}</span>

    <div class="pages">
      <button
        type="button"
        class="icon-btn edge"
        aria-label="Primera página"
        [disabled]="pageIndex() === 0"
        (click)="go(0)"
      >
        <i class="ph ph-caret-double-left"></i>
      </button>
      <button
        type="button"
        class="icon-btn"
        aria-label="Página anterior"
        [disabled]="pageIndex() === 0"
        (click)="go(pageIndex() - 1)"
      >
        <i class="ph ph-caret-left"></i>
      </button>

      @for (page of visiblePages(); track page) {
        <button
          type="button"
          class="page num"
          [class.current]="page === pageIndex()"
          [attr.aria-current]="page === pageIndex() ? 'page' : null"
          [attr.aria-label]="'Página ' + (page + 1)"
          (click)="go(page)"
        >
          {{ page + 1 }}
        </button>
      }
      <span class="compact num">{{ pageIndex() + 1 }} / {{ pageCount() }}</span>

      <button
        type="button"
        class="icon-btn"
        aria-label="Página siguiente"
        [disabled]="pageIndex() >= pageCount() - 1"
        (click)="go(pageIndex() + 1)"
      >
        <i class="ph ph-caret-right"></i>
      </button>
      <button
        type="button"
        class="icon-btn edge"
        aria-label="Última página"
        [disabled]="pageIndex() >= pageCount() - 1"
        (click)="go(pageCount() - 1)"
      >
        <i class="ph ph-caret-double-right"></i>
      </button>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      flex-wrap: wrap;
      gap: 12px 28px;
      font-size: 13px;
      color: var(--tt-text-2);
    }
    .size {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .size .control {
      width: 84px;
    }
    .pages {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .page {
      width: 34px;
      height: 34px;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: var(--tt-text);
      font: 500 13px var(--tt-font);
      cursor: pointer;
    }
    .page:hover {
      background: var(--tt-divider);
    }
    .page.current {
      background: var(--tt-brand);
      color: #fff;
      font-weight: 600;
    }
    .page:focus-visible {
      outline: none;
      box-shadow: var(--tt-ring);
    }
    .compact {
      display: none;
      padding: 0 8px;
      color: var(--tt-text);
    }

    /* Celular: "1 / 2" en lugar de los números y sin saltos a los extremos. */
    @media (max-width: 767px) {
      :host {
        justify-content: space-between;
      }
      .size-label,
      .range,
      .page,
      .edge {
        display: none;
      }
      .compact {
        display: inline;
      }
      .pages .icon-btn {
        border: 1px solid var(--tt-border);
        border-radius: 12px;
        background: var(--tt-surface);
      }
    }
  `,
})
export class Paginator {
  readonly length = input.required<number>();
  readonly pageIndex = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly pageSizeOptions = input([10, 25, 50]);
  readonly page = output<PageChange>();

  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.length() / this.pageSize())),
  );

  protected readonly range = computed(() => {
    if (this.length() === 0) return '0 de 0';
    const start = this.pageIndex() * this.pageSize() + 1;
    const end = Math.min(start + this.pageSize() - 1, this.length());
    return `${start}–${end} de ${this.length()}`;
  });

  /** Hasta 5 números de página alrededor de la actual. */
  protected readonly visiblePages = computed(() => {
    const count = this.pageCount();
    const size = Math.min(5, count);
    const start = Math.min(Math.max(0, this.pageIndex() - 2), count - size);
    return Array.from({ length: size }, (_, i) => start + i);
  });

  protected go(pageIndex: number): void {
    this.page.emit({ pageIndex, pageSize: this.pageSize() });
  }

  protected changeSize(value: string): void {
    this.page.emit({ pageIndex: 0, pageSize: Number(value) });
  }
}

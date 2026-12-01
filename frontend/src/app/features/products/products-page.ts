import { BreakpointObserver } from '@angular/cdk/layout';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subject, debounceTime, distinctUntilChanged, map } from 'rxjs';
import { Product, SortField, SortOrder } from '../../core/models';
import { ProductsApi } from '../../core/products.api';
import { StatsApi } from '../../core/stats.api';
import { ConfirmDialog, ConfirmData } from '../../shared/confirm-dialog';
import { downloadProductsExcel } from '../../shared/excel';
import { PageChange, Paginator } from '../../shared/paginator';
import { ToastService } from '../../shared/toast';
import { ProductDialog } from './product-dialog';

interface Column {
  field: SortField;
  label: string;
  numeric?: boolean;
}

@Component({
  selector: 'app-products-page',
  imports: [CurrencyPipe, DatePipe, MatTooltipModule, Paginator],
  templateUrl: './products-page.html',
  styleUrl: './products-page.scss',
})
export class ProductsPage {
  private readonly api = inject(ProductsApi);
  private readonly statsApi = inject(StatsApi);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly columns: Column[] = [
    { field: 'sku', label: 'SKU' },
    { field: 'name', label: 'Nombre' },
    { field: 'price', label: 'Precio', numeric: true },
    { field: 'stock', label: 'Stock' },
    { field: 'createdAt', label: 'Creado' },
  ];

  /** Opciones de orden del menú de celular (campo:dirección). */
  protected readonly sortOptions = [
    { value: 'createdAt:desc', label: 'Creado · recientes' },
    { value: 'createdAt:asc', label: 'Creado · antiguos' },
    { value: 'name:asc', label: 'Nombre · A–Z' },
    { value: 'price:asc', label: 'Precio · menor' },
    { value: 'price:desc', label: 'Precio · mayor' },
    { value: 'stock:asc', label: 'Stock · menor' },
    { value: 'stock:desc', label: 'Stock · mayor' },
  ];

  protected readonly skeletonRows = [62, 48, 70, 40, 56, 66, 44];

  protected readonly products = signal<Product[]>([]);
  /** Productos que cumplen la búsqueda actual. */
  protected readonly total = signal(0);
  /** Productos registrados en total, sin importar la búsqueda. */
  protected readonly registered = signal<number | null>(null);
  protected readonly loading = signal(false);
  /** false hasta la primera respuesta; evita mostrar "sin productos" antes de tiempo. */
  protected readonly loaded = signal(false);
  protected readonly lowStockThreshold = signal(5);

  /** Texto del cuadro de búsqueda, tal como se escribe. */
  protected readonly searchText = signal('');
  /** Búsqueda ya aplicada a la consulta (con espera al escribir). */
  protected readonly search = signal('');
  protected readonly sort = signal<SortField>('createdAt');
  protected readonly order = signal<SortOrder>('desc');
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(10);

  protected readonly sortValue = computed(() => `${this.sort()}:${this.order()}`);

  /** La tabla pasa a tarjetas por debajo de 768 px. */
  protected readonly isHandset = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 767px)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  /** No hay ningún producto registrado (distinto de una búsqueda sin resultados). */
  protected readonly isEmpty = computed(
    () => this.loaded() && this.total() === 0 && this.search() === '',
  );

  private readonly searchInput = new Subject<string>();

  constructor() {
    // Espera a que el usuario deje de escribir antes de consultar la API.
    this.searchInput
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((text) => {
        this.search.set(text);
        this.pageIndex.set(0);
        this.load();
      });

    this.loadSummary();
    this.load();
  }

  protected onSearch(text: string): void {
    this.searchText.set(text);
    this.searchInput.next(text.trim());
  }

  protected clearSearch(): void {
    this.onSearch('');
  }

  /** Encabezado de tabla: ascendente → descendente → orden por defecto. */
  protected toggleSort(field: SortField): void {
    if (this.sort() !== field) {
      this.setSort(field, 'asc');
    } else if (this.order() === 'asc') {
      this.setSort(field, 'desc');
    } else if (field === 'createdAt') {
      this.setSort('createdAt', 'asc');
    } else {
      this.setSort('createdAt', 'desc');
    }
  }

  /** Menú de orden en celular; recibe "campo:dirección". */
  protected onSortSelect(value: string): void {
    const [field, order] = value.split(':') as [SortField, SortOrder];
    this.setSort(field, order);
  }

  protected ariaSort(field: SortField): 'ascending' | 'descending' | 'none' {
    if (this.sort() !== field) return 'none';
    return this.order() === 'asc' ? 'ascending' : 'descending';
  }

  protected onPage(change: PageChange): void {
    this.pageIndex.set(change.pageIndex);
    this.pageSize.set(change.pageSize);
    this.load();
  }

  protected openForm(product: Product | null = null): void {
    this.dialog
      .open<ProductDialog, Product | null, boolean>(ProductDialog, {
        data: product,
        width: '480px',
        panelClass: 'tt-dialog',
        backdropClass: 'tt-backdrop',
        disableClose: true,
      })
      .afterClosed()
      .subscribe((saved) => {
        if (!saved) return;
        this.toast.success(
          product ? 'Producto actualizado' : 'Producto creado',
        );
        this.refresh();
      });
  }

  protected confirmDelete(product: Product): void {
    this.dialog
      .open<ConfirmDialog, ConfirmData, boolean>(ConfirmDialog, {
        data: { name: product.name, sku: product.sku },
        width: '400px',
        panelClass: 'tt-dialog',
        backdropClass: 'tt-backdrop',
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) this.delete(product);
      });
  }

  protected exportExcel(): void {
    // Exporta todo lo que cumple el filtro actual, no solo la página visible.
    this.api
      .list({ q: this.search(), sort: this.sort(), order: this.order() })
      .subscribe(({ items }) => {
        downloadProductsExcel(items, 'productos.xlsx').catch(() =>
          this.toast.error('No se pudo generar el archivo de Excel.'),
        );
      });
  }

  private delete(product: Product): void {
    this.api.remove(product.id).subscribe(() => {
      this.toast.deleted('Producto eliminado');
      // Si era el último de la página, se retrocede una.
      if (this.products().length === 1 && this.pageIndex() > 0) {
        this.pageIndex.update((index) => index - 1);
      }
      this.refresh();
    });
  }

  private setSort(field: SortField, order: SortOrder): void {
    this.sort.set(field);
    this.order.set(order);
    this.pageIndex.set(0);
    this.load();
  }

  private refresh(): void {
    this.loadSummary();
    this.load();
  }

  /** Total registrado y umbral de stock bajo (vienen de los indicadores). */
  private loadSummary(): void {
    this.statsApi
      .get()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((stats) => {
        this.registered.set(stats.totalProducts);
        this.lowStockThreshold.set(stats.lowStockThreshold);
      });
  }

  private load(): void {
    this.loading.set(true);
    this.api
      .list({
        q: this.search(),
        sort: this.sort(),
        order: this.order(),
        page: this.pageIndex() + 1,
        limit: this.pageSize(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items, total }) => {
          this.products.set(items);
          this.total.set(total);
          this.loading.set(false);
          this.loaded.set(true);
        },
        error: () => this.loading.set(false),
      });
  }
}

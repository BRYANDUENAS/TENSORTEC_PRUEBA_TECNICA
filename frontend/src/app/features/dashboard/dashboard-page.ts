import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { InventoryStats } from '../../core/models';
import { StatsApi } from '../../core/stats.api';
import { BarChart, BarDatum } from './bar-chart';

@Component({
  selector: 'app-dashboard-page',
  imports: [CurrencyPipe, DecimalPipe, RouterLink, BarChart],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage {
  protected readonly stats = signal<InventoryStats | null>(null);
  protected readonly failed = signal(false);

  protected readonly isEmpty = computed(
    () => this.stats()?.totalProducts === 0,
  );

  protected readonly topStock = computed<BarDatum[]>(() =>
    (this.stats()?.topStock ?? []).map((p) => ({
      label: p.name,
      value: p.stock,
    })),
  );

  protected readonly priceRanges = computed<BarDatum[]>(() =>
    (this.stats()?.priceRanges ?? []).map((r) => ({
      label: r.label,
      value: r.count,
    })),
  );

  constructor() {
    inject(StatsApi)
      .get()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (stats) => this.stats.set(stats),
        error: () => this.failed.set(true),
      });
  }
}

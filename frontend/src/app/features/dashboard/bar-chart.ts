import {
  Component,
  ElementRef,
  OnDestroy,
  effect,
  input,
  viewChild,
} from '@angular/core';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  LinearScale,
  Plugin,
  Tooltip,
} from 'chart.js';

// Chart.js es modular: solo se registra lo que usa un gráfico de barras.
Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

const BAR_COLOR = '#2f6fde';
const GRID_COLOR = '#eef2f6';
const AXIS_COLOR = '#cbd5e1';
const TICK_COLOR = '#64748b';
const LABEL_COLOR = '#334155';
const FONT_FAMILY = "'Inter', system-ui, sans-serif";

export interface BarDatum {
  label: string;
  value: number;
}

/** Escribe el valor de cada barra en su extremo, para leerlo sin pasar el cursor. */
const valueLabels: Plugin<'bar'> = {
  id: 'valueLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    const horizontal = chart.options.indexAxis === 'y';
    const values = chart.data.datasets[0].data as number[];

    ctx.save();
    ctx.fillStyle = LABEL_COLOR;
    ctx.font = `${horizontal ? 500 : 600} 12px ${FONT_FAMILY}`;
    ctx.textAlign = horizontal ? 'left' : 'center';
    ctx.textBaseline = horizontal ? 'middle' : 'bottom';

    chart.getDatasetMeta(0).data.forEach((bar, index) => {
      const text = String(values[index]);
      if (horizontal) ctx.fillText(text, bar.x + 8, bar.y);
      else ctx.fillText(text, bar.x, bar.y - 6);
    });
    ctx.restore();
  },
};

/**
 * Gráfico de barras de una sola serie (por eso no lleva leyenda: el título
 * de la tarjeta dice qué se mide). Envuelve Chart.js y se redibuja cuando
 * cambian los datos.
 */
@Component({
  selector: 'app-bar-chart',
  template: `
    <div class="frame" [style.height.px]="height()">
      <canvas #canvas role="img" [attr.aria-label]="description()"></canvas>
    </div>
  `,
  styles: `
    .frame {
      position: relative;
    }
  `,
})
export class BarChart implements OnDestroy {
  readonly data = input.required<BarDatum[]>();
  /** Nombre de la medida; aparece en el tooltip. */
  readonly unit = input.required<string>();
  readonly description = input.required<string>();
  readonly horizontal = input(false);
  readonly height = input(280);

  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart?: Chart<'bar'>;

  constructor() {
    effect(() => this.render(this.data(), this.horizontal(), this.unit()));
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  private render(data: BarDatum[], horizontal: boolean, unit: string): void {
    this.chart?.destroy();

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const valueAxis = {
      beginAtZero: true,
      // Deja aire para la etiqueta con el valor al final de la barra.
      grace: '12%',
      grid: { color: GRID_COLOR },
      border: { display: false },
      ticks: {
        color: TICK_COLOR,
        precision: 0,
        font: { family: FONT_FAMILY, size: 11 },
      },
    };
    const categoryAxis = {
      grid: { display: false },
      border: { color: AXIS_COLOR },
      ticks: { color: '#475569', font: { family: FONT_FAMILY, size: 12 } },
    };

    this.chart = new Chart(this.canvas().nativeElement, {
      type: 'bar',
      data: {
        labels: data.map((d) => d.label),
        datasets: [
          {
            label: unit,
            data: data.map((d) => d.value),
            backgroundColor: BAR_COLOR,
            borderRadius: horizontal ? 4 : 6,
            borderSkipped: 'start',
            maxBarThickness: horizontal ? 16 : 44,
          },
        ],
      },
      options: {
        indexAxis: horizontal ? 'y' : 'x',
        responsive: true,
        maintainAspectRatio: false,
        // Las barras crecen desde el eje al cargar.
        animation: reducedMotion
          ? false
          : { duration: 500, easing: 'easeOutQuart' },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0f172a',
            cornerRadius: 8,
            padding: 10,
            displayColors: false,
            titleFont: { family: FONT_FAMILY, weight: 600 },
            bodyFont: { family: FONT_FAMILY },
          },
        },
        scales: horizontal
          ? { x: valueAxis, y: categoryAxis }
          : { x: categoryAxis, y: valueAxis },
      },
      plugins: [valueLabels],
    });
  }
}

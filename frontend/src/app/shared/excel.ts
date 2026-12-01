import type { Feature } from 'write-excel-file/browser';
import { Product } from '../core/models';

const HEADER_STYLE = {
  fontWeight: 'bold',
  color: '#ffffff',
  backgroundColor: '#1757ac',
} as const;

/**
 * Genera un archivo .xlsx con los productos y lo descarga en el navegador.
 * Cada celda lleva su tipo real (número, fecha) y la cabecera trae los
 * filtros activados, así se puede ordenar, filtrar y sumar sin preparar nada.
 */
export async function downloadProductsExcel(
  products: Product[],
  fileName: string,
): Promise<void> {
  // Se carga solo al exportar, para no aumentar el peso inicial de la app.
  const { default: writeExcelFile } = await import('write-excel-file/browser');

  const header = [
    { value: 'ID', ...HEADER_STYLE },
    { value: 'SKU', ...HEADER_STYLE },
    { value: 'Nombre', ...HEADER_STYLE },
    { value: 'Precio', ...HEADER_STYLE, align: 'right' as const },
    { value: 'Stock', ...HEADER_STYLE, align: 'right' as const },
    { value: 'Creado', ...HEADER_STYLE },
  ];

  const rows = products.map((product) => [
    { value: product.id },
    { value: product.sku },
    { value: product.name },
    { value: product.price, format: '[$$-409]#,##0.00' },
    { value: product.stock, format: '#,##0' },
    { value: toLocalTime(product.createdAt), format: 'dd/mm/yyyy hh:mm' },
  ]);

  // Rango de la tabla completa, por ejemplo A1:F21.
  const lastColumn = String.fromCharCode(64 + header.length);
  const tableRange = `A1:${lastColumn}${rows.length + 1}`;

  await writeExcelFile(
    [header, ...rows],
    {
      sheet: 'Productos',
      // Anchos en caracteres, en el mismo orden que las columnas.
      columns: [
        { width: 8 },
        { width: 18 },
        { width: 38 },
        { width: 14 },
        { width: 12 },
        { width: 20 },
      ],
      stickyRowsCount: 1, // la cabecera queda fija al desplazarse
    },
    { features: [autoFilter(tableRange)] },
  ).toFile(fileName);
}

/**
 * Activa los filtros de Excel sobre el rango indicado.
 * La librería no trae esta opción, pero permite ajustar el XML de la hoja:
 * un .xlsx es un zip de archivos XML y el filtro es la etiqueta <autoFilter>,
 * que debe ir justo después de los datos.
 */
function autoFilter(range: string): Feature<Blob | ArrayBuffer> {
  return {
    files: {
      transform: {
        'xl/worksheets/sheet{id}.xml': {
          transform: (xml) =>
            xml.replace(
              '</sheetData>',
              `</sheetData><autoFilter ref="${range}"/>`,
            ),
        },
      },
    },
  };
}

/**
 * Excel no maneja zonas horarias: muestra la hora tal como se guarda, y la
 * librería guarda la hora UTC. Se desplaza la fecha para que en el archivo
 * aparezca la hora local, igual que en la pantalla.
 */
function toLocalTime(isoDate: string): Date {
  const date = new Date(isoDate);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
}

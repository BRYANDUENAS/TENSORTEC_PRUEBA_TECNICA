export interface Product {
  id: number;
  sku: string;
  name: string;
  price: number;
  stock: number;
  createdAt: string;
}

export type ProductInput = Pick<Product, 'sku' | 'name' | 'price' | 'stock'>;

export type SortField = 'createdAt' | 'name' | 'sku' | 'price' | 'stock';
export type SortOrder = 'asc' | 'desc';

export interface ProductQuery {
  q?: string;
  sort?: SortField;
  order?: SortOrder;
  page?: number;
  limit?: number;
}

export interface ProductPage {
  items: Product[];
  total: number;
}

export interface ProductStock {
  id: number;
  sku: string;
  name: string;
  stock: number;
}

export interface InventoryStats {
  totalProducts: number;
  totalUnits: number;
  inventoryValue: number;
  lowStockThreshold: number;
  lowStockCount: number;
  outOfStockCount: number;
  lowStock: ProductStock[];
  topStock: ProductStock[];
  priceRanges: { label: string; count: number }[];
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

/** Formato de error que devuelve la API. */
export interface ApiError {
  statusCode: number;
  message: string;
  details?: string[];
}

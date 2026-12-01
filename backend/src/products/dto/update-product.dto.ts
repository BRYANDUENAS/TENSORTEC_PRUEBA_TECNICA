import { CreateProductDto } from './create-product.dto';

// PUT reemplaza el recurso completo, por eso exige los mismos campos
// (y las mismas validaciones) que la creación.
export class UpdateProductDto extends CreateProductDto {}

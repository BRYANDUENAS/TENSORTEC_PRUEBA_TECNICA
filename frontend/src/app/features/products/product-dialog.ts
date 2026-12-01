import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Product } from '../../core/models';
import { ProductsApi } from '../../core/products.api';

/**
 * Formulario de alta y edición. Recibe el producto a editar (o null para
 * crear) y se cierra con true cuando se guardó.
 * Las validaciones replican las del backend para avisar antes de enviar;
 * la API sigue siendo la que decide.
 */
@Component({
  selector: 'app-product-dialog',
  imports: [ReactiveFormsModule],
  templateUrl: './product-dialog.html',
  styleUrl: './product-dialog.scss',
})
export class ProductDialog {
  private readonly api = inject(ProductsApi);
  private readonly dialogRef = inject(MatDialogRef<ProductDialog, boolean>);
  protected readonly product = inject<Product | null>(MAT_DIALOG_DATA);

  protected readonly saving = signal(false);
  /** Los errores se muestran recién después del primer intento de guardar. */
  protected readonly submitted = signal(false);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    sku: [this.product?.sku ?? '', [Validators.required, notBlank]],
    name: [this.product?.name ?? '', [Validators.required, notBlank]],
    price: [
      this.product?.price ?? (null as number | null),
      [
        Validators.required,
        Validators.min(0.01),
        Validators.pattern(/^\d+(\.\d{1,2})?$/),
      ],
    ],
    stock: [
      this.product?.stock ?? (null as number | null),
      [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)],
    ],
  });

  protected get controls() {
    return this.form.controls;
  }

  protected showError(control: AbstractControl): boolean {
    return control.invalid && (control.touched || this.submitted());
  }

  /** Cantidad de campos con error, para el subtítulo del formulario. */
  protected invalidCount(): number {
    return Object.values(this.controls).filter((c) => this.showError(c)).length;
  }

  protected close(): void {
    this.dialogRef.close(false);
  }

  protected save(): void {
    this.submitted.set(true);
    if (this.form.invalid) return;

    const { sku, name, price, stock } = this.form.getRawValue();
    const input = {
      sku: sku.trim(),
      name: name.trim(),
      price: Number(price),
      stock: Number(stock),
    };
    const request = this.product
      ? this.api.update(this.product.id, input)
      : this.api.create(input);

    this.saving.set(true);
    request.subscribe({
      next: () => this.dialogRef.close(true),
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        // 409 = sku repetido: además del aviso, se marca el campo.
        if (error.status === 409) {
          this.controls.sku.setErrors({ duplicate: true });
        }
      },
    });
  }
}

/** Un texto con solo espacios cuenta como vacío. */
function notBlank(control: AbstractControl) {
  return typeof control.value === 'string' && control.value.trim() === ''
    ? { required: true }
    : null;
}

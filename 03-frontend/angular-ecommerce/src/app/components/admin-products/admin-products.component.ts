import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AdminService } from '../../services/admin.service';
import { ProductService } from '../../services/product.service';
import { Product } from '../../models/product';
import { ProductCategory } from '../../models/product-category';

@Component({
  selector: 'app-admin-products',
  templateUrl: './admin-products.component.html',
  styleUrls: ['./admin-products.component.css']
})
export class AdminProductsComponent implements OnInit, OnDestroy {

  products: Product[] = [];
  categories: ProductCategory[] = [];
  totalPages = 0;
  totalElements = 0;
  currentPage = 0;
  pageSize = 12;
  loading = true;

  showForm = false;
  isEditing = false;
  editingId: number | null = null;
  saving = false;
  successMsg = '';
  errorMsg = '';
  deleteConfirmId: number | null = null;

  productForm!: FormGroup;

  constructor(
    private adminService: AdminService,
    private productService: ProductService,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.buildForm();
    this.loadProducts();
    this.productService.getCategories().subscribe(cats => this.categories = cats);
  }

  buildForm(): void {
    this.productForm = this.fb.group({
      name: ['', Validators.required],
      sku: ['', Validators.required],
      description: [''],
      unitPrice: [0, [Validators.required, Validators.min(0.01)]],
      unitsInStock: [0, [Validators.required, Validators.min(0)]],
      imageUrl: [''],
      categoryId: ['', Validators.required],
      active: [true]
    });
  }

  loadProducts(): void {
    this.loading = true;
    this.productService.getProducts(this.currentPage, this.pageSize).subscribe({
      next: data => {
        this.products = data.content;
        this.totalPages = data.totalPages;
        this.totalElements = data.totalElements;
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  ngOnDestroy(): void {
    document.body.classList.remove('no-scroll');
  }

  /** Escape closes the edit panel — it covers the whole screen on mobile. */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.showForm) { this.closeForm(); }
  }

  private setPanel(open: boolean): void {
    this.showForm = open;
    document.body.classList.toggle('no-scroll', open);
  }

  openAddForm(): void {
    this.isEditing = false;
    this.editingId = null;
    this.productForm.reset({ active: true, unitPrice: 0, unitsInStock: 0 });
    this.setPanel(true);
    this.successMsg = '';
    this.errorMsg = '';
  }

  openEditForm(product: Product): void {
    this.isEditing = true;
    this.editingId = product.id;
    this.productForm.patchValue({
      name: product.name,
      sku: product.sku,
      description: product.description,
      unitPrice: product.unitPrice,
      unitsInStock: product.unitsInStock,
      imageUrl: product.imageUrl,
      active: product.active,
      categoryId: ''
    });
    this.setPanel(true);
    this.successMsg = '';
    this.errorMsg = '';
  }

  closeForm(): void {
    this.setPanel(false);
  }

  save(): void {
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }
    this.saving = true;
    const val = this.productForm.value;
    const payload: any = {
      name: val.name,
      sku: val.sku,
      description: val.description,
      unitPrice: val.unitPrice,
      unitsInStock: val.unitsInStock,
      imageUrl: val.imageUrl,
      active: val.active,
      category: { id: val.categoryId }
    };

    const req = this.isEditing && this.editingId
      ? this.adminService.updateProduct(this.editingId, payload)
      : this.adminService.createProduct(payload);

    req.subscribe({
      next: () => {
        this.saving = false;
        this.successMsg = this.isEditing ? 'Product updated.' : 'Product created.';
        this.loadProducts();
        setTimeout(() => { this.successMsg = ''; this.setPanel(false); }, 1500);
      },
      error: () => {
        this.saving = false;
        this.errorMsg = 'Failed to save product. Please try again.';
      }
    });
  }

  confirmDelete(id: number): void {
    this.deleteConfirmId = id;
  }

  cancelDelete(): void {
    this.deleteConfirmId = null;
  }

  doDelete(id: number): void {
    this.adminService.deleteProduct(id).subscribe({
      next: () => {
        this.deleteConfirmId = null;
        this.loadProducts();
      },
      error: () => { this.deleteConfirmId = null; }
    });
  }

  prevPage(): void {
    if (this.currentPage > 0) { this.currentPage--; this.loadProducts(); }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) { this.currentPage++; this.loadProducts(); }
  }

  f(name: string) { return this.productForm.get(name); }
}

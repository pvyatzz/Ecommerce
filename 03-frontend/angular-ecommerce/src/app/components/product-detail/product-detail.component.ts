import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { ToastService } from '../../services/toast.service';
import { Product } from '../../models/product';

const PLACEHOLDER = 'assets/images/products/placeholder.png';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.component.html',
  styleUrls: ['./product-detail.component.css']
})
export class ProductDetailComponent implements OnInit {
  product!: Product;
  quantity = 1;
  loading = true;
  added = false;

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    private cartService: CartService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = +params.get('id')!;
      this.loading = true;
      this.quantity = 1;
      this.productService.getProduct(id).subscribe({
        next: p => {
          this.product = p;
          this.loading = false;
        },
        error: () => { this.loading = false; }
      });
    });
  }

  get lineTotal(): number {
    return (this.product?.unitPrice ?? 0) * this.quantity;
  }

  addToCart(): void {
    this.cartService.addToCart(this.product, this.quantity);
    this.added = true;
    this.toast.show(
      `${this.quantity} × ${this.product.name} added to cart`,
      'fa-circle-check'
    );
    setTimeout(() => this.added = false, 2000);
  }

  increment(): void {
    if (this.quantity < this.product.unitsInStock) this.quantity++;
  }

  decrement(): void {
    if (this.quantity > 1) this.quantity--;
  }

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (!img.src.endsWith(PLACEHOLDER)) {
      img.src = PLACEHOLDER;
    }
  }
}

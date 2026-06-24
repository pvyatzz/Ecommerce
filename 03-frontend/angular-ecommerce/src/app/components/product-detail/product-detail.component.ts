import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { Product } from '../../models/product';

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
    private cartService: CartService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = +params.get('id')!;
      this.productService.getProduct(id).subscribe(p => {
        this.product = p;
        this.loading = false;
      });
    });
  }

  addToCart(): void {
    this.cartService.addToCart(this.product, this.quantity);
    this.added = true;
    setTimeout(() => this.added = false, 2000);
  }

  increment(): void {
    if (this.quantity < this.product.unitsInStock) this.quantity++;
  }

  decrement(): void {
    if (this.quantity > 1) this.quantity--;
  }
}

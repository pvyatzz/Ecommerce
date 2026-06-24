import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { Product } from '../../models/product';
import { ProductCategory } from '../../models/product-category';

@Component({
  selector: 'app-product-list',
  templateUrl: './product-list.component.html',
  styleUrls: ['./product-list.component.css']
})
export class ProductListComponent implements OnInit {
  products: Product[] = [];
  categories: ProductCategory[] = [];
  totalElements = 0;
  totalPages = 0;
  currentPage = 1;
  pageSize = 20;
  loading = false;
  activeCategoryId: number | null = null;
  searchKeyword: string | null = null;

  constructor(
    private productService: ProductService,
    private cartService: CartService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadCategories();
    this.route.paramMap.subscribe(params => {
      this.currentPage = 1;
      if (params.has('id')) {
        this.activeCategoryId = +params.get('id')!;
        this.searchKeyword = null;
      } else if (params.has('keyword')) {
        this.searchKeyword = params.get('keyword');
        this.activeCategoryId = null;
      } else {
        this.activeCategoryId = null;
        this.searchKeyword = null;
      }
      this.loadProducts();
    });
  }

  get activeCategoryName(): string {
    return this.categories.find(c => c.id === this.activeCategoryId)?.categoryName ?? '';
  }

  loadCategories(): void {
    this.productService.getCategories().subscribe(cats => this.categories = cats);
  }

  loadProducts(): void {
    this.loading = true;
    const page = this.currentPage - 1;

    let obs$;
    if (this.activeCategoryId) {
      obs$ = this.productService.getProductsByCategory(this.activeCategoryId, page, this.pageSize);
    } else if (this.searchKeyword) {
      obs$ = this.productService.searchProducts(this.searchKeyword, page, this.pageSize);
    } else {
      obs$ = this.productService.getProducts(page, this.pageSize);
    }

    obs$.subscribe(data => {
      this.products = data.content;
      this.totalElements = data.totalElements;
      this.totalPages = data.totalPages;
      this.loading = false;
    });
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadProducts();
  }

  addToCart(product: Product): void {
    this.cartService.addToCart(product);
  }

  selectCategory(cat: ProductCategory): void {
    this.router.navigate(['/products/category', cat.id]);
  }

  showAll(): void {
    this.router.navigate(['/products']);
  }
}

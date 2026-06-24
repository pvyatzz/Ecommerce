import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Product } from '../models/product';
import { ProductCategory } from '../models/product-category';

export interface ProductPage {
  content: Product[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

@Injectable({ providedIn: 'root' })
export class ProductService {

  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getProducts(page: number = 0, size: number = 12): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/products?page=${page}&size=${size}`).pipe(
      map(res => ({
        content: res._embedded?.products ?? [],
        totalElements: res.page?.totalElements ?? 0,
        totalPages: res.page?.totalPages ?? 0,
        number: res.page?.number ?? 0,
        size: res.page?.size ?? size
      }))
    );
  }

  getProductsByCategory(categoryId: number, page: number = 0, size: number = 12): Observable<any> {
    return this.http.get<any>(
      `${this.baseUrl}/products/search/findByCategoryId?id=${categoryId}&page=${page}&size=${size}`
    ).pipe(
      map(res => ({
        content: res._embedded?.products ?? [],
        totalElements: res.page?.totalElements ?? 0,
        totalPages: res.page?.totalPages ?? 0,
        number: res.page?.number ?? 0,
        size: res.page?.size ?? size
      }))
    );
  }

  searchProducts(keyword: string, page: number = 0, size: number = 12): Observable<any> {
    return this.http.get<any>(
      `${this.baseUrl}/products/search/findByNameContaining?name=${keyword}&page=${page}&size=${size}`
    ).pipe(
      map(res => ({
        content: res._embedded?.products ?? [],
        totalElements: res.page?.totalElements ?? 0,
        totalPages: res.page?.totalPages ?? 0,
        number: res.page?.number ?? 0,
        size: res.page?.size ?? size
      }))
    );
  }

  getProduct(productId: number): Observable<Product> {
    return this.http.get<Product>(`${this.baseUrl}/products/${productId}`);
  }

  getCategories(): Observable<ProductCategory[]> {
    return this.http.get<any>(`${this.baseUrl}/product-category`).pipe(
      map(res => res._embedded?.productCategory ?? [])
    );
  }

  getCountries(): Observable<any[]> {
    return this.http.get<any>(`${this.baseUrl}/countries`).pipe(
      map(res => res._embedded?.countries ?? [])
    );
  }

  getStatesByCountryCode(code: string): Observable<any[]> {
    return this.http.get<any>(
      `${this.baseUrl}/states/search/findByCountryCode?code=${code}`
    ).pipe(
      map(res => res._embedded?.states ?? [])
    );
  }
}

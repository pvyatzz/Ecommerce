import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AdminOrder, AdminOrderPage } from '../models/order.model';
import { Product } from '../models/product';

@Injectable({ providedIn: 'root' })
export class AdminService {

  private baseUrl = `${environment.apiUrl}/admin`;

  constructor(private http: HttpClient) {}

  getOrders(page: number = 0, size: number = 10): Observable<AdminOrderPage> {
    return this.http.get<AdminOrderPage>(`${this.baseUrl}/orders?page=${page}&size=${size}`);
  }

  getOrder(id: number): Observable<AdminOrder> {
    return this.http.get<AdminOrder>(`${this.baseUrl}/orders/${id}`);
  }

  shipOrder(id: number): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/orders/${id}/ship`, {});
  }

  createProduct(product: Partial<Product>): Observable<Product> {
    return this.http.post<Product>(`${this.baseUrl}/products`, product);
  }

  updateProduct(id: number, product: Partial<Product>): Observable<Product> {
    return this.http.put<Product>(`${this.baseUrl}/products/${id}`, product);
  }

  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/products/${id}`);
  }
}

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { MyOrderPage } from '../models/order.model';

@Injectable({
  providedIn: 'root'
})
export class OrderService {

  private readonly baseUrl = `${environment.apiUrl}/orders`;

  constructor(private http: HttpClient) {}

  /**
   * Fetches the paginated purchase history for the currently authenticated user.
   * The Authorization header is automatically attached by AuthInterceptor.
   */
  getMyOrders(page: number = 0, size: number = 5): Observable<MyOrderPage> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<MyOrderPage>(`${this.baseUrl}/my-orders`, { params });
  }

  confirmDelivery(id: number): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/${id}/confirm-delivery`, {});
  }
}

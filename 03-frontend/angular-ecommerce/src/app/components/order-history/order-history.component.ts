import { Component, OnInit } from '@angular/core';
import { OrderService } from '../../services/order.service';
import { MyOrder } from '../../models/order.model';

@Component({
  selector: 'app-order-history',
  templateUrl: './order-history.component.html',
  styleUrls: ['./order-history.component.css']
})
export class OrderHistoryComponent implements OnInit {

  orders: MyOrder[] = [];
  totalPages = 0;
  totalElements = 0;
  currentPage = 0;
  pageSize = 5;
  loading = true;
  expandedOrderId: number | null = null;
  confirmingOrderId: number | null = null;
  confirmErrorMsg: string | null = null;

  constructor(private orderService: OrderService) {}

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.loading = true;
    this.orderService.getMyOrders(this.currentPage, this.pageSize).subscribe({
      next: data => {
        this.orders = data.content;
        this.totalPages = data.totalPages;
        this.totalElements = data.totalElements;
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  toggleExpand(id: number): void {
    this.expandedOrderId = this.expandedOrderId === id ? null : id;
  }

  prevPage(): void {
    if (this.currentPage > 0) {
      this.currentPage--;
      this.loadOrders();
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) {
      this.currentPage++;
      this.loadOrders();
    }
  }

  confirmDelivery(event: Event, order: MyOrder): void {
    event.stopPropagation();
    this.confirmingOrderId = order.id;
    this.confirmErrorMsg = null;
    this.orderService.confirmDelivery(order.id).subscribe({
      next: () => {
        this.confirmingOrderId = null;
        this.loadOrders();
      },
      error: () => {
        this.confirmingOrderId = null;
        this.confirmErrorMsg = `Could not confirm delivery for order #${order.id}.`;
      }
    });
  }

  statusClass(status: string): string {
    const s = (status || '').toLowerCase();
    if (s.includes('deliver') || s.includes('complet')) return 'badge-complete';
    if (s.includes('ship')) return 'badge-shipped';
    if (s.includes('process') || s.includes('pending')) return 'badge-pending';
    if (s.includes('cancel')) return 'badge-cancel';
    return 'badge-default';
  }
}

import { Component, OnInit } from '@angular/core';
import { AdminService } from '../../services/admin.service';
import { AdminOrder } from '../../models/order.model';

@Component({
  selector: 'app-admin-orders',
  templateUrl: './admin-orders.component.html',
  styleUrls: ['./admin-orders.component.css']
})
export class AdminOrdersComponent implements OnInit {

  orders: AdminOrder[] = [];
  totalPages = 0;
  totalElements = 0;
  currentPage = 0;
  pageSize = 10;
  loading = true;
  expandedOrderId: number | null = null;
  shippingOrderId: number | null = null;
  shipErrorMsg: string | null = null;

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.loading = true;
    this.adminService.getOrders(this.currentPage, this.pageSize).subscribe({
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

  shipOrder(event: Event, order: AdminOrder): void {
    event.stopPropagation();
    this.shippingOrderId = order.id;
    this.shipErrorMsg = null;
    this.adminService.shipOrder(order.id).subscribe({
      next: () => {
        this.shippingOrderId = null;
        this.loadOrders();
      },
      error: () => {
        this.shippingOrderId = null;
        this.shipErrorMsg = `Failed to update order #${order.id}. It may no longer be in Processing status.`;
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

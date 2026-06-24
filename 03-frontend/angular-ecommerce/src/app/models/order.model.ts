export interface OrderItem {
  id: number;
  productId: number;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
}

export interface AdminOrder {
  id: number;
  orderTrackingNumber: string;
  totalQuantity: number;
  totalPrice: number;
  status: string;
  dateCreated: string;
  customerName: string;
  customerEmail: string;
  orderItems: OrderItem[];
}

export interface AdminOrderPage {
  content: AdminOrder[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface MyOrderItem {
  productId: number;
  productName: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
}

export interface MyOrder {
  id: number;
  orderTrackingNumber: string;
  totalQuantity: number;
  totalPrice: number;
  status: string;
  dateCreated: string;
  orderItems: MyOrderItem[];
}

export interface MyOrderPage {
  content: MyOrder[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}


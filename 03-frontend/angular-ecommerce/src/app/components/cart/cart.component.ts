import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { CartService } from '../../services/cart.service';
import { ToastService } from '../../services/toast.service';
import { CartItem } from '../../models/cart-item';

const PLACEHOLDER = 'assets/images/products/placeholder.png';

@Component({
  selector: 'app-cart',
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.css']
})
export class CartComponent implements OnInit, OnDestroy {
  items: CartItem[] = [];
  totalPrice = 0;
  totalQuantity = 0;

  private sub?: Subscription;

  constructor(
    private cartService: CartService,
    private toast: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.sub = this.cartService.cartItems$.subscribe(items => {
      this.items = items;
      this.totalPrice = this.cartService.getTotalPrice();
      this.totalQuantity = this.cartService.getTotalQuantity();
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  updateQty(productId: number, qty: number): void {
    if (qty < 1) {
      this.remove(productId);
    } else {
      this.cartService.updateQuantity(productId, qty);
    }
  }

  remove(productId: number): void {
    const name = this.items.find(i => i.product.id === productId)?.product.name;
    this.cartService.removeFromCart(productId);
    this.toast.show(name ? `${name} removed` : 'Item removed', 'fa-trash-can');
  }

  checkout(): void {
    this.router.navigate(['/checkout']);
  }

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (!img.src.endsWith(PLACEHOLDER)) {
      img.src = PLACEHOLDER;
    }
  }
}

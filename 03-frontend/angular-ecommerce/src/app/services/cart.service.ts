import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { CartItem } from '../models/cart-item';
import { Product } from '../models/product';

@Injectable({ providedIn: 'root' })
export class CartService {

  private items$ = new BehaviorSubject<CartItem[]>([]);
  cartItems$ = this.items$.asObservable();

  private currentUsername: string | null = null;

  // ── Persistence helpers ─────────────────────────────────────────────────

  private storageKey(username: string): string {
    return `cart_${username}`;
  }

  private persist(): void {
    if (this.currentUsername) {
      localStorage.setItem(
        this.storageKey(this.currentUsername),
        JSON.stringify(this.items$.getValue())
      );
    }
  }

  /**
   * Call on login/register.
   * Sets the active user and restores their previously saved cart.
   */
  loadCartForUser(username: string): void {
    this.currentUsername = username;
    const saved = localStorage.getItem(this.storageKey(username));
    if (saved) {
      try {
        this.items$.next(JSON.parse(saved) as CartItem[]);
      } catch {
        this.items$.next([]);
      }
    }
  }

  /**
   * Call on logout.
   * Wipes the in-memory cart but keeps the saved entry in localStorage
   * so it can be restored on the next login.
   */
  clearCartInMemory(): void {
    this.currentUsername = null;
    this.items$.next([]);
  }

  // ── Cart mutations ───────────────────────────────────────────────────────

  addToCart(product: Product, quantity: number = 1): void {
    const current = this.items$.getValue();
    const existing = current.find(i => i.product.id === product.id);
    if (existing) {
      existing.quantity += quantity;
      this.items$.next([...current]);
    } else {
      this.items$.next([...current, { product, quantity }]);
    }
    this.persist();
  }

  updateQuantity(productId: number, quantity: number): void {
    const current = this.items$.getValue();
    const item = current.find(i => i.product.id === productId);
    if (item) {
      item.quantity = quantity;
      this.items$.next([...current]);
    }
    this.persist();
  }

  removeFromCart(productId: number): void {
    this.items$.next(this.items$.getValue().filter(i => i.product.id !== productId));
    this.persist();
  }

  /**
   * Full clear — removes both the in-memory cart AND the persisted entry.
   * Call after a successful checkout so the cart doesn't reappear on next login.
   */
  clearCart(): void {
    if (this.currentUsername) {
      localStorage.removeItem(this.storageKey(this.currentUsername));
    }
    this.currentUsername = null;
    this.items$.next([]);
  }

  // ── Reads ────────────────────────────────────────────────────────────────

  getTotalPrice(): number {
    return this.items$.getValue().reduce((sum, i) => sum + i.product.unitPrice * i.quantity, 0);
  }

  getTotalQuantity(): number {
    return this.items$.getValue().reduce((sum, i) => sum + i.quantity, 0);
  }

  getItems(): CartItem[] {
    return this.items$.getValue();
  }
}

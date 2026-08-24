import { Component, OnInit } from '@angular/core';
import { AuthService } from './services/auth.service';
import { CartService } from './services/cart.service';
import { ToastService } from './services/toast.service';

@Component({
  selector: 'app-root',
  template: `
    <a class="skip-link" href="#main">Skip to content</a>

    <div class="app-shell">
      <app-navbar></app-navbar>

      <main id="main" class="main-content" tabindex="-1">
        <router-outlet></router-outlet>
      </main>

      <footer class="site-footer">
        <div class="container-page">
          <div class="row gy-4">
            <div class="col-lg-5">
              <div class="footer-brand mb-2">
                <i class="fas fa-store me-2"></i>ShopEasy
              </div>
              <p class="mb-0" style="max-width: 34ch;">
                Books, mugs, mousepads and luggage tags for people who like
                good things at fair prices.
              </p>
            </div>

            <div class="col-6 col-lg-3">
              <div class="fw-semibold text-white mb-2">Shop</div>
              <ul class="footer-links flex-column">
                <li><a routerLink="/products">All products</a></li>
                <li><a routerLink="/cart">Your cart</a></li>
                <li><a routerLink="/my-orders">Your orders</a></li>
              </ul>
            </div>

            <div class="col-6 col-lg-4">
              <div class="fw-semibold text-white mb-2">Help</div>
              <ul class="footer-links flex-column">
                <li><span><i class="fas fa-truck-fast me-2"></i>Free shipping, always</span></li>
                <li><span><i class="fas fa-rotate-left me-2"></i>30-day returns</span></li>
                <li><span><i class="fas fa-lock me-2"></i>Secure checkout</span></li>
              </ul>
            </div>
          </div>

          <hr class="footer-rule" />

          <div class="d-flex flex-wrap justify-content-between gap-2">
            <span>&copy; {{ year }} ShopEasy. All rights reserved.</span>
            <span>Built with Angular &amp; Spring Boot.</span>
          </div>
        </div>
      </footer>
    </div>

    <!-- Transient confirmations (add to cart, etc.) -->
    <div class="toast-stack" aria-live="polite" aria-atomic="true">
      <div class="toast-item" *ngFor="let t of toastService.toasts | async">
        <i class="fas" [ngClass]="t.icon"></i>
        <span>{{ t.message }}</span>
      </div>
    </div>
  `,
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {

  readonly year = new Date().getFullYear();

  constructor(
    private authService: AuthService,
    private cartService: CartService,
    public toastService: ToastService
  ) {}

  ngOnInit(): void {
    // If the user is already logged in (page refresh / new tab), restore their cart.
    const username = this.authService.getUsername();
    if (username && this.authService.isLoggedIn()) {
      this.cartService.loadCartForUser(username);
    }
  }
}

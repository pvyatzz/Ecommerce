import { Component, OnInit } from '@angular/core';
import { AuthService } from './services/auth.service';
import { CartService } from './services/cart.service';

@Component({
  selector: 'app-root',
  template: `
    <app-navbar></app-navbar>
    <main class="main-content">
      <router-outlet></router-outlet>
    </main>
    <footer class="site-footer">
      <div class="container text-center">
        <p class="mb-0">&copy; 2026 ShopEasy. All rights reserved.</p>
      </div>
    </footer>
  `,
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {

  constructor(private authService: AuthService, private cartService: CartService) {}

  ngOnInit(): void {
    // If the user is already logged in (page refresh / new tab), restore their cart.
    const username = this.authService.getUsername();
    if (username && this.authService.isLoggedIn()) {
      this.cartService.loadCartForUser(username);
    }
  }
}

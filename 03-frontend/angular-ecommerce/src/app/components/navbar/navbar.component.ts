import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit, OnDestroy {
  cartCount = 0;
  searchKeyword = '';

  /** Mobile nav sheet. Driven from Angular — Bootstrap's JS is not bundled. */
  menuOpen = false;
  scrolled = false;

  private subs = new Subscription();

  constructor(
    public authService: AuthService,
    private cartService: CartService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.subs.add(
      this.cartService.cartItems$.subscribe(items => {
        this.cartCount = items.reduce((sum, i) => sum + i.quantity, 0);
      })
    );

    // Navigating away should always leave the sheet closed.
    this.subs.add(
      this.router.events
        .pipe(filter(e => e instanceof NavigationEnd))
        .subscribe(() => this.closeMenu())
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    document.body.classList.remove('no-scroll');
  }

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled = window.scrollY > 8;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeMenu();
  }

  toggleMenu(): void {
    this.setMenu(!this.menuOpen);
  }

  closeMenu(): void {
    this.setMenu(false);
  }

  private setMenu(open: boolean): void {
    this.menuOpen = open;
    // Stop the page behind the sheet from scrolling under the user's thumb.
    document.body.classList.toggle('no-scroll', open);
  }

  search(): void {
    const kw = this.searchKeyword.trim();
    if (kw) {
      this.router.navigate(['/products/search', kw]);
      this.searchKeyword = '';
      this.closeMenu();
    }
  }

  logout(): void {
    this.closeMenu();
    this.authService.logout();
    this.router.navigate(['/']);
  }
}

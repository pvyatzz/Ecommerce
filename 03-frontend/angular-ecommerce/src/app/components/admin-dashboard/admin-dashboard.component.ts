import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit, OnDestroy {

  /** Off-canvas sidebar state. Below lg the sidebar is a drawer. */
  drawerOpen = false;

  private sub?: Subscription;

  constructor(public authService: AuthService, private router: Router) {}

  ngOnInit(): void {
    this.sub = this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe(() => this.closeDrawer());
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    document.body.classList.remove('no-scroll');
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeDrawer();
  }

  toggleDrawer(): void {
    this.setDrawer(!this.drawerOpen);
  }

  closeDrawer(): void {
    this.setDrawer(false);
  }

  private setDrawer(open: boolean): void {
    this.drawerOpen = open;
    document.body.classList.toggle('no-scroll', open);
  }

  logout(): void {
    this.closeDrawer();
    this.authService.logout();
    this.router.navigate(['/']);
  }
}

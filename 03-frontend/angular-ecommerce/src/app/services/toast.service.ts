import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface Toast {
  id: number;
  message: string;
  icon: string;
}

/**
 * Tiny transient-notification store. Rendered once by AppComponent so any
 * component can confirm an action without owning its own UI.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {

  private nextId = 0;
  private toasts$ = new BehaviorSubject<Toast[]>([]);
  toasts = this.toasts$.asObservable();

  show(message: string, icon: string = 'fa-circle-check', durationMs: number = 2400): void {
    const toast: Toast = { id: this.nextId++, message, icon };
    this.toasts$.next([...this.toasts$.getValue(), toast]);
    setTimeout(() => this.dismiss(toast.id), durationMs);
  }

  dismiss(id: number): void {
    this.toasts$.next(this.toasts$.getValue().filter(t => t.id !== id));
  }
}

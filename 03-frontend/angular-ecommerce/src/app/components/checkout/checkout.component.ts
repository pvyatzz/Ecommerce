import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { CartService } from '../../services/cart.service';
import { ProductService } from '../../services/product.service';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.css']
})
export class CheckoutComponent implements OnInit {

  step = 1;
  totalSteps = 4;

  customerForm!: FormGroup;
  shippingForm!: FormGroup;
  billingForm!: FormGroup;
  paymentForm!: FormGroup;

  shippingCountries: any[] = [];
  shippingStates: any[] = [];
  billingStates: any[] = [];
  sameAsShipping = false;

  loading = false;
  submitted = false;
  trackingNumber = '';
  totalPrice = 0;
  totalQuantity = 0;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private cartService: CartService,
    private productService: ProductService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.productService.getCountries().subscribe(c => this.shippingCountries = c);

    this.cartService.cartItems$.subscribe(() => {
      this.totalPrice = this.cartService.getTotalPrice();
      this.totalQuantity = this.cartService.getTotalQuantity();
    });

    this.customerForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName:  ['', Validators.required],
      email:     [{ value: this.authService.getEmail() ?? '', disabled: true }, [Validators.required, Validators.email]]
    });

    this.shippingForm = this.fb.group({
      street:  ['', Validators.required],
      city:    ['', Validators.required],
      country: ['', Validators.required],
      state:   ['', Validators.required],
      zipCode: ['', [Validators.required, Validators.pattern(/^\d{5}(-\d{4})?$/)]]
    });

    this.billingForm = this.fb.group({
      street:  ['', Validators.required],
      city:    ['', Validators.required],
      country: ['', Validators.required],
      state:   ['', Validators.required],
      zipCode: ['', [Validators.required, Validators.pattern(/^\d{5}(-\d{4})?$/)]]
    });

    this.paymentForm = this.fb.group({
      cardName:   ['', Validators.required],
      cardNumber: ['', [Validators.required, Validators.pattern(/^\d{16}$/)]],
      expiry:     ['', [Validators.required, Validators.pattern(/^(0[1-9]|1[0-2])\/\d{2}$/)]],
      cvv:        ['', [Validators.required, Validators.pattern(/^\d{3,4}$/)]]
    });
  }

  get stepTitle(): string {
    const titles: Record<number, string> = {
      1: 'Customer Information',
      2: 'Shipping Address',
      3: 'Billing Address',
      4: 'Payment Details'
    };
    return titles[this.step];
  }

  get stepIcon(): string {
    const icons: Record<number, string> = {
      1: 'fa-user',
      2: 'fa-shipping-fast',
      3: 'fa-file-invoice',
      4: 'fa-credit-card'
    };
    return icons[this.step];
  }

  onShippingCountryChange(): void {
    const code = this.shippingForm.get('country')?.value;
    if (code) {
      this.productService.getStatesByCountryCode(code).subscribe(s => {
        this.shippingStates = s;
        this.shippingForm.get('state')?.setValue('');
      });
    }
  }

  onBillingCountryChange(): void {
    const code = this.billingForm.get('country')?.value;
    if (code) {
      this.productService.getStatesByCountryCode(code).subscribe(s => {
        this.billingStates = s;
        this.billingForm.get('state')?.setValue('');
      });
    }
  }

  toggleSameAsShipping(): void {
    this.sameAsShipping = !this.sameAsShipping;
    if (this.sameAsShipping) {
      const sv = this.shippingForm.value;
      this.billingForm.patchValue(sv);
      this.billingStates = [...this.shippingStates];
      this.billingForm.disable();
    } else {
      this.billingForm.enable();
    }
  }

  currentForm(): FormGroup {
    const map: Record<number, FormGroup> = {
      1: this.customerForm,
      2: this.shippingForm,
      3: this.billingForm,
      4: this.paymentForm
    };
    return map[this.step];
  }

  next(): void {
    const form = this.currentForm();
    if (form.invalid) { form.markAllAsTouched(); return; }
    if (this.step < this.totalSteps) { this.step++; }
  }

  back(): void {
    if (this.step > 1) { this.step--; }
  }

  placeOrder(): void {
    if (this.paymentForm.invalid) { this.paymentForm.markAllAsTouched(); return; }
    this.loading = true;

    const cv = this.customerForm.getRawValue();
    const billing = this.sameAsShipping ? this.shippingForm.getRawValue() : this.billingForm.getRawValue();

    const purchase = {
      customer: { firstName: cv.firstName, lastName: cv.lastName, email: cv.email },
      shippingAddress: this.shippingForm.value,
      billingAddress: billing,
      order: { totalPrice: this.totalPrice, totalQuantity: this.totalQuantity },
      orderItems: this.cartService.getItems().map(i => ({
        imageUrl: i.product.imageUrl,
        unitPrice: i.product.unitPrice,
        quantity: i.quantity,
        productId: i.product.id
      }))
    };

    this.http.post<any>(`${environment.apiUrl}/checkout/purchase`, purchase).subscribe({
      next: res => {
        this.trackingNumber = res.orderTrackingNumber;
        this.submitted = true;
        this.cartService.clearCart();
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        alert('Order failed. Please try again.');
      }
    });
  }

  formatCardNumber(event: any): void {
    let v = event.target.value.replace(/\D/g, '').substring(0, 16);
    this.paymentForm.get('cardNumber')?.setValue(v, { emitEvent: false });
  }

  formatExpiry(event: any): void {
    let v = event.target.value.replace(/\D/g, '').substring(0, 4);
    if (v.length >= 3) v = v.substring(0, 2) + '/' + v.substring(2);
    this.paymentForm.get('expiry')?.setValue(v, { emitEvent: false });
  }

  maskCard(): string {
    const n = this.paymentForm.get('cardNumber')?.value ?? '';
    return n.length === 16 ? '**** **** **** ' + n.slice(-4) : n;
  }

  /**
   * Card number for the preview panel: digits typed so far, the rest filled
   * with bullets, grouped in fours. Escaped as • rather than a literal
   * bullet so the glyph can't be mangled by a file-encoding round-trip.
   */
  get cardDisplay(): string {
    const typed: string = this.paymentForm?.get('cardNumber')?.value ?? '';
    const padded = (typed + '\u2022'.repeat(16)).slice(0, 16);
    return padded.replace(/(.{4})/g, '$1 ').trim();
  }
}

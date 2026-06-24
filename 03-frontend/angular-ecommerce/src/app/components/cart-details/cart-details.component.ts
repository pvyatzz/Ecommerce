import { Component, OnInit } from '@angular/core';
import { CartService } from 'src/app/services/cart.service';
import { CartItem } from 'src/app/common/cart-item';

@Component({
  selector: 'app-cart-details',
  templateUrl: './cart-details.component.html',
  styleUrls: ['./cart-details.component.css']
})
export class CartDetailsComponent implements OnInit {


  cartItems: CartItem[] = [];
  totalPrice = 0.00;
  totalQuantity = 0;

  constructor(private cartService: CartService) { }

  ngOnInit(): void {
    this.listCartDetails();
  }

  listCartDetails() {

    // get cart items
    this.cartItems = this.cartService.cartItems;

    // subscribe to total price
    this.cartService.totalPrice.subscribe(
      data => this.totalPrice = data
    );

    // subscribe to total quantity
    this.cartService.totalQuantity.subscribe(
      data => this.totalQuantity = data
    );

    // compute totals
    this.cartService.computeCartTotals();
  }
  
  incrementQuantity(theCartItem: CartItem) {
    this.cartService.addToCart(theCartItem);
  }

  decrementQuantity(theCartItem: CartItem) {
    this.cartService.decrementQuantity(theCartItem);
  }
  remove(theCartItem: CartItem) {
  this.cartService.remove(theCartItem);
 }
}
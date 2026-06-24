package com.example.demo.service;

import com.example.demo.dto.PurchaseResponse;
import com.example.demo.dto.Purchase;


public interface CheckoutService {
    PurchaseResponse placeOrder(Purchase purchase);
}

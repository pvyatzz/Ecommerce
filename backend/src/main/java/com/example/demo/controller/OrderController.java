package com.example.demo.controller;

import com.example.demo.dao.OrderRepository;
import com.example.demo.dao.UserRepository;
import com.example.demo.entity.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;

    public OrderController(OrderRepository orderRepository, UserRepository userRepository) {
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
    }

    /** Resolve the JWT principal (username) to the registered email stored in the users table. */
    private String resolveEmail() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username)
                .map(u -> u.getEmail())
                .orElse(username); // fallback: treat principal as email (shouldn't happen)
    }

    // ── GET /api/orders/my-orders?page=0&size=5 ─────────────────────────────
    @GetMapping("/my-orders")
    @Transactional(readOnly = true)
    public Map<String, Object> getMyOrders(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size) {

        String email = resolveEmail();
        Pageable pageable = PageRequest.of(page, size);
        Page<Order> orderPage = orderRepository.findByCustomer_EmailOrderByDateCreatedDesc(email, pageable);

        List<Map<String, Object>> orders = orderPage.getContent().stream()
                .map(this::toMyOrderDto)
                .collect(Collectors.toList());

        return Map.of(
                "content", orders,
                "totalElements", orderPage.getTotalElements(),
                "totalPages", orderPage.getTotalPages(),
                "number", orderPage.getNumber(),
                "size", orderPage.getSize()
        );
    }

    // ── PATCH /api/orders/{id}/confirm-delivery ──────────────────────────────
    @PatchMapping("/{id}/confirm-delivery")
    @Transactional
    public ResponseEntity<?> confirmDelivery(@PathVariable Long id) {
        String email = resolveEmail();

        return orderRepository.findById(id).map(order -> {
            // Verify the order belongs to the authenticated user
            if (order.getCustomer() == null || !email.equals(order.getCustomer().getEmail())) {
                return ResponseEntity.status(403).<Object>build();
            }
            if (!"Shipped".equals(order.getStatus())) {
                return ResponseEntity.<Object>badRequest()
                        .body(Map.of("message", "Order must be in Shipped status to confirm delivery."));
            }
            order.setStatus("Delivered");
            orderRepository.save(order);
            return ResponseEntity.<Object>ok(Map.of("status", "Delivered"));
        }).orElse(ResponseEntity.notFound().<Object>build());
    }

    private Map<String, Object> toMyOrderDto(Order o) {
        List<Map<String, Object>> items = o.getOrderItems().stream().map(item -> Map.<String, Object>of(
                "id", item.getId(),
                "productId", item.getProductId() != null ? item.getProductId() : 0,
                "imageUrl", item.getImageUrl() != null ? item.getImageUrl() : "",
                "unitPrice", item.getUnitPrice() != null ? item.getUnitPrice() : BigDecimal.ZERO,
                "quantity", item.getQuantity()
        )).collect(Collectors.toList());

        return Map.of(
                "id", o.getId(),
                "orderTrackingNumber", o.getOrderTrackingNumber() != null ? o.getOrderTrackingNumber() : "",
                "totalQuantity", o.getTotalQuantity(),
                "totalPrice", o.getTotalPrice() != null ? o.getTotalPrice() : BigDecimal.ZERO,
                "status", o.getStatus() != null ? o.getStatus() : "",
                "dateCreated", o.getDateCreated() != null ? o.getDateCreated() : "",
                "orderItems", items
        );
    }
}

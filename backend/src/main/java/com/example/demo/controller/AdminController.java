package com.example.demo.controller;

import com.example.demo.dao.OrderRepository;
import com.example.demo.dao.ProductCategoryRepository;
import com.example.demo.dao.ProductRepository;
import com.example.demo.entity.Order;
import com.example.demo.entity.OrderItem;
import com.example.demo.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final ProductCategoryRepository categoryRepository;

    public AdminController(OrderRepository orderRepository,
                           ProductRepository productRepository,
                           ProductCategoryRepository categoryRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
    }

    // ─── Orders ─────────────────────────────────────────────────────────────

    @GetMapping("/orders")
    @Transactional(readOnly = true)
    public Map<String, Object> getOrders(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by("dateCreated").descending());
        Page<Order> orderPage = orderRepository.findAll(pageable);

        List<Map<String, Object>> orders = orderPage.getContent().stream()
                .map(this::toOrderDto)
                .collect(Collectors.toList());

        return Map.of(
                "content", orders,
                "totalElements", orderPage.getTotalElements(),
                "totalPages", orderPage.getTotalPages(),
                "number", orderPage.getNumber(),
                "size", orderPage.getSize()
        );
    }

    @GetMapping("/orders/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getOrder(@PathVariable Long id) {
        return orderRepository.findById(id)
                .map(o -> ResponseEntity.ok(toOrderDto(o)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/orders/{id}/ship")
    @Transactional
    public ResponseEntity<?> shipOrder(@PathVariable Long id) {
        return orderRepository.findById(id).map(order -> {
            // Treat null status as "Processing" for orders created before the status fix
            String status = order.getStatus();
            if (status != null && !"Processing".equals(status)) {
                return ResponseEntity.<Object>badRequest()
                        .body(Map.of("message", "Order must be in Processing status to ship."));
            }
            order.setStatus("Shipped");
            orderRepository.save(order);
            return ResponseEntity.<Object>ok(toOrderDto(order));
        }).orElse(ResponseEntity.notFound().<Object>build());
    }

    private Map<String, Object> toOrderDto(Order o) {
        String customerName = "";
        String customerEmail = "";
        if (o.getCustomer() != null) {
            customerName = o.getCustomer().getFirstName() + " " + o.getCustomer().getLastName();
            customerEmail = o.getCustomer().getEmail();
        }

        List<Map<String, Object>> items = o.getOrderItems().stream().map(item -> Map.<String, Object>of(
                "id", item.getId(),
                "productId", item.getProductId() != null ? item.getProductId() : 0,
                "imageUrl", item.getImageUrl() != null ? item.getImageUrl() : "",
                "unitPrice", item.getUnitPrice(),
                "quantity", item.getQuantity()
        )).collect(Collectors.toList());

        return Map.of(
                "id", o.getId(),
                "orderTrackingNumber", o.getOrderTrackingNumber() != null ? o.getOrderTrackingNumber() : "",
                "totalQuantity", o.getTotalQuantity(),
                "totalPrice", o.getTotalPrice() != null ? o.getTotalPrice() : BigDecimal.ZERO,
                "status", o.getStatus() != null ? o.getStatus() : "",
                "dateCreated", o.getDateCreated() != null ? o.getDateCreated() : new Date(),
                "customerName", customerName,
                "customerEmail", customerEmail,
                "orderItems", items
        );
    }

    // ─── Products ────────────────────────────────────────────────────────────

    @PostMapping("/products")
    public ResponseEntity<Product> createProduct(@RequestBody Product product) {
        product.setId(null); // ensure insert, not update
        Product saved = productRepository.save(product);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/products/{id}")
    public ResponseEntity<Product> updateProduct(@PathVariable Long id,
                                                  @RequestBody Product product) {
        return productRepository.findById(id).map(existing -> {
            product.setId(id);
            return ResponseEntity.ok(productRepository.save(product));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/products/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable Long id) {
        return productRepository.findById(id).map(p -> {
            p.setActive(false);
            productRepository.save(p);
            return ResponseEntity.ok().<Void>build();
        }).orElse(ResponseEntity.notFound().build());
    }
}

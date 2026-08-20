# Full-Stack E-Commerce Application

A full-stack e-commerce web application built with an **Angular 14** single-page frontend and a **Spring Boot 4** REST API backend, backed by **MySQL** and secured with **JWT authentication**. Users can browse a product catalog, manage a shopping cart, check out, and view order history. An admin panel allows privileged users to manage products and view all orders.

---

## Table of Contents

1. [Tech Stack](#1-tech-stack)
2. [How It Works](#2-how-it-works)
3. [Frontend — Angular 14](#3-frontend--angular-14)
4. [Backend — Spring Boot 4](#4-backend--spring-boot-4)
5. [Database Schema](#5-database-schema)
6. [What to Improve](#6-what-to-improve)
7. [Deployment](#7-deployment)

---

## 1. Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Frontend | Angular | 14.0.0 |
| UI Framework | Bootstrap + ng-bootstrap | 5 / 13 |
| Icons | Font Awesome | 6 |
| Reactive State | RxJS | 7.5 |
| Backend | Spring Boot | 4.0.2 |
| ORM | Spring Data JPA / Hibernate | — |
| REST | Spring Data REST + Spring MVC | — |
| Security | Spring Security + JWT (jjwt 0.12.3) | — |
| Database | MySQL | 8+ |
| Build Tool (BE) | Maven | — |
| Build Tool (FE) | Angular CLI | 14 |
| Language (FE) | TypeScript | 4.7 |
| Language (BE) | Java | 17 |

---

## 2. How It Works

### High-Level Architecture

```
Browser
  │
  └─► Angular SPA (localhost:4200)
          │  HTTP requests with JWT in Authorization header
          └─► Spring Boot REST API (localhost:8080/api)
                    │
                    ├─► Spring Security (JWT filter + role checks)
                    ├─► Spring Data JPA (repositories)
                    └─► MySQL Database (full-stack-ecommerce)
```

### Authentication Flow

1. User submits registration or login form in the Angular `login` / `register` components.
2. Angular `AuthService` posts to `/api/auth/register` or `/api/auth/login`.
3. Backend `AuthController` authenticates the user, generates a signed JWT (24-hour expiry, HMAC-SHA), and returns it alongside username, email, and role.
4. `AuthService` stores the JWT, username, email, and role in **localStorage**.
5. `AuthInterceptor` (HTTP interceptor) automatically appends `Authorization: Bearer <token>` to every outgoing HTTP request.
6. On each protected request, the backend `JwtAuthFilter` extracts and validates the token, then populates the Spring Security context.
7. On logout, `AuthService` clears localStorage and invokes `CartService.clearCartInMemory()` to wipe the in-memory cart state.

### Cart Persistence

- `CartService` stores cart items in **localStorage under a key scoped to the username** (e.g., `cart_john`).
- On login, `CartService.loadCartForUser(username)` restores the saved cart from localStorage and emits updates via the `cartItems$` observable.
- On logout, only the in-memory cart is cleared; the localStorage cart survives for the next login session.

### Checkout Flow

1. Authenticated user navigates to `/checkout` (guarded by `AuthGuard`).
2. A four-section reactive form collects customer info, shipping address, billing address, and payment details.
3. Country/state dropdowns are populated from `/api/countries` and `/api/states/search/findByCountryCode`.
4. On submit, `CheckoutService.placeOrder(purchase)` posts to `/api/checkout/purchase`.
5. `CheckoutServiceImpl` on the backend:
   - Generates a UUID-based order tracking number.
   - Looks up or creates a `Customer` record by email.
   - Saves billing and shipping `Address` entities.
   - Associates `OrderItem` records with the `Order`.
   - Enforces the customer email to match the authenticated user's email (prevents order spoofing).
6. The response contains the `orderTrackingNumber`, displayed to the user as confirmation.

### Order History Flow

1. Authenticated user navigates to `/my-orders` (guarded by `AuthGuard`).
2. `OrderService.getMyOrders(page, size)` calls `GET /api/orders/my-orders`.
3. The backend `OrderController` extracts the authenticated username from the JWT, looks up the associated email, and returns only that user's orders — preventing horizontal privilege escalation (IDOR).
4. Results are paginated (5 per page) and display tracking numbers, totals, status, and individual items.

### Admin Flow

1. Users with `ROLE_ADMIN` see an **Admin** link in the navbar.
2. `/admin` routes are guarded by `AdminGuard`, which checks `AuthService.isAdmin()`.
3. **Admin Orders** (`/admin/orders`): fetches all orders via `GET /api/admin/orders`, paginated and sorted newest-first.
4. **Admin Products** (`/admin/products`): full CRUD — create, update, or soft-delete products via `POST/PUT/DELETE /api/admin/products`.

---

## 3. Frontend — Angular 14

### Components

| Component | Route | Purpose |
|---|---|---|
| `navbar` | (global) | Top navigation bar — logo, search input, cart icon with item count badge, login/logout/admin links |
| `product-list` | `/`, `/products`, `/products/category/:id`, `/products/search/:keyword` | Paginated product grid; filters by category or keyword; page size 20 |
| `product-detail` | `/products/:id` | Single product page — image, description, price, stock, add-to-cart button |
| `product-category-menu` | (sidebar) | Lists all product categories; clicking navigates to the filtered product list |
| `search` | (navbar) | Search bar; navigates to `/products/search/:keyword` on submit |
| `cart` | `/cart` | Full cart view — item list, quantity controls (+/−), remove button, subtotal, and total |
| `cart-details` | (nested) | Extended cart info with shipping/tax breakdown |
| `cart-status` | (global) | Mini cart icon in navbar showing total item count (subscribes to `cartItems$` observable) |
| `checkout` | `/checkout` | Four-section reactive form: customer info → shipping → billing → payment; country/state dropdowns |
| `login` | `/login` | Login form — username (min 6 chars), password; displays error messages |
| `register` | `/register` | Registration form — username, email, password |
| `order-history` | `/my-orders` | Paginated list of the authenticated user's past orders with item details |
| `admin-dashboard` | `/admin` | Admin parent component hosting nested routes |
| `admin-orders` | `/admin/orders` | Table of all orders — customer name, email, total, status, date, items |
| `admin-products` | `/admin/products` | Product CRUD table — create new, edit existing, soft-delete |

### Services

| Service | Responsibilities |
|---|---|
| `ProductService` | Fetches products (paginated, by category, by keyword), single product, and product categories from Spring Data REST endpoints |
| `CartService` | Manages in-memory cart state with localStorage persistence per user; exposes `cartItems$` observable; handles add, remove, update quantity, total calculations |
| `AuthService` | Handles register/login/logout; stores JWT and user info in localStorage; exposes `isLoggedIn()`, `isAdmin()`, `getRole()`, `getUsername()`; integrates with `CartService` on login/logout |
| `CheckoutService` | Posts the `Purchase` payload (customer, addresses, order, items) to `/api/checkout/purchase` |
| `OrderService` | Fetches the authenticated user's paginated order history from `/api/orders/my-orders` |
| `AdminService` | Admin-only CRUD — get all orders, get order by id, create/update/delete products via `/api/admin/**` endpoints |
| `Luv2ShopFormService` | Provides country and state lists (with caching), credit card month/year arrays for the checkout form |
| `AuthInterceptor` | HTTP interceptor — injects `Authorization: Bearer <token>` header on every outgoing request if the user is authenticated |

### Routes

| Path | Component | Guard |
|---|---|---|
| `` (empty) | `ProductListComponent` | — |
| `/products` | `ProductListComponent` | — |
| `/products/category/:id` | `ProductListComponent` | — |
| `/products/search/:keyword` | `ProductListComponent` | — |
| `/products/:id` | `ProductDetailComponent` | — |
| `/cart` | `CartComponent` | — |
| `/checkout` | `CheckoutComponent` | `AuthGuard` |
| `/my-orders` | `OrderHistoryComponent` | `AuthGuard` |
| `/login` | `LoginComponent` | — |
| `/register` | `RegisterComponent` | — |
| `/admin` | `AdminDashboardComponent` | `AdminGuard` |
| `/admin/orders` | `AdminOrdersComponent` | `AdminGuard` |
| `/admin/products` | `AdminProductsComponent` | `AdminGuard` |
| `**` | redirect → `/` | — |

### Guards

| Guard | Logic |
|---|---|
| `AuthGuard` | Calls `AuthService.isLoggedIn()`. If `false`, redirects to `/login`. Protects `/checkout` and `/my-orders`. |
| `AdminGuard` | Calls `AuthService.isAdmin()` (checks `role === 'ROLE_ADMIN'`). If `false`, redirects to `/`. Protects all `/admin/**` routes. |

---

## 4. Backend — Spring Boot 4

### Entities & Relationships

| Entity | Table | Key Fields |
|---|---|---|
| `User` | `users` | `id`, `username` (unique), `email` (unique), `password` (BCrypt), `role` |
| `ProductCategory` | `product_category` | `id`, `categoryName` |
| `Product` | `product` | `id`, `sku`, `name`, `description`, `unitPrice`, `imageUrl`, `active`, `unitsInStock`, `category` (FK) |
| `Customer` | `customer` | `id`, `firstName`, `lastName`, `email` |
| `Order` | `orders` | `id`, `orderTrackingNumber`, `totalPrice`, `totalQuantity`, `status`, `customer` (FK), `billingAddress` (FK), `shippingAddress` (FK) |
| `OrderItem` | `order_item` | `id`, `productId`, `quantity`, `unitPrice`, `imageUrl`, `order` (FK) |
| `Address` | `address` | `id`, `street`, `city`, `state`, `country`, `zipCode` |
| `Country` | `country` | `id`, `code`, `name` |
| `State` | `state` | `id`, `name`, `country` (FK) |

**Relationship summary:**
- `User` is decoupled from `Customer`; they are linked only by matching email at checkout time.
- `Customer` → `Order`: one-to-many.
- `Order` → `OrderItem`: one-to-many.
- `Order` → `Address`: two one-to-one relationships (billing, shipping).
- `Product` → `ProductCategory`: many-to-one.
- `Country` → `State`: one-to-many.

### REST API

#### Authentication — `/api/auth`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new user (`username`, `email`, `password`). Returns JWT + user info. |
| `POST` | `/api/auth/login` | Public | Authenticate with `username` + `password`. Returns JWT + user info. |

#### Products — `/api/products` (Spring Data REST, read-only)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/products?page=0&size=20` | Public | Paginated product list |
| `GET` | `/api/products/{id}` | Public | Single product details |
| `GET` | `/api/products/search/findByCategoryId?id=1&page=0&size=20` | Public | Filter by category |
| `GET` | `/api/products/search/findByNameContaining?name=Java` | Public | Search by name |

#### Product Categories — `/api/product-category` (Spring Data REST, read-only)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/product-category` | Public | List all categories |
| `GET` | `/api/product-category/{id}` | Public | Single category |

#### Countries & States — `/api/countries`, `/api/states` (Spring Data REST, read-only)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/countries` | Public | List all countries |
| `GET` | `/api/states/search/findByCountryCode?code=US` | Public | States for a country |

#### Checkout — `/api/checkout`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/checkout/purchase` | Authenticated | Place an order. Customer email is enforced to match the JWT subject. Returns `orderTrackingNumber`. |

#### Order History — `/api/orders`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/orders/my-orders?page=0&size=5` | Authenticated | Returns only the authenticated user's orders (scoped by email). |

#### Admin — `/api/admin`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/admin/orders?page=0&size=10` | `ROLE_ADMIN` | All orders, sorted newest-first, paginated |
| `GET` | `/api/admin/orders/{id}` | `ROLE_ADMIN` | Single order with full item details |
| `POST` | `/api/admin/products` | `ROLE_ADMIN` | Create a new product |
| `PUT` | `/api/admin/products/{id}` | `ROLE_ADMIN` | Update an existing product |
| `DELETE` | `/api/admin/products/{id}` | `ROLE_ADMIN` | Soft-delete a product (sets `active = false`) |

### Security Rules (`SecurityConfig.java`)

| Path Pattern | Method | Required Role |
|---|---|---|
| `/api/auth/**` | POST | Public |
| `/api/products/**` | GET | Public |
| `/api/product-category/**` | GET | Public |
| `/api/countries/**` | GET | Public |
| `/api/states/**` | GET | Public |
| `/api/checkout/**` | POST | Authenticated (any role) |
| `/api/orders/**` | GET | Authenticated (any role) |
| `/api/admin/**` | All | `ROLE_ADMIN` only |
| All other paths | All | Authenticated |

### JWT Configuration

- **Secret:** Defined in `application.properties` under key `jwt.secret` (hex-encoded HMAC-SHA key).
- **Expiry:** 86 400 000 ms = **24 hours** (configured in `application.properties` as `jwt.expiration`).
- **Signing algorithm:** HMAC-SHA (handled by `JwtUtil.java`).
- **Claims:** `sub` (username), `iat` (issued-at), `exp` (expiry), `role` (custom claim).
- **Passwords:** BCrypt via Spring Security's `BCryptPasswordEncoder`.
- **CORS:** Allows `http://localhost:4200`, methods GET / POST / PUT / DELETE / OPTIONS, exposes `Authorization` header.

---

## 5. Database Schema

The MySQL database is named `full-stack-ecommerce`. DDL is auto-managed by Hibernate (`spring.jpa.hibernate.ddl-auto=update`). Seed data is in `db-scripts/`.

```
users
  ├─ id (PK)
  ├─ username (UNIQUE)
  ├─ email (UNIQUE)
  ├─ password (BCrypt hash)
  └─ role  (e.g. ROLE_USER, ROLE_ADMIN)

product_category
  ├─ id (PK)
  └─ category_name

product
  ├─ id (PK)
  ├─ sku
  ├─ name
  ├─ description
  ├─ unit_price
  ├─ image_url
  ├─ active
  ├─ units_in_stock
  ├─ date_created
  ├─ last_updated
  └─ category_id (FK → product_category)

customer
  ├─ id (PK)
  ├─ first_name
  ├─ last_name
  └─ email (used to link with users.email)

address
  ├─ id (PK)
  ├─ street
  ├─ city
  ├─ state
  ├─ country
  └─ zip_code

orders
  ├─ id (PK)
  ├─ order_tracking_number (UUID)
  ├─ total_price
  ├─ total_quantity
  ├─ status  (currently always "pending")
  ├─ date_created
  ├─ last_updated
  ├─ customer_id (FK → customer)
  ├─ billing_address_id (FK → address)
  └─ shipping_address_id (FK → address)

order_item
  ├─ id (PK)
  ├─ product_id
  ├─ quantity
  ├─ unit_price
  ├─ image_url
  └─ order_id (FK → orders)

country
  ├─ id (PK)
  ├─ code
  └─ name

state
  ├─ id (PK)
  ├─ name
  └─ country_id (FK → country)
```

---

## 6. What to Improve

### 1. JWT Secret Hardcoded in `application.properties`

**Problem:** `jwt.secret` is stored in plain text in `backend/src/main/resources/application.properties` and committed to version control. Anyone with repository access has the signing key.

**Impact:** An attacker with the secret can forge arbitrary JWTs for any user, including admins.

**Fix:**
- Move the secret to an **environment variable** or a secrets manager (e.g., AWS Secrets Manager, HashiCorp Vault).
- In `application.properties`, reference it as:
  ```properties
  jwt.secret=${JWT_SECRET}
  ```
- Update `JwtUtil.java` — no code change needed if it reads from `@Value("${jwt.secret}")`.
- Apply the same pattern to `spring.datasource.username` and `spring.datasource.password`.

**Files:** `backend/src/main/resources/application.properties`, `backend/src/main/java/com/example/demo/security/JwtUtil.java`

---

### 2. No Input Validation (`@Valid`) on Request Bodies

**Problem:** Controller methods in `AuthController.java` and `CheckoutController.java` accept `@RequestBody` objects without `@Valid` or `@Validated` annotations. There are no `@NotBlank`, `@Email`, `@Size` constraints on the DTO fields.

**Impact:** Malformed or empty requests (e.g., blank username, invalid email format, negative prices) reach the service layer and database. This can cause cryptic 500 errors instead of clean 400 responses, and leaves the data layer as the only validation barrier.

**Fix:**
- Add Bean Validation annotations to request DTOs:
  ```java
  public class RegisterRequest {
      @NotBlank @Size(min = 4, max = 50)
      private String username;

      @NotBlank @Email
      private String email;

      @NotBlank @Size(min = 8)
      private String password;
  }
  ```
- Add `@Valid` to controller method parameters:
  ```java
  public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) { ... }
  ```
- Add a global `@ControllerAdvice` exception handler for `MethodArgumentNotValidException` to return structured 400 responses.

**Files:** `backend/src/main/java/com/example/demo/controller/AuthController.java`, `backend/src/main/java/com/example/demo/controller/CheckoutController.java`, and all request DTO classes.

---

### 3. No Email Verification on Registration

**Problem:** Users can register with any email address and immediately gain full access. There is no email confirmation step in `AuthController.java` or `AuthServiceImpl.java`.

**Impact:** Users can impersonate others' email addresses. In the checkout flow, customer records are matched by email — so a user who registers with someone else's email could access their order history.

**Fix:**
- On registration, set a flag `email_verified = false` on the `User` entity and generate a secure random token stored in a new `email_verification_tokens` table.
- Send a verification email (integrate Spring Mail / SendGrid) with a link to `GET /api/auth/verify?token=<token>`.
- In `AuthController.login()`, reject login attempts where `email_verified = false`.
- Block the order history endpoint from returning data for unverified users.

**Files:** `backend/src/main/java/com/example/demo/controller/AuthController.java`, `backend/src/main/java/com/example/demo/service/AuthServiceImpl.java`, `backend/src/main/java/com/example/demo/entity/User.java`

---

### 4. No Payment Gateway Integration

**Problem:** `CheckoutServiceImpl.placeOrder()` saves the order directly to the database with no payment processing step. The checkout form collects credit card fields but they are never sent to a payment provider.

**Impact:** Orders are created without any payment being charged. The application cannot be used in production in its current state.

**Fix:**
- Integrate **Stripe** (or PayPal):
  1. Add `stripe-java` to `pom.xml`.
  2. Create a `PaymentService` that calls `PaymentIntent.create()` before saving the order.
  3. Pass a `paymentIntentId` or `paymentToken` from the frontend in the `Purchase` DTO.
  4. Only persist the order if the payment succeeds; return a payment failure error otherwise.
- On the frontend, use **Stripe.js / Stripe Elements** in the `checkout` component to tokenize card details client-side — never send raw card numbers to your own backend.

**Files:** `backend/src/main/java/com/example/demo/service/CheckoutServiceImpl.java`, `03-frontend/angular-ecommerce/src/app/components/checkout/`

---

### 5. Order Status Is Always `"pending"` — No Lifecycle

**Problem:** `CheckoutServiceImpl.java` hardcodes `order.setStatus("pending")` and there are no endpoints or logic to transition orders to `"processing"`, `"shipped"`, `"delivered"`, or `"cancelled"`.

**Impact:** Admins can view orders but cannot act on them. Users have no visibility into fulfilment progress.

**Fix:**
- Define an `OrderStatus` enum: `PENDING`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`.
- Add a `PATCH /api/admin/orders/{id}/status` endpoint in `AdminController.java` accepting the new status.
- Validate allowed transitions (e.g., cannot revert `DELIVERED` → `PENDING`).
- Display the live status in the `order-history` and `admin-orders` Angular components with a colour-coded badge.

**Files:** `backend/src/main/java/com/example/demo/controller/AdminController.java`, `backend/src/main/java/com/example/demo/service/CheckoutServiceImpl.java`, `03-frontend/angular-ecommerce/src/app/components/order-history/`, `03-frontend/angular-ecommerce/src/app/components/admin-orders/`

---

### 6. No Product Image Upload — URL Strings Only

**Problem:** Products store only an `imageUrl` string. The `admin-products` component and `AdminController.java` accept a URL input field; there is no mechanism to upload actual image files.

**Impact:** Admins must host images externally and manually paste URLs. There is no control over image quality, availability, or ownership.

**Fix:**
- Add a `POST /api/admin/products/{id}/image` endpoint that accepts `multipart/form-data`.
- Store uploaded files in an object storage service (e.g., AWS S3, Cloudflare R2, or a local `/uploads` static directory for development).
- Update `imageUrl` on the `Product` entity to point to the stored file's URL.
- In the `admin-products` Angular component, replace the URL text field with a file `<input type="file">` and use `FormData` to POST the file.

**Files:** `backend/src/main/java/com/example/demo/controller/AdminController.java`, `03-frontend/angular-ecommerce/src/app/components/admin-products/`

---

### 7. Near-Zero Test Coverage

**Problem:** Backend test classes under `backend/src/test/java/com/example/` exist but contain no test methods. The Angular project has `karma.conf.js` and `.spec.ts` files scaffolded but only contain the default empty `AppComponent` test.

**Impact:** Regressions in critical paths (auth, checkout, order scoping) will not be caught automatically.

**Fix — Backend (JUnit 5 + Mockito):**
- Write unit tests for `CheckoutServiceImpl` (order placement, customer lookup/create, email enforcement).
- Write unit tests for `JwtUtil` (token generation, expiry, claim extraction).
- Write integration tests for `AuthController` using `@SpringBootTest` + `MockMvc` (register, login, duplicate username, wrong password).
- Write integration tests for `OrderController` verifying IDOR protection (user A cannot see user B's orders).

**Fix — Frontend (Jasmine + Karma):**
- Write unit tests for `AuthService` (login stores token, logout clears storage, `isAdmin()` returns correct value).
- Write unit tests for `CartService` (add, remove, quantity update, total calculations, localStorage persistence).
- Write unit tests for `AuthGuard` and `AdminGuard`.

**Files:** `backend/src/test/java/com/example/`, `03-frontend/angular-ecommerce/src/app/**/*.spec.ts`

---

### 8. Angular v14 Is Outdated

**Problem:** The project uses Angular 14.0.0 (released May 2022, end-of-life November 2023). It is missing standalone components, signals, improved SSR, and critical security patches.

**Fix:**
- Upgrade incrementally: 14 → 15 → 16 → 17 → 18 → current LTS, following the official [Angular Update Guide](https://update.angular.io/).
- Migrate from `tslint.json` (deprecated) to **ESLint** (`@angular-eslint/schematics`).
- Replace deprecated `HttpClientModule` imports with `provideHttpClient()` (Angular 15+).
- Migrate lazy-loaded routes to use `loadComponent()` with standalone components (Angular 14+).

**Files:** `03-frontend/angular-ecommerce/package.json`, `03-frontend/angular-ecommerce/tslint.json`, `03-frontend/angular-ecommerce/src/app/app.module.ts`

---

### 9. No JWT Refresh Token

**Problem:** Tokens expire after 24 hours with no refresh mechanism. When a token expires, the user is silently rejected (401) with no automatic re-authentication flow in the frontend.

**Impact:** Users experience abrupt logouts without explanation, and UX degrades for long sessions.

**Fix:**
- Issue a short-lived **access token** (15 minutes) and a long-lived **refresh token** (7 days) at login.
- Store the refresh token in an **HttpOnly cookie** (not localStorage) to reduce XSS risk.
- Add `POST /api/auth/refresh` endpoint in `AuthController.java` that validates the refresh token and issues a new access token.
- In the Angular `AuthInterceptor`, catch 401 responses, attempt a token refresh, and retry the original request.

**Files:** `backend/src/main/java/com/example/demo/controller/AuthController.java`, `backend/src/main/java/com/example/demo/security/JwtUtil.java`, `03-frontend/angular-ecommerce/src/app/services/auth.service.ts`, `03-frontend/angular-ecommerce/src/app/services/auth-interceptor.ts`

---

### 10. No Rate Limiting on Auth Endpoints

**Problem:** `POST /api/auth/login` and `POST /api/auth/register` are publicly accessible with no throttling, CAPTCHA, or account lockout policy. `SecurityConfig.java` does not apply any request rate limits.

**Impact:** The login endpoint is vulnerable to brute-force and credential-stuffing attacks.

**Fix:**
- Add **Bucket4j** or **Spring's `RateLimiter`** to limit requests per IP address on `/api/auth/**`.
- Implement an **account lockout** after N failed login attempts (store attempt count and lock timestamp on the `User` entity).
- Consider adding **reCAPTCHA v3** on the login and register forms in Angular.

**Files:** `backend/src/main/java/com/example/demo/config/SecurityConfig.java`, `backend/src/main/java/com/example/demo/controller/AuthController.java`

---

### 11. Database Credentials Hardcoded

**Problem:** `application.properties` contains `spring.datasource.username=springstudent` and `spring.datasource.password=springstudent` in plain text.

**Fix:**
- Replace with environment variable references:
  ```properties
  spring.datasource.username=${DB_USERNAME}
  spring.datasource.password=${DB_PASSWORD}
  ```
- Use `.env` files (loaded via a tool like `dotenv-java`) for local development, and proper secrets injection (Docker secrets, Kubernetes secrets, or a cloud provider's secret manager) for production.

**Files:** `backend/src/main/resources/application.properties`

---

### 12. CORS Hardcoded to `localhost:4200`

**Problem:** `SecurityConfig.java` allows CORS only from `http://localhost:4200`. Deploying the frontend to any other origin (staging, production domain) will result in all requests being blocked by the browser.

**Fix:**
- Externalise the allowed origin(s) to a property:
  ```properties
  cors.allowed-origins=http://localhost:4200,https://yourproductiondomain.com
  ```
- Read the list in `SecurityConfig.java` via `@Value("${cors.allowed-origins}")` and pass it as an array to `CorsConfiguration.setAllowedOrigins()`.

**Files:** `backend/src/main/java/com/example/demo/config/SecurityConfig.java`, `backend/src/main/resources/application.properties`

---

### 13. No Product Reactivation Endpoint

**Problem:** `DELETE /api/admin/products/{id}` performs a soft-delete by setting `active = false`, but there is no corresponding endpoint to reactivate a product.

**Impact:** Once deleted, a product can only be restored by directly editing the database. This is a significant gap in the admin workflow.

**Fix:**
- Add `PATCH /api/admin/products/{id}/restore` in `AdminController.java`:
  ```java
  product.setActive(true);
  productRepository.save(product);
  ```
- Add a **Restore** button in the `admin-products` Angular component (visible only for inactive products, which requires fetching all products including inactive ones — add a query param `?includeInactive=true`).

**Files:** `backend/src/main/java/com/example/demo/controller/AdminController.java`, `03-frontend/angular-ecommerce/src/app/components/admin-products/`

---

## 7. Deployment

The app is packaged as a **single Docker image**: the Angular production bundle is
built and copied into the Spring Boot jar's `static/` folder, so the SPA and the
REST API are served from one origin on one host. This is why
`environment.prod.ts` uses a relative `/api` — there is no cross-origin call to
configure in production.

To deploy it free (Render for the app, Aiven for MySQL), follow the numbered
checklist in **[DEPLOY-STEP-BY-STEP.md](DEPLOY-STEP-BY-STEP.md)** — it covers
loading the `db-scripts` into a managed database, which script to skip, and how to
troubleshoot a failed deploy. **[DEPLOYMENT.md](DEPLOYMENT.md)** is the companion
reference explaining how the pieces fit together.

### Configuration

All deployment-specific values are read from environment variables, each with a
local-development fallback, so no production credentials live in the repo. See
[`.env.example`](.env.example) for the full list. The important ones:

| Variable | Purpose |
|---|---|
| `SPRING_DATASOURCE_URL` | JDBC URL, e.g. `jdbc:mysql://host:port/full-stack-ecommerce?sslMode=REQUIRED` |
| `SPRING_DATASOURCE_USERNAME` / `_PASSWORD` | Database credentials |
| `JWT_SECRET` | Token signing key, 32+ characters (addresses issue 6.1 above) |
| `PORT` | Injected by the host; the app binds to it |
| `APP_CORS_ALLOWED_ORIGINS` | Comma-separated origins, only needed for split hosting |

### Build and run the production image locally

```bash
cp .env.example .env      # fill in real values
docker build -t ecommerce .
docker run -p 8080:8080 --env-file .env ecommerce
```

Then open <http://localhost:8080>. The usual `ng serve` dev workflow on port 4200
is unaffected.

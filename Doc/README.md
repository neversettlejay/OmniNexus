# E-Commerce Platform with CRM Integration
### Full-Stack — React · C# ASP.NET Core · Laravel · Drupal · MSSQL · MySQL

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack Decision](#2-tech-stack-decision)
3. [Architecture Overview](#3-architecture-overview)
4. [Roles and Access Control](#4-roles-and-access-control)
5. [Database Design](#5-database-design)
6. [Service 1 — Laravel Auth](#6-service-1--laravel-auth)
7. [Service 2 — C# ASP.NET Core Commerce API](#7-service-2--c-aspnet-core-commerce-api)
8. [Service 3 — Drupal Headless CMS](#8-service-3--drupal-headless-cms)
9. [Service 4 — React Frontend](#9-service-4--react-frontend)
10. [JWT Authentication Flow](#10-jwt-authentication-flow)
11. [CRM Module](#11-crm-module)
12. [Data Flow](#12-data-flow)
13. [Docker Compose Setup](#13-docker-compose-setup)
14. [Environment Variables](#14-environment-variables)
15. [API Reference](#15-api-reference)
16. [Folder Structure](#16-folder-structure)
17. [CI/CD Pipeline](#17-cicd-pipeline)
18. [Coding Instructions for AI Agent](#18-coding-instructions-for-ai-agent)

---

## 1. Project Overview

This is a full-stack e-commerce platform with an integrated CRM, built across four separate services that communicate via REST and JSON:API. The platform supports four user roles, a headless CMS for non-developer content editing, JWT-based authentication shared across services, and a complete order/inventory/payment pipeline.

**Core capabilities:**
- User registration, login, and role-based access via Laravel
- Product catalog, inventory, cart, orders, and payments via C# ASP.NET Core
- Content management (banners, blog posts, product descriptions, promotions) via Drupal
- Unified React frontend that consumes all three services
- CRM module for tracking customers, lifetime value, notes, and segments
- Stripe payment integration in sandbox mode
- Docker Compose for local development across all five containers
- GitHub Actions CI/CD pipeline deploying to AWS

---

## 2. Tech Stack Decision

| Service | Technology | Why |
|---|---|---|
| Auth | Laravel 11 (PHP) | Best-in-class auth, `tymon/jwt-auth`, MSSQL support via `laravel-sqlsrv` |
| Commerce API | C# ASP.NET Core 8 | Strong typing, Entity Framework Core, high performance business logic |
| CMS | Drupal 10 (PHP) | Built-in admin UI, JSON:API out of the box, non-developer friendly |
| Frontend | React 18 + Vite | SPA, consumes all three backends |
| Primary DB | MSSQL Server | Shared between Laravel and C# |
| CMS DB | MySQL 8 | Drupal's own isolated database |
| Payments | Stripe SDK | Industry standard, sandbox mode for development |
| Auth tokens | JWT (HS256) | Shared secret between Laravel (issuer) and C# (validator) |
| Containers | Docker Compose | Single command spins up all five services locally |
| CI/CD | GitHub Actions | Automated test, build, deploy pipeline |
| Cloud | AWS S3 + RDS | Static assets and managed database hosting |

---

## 3. Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                  React Frontend                      │
│         Shop · Cart · Admin · Content Pages          │
└────────────┬───────────────┬───────────┬────────────┘
             │               │           │
        JWT login        REST API    JSON:API
             │               │           │
    ┌────────▼──────┐ ┌──────▼──────┐ ┌─▼────────────┐
    │ Laravel (PHP) │ │ C# ASP.NET  │ │ Drupal (PHP) │
    │  Auth Service │ │ Commerce API│ │ Headless CMS │
    │               │ │             │ │              │
    │ - Register    │ │ - Products  │ │ - Banners    │
    │ - Login       │ │ - Orders    │ │ - Blog posts │
    │ - JWT issue   │ │ - Cart      │ │ - Promos     │
    │ - RBAC roles  │ │ - Inventory │ │ - Prod descs │
    │ - Pwd reset   │ │ - CRM       │ │              │
    └────────┬──────┘ │ - Payments  │ └──────┬───────┘
             │        └──────┬──────┘        │
             │               │               │
    ┌────────▼───────────────▼──────┐ ┌──────▼───────┐
    │        MSSQL Server           │ │  MySQL 8     │
    │  users · orders · products    │ │ Drupal nodes │
    │  cart · CRM · inventory       │ │ media · menus│
    └───────────────────────────────┘ └──────────────┘
```

**Key rule:** C# never creates JWT tokens. Laravel never handles commerce logic. Drupal never touches orders or user accounts. Each service owns exactly one domain.

---

## 4. Roles and Access Control

There are four roles in the system. Two are managed by Laravel/C# and two are managed by Drupal independently.

### Roles in Laravel + C# (stored in `users.role` in MSSQL)

| Role | Value in DB | Access |
|---|---|---|
| Customer | `customer` | Storefront only — browse, cart, own orders |
| Store Manager | `store_manager` | React admin panel — orders, products, inventory, CRM |
| Developer | `developer` | Full access to everything |

### Role in Drupal (managed inside Drupal's own admin UI)

| Role | Access |
|---|---|
| Content Editor | Drupal admin panel only — banners, blog posts, product descriptions, promotional pages. Cannot see orders, users, or any commerce data. |

### How roles are enforced

**In Laravel:** Middleware checks the role before returning a response.

**In C#:** The JWT token contains a `role` claim. ASP.NET Core reads it via `[Authorize(Roles = "store_manager")]` on controllers.

**In Drupal:** Built-in Drupal permissions system — no code needed. Tick checkboxes in the admin UI under People → Roles.

**In React:** The role is read from the decoded JWT in the auth context. Admin routes are wrapped in a `<RequireRole>` guard component that redirects if the role does not match.

### Default role on registration

Every new user who registers via the React storefront gets `customer` by default. A developer must manually promote a user to `store_manager` via the database or a developer-only API endpoint.

---

## 5. Database Design

### MSSQL — shared between Laravel and C#

```sql
-- Owned by Laravel
CREATE TABLE users (
    id            INT IDENTITY PRIMARY KEY,
    name          NVARCHAR(100) NOT NULL,
    email         NVARCHAR(150) UNIQUE NOT NULL,
    password_hash NVARCHAR(255) NOT NULL,
    role          NVARCHAR(30) DEFAULT 'customer',
    created_at    DATETIME2 DEFAULT GETDATE()
);

-- Owned by C#
CREATE TABLE products (
    id             INT IDENTITY PRIMARY KEY,
    name           NVARCHAR(200) NOT NULL,
    price          DECIMAL(10,2) NOT NULL,
    stock          INT DEFAULT 0,
    sku            NVARCHAR(100) UNIQUE NOT NULL,
    drupal_node_id NVARCHAR(100) NULL,  -- links to Drupal content
    created_at     DATETIME2 DEFAULT GETDATE()
);

CREATE TABLE orders (
    id         INT IDENTITY PRIMARY KEY,
    user_id    INT NOT NULL REFERENCES users(id),
    total      DECIMAL(10,2) NOT NULL,
    status     NVARCHAR(30) DEFAULT 'pending',
    placed_at  DATETIME2 DEFAULT GETDATE()
);

CREATE TABLE order_items (
    id          INT IDENTITY PRIMARY KEY,
    order_id    INT NOT NULL REFERENCES orders(id),
    product_id  INT NOT NULL REFERENCES products(id),
    quantity    INT NOT NULL,
    unit_price  DECIMAL(10,2) NOT NULL
);

CREATE TABLE cart (
    id         INT IDENTITY PRIMARY KEY,
    user_id    INT NOT NULL REFERENCES users(id),
    updated_at DATETIME2 DEFAULT GETDATE()
);

CREATE TABLE cart_items (
    id         INT IDENTITY PRIMARY KEY,
    cart_id    INT NOT NULL REFERENCES cart(id),
    product_id INT NOT NULL REFERENCES products(id),
    quantity   INT NOT NULL
);

CREATE TABLE payments (
    id         INT IDENTITY PRIMARY KEY,
    order_id   INT NOT NULL REFERENCES orders(id),
    stripe_id  NVARCHAR(200) NOT NULL,
    status     NVARCHAR(30) NOT NULL,
    amount     DECIMAL(10,2) NOT NULL,
    paid_at    DATETIME2 DEFAULT GETDATE()
);

-- CRM tables
CREATE TABLE customers (
    id              INT IDENTITY PRIMARY KEY,
    user_id         INT NOT NULL REFERENCES users(id),
    segment         NVARCHAR(50) DEFAULT 'general',
    status          NVARCHAR(20) DEFAULT 'active',
    lifetime_value  DECIMAL(10,2) DEFAULT 0,
    created_at      DATETIME2 DEFAULT GETDATE()
);

CREATE TABLE crm_notes (
    id          INT IDENTITY PRIMARY KEY,
    customer_id INT NOT NULL REFERENCES customers(id),
    admin_id    INT NOT NULL,
    body        NVARCHAR(MAX) NOT NULL,
    created_at  DATETIME2 DEFAULT GETDATE()
);

CREATE TABLE crm_tags (
    id    INT IDENTITY PRIMARY KEY,
    name  NVARCHAR(50) UNIQUE NOT NULL,
    color NVARCHAR(7) DEFAULT '#6366f1'
);

CREATE TABLE customer_tags (
    customer_id INT REFERENCES customers(id),
    tag_id      INT REFERENCES crm_tags(id),
    PRIMARY KEY (customer_id, tag_id)
);
```

### MySQL — Drupal only

Drupal manages its own MySQL schema automatically on install. You do not write migrations for it. Drupal creates tables for nodes, fields, media, menus, and users internally.

### The `drupal_node_id` bridge

The `products` table has a `drupal_node_id` column. When a product exists in both C# (for commerce data — price, stock) and Drupal (for content — description, images), React uses this ID to fetch both and merge them on the product page.

---

## 6. Service 1 — Laravel Auth

### Responsibility

Laravel owns **only** authentication and user identity. It creates users, issues JWT tokens, and exposes user profile endpoints. It does not handle products, orders, or any commerce logic.

### Setup

```bash
composer create-project laravel/laravel laravel-auth
cd laravel-auth
composer require tymon/jwt-auth
composer require doctrine/dbal
php artisan vendor:publish --provider="Tymon\JWTAuth\Providers\LaravelServiceProvider"
php artisan jwt:secret
```

### MSSQL connection in `.env`

```env
DB_CONNECTION=sqlsrv
DB_HOST=mssql
DB_PORT=1433
DB_DATABASE=ecommerce
DB_USERNAME=sa
DB_PASSWORD=YourPassword123!
```

### Key files to create

**`app/Http/Controllers/AuthController.php`**
- `register(Request $r)` — validates input, hashes password, creates user, creates CRM customer record, returns JWT
- `login(Request $r)` — validates credentials, returns JWT
- `me(Request $r)` — returns authenticated user from token
- `logout(Request $r)` — invalidates token
- `refresh(Request $r)` — issues new token

**`app/Http/Middleware/RoleMiddleware.php`**
- Checks `auth()->user()->role` against required role
- Returns 403 if role does not match

**`routes/api.php`**
```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout
POST   /api/auth/refresh
GET    /api/auth/me
POST   /api/internal/order-completed   (called by C# to update CRM lifetime_value)
```

### JWT config (`config/jwt.php`)

```php
'ttl' => 1440,          // token expires after 24 hours
'algo' => 'HS256',      // must match C# validation config
'required_claims' => ['iss', 'iat', 'exp', 'sub'],
'secret' => env('JWT_SECRET'),
```

### On registration — auto-create CRM record

After `User::create()` in the register method, immediately insert into the `customers` table:

```php
DB::table('customers')->insert([
    'user_id'        => $user->id,
    'segment'        => 'general',
    'status'         => 'active',
    'lifetime_value' => 0,
    'created_at'     => now(),
]);
```

### Internal webhook from C#

C# calls `POST /api/internal/order-completed` with `{ user_id, order_total }` after every successful payment. Laravel increments `lifetime_value` in the `customers` table. Protect this endpoint with a shared secret header, not a JWT.

```php
// Middleware: checks X-Internal-Secret header matches APP_INTERNAL_SECRET in .env
```

---

## 7. Service 2 — C# ASP.NET Core Commerce API

### Responsibility

C# owns all commerce logic — products, orders, cart, inventory, payments, and CRM. It validates JWTs issued by Laravel but never creates them.

### Setup

```bash
dotnet new webapi -n CommerceApi
cd CommerceApi
dotnet add package Microsoft.EntityFrameworkCore.SqlServer
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer
dotnet add package Stripe.net
```

### JWT validation in `Program.cs`

```csharp
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options => {
        options.TokenValidationParameters = new TokenValidationParameters {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Secret"]!)
            ),
            ValidateIssuer   = true,
            ValidIssuer      = "laravel-auth",
            ValidateAudience = true,
            ValidAudience    = "csharp-api",
            ValidateLifetime = true
        };
    });

app.UseAuthentication();
app.UseAuthorization();
```

The `Jwt:Secret` value must be identical to `JWT_SECRET` in Laravel's `.env`.

### MSSQL connection in `appsettings.json`

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=mssql,1433;Database=ecommerce;User Id=sa;Password=YourPassword123!;TrustServerCertificate=True;"
  },
  "Jwt": {
    "Secret": "same_secret_as_laravel",
    "Issuer": "laravel-auth",
    "Audience": "csharp-api"
  },
  "Stripe": {
    "SecretKey": "sk_test_your_stripe_key"
  }
}
```

### Controllers to build

| Controller | Route prefix | Methods |
|---|---|---|
| ProductsController | `/api/products` | GET all, GET by id, POST, PUT, DELETE |
| OrdersController | `/api/orders` | GET user orders, POST create order |
| CartController | `/api/cart` | GET cart, POST add item, DELETE remove item |
| InventoryController | `/api/inventory` | GET stock, PATCH update stock |
| PaymentsController | `/api/payments` | POST create payment intent, POST confirm |
| CrmController | `/api/crm` | GET customers, PATCH update, POST note, GET stats |

### Role enforcement example

```csharp
[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]                          // anyone can browse
    public async Task<IActionResult> GetAll() { ... }

    [HttpPost]
    [Authorize(Roles = "store_manager,developer")]  // only managers
    public async Task<IActionResult> Create() { ... }

    [HttpDelete("{id}")]
    [Authorize(Roles = "developer")]          // only developers
    public async Task<IActionResult> Delete(int id) { ... }
}
```

### Helper — extract user id from JWT

```csharp
private int GetUserId() =>
    int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

private string GetUserRole() =>
    User.FindFirst(ClaimTypes.Role)!.Value;
```

### After successful payment — notify Laravel

```csharp
// In PaymentsController, after Stripe confirms payment:
var httpClient = new HttpClient();
httpClient.DefaultRequestHeaders.Add("X-Internal-Secret", _config["InternalSecret"]);
await httpClient.PostAsJsonAsync("http://laravel/api/internal/order-completed", new {
    user_id     = GetUserId(),
    order_total = order.Total
});
```

---

## 8. Service 3 — Drupal Headless CMS

### Responsibility

Drupal is the content layer. A content editor logs in at `/drupal-admin` and manages banners, blog posts, promotional pages, and product marketing descriptions. It has its own MySQL database entirely separate from MSSQL. It never touches orders, users, or any commerce data.

### No custom code needed for basic setup

Drupal ships with JSON:API enabled by default in Drupal 10. After installation, React can immediately start fetching content at `/jsonapi/`.

### Installation

```bash
composer create-project drupal/recommended-project drupal-cms
cd drupal-cms
php web/core/scripts/drupal quick-start
```

### Content types to create (via Drupal admin UI — no code)

| Content type | Machine name | Fields |
|---|---|---|
| Banner | `banner` | Title, image, subtitle, link URL, active (boolean) |
| Blog post | `blog_post` | Title, body, author, hero image, tags |
| Promotion | `promotion` | Title, description, start date, end date, discount code |
| Product content | `product_content` | Title, drupal_node_id ref, rich description, gallery images |
| Featured products | `featured_section` | Title, product SKU list, display order |

### Enabling JSON:API

In Drupal admin: go to Extend → enable `JSON:API` and `JSON:API Extras`. That's it. All content types are immediately available as REST endpoints.

### Example JSON:API endpoints React will call

```
GET /jsonapi/node/banner?filter[status]=1
GET /jsonapi/node/blog_post?sort=-created&page[limit]=5
GET /jsonapi/node/promotion?filter[field_active]=1
GET /jsonapi/node/product_content?filter[field_sku]=SKU-001
```

### CORS config for Drupal

In `sites/default/services.yml`:

```yaml
cors.config:
  enabled: true
  allowedOrigins:
    - 'http://localhost:5173'
    - 'https://yourproductiondomain.com'
  allowedMethods:
    - GET
    - OPTIONS
  allowedHeaders:
    - Content-Type
    - Authorization
```

### Content editor role setup (Drupal admin UI)

1. Go to People → Roles → Add role → name it `Content Editor`
2. Go to People → Permissions
3. Give Content Editor: create/edit/delete all content types, access content overview
4. Do NOT give: administer users, administer permissions, access site configuration
5. Create the editor's account under People → Add user → assign Content Editor role

---

## 9. Service 4 — React Frontend

### Responsibility

React is the face of the platform. It fetches data from all three services and combines them into a unified UI. It handles auth state, routing, role-based guards, and all user interactions.

### Setup

```bash
npm create vite@latest react-frontend -- --template react
cd react-frontend
npm install react-router-dom axios jwt-decode
```

### Key pages to build

| Page | Route | Data source |
|---|---|---|
| Home | `/` | Drupal (banners, featured) + C# (products) |
| Product listing | `/products` | C# products + Drupal descriptions |
| Product detail | `/products/:id` | C# product + Drupal product_content |
| Cart | `/cart` | C# cart |
| Checkout | `/checkout` | C# orders + Stripe |
| Login | `/login` | Laravel auth |
| Register | `/register` | Laravel auth |
| My orders | `/account/orders` | C# orders (own only) |
| Admin — products | `/admin/products` | C# products (store_manager) |
| Admin — orders | `/admin/orders` | C# orders (store_manager) |
| Admin — CRM | `/admin/crm` | C# CRM (store_manager) |
| Admin — inventory | `/admin/inventory` | C# inventory (store_manager) |

### Auth context (`src/context/AuthContext.jsx`)

Store the JWT in memory (React state), never in localStorage. On app load, call `/api/auth/me` to restore the session using an httpOnly cookie or refresh token.

```jsx
const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [token, setToken]   = useState(null);
  const [user, setUser]     = useState(null);

  const login = async (email, password) => {
    const res  = await fetch('http://laravel/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    setToken(data.access_token);
    setUser(data.user);
  };

  const logout = () => { setToken(null); setUser(null); };

  return (
    <AuthContext.Provider value={{ token, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
```

### Role guard component (`src/components/RequireRole.jsx`)

```jsx
export function RequireRole({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (user.role !== role && user.role !== 'developer') return <Navigate to="/" />;
  return children;
}
```

### API helper (`src/api/index.js`)

```js
const LARAVEL  = 'http://localhost:8000';
const CSHARP   = 'http://localhost:5000';
const DRUPAL   = 'http://localhost:9000';

export const authApi    = (path, opts = {}) => apiFetch(`${LARAVEL}${path}`, opts);
export const commerceApi = (path, opts = {}) => apiFetch(`${CSHARP}${path}`, opts);
export const cmsApi     = (path) => fetch(`${DRUPAL}${path}`).then(r => r.json());

async function apiFetch(url, { token, ...opts } = {}) {
  const headers = { 'Content-Type': 'application/json', ...opts.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(url, { ...opts, headers });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
```

### Merging C# product with Drupal content

```jsx
async function loadProduct(id) {
  const product = await commerceApi(`/api/products/${id}`, { token });
  let content   = null;
  if (product.drupalNodeId) {
    const drupal = await cmsApi(
      `/jsonapi/node/product_content?filter[field_drupal_node_id]=${product.drupalNodeId}`
    );
    content = drupal.data?.[0]?.attributes ?? null;
  }
  return { ...product, content };
}
```

---

## 10. JWT Authentication Flow

### Full flow step by step

```
1. User submits login form in React
2. React POST /api/auth/login → Laravel
3. Laravel checks email + password against MSSQL users table
4. Laravel signs a JWT using JWT_SECRET (HS256 algorithm)
   Token payload: { sub: userId, role: "customer", iss: "laravel-auth", exp: +24h }
5. Laravel returns { access_token, user }
6. React stores token in memory (AuthContext state)
7. User navigates to /products
8. React GET /api/products with header: Authorization: Bearer <token>
9. C# JWT middleware intercepts the request
10. C# verifies: signature valid? issuer = "laravel-auth"? not expired?
    — Uses the same JWT_SECRET from appsettings.json
11. If valid: request proceeds, controller runs, returns products
12. If invalid or expired: C# returns 401 Unauthorized
13. React catches 401, clears auth context, redirects to /login
```

### The shared secret rule

`JWT_SECRET` in Laravel `.env` must be byte-for-byte identical to `Jwt:Secret` in C# `appsettings.json`. This is the only connection between the two services at runtime. They do not call each other to validate tokens — the math of the HMAC signature does the validation locally in C#.

### Token expiry and refresh

- Tokens expire after 24 hours (`ttl=1440` in Laravel JWT config)
- C# automatically rejects expired tokens (`ValidateLifetime = true`)
- React should call `POST /api/auth/refresh` before expiry to get a new token
- Implement a request interceptor in the API helper that catches 401 responses and attempts a refresh before retrying

---

## 11. CRM Module

### Overview

The CRM module lives entirely inside the C# API. It tracks customers (sourced from `users`), their order history, lifetime value, segment classification, status, notes from store managers, and tags.

### Segments

| Segment | Meaning |
|---|---|
| `general` | Default — regular customer |
| `vip` | High lifetime value customer |
| `at_risk` | Has not ordered in 90+ days |

### Statuses

| Status | Meaning |
|---|---|
| `active` | Currently buying |
| `churned` | Has not returned |
| `prospect` | Registered but never ordered |

### Lifetime value sync

Every time an order is completed and Stripe confirms payment, C# calls Laravel's internal webhook which increments the `lifetime_value` field on the customer's CRM record.

### CRM API endpoints (all require `store_manager` or `developer` role)

```
GET    /api/crm/customers               list with filters: segment, status, search, page
GET    /api/crm/customers/:id           full detail with orders, notes, tags
PATCH  /api/crm/customers/:id           update segment or status
POST   /api/crm/customers/:id/notes     add a note
DELETE /api/crm/notes/:id               delete a note
POST   /api/crm/customers/:id/tags/:tagId   attach tag
DELETE /api/crm/customers/:id/tags/:tagId   remove tag
GET    /api/crm/tags                    list all tags
POST   /api/crm/tags                    create tag
GET    /api/crm/stats                   aggregated stats by segment
```

---

## 12. Data Flow

### Customer browses and buys

```
React loads homepage
  → GET /jsonapi/node/banner          (Drupal — banners)
  → GET /api/products?featured=true   (C# — product list)
  → Merge drupalNodeId to get descriptions

User clicks product
  → GET /api/products/:id             (C# — price, stock)
  → GET /jsonapi/node/product_content (Drupal — description, images)

User adds to cart
  → POST /api/cart/items              (C# — saves to MSSQL)

User checks out
  → POST /api/payments/intent         (C# → Stripe — creates payment intent)
  → POST /api/payments/confirm        (C# → Stripe — confirms charge)
  → POST /api/orders                  (C# — creates order record)
  → POST /api/internal/order-completed (C# → Laravel — updates CRM lifetime_value)
```

### Content editor updates a banner

```
Editor logs into /drupal-admin (Drupal UI — no code)
  → Edits banner text and image
  → Clicks save
  → Drupal writes to MySQL

Next time React loads the homepage
  → GET /jsonapi/node/banner returns new content automatically
```

### Store manager views CRM

```
Manager logs into React admin panel
  → JWT has role: "store_manager"
  → RequireRole guard passes

Manager navigates to /admin/crm
  → GET /api/crm/customers   (C# — requires store_manager role)
  → C# reads role claim from JWT, allows request
  → Returns paginated customer list with LTV, segment, order count
```

---

## 13. Docker Compose Setup

### `docker-compose.yml`

```yaml
version: '3.9'

services:

  mssql:
    image: mcr.microsoft.com/mssql/server:2022-latest
    environment:
      SA_PASSWORD: "YourPassword123!"
      ACCEPT_EULA: "Y"
    ports:
      - "1433:1433"
    volumes:
      - mssql_data:/var/opt/mssql

  mysql:
    image: mysql:8
    environment:
      MYSQL_ROOT_PASSWORD: rootpass
      MYSQL_DATABASE: drupal
      MYSQL_USER: drupal
      MYSQL_PASSWORD: drupalpass
    ports:
      - "3306:3306"
    volumes:
      - mysql_data:/var/lib/mysql

  laravel:
    build: ./laravel-auth
    ports:
      - "8000:8000"
    environment:
      DB_CONNECTION: sqlsrv
      DB_HOST: mssql
      DB_PORT: 1433
      DB_DATABASE: ecommerce
      DB_USERNAME: sa
      DB_PASSWORD: "YourPassword123!"
      JWT_SECRET: "your_shared_jwt_secret_minimum_32_chars"
      APP_INTERNAL_SECRET: "your_internal_webhook_secret"
    depends_on:
      - mssql
    command: php artisan serve --host=0.0.0.0 --port=8000

  csharp:
    build: ./CommerceApi
    ports:
      - "5000:5000"
    environment:
      ConnectionStrings__DefaultConnection: "Server=mssql,1433;Database=ecommerce;User Id=sa;Password=YourPassword123!;TrustServerCertificate=True;"
      Jwt__Secret: "your_shared_jwt_secret_minimum_32_chars"
      Jwt__Issuer: "laravel-auth"
      Jwt__Audience: "csharp-api"
      Stripe__SecretKey: "sk_test_your_stripe_key"
      InternalSecret: "your_internal_webhook_secret"
    depends_on:
      - mssql

  drupal:
    image: drupal:10
    ports:
      - "9000:80"
    environment:
      DRUPAL_DB_HOST: mysql
      DRUPAL_DB_PORT: 3306
      DRUPAL_DB_NAME: drupal
      DRUPAL_DB_USER: drupal
      DRUPAL_DB_PASSWORD: drupalpass
    volumes:
      - drupal_files:/var/www/html/sites/default/files
    depends_on:
      - mysql

volumes:
  mssql_data:
  mysql_data:
  drupal_files:
```

### Start everything

```bash
docker-compose up --build
```

### Service URLs after startup

| Service | URL |
|---|---|
| React dev server | http://localhost:5173 |
| Laravel API | http://localhost:8000 |
| C# API | http://localhost:5000 |
| Drupal CMS | http://localhost:9000 |
| Drupal admin | http://localhost:9000/drupal-admin |

---

## 14. Environment Variables

### Laravel `.env`

```env
APP_NAME=EcommerceAuth
APP_ENV=local
APP_KEY=base64:generated_by_artisan_key_generate
APP_DEBUG=true
APP_URL=http://localhost:8000

DB_CONNECTION=sqlsrv
DB_HOST=mssql
DB_PORT=1433
DB_DATABASE=ecommerce
DB_USERNAME=sa
DB_PASSWORD=YourPassword123!

JWT_SECRET=your_shared_jwt_secret_minimum_32_chars
JWT_TTL=1440
JWT_ALGO=HS256

APP_INTERNAL_SECRET=your_internal_webhook_secret
CSHARP_API_URL=http://csharp:5000
```

### C# `appsettings.json`

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=mssql,1433;Database=ecommerce;User Id=sa;Password=YourPassword123!;TrustServerCertificate=True;"
  },
  "Jwt": {
    "Secret": "your_shared_jwt_secret_minimum_32_chars",
    "Issuer": "laravel-auth",
    "Audience": "csharp-api"
  },
  "Stripe": {
    "SecretKey": "sk_test_your_stripe_key"
  },
  "InternalSecret": "your_internal_webhook_secret",
  "LaravelUrl": "http://laravel:8000"
}
```

### React `.env`

```env
VITE_LARAVEL_URL=http://localhost:8000
VITE_CSHARP_URL=http://localhost:5000
VITE_DRUPAL_URL=http://localhost:9000
```

---

## 15. API Reference

### Laravel Auth API

```
POST   /api/auth/register
       Body: { name, email, password, password_confirmation }
       Returns: { access_token, token_type, expires_in, user }

POST   /api/auth/login
       Body: { email, password }
       Returns: { access_token, token_type, expires_in, user }

POST   /api/auth/logout
       Header: Authorization: Bearer <token>
       Returns: { message: "Successfully logged out" }

POST   /api/auth/refresh
       Header: Authorization: Bearer <token>
       Returns: { access_token, token_type, expires_in }

GET    /api/auth/me
       Header: Authorization: Bearer <token>
       Returns: { id, name, email, role, created_at }

POST   /api/internal/order-completed
       Header: X-Internal-Secret: <secret>
       Body: { user_id, order_total }
       Returns: { ok: true }
```

### C# Commerce API

```
Products:
GET    /api/products                   public
GET    /api/products/:id               public
POST   /api/products                   store_manager
PUT    /api/products/:id               store_manager
DELETE /api/products/:id               developer

Orders:
GET    /api/orders                     own orders (customer) or all (store_manager)
GET    /api/orders/:id                 own order or any (store_manager)
POST   /api/orders                     customer (creates from current cart)
PATCH  /api/orders/:id/status          store_manager

Cart:
GET    /api/cart                       authenticated user
POST   /api/cart/items                 authenticated user
PATCH  /api/cart/items/:id             authenticated user
DELETE /api/cart/items/:id             authenticated user
DELETE /api/cart                       authenticated user (clear cart)

Inventory:
GET    /api/inventory                  store_manager
PATCH  /api/inventory/:productId       store_manager

Payments:
POST   /api/payments/intent            authenticated user
POST   /api/payments/confirm           authenticated user

CRM:
GET    /api/crm/customers              store_manager
GET    /api/crm/customers/:id          store_manager
PATCH  /api/crm/customers/:id          store_manager
POST   /api/crm/customers/:id/notes    store_manager
DELETE /api/crm/notes/:id              store_manager
GET    /api/crm/tags                   store_manager
POST   /api/crm/tags                   store_manager
GET    /api/crm/stats                  store_manager
```

### Drupal JSON:API (all public, read-only from React)

```
GET    /jsonapi/node/banner
GET    /jsonapi/node/blog_post
GET    /jsonapi/node/promotion
GET    /jsonapi/node/product_content
GET    /jsonapi/node/featured_section
```

---

## 16. Folder Structure

```
ecommerce-platform/
├── docker-compose.yml
├── README.md
│
├── laravel-auth/                    # Service 1 — Laravel
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/
│   │   │   │   ├── AuthController.php
│   │   │   │   └── CrmSyncController.php
│   │   │   └── Middleware/
│   │   │       └── RoleMiddleware.php
│   │   └── Models/
│   │       └── User.php
│   ├── routes/
│   │   └── api.php
│   ├── config/
│   │   └── jwt.php
│   ├── .env
│   └── Dockerfile
│
├── CommerceApi/                     # Service 2 — C# ASP.NET Core
│   ├── Controllers/
│   │   ├── ProductsController.cs
│   │   ├── OrdersController.cs
│   │   ├── CartController.cs
│   │   ├── InventoryController.cs
│   │   ├── PaymentsController.cs
│   │   └── CrmController.cs
│   ├── Models/
│   │   ├── Product.cs
│   │   ├── Order.cs
│   │   ├── OrderItem.cs
│   │   ├── Cart.cs
│   │   ├── CartItem.cs
│   │   ├── Payment.cs
│   │   ├── CrmCustomer.cs
│   │   ├── CrmNote.cs
│   │   └── CrmTag.cs
│   ├── Data/
│   │   └── AppDbContext.cs
│   ├── appsettings.json
│   ├── Program.cs
│   └── Dockerfile
│
├── drupal-cms/                      # Service 3 — Drupal
│   ├── web/
│   │   └── sites/default/
│   │       └── services.yml         (CORS config)
│   └── Dockerfile
│
└── react-frontend/                  # Service 4 — React
    ├── src/
    │   ├── api/
    │   │   └── index.js
    │   ├── context/
    │   │   └── AuthContext.jsx
    │   ├── components/
    │   │   ├── RequireRole.jsx
    │   │   ├── Navbar.jsx
    │   │   └── ProductCard.jsx
    │   ├── pages/
    │   │   ├── Home.jsx
    │   │   ├── Products.jsx
    │   │   ├── ProductDetail.jsx
    │   │   ├── Cart.jsx
    │   │   ├── Checkout.jsx
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   └── admin/
    │   │       ├── ProductsAdmin.jsx
    │   │       ├── OrdersAdmin.jsx
    │   │       ├── InventoryAdmin.jsx
    │   │       └── CrmPage.jsx
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env
    └── vite.config.js
```

---

## 17. CI/CD Pipeline

### GitHub Actions — `.github/workflows/deploy.yml`

```yaml
name: Build and Deploy

on:
  push:
    branches: [main]

jobs:

  test-laravel:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Install PHP deps
        run: cd laravel-auth && composer install
      - name: Run tests
        run: cd laravel-auth && php artisan test

  test-csharp:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Setup .NET
        uses: actions/setup-dotnet@v4
        with:
          dotnet-version: '8.0.x'
      - name: Test
        run: cd CommerceApi && dotnet test

  build-and-push:
    needs: [test-laravel, test-csharp]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Build Docker images
        run: docker-compose build
      - name: Push to ECR
        run: |
          aws ecr get-login-password | docker login --username AWS --password-stdin $ECR_URL
          docker-compose push

  deploy:
    needs: build-and-push
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to EC2
        run: |
          ssh $EC2_HOST "cd /app && docker-compose pull && docker-compose up -d"
```

### AWS resources needed

| Resource | Purpose |
|---|---|
| RDS MSSQL | Production MSSQL database |
| RDS MySQL | Production MySQL for Drupal |
| S3 bucket | Static React build assets |
| EC2 or ECS | Running Docker containers |
| CloudFront | CDN in front of S3 + API |
| ECR | Docker image registry |

---

## 18. Coding Instructions for AI Agent

> This section is written specifically for an AI coding agent. Follow these instructions precisely when generating code for this project.

### General rules

- Never mix concerns between services. Laravel files only handle auth. C# files only handle commerce. Drupal config only handles content.
- Always use environment variables for secrets — never hardcode JWT secrets, database passwords, or API keys.
- The `JWT_SECRET` / `Jwt__Secret` value must be identical in both Laravel and C# services.
- Every C# controller endpoint that is not public must have `[Authorize]` or `[Authorize(Roles = "...")]`.
- Every Laravel route that is not public must have `->middleware('auth:api')`.

### When generating Laravel code

- Use `tymon/jwt-auth` for all JWT operations — not Laravel Sanctum, not Passport.
- Database driver is `sqlsrv` — never use `mysql` or `pgsql` in this service.
- The only models needed are `User`. Do not create Product, Order, or Cart models in Laravel.
- The only tables Laravel writes to are `users` and `customers`.
- Always hash passwords with `Hash::make()` — never store plaintext.
- Always return consistent JSON responses: `{ data: ..., message: ..., status: ... }`.

### When generating C# code

- Use Entity Framework Core with `UseSqlServer()` — not Dapper, not raw ADO.NET.
- JWT validation uses `Microsoft.AspNetCore.Authentication.JwtBearer` — do not write custom token parsing.
- Extract user ID from JWT claims using `User.FindFirst(ClaimTypes.NameIdentifier)`.
- Extract role from JWT claims using `User.FindFirst(ClaimTypes.Role)`.
- After every confirmed Stripe payment, call the Laravel internal webhook at `LaravelUrl/api/internal/order-completed`.
- Use async/await on all database and HTTP calls — no synchronous blocking.
- Return `IActionResult` from all controller methods.

### When generating React code

- Never store JWT tokens in localStorage or sessionStorage — store in React context state only.
- All API calls go through the helper functions in `src/api/index.js` — never call fetch directly in a component.
- Every admin route must be wrapped in `<RequireRole role="store_manager">`.
- Product detail pages must merge data from both C# (price, stock) and Drupal (description, images) using `drupalNodeId`.
- Use CSS variables for all colors — never hardcode hex values in component styles.
- Handle 401 responses globally in the API helper — clear auth context and redirect to `/login`.

### When generating Drupal config

- Do not write custom PHP modules for basic content management — use the admin UI.
- JSON:API is enabled by default in Drupal 10 — do not install additional REST modules.
- CORS config goes in `sites/default/services.yml` — not in `.htaccess`.
- Content type machine names must match exactly: `banner`, `blog_post`, `promotion`, `product_content`, `featured_section`.

### Build order for the AI agent

Follow this exact sequence to avoid dependency issues:

```
1. Start Docker Compose (mssql + mysql containers first)
2. Run MSSQL schema migrations (all CREATE TABLE statements from Section 5)
3. Build Laravel auth service — test POST /api/auth/register and /api/auth/login
4. Build C# commerce API — test GET /api/products (public, no auth needed)
5. Verify JWT works: login via Laravel, use token on C# endpoint
6. Install and configure Drupal — create content types via admin UI
7. Build React frontend — start with auth pages (login, register)
8. Build React storefront pages (home, products, product detail)
9. Build React admin pages (products, orders, CRM)
10. Integrate Stripe payments end to end
11. Test full checkout flow: browse → cart → pay → order created → CRM updated
```

### Critical integration tests to run

- Register a user via React → verify user appears in MSSQL → verify CRM customer record created
- Login via React → get JWT → use JWT on C# endpoint → verify 200 OK
- Use expired or tampered JWT on C# endpoint → verify 401
- Login as `customer` → try to access `/api/crm/customers` → verify 403
- Login as `store_manager` → access `/api/crm/customers` → verify 200
- Place an order and confirm Stripe payment → verify order in MSSQL → verify LTV updated in CRM
- Create a banner in Drupal admin → verify it appears via `/jsonapi/node/banner` → verify it renders on React homepage

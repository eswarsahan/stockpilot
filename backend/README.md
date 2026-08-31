# StockPilot

StockPilot is a backend inventory management API built with **Go, Gin, and PostgreSQL**, focused on practical backend engineering concerns such as JWT authentication, layered architecture, transactional inventory operations, concurrency safety, input validation, error handling, and inventory history.

The project is intentionally small in scope while demonstrating backend patterns that are relevant to production inventory systems.

---

## Tech Stack

* **Go**
* **Gin**
* **PostgreSQL**
* `database/sql`
* `pgx` PostgreSQL driver
* JWT authentication
* bcrypt password hashing
* REST-style HTTP API
* SQL migrations

---

## Architecture

StockPilot follows a layered architecture:

```text
                         HTTP Request
                              │
                              ▼
                       ┌─────────────┐
                       │ Middleware  │
                       │    Auth     │
                       └──────┬──────┘
                              │
                              ▼
                       ┌─────────────┐
                       │   Handler   │
                       └──────┬──────┘
                              │
                              ▼
                       ┌─────────────┐
                       │   Service   │
                       └──────┬──────┘
                              │
                              ▼
                       ┌─────────────┐
                       │ Repository  │
                       └──────┬──────┘
                              │
                              ▼
                       ┌─────────────┐
                       │ PostgreSQL  │
                       └─────────────┘
```

Inventory stock changes use PostgreSQL transactions and row-level locking:

```text
                     Inventory Service
                            │
                            ▼
                    BEGIN TRANSACTION
                            │
                            ▼
                  SELECT ... FOR UPDATE
                            │
                            ▼
                    Update product stock
                            │
                            ▼
                Create inventory transaction
                            │
                            ▼
                          COMMIT
```

This keeps product stock and inventory history consistent when stock operations are performed.

---

## Project Structure

```text
stockpilot/

│
├── backend/
│
│   ├── cmd/
│   │   └── api/
│   │       └── main.go
│   │
│   ├── internal/
│   │   ├── config/
│   │   │   └── config.go
│   │   │
│   │   ├── database/
│   │   │   └── database.go
│   │   │
│   │   ├── handler/
│   │   │   ├── dashboard.go
│   │   │   ├── errors.go
│   │   │   ├── inventory.go
│   │   │   ├── product.go
│   │   │   └── user.go
│   │   │
│   │   ├── middleware/
│   │   │   └── auth.go
│   │   │
│   │   ├── model/
│   │   │   ├── dashboard.go
│   │   │   ├── inventory.go
│   │   │   ├── product.go
│   │   │   └── user.go
│   │   │
│   │   ├── repository/
│   │   │   ├── dashboard.go
│   │   │   ├── errors.go
│   │   │   ├── inventory.go
│   │   │   ├── product.go
│   │   │   └── user.go
│   │   │
│   │   └── service/
│   │       ├── dashboard.go
│   │       ├── errors.go
│   │       ├── inventory.go
│   │       ├── product.go
│   │       └── user.go
│   │
│   ├── migrations/
│   │   ├── 001_create_users.sql
│   │   ├── 002_create_products.sql
│   │   └── 003_create_inventory_transactions.sql
│   │
│   ├── .env.example
│   ├── .gitignore
│   ├── go.mod
│   └── go.sum
│
└── frontend/
```

The local `.env` file is intentionally excluded from version control.

### Package Responsibilities

| Package               | Responsibility                                                          |
| --------------------- | ----------------------------------------------------------------------- |
| `cmd/api`             | Application entry point and dependency wiring                           |
| `internal/handler`    | HTTP request parsing, responses, routing, and HTTP-level error handling |
| `internal/service`    | Business rules and application logic                                    |
| `internal/repository` | PostgreSQL queries and transactional data access                        |
| `internal/model`      | Domain and data structures                                              |
| `internal/middleware` | JWT authentication and authenticated user context                       |
| `internal/database`   | Database connection setup                                               |
| `internal/config`     | Environment-based application configuration                             |
| `migrations`          | Database schema changes                                                 |

---

# Core Features

## Authentication

StockPilot supports:

* User registration
* User login
* Password hashing with bcrypt
* JWT-based authentication
* Protected inventory operations
* Authenticated user identification through middleware

Protected requests use:

```http
Authorization: Bearer <jwt>
```

The authentication middleware validates the JWT and places the authenticated user ID into the Gin request context.

---

## Products

Products contain:

* Name
* Price
* Stock
* Low-stock threshold
* Creation timestamp
* Update timestamp

The current API supports:

* Creating products
* Listing all products
* Retrieving a product by ID
* Updating products
* Deleting products

Product listing is currently implemented without pagination, search, or filtering.

These capabilities can be introduced later as the API grows.

---

## Inventory

StockPilot supports two inventory operations:

* Stock In
* Stock Out

Every stock operation creates a corresponding inventory transaction.

A transaction contains:

* Product ID
* Transaction type
* Quantity
* Reason
* Creation timestamp

Transaction types are:

```text
IN
OUT
```

Stock-out operations cannot reduce inventory below zero.

---

# Inventory Stock In

Stock-in operations increase the product's current stock.

The operation performs:

1. Begin database transaction
2. Lock the product row
3. Read current stock
4. Increase stock
5. Create inventory transaction
6. Commit transaction

Conceptually:

```text
Stock In Request
      │
      ▼
BEGIN
      │
      ▼
Lock Product Row
      │
      ▼
Increase Stock
      │
      ▼
Create IN Transaction
      │
      ▼
COMMIT
```

If any operation fails, the transaction is rolled back.

---

# Inventory Stock Out

Stock-out operations decrease the product's current stock.

The operation performs:

1. Begin database transaction
2. Lock the product row
3. Read current stock
4. Check available inventory
5. Reject the operation if stock is insufficient
6. Decrease stock
7. Create inventory transaction
8. Commit transaction

Conceptually:

```text
Stock Out Request
       │
       ▼
BEGIN
       │
       ▼
Lock Product Row
       │
       ▼
Check Current Stock
       │
       ├──── insufficient ────► ROLLBACK
       │
       ▼
Decrease Stock
       │
       ▼
Create OUT Transaction
       │
       ▼
COMMIT
```

This ensures that inventory cannot become negative through the application.

---

# Transactional Inventory Operations

Stock changes and inventory history must remain consistent.

For example, a successful stock-out must perform both operations:

```text
Decrease product stock
          +
Create inventory transaction
```

These operations are executed inside the same PostgreSQL transaction.

If creating the inventory transaction fails after the stock update, the entire transaction is rolled back.

This prevents the database from reaching an inconsistent state where stock changed but the inventory history was not recorded.

---

# Concurrency Safety

Inventory operations use PostgreSQL row-level locking.

The product row is locked using:

```sql
SELECT stock
FROM products
WHERE id = $1
FOR UPDATE;
```

This is particularly important when multiple requests attempt to modify the same product simultaneously.

For example:

```text
Request A ───────────────┐
                         │
                         ▼
                 SELECT ... FOR UPDATE
                         │
                         ▼
                    Stock = 10
                         │
                         ▼
                  Deduct inventory
                         │
                         ▼
                      COMMIT
                         │
Request B ───────────────┘
              waits for the row lock
                         │
                         ▼
                  reads updated stock
                         │
                         ▼
                 continues safely
```

The row-level lock prevents concurrent requests from both modifying the same inventory value based on stale stock information.

---

# Inventory History

Every successful stock operation creates a record in `inventory_transactions`.

Example:

```json
[
  {
    "id": 3,
    "product_id": 1,
    "type": "IN",
    "quantity": 100,
    "reason": "Large order",
    "created_at": "2026-08-31T02:38:58+05:30"
  },
  {
    "id": 2,
    "product_id": 1,
    "type": "OUT",
    "quantity": 5,
    "reason": "Customer order",
    "created_at": "2026-08-31T02:37:57+05:30"
  }
]
```

Transactions are returned in reverse chronological order, with the newest inventory activity appearing first.

---

# Dashboard

The dashboard provides aggregated inventory statistics.

The API returns:

* Total number of products
* Total stock
* Number of low-stock products
* Number of out-of-stock products

Example:

```json
{
  "total_products": 1,
  "total_stock": 130,
  "low_stock_products": 0,
  "out_of_stock_products": 0
}
```

The statistics are calculated using PostgreSQL aggregation queries.

---

# Database Design

The current database consists of three main tables:

```text
users

products

inventory_transactions
        │
        │
        └──────────► products
```

The relationship between products and inventory history is:

```text
products
   │
   │ 1
   │
   │
   │ many
   ▼
inventory_transactions
```

Each inventory transaction belongs to a specific product through `product_id`.

---

# Database Migrations

Current migrations:

```text
001_create_users.sql
002_create_products.sql
003_create_inventory_transactions.sql
```

Migrations should be applied in numerical order.

The migrations define the PostgreSQL schema, including:

* Primary keys
* Foreign keys
* Check constraints
* Default timestamps
* Inventory-related constraints

---

# Error Handling

Business errors are represented in the service layer rather than coupling business logic directly to HTTP status codes.

The handler layer maps service errors to HTTP responses.

Typical mappings include:

| Situation                         | HTTP Status                 |
| --------------------------------- | --------------------------- |
| Invalid input                     | `400 Bad Request`           |
| Missing or invalid authentication | `401 Unauthorized`          |
| Resource does not exist           | `404 Not Found`             |
| Insufficient stock                | `409 Conflict`              |
| Internal database failure         | `500 Internal Server Error` |

This keeps HTTP transport concerns inside the handler layer while allowing service logic to remain independent of HTTP.

---

# API Endpoints

| Method   | Endpoint                         | Description                        | Authentication |
| -------- | -------------------------------- | ---------------------------------- | -------------- |
| `GET`    | `/health`                        | Health check                       | No             |
| `POST`   | `/api/auth/register`             | Register a new user                | No             |
| `POST`   | `/api/auth/login`                | Authenticate user and obtain JWT   | No             |
| `GET`    | `/api/products`                  | List all products                  | Yes            |
| `POST`   | `/api/products`                  | Create a product                   | Yes            |
| `GET`    | `/api/products/:id`              | Get a product by ID                | Yes            |
| `PUT`    | `/api/products/:id`              | Update a product                   | Yes            |
| `DELETE` | `/api/products/:id`              | Delete a product                   | Yes            |
| `POST`   | `/api/products/:id/stock-in`     | Add inventory                      | Yes            |
| `POST`   | `/api/products/:id/stock-out`    | Remove inventory                   | Yes            |
| `GET`    | `/api/products/:id/transactions` | Get inventory history              | Yes            |
| `GET`    | `/api/dashboard/stats`           | Get inventory dashboard statistics | Yes            |

---

# Product Listing

Products can be retrieved using:

```http
GET /api/products
```

Example response:

```json
[
  {
    "id": 1,
    "name": "Gaming Laptop",
    "price": 1299.99,
    "stock": 130,
    "low_stock_threshold": 5,
    "created_at": "2026-08-31T01:53:25+05:30",
    "updated_at": "2026-08-31T02:38:58+05:30"
  }
]
```

The initial implementation intentionally keeps product listing simple.

Pagination, filtering, sorting, and search can be added later.

---

# Stock Operations

Stock can be added using:

```http
POST /api/products/{id}/stock-in
```

Example:

```json
{
  "quantity": 20,
  "reason": "New shipment"
}
```

Stock can be removed using:

```http
POST /api/products/{id}/stock-out
```

Example:

```json
{
  "quantity": 5,
  "reason": "Customer order"
}
```

Both operations require authentication.

---

# Transaction History

Inventory history can be retrieved using:

```http
GET /api/products/{id}/transactions
```

Example:

```http
GET /api/products/1/transactions
Authorization: Bearer <jwt>
```

The endpoint returns all inventory transactions associated with the requested product.

---

# Configuration

StockPilot reads configuration from environment variables.

Create a local `.env` file or configure the variables directly in the environment.

Example:

```env
PORT=8080

DATABASE_URL=postgres://postgres:password@localhost:5432/stockpilot?sslmode=disable

JWT_SECRET=change-me
```

Do **not** commit the real `.env` file.

The repository contains `.env.example` as a configuration template.

---

# Running the Application

Make sure PostgreSQL is running and the `stockpilot` database has been created.

Apply the SQL migrations in numerical order.

Then start the API:

```bash
go run ./cmd/api
```

The default server address is:

```text
http://localhost:8080
```

Health check:

```http
GET /health
```

Expected response:

```json
{
  "status": "ok"
}
```

---

# Build

Build the API:

```bash
go build ./cmd/api
```

Format the project:

```bash
gofmt -w .
```

Run the Go test command:

```bash
go test ./...
```

Tests will be expanded as automated test coverage is added to the project.

---

# Verification

Before committing changes, verify the project with:

```bash
gofmt -w .
go build ./cmd/api
go test ./...
```

The application should compile successfully before moving changes to the frontend or adding new features.

---

# Engineering Concepts Demonstrated

StockPilot focuses on backend engineering fundamentals rather than simply implementing CRUD endpoints.

### Database Transactions

Stock In and Stock Out operations use PostgreSQL transactions to keep stock changes and inventory history consistent.

### Row-Level Locking

`SELECT ... FOR UPDATE` protects inventory from concurrent modification.

### Inventory Consistency

Stock changes and their corresponding transaction records are committed together or rolled back together.

### Authentication

JWT authentication identifies authenticated users and protects private API operations.

### Password Security

Passwords are stored as bcrypt hashes rather than plaintext values.

### Dependency Injection

Repositories, services, and handlers are wired together at application startup.

### Layered Architecture

HTTP handling, business logic, and database access are separated into distinct layers.

### Error Classification

Service-level business errors are mapped to appropriate HTTP responses by the handler layer.

### SQL Aggregation

Dashboard statistics are calculated using PostgreSQL aggregation queries.

### Input Validation

The service layer validates important business inputs such as product IDs, quantities, prices, stock values, and required fields.

---

# Development Philosophy

The project intentionally prioritizes **correctness and backend fundamentals** over implementing a large number of features.

The main engineering problems addressed are:

```text
How do we safely modify inventory?

How do we prevent inventory from becoming negative?

How do we handle concurrent stock operations?

How do we keep stock and inventory history consistent?

How do we authenticate API requests?

How do we separate HTTP concerns from business logic?

How do we keep database access isolated from application logic?

How do we provide useful inventory statistics?

How do we keep the initial system small enough to understand?
```

These concerns are central to the design of StockPilot.

---

# Future Improvements

Possible future improvements include:

* Pagination
* Product search and filtering
* Product sorting
* More comprehensive automated tests
* API documentation/OpenAPI
* Refresh tokens
* Role-based authorization
* Redis caching
* Warehouse management
* Stock transfers between warehouses
* Real-time inventory updates using WebSockets
* Request IDs and distributed tracing
* Metrics and observability
* Docker-based local development
* CI/CD pipeline
* Automated migration tooling

WebSockets could eventually be used to push real-time updates to the dashboard when inventory changes, for example:

```text
Stock In / Stock Out
        │
        ▼
    Backend
        │
        ▼
   WebSocket
        │
        ▼
 Dashboard updates
```

These improvements are intentionally outside the current MVP.

---

## License

This project is intended as a learning and portfolio project.

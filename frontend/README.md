# StockPilot Frontend

StockPilot is a frontend inventory management application built with **Next.js, React, TypeScript, and Tailwind CSS**.

The frontend provides a simple interface for managing products, performing inventory operations, viewing transaction history, and monitoring inventory statistics through a dashboard.

The application communicates with the StockPilot backend API using authenticated HTTP requests with JWT access tokens.

The project is intentionally small in scope while demonstrating practical frontend engineering concerns such as client-side authentication, protected pages, API integration, CRUD operations, inventory workflows, loading states, error handling, and reusable UI components.

---

## Tech Stack

* **Next.js**
* **React**
* **TypeScript**
* **Tailwind CSS**
* Client-side React state management with `useState`
* React lifecycle handling with `useEffect`
* REST API integration using `fetch`
* JWT authentication
* Browser `localStorage` for access token storage

---

# Application Architecture

The frontend communicates with the StockPilot backend API.

```text
                    Browser

                       │
                       ▼

                Next.js Application

                       │
          ┌────────────┼────────────┐
          │            │            │
          ▼            ▼            ▼
       Login       Dashboard     Products
          │            │            │
          │            │            ├── Product CRUD
          │            │            ├── Stock In
          │            │            ├── Stock Out
          │            │            └── History
          │            │
          └────────────┴────────────┐
                                    │
                                    ▼
                             JWT Access Token
                                    │
                                    ▼
                            Backend REST API
                                    │
                                    ▼
                               PostgreSQL
```

Authenticated requests include the JWT access token:

```http
Authorization: Bearer <jwt>
```

The backend is responsible for validating the token and enforcing authorization.

---

# Project Structure

The current frontend application follows a Next.js App Router structure:

```text
frontend/

├── src/
│   └── app/
│       │
│       ├── login/
│       │   └── page.tsx
│       │
│       ├── dashboard/
│       │   └── page.tsx
│       │
│       ├── products/
│       │   └── page.tsx
│       │
│       ├── layout.tsx
│       └── page.tsx
│
├── public/
│
├── package.json
├── package-lock.json
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
└── README.md
```

The exact generated files may vary depending on the Next.js project configuration.

---

## Page Responsibilities

| Page         | Responsibility                   |
| ------------ | -------------------------------- |
| `/`          | Application entry point          |
| `/login`     | User authentication              |
| `/dashboard` | Inventory statistics overview    |
| `/products`  | Product and inventory management |

---

# Authentication

The frontend integrates with the StockPilot authentication API.

Users can:

* Register through the backend API
* Log in through the frontend
* Receive a JWT access token
* Store the access token locally
* Access protected application pages
* Log out and remove the access token

The token is currently stored in browser `localStorage`:

```text
localStorage
    │
    └── access_token
```

Authenticated API requests send the token using the HTTP `Authorization` header:

```http
Authorization: Bearer <jwt>
```

---

# Login Flow

The login flow is:

```text
User
 │
 ▼
Login Page
 │
 ▼
Enter credentials
 │
 ▼
POST /api/auth/login
 │
 ▼
Backend validates credentials
 │
 ▼
JWT returned
 │
 ▼
Store access_token
 │
 ▼
Navigate to Dashboard
```

If authentication fails, the frontend displays the returned error.

---

# Protected Pages

The dashboard and products page check for an access token before loading protected data.

The general flow is:

```text
Open protected page
        │
        ▼
Read access_token
        │
        ├──── missing ────► /login
        │
        ▼
Call protected API
        │
        ├──── 401 ────────► remove token
        │                         │
        │                         ▼
        │                       /login
        │
        ▼
Display application
```

This provides basic client-side route protection.

The backend remains the authoritative source for authentication and authorization.

---

# Dashboard

The dashboard provides a high-level overview of the inventory.

It displays:

* Total Products
* Total Stock
* Low Stock Products
* Out of Stock Products

The frontend retrieves these statistics from:

```http
GET /api/dashboard/stats
```

Example response:

```json
{
  "total_products": 10,
  "total_stock": 250,
  "low_stock_products": 3,
  "out_of_stock_products": 1
}
```

The dashboard presents these values using reusable statistic cards.

Conceptually:

```text
                 Dashboard

        ┌───────────────────────────┐
        │      Total Products       │
        │            10             │
        └───────────────────────────┘

        ┌───────────────────────────┐
        │        Total Stock        │
        │           250             │
        └───────────────────────────┘

        ┌───────────────────────────┐
        │         Low Stock         │
        │             3             │
        └───────────────────────────┘

        ┌───────────────────────────┐
        │       Out of Stock        │
        │             1             │
        └───────────────────────────┘
```

---

# Products

The products page is the primary inventory management interface.

Products contain:

* Product ID
* Product name
* Price
* Current stock
* Low-stock threshold
* Creation timestamp
* Update timestamp

The frontend retrieves products using:

```http
GET /api/products
```

Products are displayed in a table.

---

# Product CRUD

The frontend supports the complete product CRUD workflow.

## Create

Users can create a product using the **Add Product** form.

```http
POST /api/products
```

Example request:

```json
{
  "name": "Gaming Laptop",
  "price": 1299.99,
  "stock": 10,
  "low_stock_threshold": 5
}
```

After a successful response, the new product is added to the product list.

---

## Read

Products are loaded from:

```http
GET /api/products
```

The frontend displays:

```text
Product
Price
Stock
Threshold
Status
Actions
```

---

## Update

Users can edit an existing product.

```http
PUT /api/products/{id}
```

The existing product values are loaded into the edit form.

After a successful update, the frontend replaces the corresponding product in the current state.

---

## Delete

Users can delete a product.

```http
DELETE /api/products/{id}
```

The frontend asks for confirmation before deleting the product.

After successful deletion, the product is removed from the displayed list.

---

# Product Stock Status

The products page calculates a visual stock status based on the product's current stock and low-stock threshold.

The rules are:

```text
stock === 0
    │
    └── Out of stock

stock <= low_stock_threshold
    │
    └── Low stock

otherwise
    │
    └── In stock
```

The UI uses different colors to make inventory conditions easy to identify.

```text
Green  → In stock
Amber  → Low stock
Red    → Out of stock
```

---

# Inventory Management

Inventory operations are mapped directly to products.

The products page provides:

* Stock In
* Stock Out
* Transaction History

This keeps product information and inventory operations in a single workflow.

```text
Products

   │
   ├── Product Information
   │
   ├── Stock In
   │
   ├── Stock Out
   │
   └── Transaction History
```

There is no separate inventory management page because inventory belongs directly to each product.

---

# Stock In

Stock In increases the current product stock.

The frontend sends:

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

The UI provides a modal containing:

* Quantity
* Reason
* Cancel button
* Add Stock button

After a successful operation, the product list is refreshed so the updated stock value is displayed.

---

# Stock Out

Stock Out decreases the current product stock.

The frontend sends:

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

The backend is responsible for ensuring that stock cannot become negative.

If there is insufficient stock, the backend returns an error and the frontend displays it to the user.

---

# Inventory History

Each product provides a **History** action.

The frontend retrieves transaction history using:

```http
GET /api/products/{id}/transactions
```

Example response:

```json
[
  {
    "id": 3,
    "product_id": 1,
    "type": "IN",
    "quantity": 100,
    "reason": "New shipment",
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

The history is displayed inside a modal.

Transaction types are visually differentiated:

```text
IN
    Green

OUT
    Red
```

---

# Loading States

The frontend provides loading states for asynchronous operations.

Examples include:

```text
Loading dashboard...

Loading products...

Loading transactions...

Saving...

Processing...
```

This prevents the interface from appearing unresponsive while waiting for the backend API.

---

# Error Handling

API failures are handled on the frontend and displayed to the user.

Examples include:

* Failed API requests
* Invalid authentication
* Invalid product data
* Insufficient stock
* Failed product creation
* Failed product updates
* Failed product deletion
* Failed transaction history requests

Example UI:

```text
┌────────────────────────────────────────────┐
│ Failed to load products                    │
└────────────────────────────────────────────┘
```

Authentication failures are handled separately.

When the backend returns:

```http
401 Unauthorized
```

the frontend:

1. Removes the stored access token
2. Redirects the user to `/login`

---

# Navigation

The application provides navigation between the major areas of the application.

Current navigation:

```text
Dashboard
    │
    └── Products

Products
    │
    └── Dashboard
```

The dashboard provides a **Products** navigation button.

The products page provides a **Dashboard** navigation button.

Logout is available from authenticated pages.

---

# API Integration

The frontend currently communicates with the local backend API using:

```text
http://localhost:8080/api
```

The products page uses the following API endpoints:

```http
GET    /api/products
POST   /api/products
PUT    /api/products/{id}
DELETE /api/products/{id}

POST   /api/products/{id}/stock-in
POST   /api/products/{id}/stock-out

GET    /api/products/{id}/transactions
```

The dashboard uses:

```http
GET /api/dashboard/stats
```

Authentication uses:

```http
POST /api/auth/login
```

---

# API Authentication

Protected requests include:

```http
Authorization: Bearer <jwt>
```

For example:

```http
GET /api/products
Authorization: Bearer <jwt>
```

The JWT is retrieved from:

```text
localStorage.getItem("access_token")
```

The backend validates the token.

---

# State Management

The current application intentionally uses React's built-in state management.

The primary tools are:

```typescript
useState
useEffect
```

For example, the products page maintains state for:

```text
products
loading
error
formMode
inventoryMode
selectedProduct
transactions
showTransactions
transactionsLoading
formName
formPrice
formStock
formThreshold
inventoryQuantity
inventoryReason
submitting
```

This approach is intentionally simple because the current application does not require a global state management library.

Libraries such as Redux or Zustand can be introduced later if the application becomes significantly larger.

---

# Reusable UI Components

The dashboard currently contains a reusable statistics component:

```text
StatCard
```

The component receives:

```typescript
type StatCardProps = {
  title: string;
  value: number;
  description: string;
  color: "blue" | "green" | "amber" | "red";
};
```

This keeps the four dashboard statistics consistent while avoiding duplicated markup.

As the application grows, additional reusable components can be extracted for:

* Buttons
* Modals
* Form inputs
* Alerts
* Tables
* Navigation
* Product status badges

---

# Styling

The application uses **Tailwind CSS** for styling.

The UI follows a simple inventory-management design using:

* Slate backgrounds
* White cards
* Rounded corners
* Subtle borders
* Soft shadows
* Green inventory actions
* Amber warnings
* Red destructive actions
* Blue history actions

The design prioritizes clarity over visual complexity.

---

# Responsive Design

The frontend is designed to work across common screen sizes.

Dashboard statistics use responsive grid layouts:

```text
Small screens
    │
    └── 2 columns

Large screens
    │
    └── 4 columns
```

The products table uses horizontal scrolling on smaller screens so that all product actions remain accessible.

---

# Environment Configuration

The current frontend uses the local backend API:

```text
http://localhost:8080/api
```

For a production deployment, the API URL should be moved into an environment variable.

For example:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080/api
```

The frontend can then use:

```typescript
const API_URL =
  process.env.NEXT_PUBLIC_API_URL;
```

The environment file should not contain secrets that need to remain private because `NEXT_PUBLIC_*` variables are exposed to the browser.

---

# Running the Frontend

Make sure the StockPilot backend is running first.

From the frontend directory:

```bash
npm install
```

Then start the development server:

```bash
npm run dev
```

The application will normally be available at:

```text
http://localhost:3000
```

The frontend expects the backend API to be available at:

```text
http://localhost:8080
```

---

# Production Build

Create a production build:

```bash
npm run build
```

Start the production server:

```bash
npm run start
```

The production build should complete successfully before deployment.

---

# Verification

Before committing frontend changes, verify the application with:

```bash
npm run build
```

For development:

```bash
npm run dev
```

Then manually verify:

```text
Login
  │
  ▼
Dashboard
  │
  ▼
Products
  │
  ├── Create Product
  ├── Edit Product
  ├── Delete Product
  ├── Stock In
  ├── Stock Out
  └── Transaction History
```

Also verify that:

```text
Missing token
    └── redirects to /login

Expired/invalid token
    └── redirects to /login

Successful login
    └── opens dashboard

Product changes
    └── update the UI correctly

Stock operations
    └── update displayed inventory

Transaction history
    └── displays inventory activity
```

---

# Frontend and Backend Relationship

The frontend is intentionally separated from the backend.

```text
┌─────────────────────────────┐
│       StockPilot Frontend   │
│                             │
│ Next.js                     │
│ React                       │
│ TypeScript                  │
│ Tailwind CSS                │
└──────────────┬──────────────┘
               │
               │ HTTP + JWT
               ▼
┌─────────────────────────────┐
│       StockPilot Backend    │
│                             │
│ Go                          │
│ Gin                         │
│ Service Layer               │
│ Repository Layer            │
└──────────────┬──────────────┘
               │
               ▼
┌─────────────────────────────┐
│        PostgreSQL           │
└─────────────────────────────┘
```

The frontend is responsible for presentation and user interaction.

The backend remains responsible for:

* Authentication
* Authorization
* Business rules
* Validation
* Inventory consistency
* Transactions
* Concurrency safety
* Database access

This separation keeps the frontend relatively simple while allowing the backend to remain the authoritative source of business logic.

---

# Current MVP Features

The current frontend supports:

* User login
* JWT-based authenticated sessions
* Protected dashboard
* Inventory dashboard statistics
* Product listing
* Product creation
* Product editing
* Product deletion
* Stock In
* Stock Out
* Inventory transaction history
* Stock status indicators
* Loading states
* API error handling
* Unauthorized request handling
* Dashboard ↔ Products navigation
* Logout

---

# Current Limitations

The current frontend intentionally keeps the implementation simple.

Current limitations include:

* Client-side authentication checks
* JWT stored in `localStorage`
* No refresh-token workflow
* No global state management library
* No pagination
* No product search
* No product filtering
* No product sorting
* No advanced form validation library
* No automated frontend tests
* No component testing
* No end-to-end testing
* API URL is currently configured for local development
* No real-time inventory updates
* No role-based UI permissions

These limitations are acceptable for the current MVP and can be addressed as the application grows.

---

# Engineering Concepts Demonstrated

The StockPilot frontend focuses on practical frontend engineering fundamentals.

### Client-Side Authentication

The application stores and sends JWT access tokens when communicating with protected backend endpoints.

### Protected Application Pages

Authenticated pages check for the presence of an access token and redirect unauthenticated users to the login page.

### API Integration

The frontend communicates with the backend through REST-style HTTP endpoints using the browser `fetch` API.

### CRUD Operations

Products can be created, retrieved, updated, and deleted through the user interface.

### Inventory Workflows

Stock In and Stock Out operations are directly integrated into the product management interface.

### Transaction History

Users can inspect inventory activity for individual products.

### Loading States

Asynchronous operations provide user feedback while API requests are being processed.

### Error Handling

Backend errors are surfaced to the user instead of silently failing.

### Authentication Failure Handling

Unauthorized responses remove the local token and redirect the user back to authentication.

### Component Reuse

Repeated UI patterns such as dashboard statistics are represented using reusable React components.

### Responsive UI

Tailwind responsive utilities are used to keep the application usable across different screen sizes.

### Separation of Concerns

The frontend focuses on presentation and interaction while the backend owns business rules and database consistency.

---

# Development Philosophy

The frontend intentionally prioritizes **clarity, simplicity, and correctness** over introducing unnecessary abstractions.

The main frontend problems addressed are:

```text
How should users authenticate?

How should protected pages behave?

How should API requests be handled?

How should loading states be displayed?

How should API errors be surfaced?

How should product CRUD be represented in the UI?

How should inventory operations be connected to products?

How should inventory history be displayed?

How should authentication failures be handled?

How should the UI remain simple enough to understand?

How should the frontend remain independent from backend implementation details?
```

The goal is to provide a small but complete interface around the StockPilot backend.

---

# Future Improvements

Possible future frontend improvements include:

* Environment-based API configuration
* Centralized API client
* Shared authentication utilities
* Route middleware or server-side authentication strategy
* Improved token/session management
* Refresh-token support
* Reusable modal components
* Reusable form components
* Reusable table components
* Form validation with a dedicated validation library
* Product search
* Product filtering
* Product sorting
* Pagination
* Dashboard charts
* Inventory activity charts
* Toast notifications
* Better accessibility
* Keyboard navigation
* Automated unit tests
* Component tests
* End-to-end tests
* Loading skeletons
* Error boundaries
* Role-based UI permissions
* Real-time inventory updates using WebSockets
* Production deployment configuration

A future real-time dashboard could eventually follow:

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
    Frontend
        │
        ▼
Dashboard updates
```

These improvements are intentionally outside the current MVP.

---

# License

This project is intended as a learning and portfolio project.

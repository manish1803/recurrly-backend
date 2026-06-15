# Recurrly Backend Service

Production-grade, MVC-architected Express + TypeScript REST API service powering the Recurrly subscription manager. The service is integrated with Clerk for multi-tenant token verification and Prisma (PostgreSQL) for high-performance schema management.

---

## Architecture Design: MVC Pattern

This service utilizes a strict Model-View-Controller pattern to ensure decoupling of data fetching, response serialization, and request handling:

```
                  ┌──────────────────────┐
                  │     HTTP Request     │
                  └──────────┬───────────┘
                             ▼
                  ┌──────────────────────┐
                  │    Router (Routes)   │ (Registers paths, mounts auth verification)
                  └──────────┬───────────┘
                             ▼
                  ┌──────────────────────┐
                  │      Controller      │ (Validates fields, sanitizes inputs, catches errors)
                  └─────┬───────────▲────┘
                        │           │
           ┌────────────▼───┐  ┌────┴───────────┐
           │  Model (Prisma)│  │View (Present)  │
           │  (DB Queries)  │  │(JSON Schema)  │
           └────────────────┘  └────────────────┘
```

- **Models (`src/models/`)**: Interfaces directly with Prisma Client to implement CRUD logic. Completely isolated from Express request/response objects.
- **Views (`src/views/`)**: Handles JSON presentation formatting and serialization to ensure data formats align with the mobile app's expectation.
- **Controllers (`src/controllers/`)**: Reads parameters, runs sanitization logic, maps database results to presenter formatting, and catches errors.
- **Routes (`src/routes/`)**: Plain router entrypoints registering endpoints and attaching auth middleware.

---

## Getting Started

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **PostgreSQL Database**: Accessible via connection string (e.g. Neon, Supabase, RDS)

### Installation

1. Install backend dependencies:
   ```bash
   npm install
   ```

2. Initialize environment parameters (`.env` file):
   Create a `.env` file in the backend root directory with the following variables:
   ```env
   PORT=3000
   DATABASE_URL="your-postgresql-connection-string"
   CLERK_PUBLISHABLE_KEY="your-clerk-publishable-key"
   CLERK_SECRET_KEY="your-clerk-secret-key"
   ```

3. Push the Prisma schema structure to your database:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```

4. Start the server in Development mode (with auto-reload):
   ```bash
   npm run dev
   ```

5. Build for Production:
   ```bash
   npm run build
   npm run start
   ```

---

## API Endpoints and Instructions

### Authentication
All routes except `GET /api/health` require Bearer Authentication via Clerk JWT tokens.
- Add headers: `Authorization: Bearer <token>`
- If Clerk credentials are not configured or set to fallback placeholders, the backend automatically uses a mock user ID: `user_test_merlin`.

---

### Health Check

#### `GET /api/health`
Checks server status. (Does not require auth).

- **Headers**: None
- **Response (200 OK)**:
  ```json
  {
    "status": "ok",
    "timestamp": "2026-06-13T08:00:00.000Z"
  }
  ```

---

### Subscriptions Management

#### `GET /api/subscriptions`
Retrieves all subscriptions belonging to the authenticated user.

- **Headers**: `Authorization: Bearer <token>`
- **Response (200 OK)**:
  ```json
  [
    {
      "id": "1a2b3c4d-5e6f-7g8h-9i0j-1k2l3m4n5o6p",
      "name": "Spotify Premium",
      "price": 10.99,
      "currency": "USD",
      "billing": "Monthly",
      "category": "Music",
      "paymentMethod": "Visa ending in 4242",
      "status": "active",
      "startDate": "2026-01-01T00:00:00.000Z",
      "renewalDate": "2026-02-01T00:00:00.000Z",
      "color": "#1DB954",
      "serviceKey": "spotify",
      "createdAt": "2026-01-01T00:00:00.000Z",
      "updatedAt": "2026-01-01T00:00:00.000Z"
    }
  ]
  ```

---

#### `GET /api/subscriptions/upcoming`
Retrieves user's active subscriptions scheduled to renew within the next 7 days, sorted by closest renewal date.

- **Headers**: `Authorization: Bearer <token>`
- **Response (200 OK)**:
  ```json
  [
    {
      "id": "1a2b3c4d-5e6f-7g8h-9i0j-1k2l3m4n5o6p",
      "name": "Netflix",
      "price": 15.49,
      "currency": "USD",
      "daysLeft": 3,
      "renewalDate": "2026-06-16T12:00:00.000Z",
      "serviceKey": "netflix",
      "color": "#E50914"
    }
  ]
  ```

---

#### `POST /api/subscriptions`
Creates a new subscription.

- **Headers**: `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Request Body Parameters**:
  | Parameter | Type | Required | Default | Description |
  | :--- | :--- | :--- | :--- | :--- |
  | `name` | String | Yes | - | Name of the service |
  | `price` | Number/String | Yes | - | Subscription cost (must be > 0) |
  | `billing` | String | Yes | - | `"Monthly"` or `"Yearly"` |
  | `currency` | String | No | `"USD"` | Currency code (e.g. `"USD"`, `"EUR"`) |
  | `category` | String | No | `"Other"` | Category name |
  | `paymentMethod` | String | No | `null` | E.g. `"Credit Card"` |
  | `startDate` | ISO Date String | No | Current Date | The billing start date |
  | `color` | String | No | `"#f6eecf"` | Background hex color of card representation |
  | `serviceKey` | String | No | `"other"` | Service key reference |

- **Response (201 Created)**:
  ```json
  {
    "id": "6d9b0487-7a2e-4b68-b80c-a664e43e2ea3",
    "name": "Netflix",
    "price": 15.49,
    "currency": "USD",
    "billing": "Monthly",
    "category": "Entertainment",
    "paymentMethod": "Mastercard ending in 1234",
    "status": "active",
    "startDate": "2026-06-13T00:00:00.000Z",
    "renewalDate": "2026-07-13T00:00:00.000Z",
    "color": "#E50914",
    "serviceKey": "netflix",
    "createdAt": "2026-06-13T08:00:00.000Z",
    "updatedAt": "2026-06-13T08:00:00.000Z"
  }
  ```
- **Error Response (400 Bad Request)**:
  - If `name`, `price`, or `billing` is missing: `{"error": "Name, price, and billing are required"}`
  - If `price` is not a valid number or negative: `{"error": "Price must be a valid number greater than 0"}`
  - If `startDate` contains an invalid date format: `{"error": "Invalid startDate format"}`

---

#### `PATCH /api/subscriptions/:id`
Updates fields on an existing subscription. Ownership is verified before any changes are made.

- **Headers**: `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Request Body (Modifiable Parameters)**:
  - `name` (String)
  - `price` (Number)
  - `currency` (String)
  - `billing` (String - `"Monthly"` / `"Yearly"`)
  - `category` (String)
  - `paymentMethod` (String or `null`)
  - `startDate` (ISO Date String)
  - `status` (String - `"active"`, `"paused"`, `"cancelled"`)
  - `color` (String)
  - `serviceKey` (String)
  *(Note: attempts to update `id` or `userId` are automatically filtered out).*

- **Response (200 OK)**:
  ```json
  {
    "id": "6d9b0487-7a2e-4b68-b80c-a664e43e2ea3",
    "name": "Netflix Premium",
    "price": 22.99,
    "currency": "USD",
    "billing": "Monthly",
    "category": "Entertainment",
    "paymentMethod": "Mastercard ending in 1234",
    "status": "active",
    "startDate": "2026-06-13T00:00:00.000Z",
    "renewalDate": "2026-07-13T00:00:00.000Z",
    "color": "#E50914",
    "serviceKey": "netflix",
    "createdAt": "2026-06-13T08:00:00.000Z",
    "updatedAt": "2026-06-13T08:15:00.000Z"
  }
  ```
- **Error Response (404 Not Found / 403 Forbidden)**:
  - If subscription ID does not exist: `{"error": "Subscription not found"}`
  - If subscription belongs to another user: `{"error": "Forbidden: You do not own this subscription"}`

---

#### `DELETE /api/subscriptions/:id`
Deletes a subscription by ID. Ownership is verified.

- **Headers**: `Authorization: Bearer <token>`
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Subscription deleted successfully"
  }
  ```

---

#### `DELETE /api/subscriptions`
Deletes all subscriptions belonging to the authenticated user.

- **Headers**: `Authorization: Bearer <token>`
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "3 subscriptions deleted successfully"
  }
  ```

---

### Insights and spend aggregations

#### `GET /api/insights`
Generates aggregated metrics, category percentage spends, and creation activity history feeds.

- **Headers**: `Authorization: Bearer <token>`
- **Response (200 OK)**:
  ```json
  {
    "totalMonthlySpend": 25.48,
    "chartData": [
      {
        "label": "Music",
        "value": 10.99,
        "highlight": false
      },
      {
        "label": "Entertainment",
        "value": 14.49,
        "highlight": true
      }
    ],
    "history": [
      {
        "id": "6d9b0487-7a2e-4b68-b80c-a664e43e2ea3",
        "name": "Netflix",
        "price": 14.49,
        "currency": "USD",
        "date": "June 13, 08:00",
        "color": "#E50914",
        "serviceKey": "netflix",
        "status": "active",
        "billing": "Monthly"
      }
    ]
  }
  ```
  *(Note: If no active subscriptions are present, placeholder data that aligns with client UI design rules is returned for `chartData` to prevent visual breaks).*

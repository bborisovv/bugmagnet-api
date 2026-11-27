# BugMagnet API

> A deliberately flawed e-commerce REST API designed for QA Engineers to practice automated testing, edge-case discovery, and security auditing.

---

## The Challenge: Find all 50 bugs

On the surface, BugMagnet API is a standard Node.js backend for an IT/developer merchandise store. It features pagination, inventory control, order processing, JWT authentication, and interactive Swagger docs. 

However, I've intentionally injected **exactly 50 bugs** into the codebase. 

These range from simple mathematical off-by-one errors and floating-point inventory issues to SQL injections, missing authorization guards, and event-loop-blocking traps.

Your goal is to treat this as a black-box (or gray-box) target. Build an automated test suite using Playwright, Postman, REST Assured, Cypress, or pytest to expose every discrepancy.

> **Need the answer key?**  
> All 50 bugs, their categories, and reproduction steps are documented in [BUGS.md]. Try not to peek until you've run your tests!

---

## Chaos Engineering & Resilience Testing

Real-world microservices are erratic. BugMagnet API includes built-in chaos triggers controlled via custom HTTP request headers so you can test client-side timeout configurations and retry/backoff policies:

| Header | Example Value | Behavior & Purpose |
|---|---|---|
| `x-delay` | `5000` | Simulates latency (in milliseconds) via a **blocking event-loop freeze**. Use this to test strict client timeouts, connection dropouts, and race condition handling. |
| `x-simulate-flakiness` | `true` | Introduces intermittent failures by returning `502 Bad Gateway` **~30% of the time**. Use this to validate your automated retry strategies, idempotency keys, and jittered exponential backoffs. |

### Chaos Header Example
```bash
curl -X GET http://localhost:3000/products \
  -H "x-simulate-flakiness: true" \
  -H "x-delay: 2000"
```

---

## Tech Stack

| Technology | Role | Details |
|---|---|---|
| **Node.js** | Runtime | Lightweight, event-driven JavaScript engine |
| **Express.js** | Web Framework | Minimalist routing, middleware, and request handling |
| **SQLite (`better-sqlite3`)** | Database | Embedded relational database running in WAL mode with foreign keys enabled |
| **`@faker-js/faker`** | Data Generation | Dynamically generates realistic IT & developer swag for seeding |
| **Swagger / OpenAPI** | API Documentation | Interactive UI and OpenAPI 3.0 specification (`swagger-ui-express`) |

---

## Getting Started

### 1. Clone & Install
```bash
# Clone the repository
git clone https://github.com/your-username/bugmagnet-api.git
cd bugmagnet-api

# Install dependencies
npm install
```

### 2. Launch the Application
```bash
# Production mode
npm start

# — or Dev mode with auto-reload —
npm run dev
```

### 3. Access the API & Docs
- **API Base URL**: [http://localhost:3000](http://localhost:3000)
- **Interactive Swagger UI**: [http://localhost:3000/api-docs](http://localhost:3000/api-docs)
- **Health Check**: [http://localhost:3000/health](http://localhost:3000/health)

> **Note**: On initial launch, the embedded database (`bugmagnet.db`) automatically seeds itself with 500 developer-themed products. To reset the data, simply delete `bugmagnet.db` and restart the server.

---

## Authentication & Roles

Administrative endpoints (creating products, modifying catalog records) require a signed JWT Bearer token:

1. **Obtain Token via `/login`**:
   You need to send a POST request with a valid `username` and `password`. 
   *(Hint: The admin was sloppy and left a debug endpoint open somewhere. Find it to get the credentials!)*
2. **Attach Token to Protected Requests**:
   ```
   Authorization: Bearer <your_jwt_token_here>
   ```

*(Keep in mind that the authentication and authorization mechanisms might intentionally be flawed!)*

---

## Endpoints Summary

For comprehensive schemas and request/response models, check the [Swagger Documentation](http://localhost:3000/api-docs). Below is a high-level summary of the core routes:

### Authentication
- `POST /login` — Authenticate and receive a JWT Bearer token
- `GET /login/debug` — Administrative credential diagnostic endpoint

### Products
- `GET /products` — List products (supports pagination, sort, and search)
- `GET /products/:id` — Retrieve a single product by ID
- `POST /products` — Create a new product (Admin)
- `PUT /products/:id` — Update or upsert an existing product
- `DELETE /products/:id` — Delete a product from inventory

### Orders
- `POST /orders` — Place a new customer order (deducts stock and calculates total price)
- `GET /orders` — Retrieve all past orders
- `GET /orders/:id` — Retrieve order details by ID

---

### Ready to test?

Spin up the server, point your test runner to `http://localhost:3000`, and see how many of the 50 bugs your suite can catch. Happy testing!

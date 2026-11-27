# BugMagnet API — Quality Engineering & Test Automation Portfolio

An end-to-end API testing and quality engineering portfolio built around a custom Node.js e-commerce REST API with 50 intentional, documented defects. Designed to showcase automated defect detection, contract validation, resilience testing, and executive-ready quality reporting.

---

## Project Purpose

This project is structured in two layers:

**Layer 1 — System Under Test (SUT):**
A realistic e-commerce REST API (products catalog, order placement, JWT authentication) with 50 categorized defects injected across input validation, pagination logic, business rules, HTTP standards compliance, and security. The API also exposes chaos engineering hooks (`x-delay`, `x-simulate-flakiness`) for resilience testing. All defects are cataloged in [`BUGS.md`](./BUGS.md) (the **Defect Catalog / Test Oracle**).

**Layer 2 — Multi-Layer Test Automation & Quality Reporting Pipeline:**
A growing suite of automated tests (functional, contract, data-driven, performance, security) with CI/CD integration and a live quality dashboard — designed to validate every defect in the catalog and demonstrate professional QA engineering practices end to end.

---

## Quality Engineering Roadmap

| Phase | Milestone | Scope | Status |
|-------|-----------|-------|--------|
| Phase 1 | Core API (SUT) & Defect Catalog | Node.js/SQLite API, 50 intentional bugs, Swagger UI, `BUGS.md` | Completed |
| Phase 1 | Functional, Contract & DDT Suite | Postman Starter & Enterprise collections, Newman, `ajv` JSON Schema validation, CSV/JSON Data-Driven Testing | In Progress |
| Phase 2 | Containerization, Codespaces & CI/CD | `Dockerfile`, `docker-compose.yml`, GitHub Codespaces (`.devcontainer`), GitHub Actions workflow | Planned |
| Phase 2 | Live QA Quality Dashboard | Automated GitHub Pages report hub (`htmlextra`, KPI metrics, static API docs) | Planned |
| Phase 3 | Performance & Chaos Testing | k6 Load/Stress tests with SLA thresholds + `x-delay` / `x-simulate-flakiness` resilience tests | Planned |
| Phase 3 | Security Scanning (DAST) & Strategy | OWASP ZAP API Scan, `TEST_STRATEGY.md`, interactive 50-bug Traceability Matrix | Planned |

---

## System Under Test (SUT) Overview

### Built-in Chaos Engineering Hooks

The API exposes two request headers that simulate real-world infrastructure failures, useful for testing timeout handling, retry logic, and circuit-breaker patterns.

| Header | Example | Behavior |
|--------|---------|----------|
| `x-delay` | `5000` | Blocks the Node.js event loop for the specified duration (ms) via a synchronous `while` loop — simulates server-side latency for timeout and concurrency testing. |
| `x-simulate-flakiness` | `true` | Returns `502 Bad Gateway` approximately 30% of the time — simulates intermittent upstream failures for retry/backoff testing. |

```bash
curl -X GET http://localhost:3000/products \
  -H "x-delay: 2000" \
  -H "x-simulate-flakiness: true"
```

### API Endpoints Summary

#### System & Auth

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/health` | — | System health check |
| `GET` | `/api-docs` | — | Swagger UI documentation |
| `POST` | `/login` | — | Authenticate and receive a JWT Bearer token |
| `GET` | `/login/debug` | — | Debug endpoint (intentional security vulnerability) |

#### Products

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/products` | — | List products (paginated, sortable, searchable via `?page`, `?limit`, `?search`, `?sort`) |
| `GET` | `/products/:id` | — | Retrieve a single product by ID |
| `POST` | `/products` | Bearer | Create a new product |
| `PUT` | `/products/:id` | — | Update a product (missing auth — intentional) |
| `DELETE` | `/products/:id` | Bearer | Delete a product |

#### Orders

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/orders` | — | Place a new order (deducts stock, calculates total) |
| `GET` | `/orders` | — | List all orders |
| `GET` | `/orders/:id` | — | Retrieve a single order by ID |

---

## Tech Stack

| Technology | Role |
|------------|------|
| Node.js | Runtime |
| Express.js | Web framework and middleware |
| SQLite (`better-sqlite3`) | Embedded database (WAL mode, foreign keys enabled) |
| `@faker-js/faker` | Seed data generation (500 developer-themed products) |
| Swagger / OpenAPI 3.0 | Interactive API documentation (`swagger-ui-express` + `swagger-jsdoc`) |
| `jsonwebtoken` | JWT-based authentication |

---

## Local Setup & Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/bborisovv/bugmagnet-api.git
cd bugmagnet-api
npm install
```

### 2. Start the Server

```bash
# Production
npm start

# Development (auto-reload on file changes)
npm run dev
```

### 3. Access Points

| URL | Description |
|-----|-------------|
| `http://localhost:3000` | API base URL |
| `http://localhost:3000/api-docs` | Interactive Swagger UI |
| `http://localhost:3000/health` | Health check endpoint |

### Resetting Test Data

The seeder (`src/database/seeder.js`) automatically populates the `products` table with **500 uniquely-named developer-themed products** on the first startup if the table is empty. The database runs in SQLite WAL mode, producing up to three files: `bugmagnet.db`, `bugmagnet.db-wal`, and `bugmagnet.db-shm`.

To wipe the database and re-seed from scratch:

```bash
# Delete the database files and restart the server
npm run reset
```

This runs the `reset-db` script (which removes all three SQLite files) followed by `npm start`, which re-creates the schema and seeds 500 fresh products.

---

## License

[MIT](./LICENSE)

# BugMagnet API

An end-to-end API testing and quality engineering portfolio built around a custom Node.js e-commerce REST API with 50 intentional, documented defects. Designed to showcase automated defect detection, contract validation, resilience testing, and executive-ready quality reporting.

## Project Overview

The repository is structured in two parts:

* **System Under Test (SUT):** A Node.js/SQLite e-commerce REST API covering products, orders, and JWT authentication, seeded with 50 defects across validation, pagination, business logic, HTTP compliance, and security. All defects are documented in [`BUGS.md`](./BUGS.md).
* **Test Automation & Reporting:** A growing suite of functional, contract, data-driven, performance, and security tests integrated with CI/CD and a live quality dashboard.

## Roadmap

| Phase | Milestone | Scope | Status |
|---|---|---|---|
| Phase 1 | Core API & Defect Catalog | Node.js/SQLite API, 50 intentional bugs, Swagger UI, `BUGS.md` | Completed |
| Phase 1 | Functional, Contract & DDT Suite | Postman collections, Newman, `ajv` JSON Schema validation, CSV/JSON Data-Driven Testing | In Progress |
| Phase 2 | Containerization & CI/CD | `Dockerfile`, `docker-compose.yml`, GitHub Codespaces, GitHub Actions workflow | Planned |
| Phase 2 | Live Quality Dashboard | Automated GitHub Pages report hub (`htmlextra`, KPI metrics, static API docs) | Planned |
| Phase 3 | Performance & Chaos Testing | k6 load/stress tests with SLA thresholds and resilience testing (`x-delay`, `x-simulate-flakiness`) | Planned |
| Phase 3 | Security Scanning & Strategy | OWASP ZAP API scan, `TEST_STRATEGY.md`, 50-bug Traceability Matrix | Planned |

## API Overview

### Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | — | Health check |
| `GET` | `/api-docs` | — | Interactive Swagger UI |
| `POST` | `/login` | — | Authenticate and get a JWT Bearer token |
| `GET` | `/login/debug` | — | Debug endpoint (intentional security flaw) |
| `GET` | `/products` | — | List products (`?page`, `?limit`, `?search`, `?sort`) |
| `GET` | `/products/:id` | — | Get a product by ID |
| `POST` | `/products` | Bearer | Create a product |
| `PUT` | `/products/:id` | — | Update a product (intentionally unprotected) |
| `DELETE` | `/products/:id` | Bearer | Delete a product |
| `POST` | `/orders` | — | Place an order (updates stock and calculates total) |
| `GET` | `/orders` | — | List all orders |
| `GET` | `/orders/:id` | — | Get an order by ID |

### Chaos Headers

Two custom request headers simulate infrastructure issues for timeout and retry testing:

* **`x-delay: <ms>`** — Blocks the Node.js event loop synchronously for the specified duration to simulate server latency.
* **`x-simulate-flakiness: true`** — Returns `502 Bad Gateway` on roughly 30% of requests to simulate unstable upstream services.

```bash
curl -X GET http://localhost:3000/products \
  -H "x-delay: 2000" \
  -H "x-simulate-flakiness: true"
```

## Tech Stack

* **Runtime & Framework:** Node.js, Express.js
* **Database:** SQLite (`better-sqlite3`, WAL mode, foreign keys enabled)
* **Seeding:** `@faker-js/faker` (generates 500 products on first startup)
* **Documentation:** OpenAPI 3.0 / Swagger (`swagger-ui-express`, `swagger-jsdoc`)
* **Auth:** JWT (`jsonwebtoken`)

## Getting Started

```bash
git clone [https://github.com/bborisovv/bugmagnet-api.git](https://github.com/bborisovv/bugmagnet-api.git)
cd bugmagnet-api
npm install
npm start        # or `npm run dev` for auto-reload
```

Once running, the server is available at:

* **API Base URL:** `http://localhost:3000`
* **Swagger UI:** `http://localhost:3000/api-docs`
* **Health Check:** `http://localhost:3000/health`

### Resetting Test Data

On first launch, `src/database/seeder.js` populates `bugmagnet.db` with 500 products. To wipe the database (including SQLite WAL files) and start with a clean state:

```bash
npm run reset
```

## License

[MIT](./LICENSE)
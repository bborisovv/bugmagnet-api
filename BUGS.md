# Bug Catalog: Intentional Defects

> **Notice:** This document is the reference cheat sheet for all 50 intentional defects implemented in BugMagnet API. If you intend to use this system to practice test automation, exploration, or security assessment, do not read this document beforehand.

---

## Category 1: Data Types, Input Validation & Parsing

**1. GET /products:** Passing a non-numeric string to the `limit` query parameter (e.g., `?limit=test`) causes `parseInt` to yield `NaN`, which defaults to `-1`. SQLite interprets `LIMIT -1` as no limit, returning all 500 rows while setting the response field `limit: 500`.

**2. GET /products:** Passing a floating-point number to `limit` (e.g., `?limit=1.5`) is truncated to an integer (`1`) by `parseInt` instead of rejected with a 400 Bad Request.

**3. GET /products:** Passing a negative page number (e.g., `?page=-5`) is accepted. The negative value calculates a negative offset, which SQLite clamps to 0, returning the first page instead of a validation error.

**4. POST /products:** The `price` field accepts arbitrary non-numeric strings (e.g., `"free"`). Due to missing type validation and SQLite column affinity, the value is coerced to `0.0` and saved without error.

**5. POST /orders:** The `quantity` field accepts floating-point numbers (e.g., `2.5`). The order is processed, and inventory is reduced by a fractional amount, corrupting stock counts.

**6. GET /products/:id:** The route interpolates `req.params.id` directly into the SQL query without parameterization or validation. Passing a non-numeric string like `abc` causes a SQLite syntax error and returns a 500 Internal Server Error.

**7. POST /products:** The endpoint performs no presence checks on the request body. Sending an empty JSON object (`{}`) inserts a row where `name`, `price`, and `stock_count` are all `NULL`.

**8. GET /products:** The `search` parameter is concatenated directly into a raw SQL query (`... WHERE name GLOB '*${searchTerm}*'`), leaving the endpoint open to SQL injection.

**9. GET /products:** The `limit` query parameter does not enforce a maximum upper bound. Supplying extreme values like `?limit=9999999999` is passed straight to the database query without sanitization.

**10. GET /products/:id:** Requesting an ID with whitespace (e.g., `/products/1 1`) is parsed by SQLite by reading leading digits and dropping the remainder, returning product 1 instead of returning a 400 or 404.

---

## Category 2: Pagination, Sorting & Filtering

**11. GET /products:** When `?limit=10` is requested, the controller overrides the limit to 11 and returns 11 items instead of 10.

**12. GET /products:** The pagination offset calculation contains an off-by-one error for pages greater than 1 (`offset = (page - 1) * limit - 1`). The last item of page `N` is duplicated as the first item of page `N+1`.

**13. GET /products:** Search queries use the SQLite `GLOB` operator instead of `LIKE`, making text searches strictly case-sensitive.

**14. GET /products:** Passing `?sort=price` casts the column to `TEXT` in the SQL `ORDER BY` clause, causing numbers to sort alphabetically (e.g., `100.0` sorts before `20.0`).

**15. GET /products:** The sort direction is hardcoded to ascending order. Specifying `?sort=desc` or passing descending flags does not reverse the ordering.

**16. GET /products:** The `total_pages` metadata calculation uses `Math.floor(total / limit) + 2` instead of `Math.ceil(total / limit)`, resulting in an incorrect page count.

**17. GET /products:** Requesting a `page` number higher than `total_pages` when no records match throws an unhandled exception, responding with a 500 Internal Server Error instead of an empty array.

**18. GET /products:** The search routine strips the first character of any search term longer than one character (`searchTerm.substring(1)`). Searching for `"duck"` executes against `"*uck*"`.

**19. GET /products:** Query parameters passed in uppercase (e.g., `?LIMIT=5` or `?PAGE=2`) are ignored because the handler checks only lowercase keys on `req.query`.

**20. GET /products:** Providing duplicate query parameters (e.g., `?limit=5&limit=10`) parses as an array in Express. The controller explicitly throws an error when an array is detected, causing a 500 Internal Server Error.

---

## Category 3: Business Logic & Data Integrity

**21. POST /orders:** The order creation logic does not verify that `quantity` is positive. Submitting a negative quantity (e.g., `-5`) executes `stock_count - (-5)`, increasing warehouse inventory instead of decreasing it.

**22. POST /orders:** The calculation for `total_price` subtracts `$0.01` from the total (`product.price * quantity - 0.01`), returning an incorrect order total on every purchase.

**23. POST /orders:** The endpoint does not check available stock before fulfilling an order. Ordering a quantity larger than `stock_count` succeeds and drives inventory into negative numbers.

**24. DELETE /products/:id:** Deleting a product removes the record without validating or cascading active orders, leaving dangling `product_id` references in the `orders` table.

**25. PUT /products/:id:** The update handler accepts `id` in the request body (`req.body.id`) and uses it in the `UPDATE` statement, allowing clients to reassign the product's primary key.

**26. POST /orders:** Supplying a non-existent `product_id` fails to return a 404. The controller proceeds directly to an `INSERT` statement, which triggers an unhandled foreign key constraint error in SQLite and returns a 500 Internal Server Error.

**27. POST /products:** The database schema and controller lack a uniqueness constraint on the `name` column, allowing multiple products with identical names to be created.

**28. PUT /products/:id & GET /orders:** Modifying a product's price recalculates `total_price` on subsequent `GET /orders` calls via a runtime `LEFT JOIN`, mutating historical order records.

**29. POST /orders:** An order quantity of `0` is accepted without validation. The order is inserted with a negative total (`-$0.01`).

**30. POST /orders:** During order placement, the stock decrement statement executes twice in the same transaction, reducing product inventory by double the ordered quantity.

---

## Category 4: HTTP Protocol & REST Standards

**31. POST /products & POST /orders:** Resource creation returns HTTP `200 OK` instead of standard `201 Created`.

**32. DELETE /products/:id:** Successful deletion returns HTTP `200 OK` with the deleted resource in the body instead of `204 No Content`.

**33. Global Routing:** Sending an unsupported HTTP method to an existing route (e.g., `POST /products/1`) hits the fallback route handler, returning `404 Not Found` instead of `405 Method Not Allowed`.

**34. Global Middleware:** Requests with `Content-Type: text/plain` trigger an unconditional `JSON.parse()` on the incoming text payload. If the body contains non-JSON text, the parser throws an unhandled exception and yields a 500 Internal Server Error.

**35. POST /products & POST /orders:** Schema and type validation failures return HTTP `200 OK` with an error message payload (e.g., `{"error": "..."}`) instead of HTTP `400 Bad Request`.

**36. Global Headers:** Controller response handlers invoke `res.removeHeader('Content-Type')`, omitting the `Content-Type: application/json` header from all HTTP responses.

**37. Global Error Handler:** The central error handler attaches `err.message` and the raw `err.stack` directly to the response body for all 500 responses.

**38. PUT /products/:id:** When the target `id` does not exist, the route performs an upsert by inserting a new record, but returns HTTP `200 OK` rather than `201 Created`.

**39. POST /orders:** If a user orders a product that has exactly 0 stock, the API successfully places the order and returns HTTP 200 OK (driving stock into negative numbers) instead of returning a 400 Bad Request.

**40. POST /orders vs GET /orders:** Field names switch naming conventions across endpoints. `POST /orders` returns camelCase properties (`totalPrice`, `createdAt`), while `GET /orders` returns snake_case properties (`total_price`, `created_at`).

---

## Category 5: Security, Authentication & Chaos Middlewares

**41. DELETE /products/:id:** The route middleware checks only that the `Authorization` header exists and begins with `Bearer `, but does not verify the JWT signature or token validity.

**42. PUT /products/:id:** The update route does not include `authMiddleware`, allowing unauthenticated clients to modify any product record.

**43. GET /login/debug:** A publicly accessible endpoint outputs plaintext administrative credentials (`admin` / `admin123`).

**44. Global Auth Middleware:** Supplying the header `x-admin: true` bypasses JWT verification entirely and assigns an administrative session across all protected endpoints.

**45. Global Auth Middleware:** The JWT verification logic sets `{ ignoreExpiration: true }`, allowing expired tokens to be accepted indefinitely.

**46. Chaos Middleware:** Providing the header `x-delay: <ms>` triggers a synchronous `while` loop that blocks the Node.js event loop for the specified duration, stalling all concurrent server traffic.

**47. Chaos Middleware:** Sending the header `x-simulate-flakiness: true` causes the server to reject requests with `502 Bad Gateway` approximately 30% of the time.

**48. Database Timestamps:** The `created_at` field generated on order creation adds 3 hours to the current time, saving timestamps permanently into the future.

**49. Global Middleware:** `express.json()` is registered without a `limit` option, leaving the server vulnerable to memory exhaustion when receiving large payloads.

**50. GET /health:** The health check endpoint returns HTTP `200 OK` with `{ "status": "down" }`.

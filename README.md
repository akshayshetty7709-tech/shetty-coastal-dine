# Shetty Coastal Dine - backend

*From the coast to your door, piping hot.*

Online food delivery for a coastal restaurant: soups, starters, fish and prawns, ghee roast, main course, biryani and rice, breads and dosa, desserts and drinks. Veg, non-veg and egg dishes are marked the way Indian menus mark them (green, red and amber squares).
A website (nginx), six Node.js (Express) microservices and PostgreSQL. Each of the seven apps is its own Docker image pushed to Harbor.

| Service | Port | What it does | Database |
|---|---|---|---|
| frontend | 80 | The restaurant website (nginx). It calls the API through its own `/api` path, so no CORS setup is needed | none |
| api-gateway | 3000 | API entry point: login check, admin protection, CORS, `/health/all` | none |
| user-service | 3001 | Customers, addresses, OTP login (issues the JWT) | `users_db` |
| order-service | 3002 | Checkout, order tracking (confirmed, being prepared, out for delivery, delivered), cancellation | `orders_db` |
| product-service | 3003 | Menu (110 seed dishes), search, filters, portions left today | `products_db` |
| cart-service | 3004 | Cart, live pricing, coupons, delivery fee | `carts_db` |
| payment-service | 3005 | Credit card, debit card, UPI, pay on delivery | `payments_db` |
| postgres | - | One PostgreSQL server, one database per service, data kept in the `pgdata` volume | |

Only the website (80) and the gateway (3000) are published. The other services and the database are reachable only inside the compose network.

## Configuration (the `.env` file)

Locally: `cp .env.example .env`. On the server, your Jenkins file credential `backend-sample` must contain the same lines
(the pipeline copies it to the server as `.env`). Deploy stops with a clear message if `POSTGRES_PASSWORD` or `JWT_SECRET` is missing.

| Variable | Needed | Meaning |
|---|---|---|
| `POSTGRES_PASSWORD` | yes | Database password (letters and numbers only) |
| `JWT_SECRET` | yes | Secret that signs login tokens. Generate: `openssl rand -hex 32` |
| `ADMIN_API_KEY` | for admin calls | Sent as header `x-admin-key` |
| `OTP_DEV_MODE` | no (default `true`) | `true`: OTP is printed in the user-service log and returned as `devOtp`. Set `false` in production and add an SMS provider in `user-service/index.js` (`sendOtp`) |
| `CORS_ORIGIN` | no | Other websites allowed to call the API directly (default: any). The store website does not need it |
| `FRONTEND_PORT` | no (default `80`) | Port where the website is published. **Use another port (for example `8081`) if something else, such as Harbor, already uses port 80 on the server** |

## Run locally

    cp .env.example .env
    docker compose up --build
    curl localhost:3000/health/all

Then open **http://localhost** in your browser for the restaurant. (If port 80 is busy, put `FRONTEND_PORT=8080` in `.env` and open http://localhost:8080.)

## Login (OTP -> token)

A JWT is a signed "login pass". The customer proves their phone number once with an OTP, gets a token,
and sends it with every later request. It is valid for 24 hours.

    API=http://localhost:3000

    # 1. ask for an OTP (in dev mode the reply contains "devOtp")
    curl -X POST $API/auth/request-otp -H 'Content-Type: application/json' -d '{"phone":"9876543210"}'

    # 2. verify it -> returns "token". A new phone number creates the account (optional name, email)
    curl -X POST $API/auth/verify-otp -H 'Content-Type: application/json' \
         -d '{"phone":"9876543210","otp":"123456"}'

    # 3. send the token on every request
    curl $API/cart/1 -H "Authorization: Bearer <token>"

Sample customers: phone `9876543210` (user 1) and `9123456780` (user 2).
OTP rules: valid 5 minutes, one resend per 30 seconds, 5 wrong tries lock the OTP.

## The website

Open the server address in a browser (`http://<server>` or `http://<server>:<FRONTEND_PORT>`). It is a plain HTML/CSS/JavaScript site in `frontend/public`
(no build step), served by nginx. nginx forwards everything under `/api/` to the gateway.

| Page | What the customer can do |
|---|---|
| Home / menu | Browse by course (Soups, Starters, Fish and prawns, Ghee roast, Main course, Biryani and rice, Breads and dosa, Desserts and drinks); filter Veg / Non-veg / Egg and by dish type; sort; search; pages of 12 |
| Dish | See price, offer and portions left; choose a spice level (Mild, Medium, Spicy) where the dish has one; choose quantity; add to cart |
| Log in | Mobile number, then the one-time code. A new number creates the account. In test mode the code is shown on screen |
| Cart | Change quantity, remove items, apply a coupon, see savings and the delivery fee |
| Checkout | Pick or add a delivery address, pay by credit card, debit card, UPI or on delivery |
| My orders | Order history, progress tracker, cancel before the kitchen starts preparing (online payments are refunded) |

To try it quickly: log in with `9876543210` (sample customer), add a dish to the cart and check out with UPI `ananya@okaxis`.
The page works on phones and follows the device's light or dark setting.

Changing the site: edit the files in `frontend/public` (`index.html`, `styles.css`, `app.js`). Dishes without a photo show a coloured icon tile; as soon as a photo is added, it replaces the tile (see "Product photos").

## Product photos

The project ships **without photos** (I cannot download or create real food photos). You add them yourself with the photo manager:

1. Open `http://<server>/admin.html` and enter your `ADMIN_API_KEY` (from `.env`).
2. **One dish:** click "Add photos" on its card and pick one or more files. The first photo is the main one ("Make main" changes it, "Delete" removes one).
3. **Many at once:** click "Upload many photos". Name each file after the dish number shown on the card: `12.jpg` is photo 1 of dish 12, `12-2.jpg` is photo 2, `12-3.jpg` photo 3. Files that do not match a dish are listed as skipped.
4. Filter "only dishes without photos" shows what is still missing.

Good to know:
- Use your own photos or free-licence stock (for example Unsplash or Pexels; check each licence). Do not copy photos from other shops.
- Best shape is square (1:1, for example 1000 x 1000), taken from above or at a slight angle in good daylight. JPEG, PNG and WebP work; at most 6 photos per dish.
- Your browser shrinks big photos to 1000 px wide before upload, so phone photos are fine.
- Photos are stored in PostgreSQL, so `pg_dumpall` backups include them and no extra volume or Jenkins change is needed.
- `admin.html` is public but useless without the key. To hide it completely, restrict `location = /admin.html` to your office IP in `frontend/nginx.conf`.

## API (through the gateway)

No login needed: `GET /`, `GET /health/all`, `GET /categories`, `GET /products...`, `GET /payments/methods`, `/auth/*`.
Everything else needs `Authorization: Bearer <token>`. A customer can only see their own cart, profile and orders.

| Method & path | Purpose |
|---|---|
| `GET /products?category=&type=&diet=&kitchen=&minPrice=&maxPrice=&q=&sort=&page=&limit=` | Browse / search the menu. `category`: `soups`, `starters`, `seafood`, `ghee-roast`, `main-course`, `biryani-rice`, `breads-dosa`, `desserts-drinks`. `diet`: `veg`, `non-veg`, `egg`. `sort`: `price_asc`, `price_desc`, `discount`, `rating` |
| `GET /products/:id`, `GET /categories` | Dish detail, course and dish-type tree |
| `GET` / `PATCH /users/:id` | Own profile |
| `GET` / `POST /users/:id/addresses`, `DELETE /users/:id/addresses/:addressId` | Delivery addresses |
| `GET /cart/:userId` | Cart with live prices and totals |
| `POST /cart/:userId/items` | `{productId, size, quantity}` (`size` is the spice level: `Mild`, `Medium`, `Spicy`, or `Regular` for dishes with no choice) |
| `PATCH` / `DELETE /cart/:userId/items/:itemId` | Change quantity / remove |
| `POST` / `DELETE /cart/:userId/coupon` | `{code}`: `WELCOME10` (10% off up to Rs 100), `COASTAL20` (20% off above Rs 799, up to Rs 200) |
| `POST /orders` | Checkout (the order is always placed for the logged-in customer) |
| `GET /orders` / `GET /orders/:id` | Own order history / tracking |
| `POST /orders/:id/cancel` | Cancel before preparation starts (online payments are refunded) |

Delivery is Rs 40 below Rs 499 (free above). Pay on Delivery is limited to Rs 5,000. Order numbers look like `SCD100001`.

## Admin endpoints (header `x-admin-key: <ADMIN_API_KEY>`)

`GET`/`POST /users`, `POST /products` (add a dish: `name`, `category`, `type`, `diet`, `mrp`, `price`, optional `kitchen`, `sizes`, `stock`), `POST /products/:id/reserve|release`,
`PATCH /orders/:id/status` (`PREPARING` -> `OUT_FOR_DELIVERY` -> `DELIVERED`; delivering a COD order records the cash as collected),
`POST /products/:id/images` (raw JPEG/PNG/WebP body), `DELETE /images/:id`, `POST /images/:id/main`, `GET /admin/check`
(`GET /images/:id` is public),
and everything under `/payments` except `/payments/methods`.

## Checkout examples

    # Pay by UPI
    curl -X POST $API/orders -H "Authorization: Bearer <token>" -H 'Content-Type: application/json' -d '{
      "addressId":1, "payment":{"method":"UPI","details":{"vpa":"ananya@okaxis"}}}'

    # Pay by card (CREDIT_CARD or DEBIT_CARD)
    ... "payment":{"method":"DEBIT_CARD","details":{"cardNumber":"4111 1111 1111 1111",
        "expiryMonth":12,"expiryYear":2030,"cvv":"123","nameOnCard":"Ananya Rao"}}

    # Pay on delivery
    ... "payment":{"method":"COD"}

### Test payment behaviour (simulated gateway)

| Input | Result |
|---|---|
| Card `4111 1111 1111 1111` | Paid |
| Card ending `0002` | Declined by issuer (HTTP 402) |
| Card ending `9995` | Insufficient funds (HTTP 402) |
| UPI `name@okaxis` | Paid |
| UPI starting with `fail` | Declined (HTTP 402) |
| COD | Order confirmed, payment `COD_PENDING` until delivered |

A declined payment releases the reserved stock and the order is kept as `PAYMENT_FAILED`.
Invalid details (bad card number, wrong UPI ID) are rejected with HTTP 400 and no order is kept.

## Database notes

- Tables are created automatically on first start; the menu and the two sample customers are seeded once.
- **Upgrading a server that ran the old clothing version:** the menu uses new tables (`dishes`, `dish_images`), so it seeds by itself, but old carts and orders from the clothing store would still point at old product numbers. For a clean start run `docker compose down -v` once on the server (this deletes all data).
- `db/init.sql` (creates the five databases) only runs when the `pgdata` volume is empty. To start from scratch: `docker compose down -v` (this deletes all data).
- Backup: `docker compose exec postgres pg_dumpall -U sfw > backup.sql`
- "Stock" means portions left today. Changes are single atomic SQL updates, so two customers can never order the last portion at the same time, and an order can never have two live payments.

## Step-by-step: first deployment (Jenkins -> Harbor -> server)

Do these once, in order. Server = the IP in `DEPLOY_HOST` in the Jenkinsfile (user `ubuntu`).

**A. Deploy server**
1. Install Docker with the compose plugin: `docker --version` and `docker compose version` must both work.
2. Let the `ubuntu` user run Docker: `sudo usermod -aG docker ubuntu`, then log out and in again.
3. AWS security group: open the website port (**80**, or your `FRONTEND_PORT`). If Harbor runs on this same server it already uses port 80, so set `FRONTEND_PORT=8081` in the `.env` credential and open **8081**. Open **3000** only if you also want to call the API directly. Keep 5432 (database) closed.
4. If Harbor uses plain HTTP, add it to Docker: create `/etc/docker/daemon.json` with
   `{ "insecure-registries": ["<HARBOR_IP>"] }` and run `sudo systemctl restart docker`.
5. Make sure the server can reach the internet (it pulls `postgres:16-alpine` and `node:20-alpine` once).

**B. Harbor**
1. Log in to Harbor -> Projects -> New Project -> name **`shetty-coastal-dine`** (must match `HARBOR` in the Jenkinsfile).
2. Use an account that can push to it (or create a robot account) and note the username and password.

**C. SonarQube**
1. Create a token (My Account -> Security) for Jenkins.
2. Administration -> Configuration -> Webhooks -> Create: URL `<JENKINS_URL>/sonarqube-webhook/`.

**D. Jenkins**
1. Plugins: Pipeline, SSH Agent, Credentials Binding, SonarQube Scanner.
2. Manage Jenkins -> Tools -> add a SonarQube Scanner named **`SonarScanner`**.
3. Manage Jenkins -> System -> SonarQube servers -> add a server named **`SonarQube`** (URL + the token from C).
4. Manage Jenkins -> Credentials -> add three credentials with exactly these IDs:

   | ID | Kind | Content |
   |---|---|---|
   | `backend-sample-key` | SSH Username with private key | Private key that logs in to the deploy server |
   | `backend-sample` | Secret file | Your `.env` (see Configuration above: `POSTGRES_PASSWORD`, `JWT_SECRET`, `ADMIN_API_KEY`, `OTP_DEV_MODE`) |
   | `harbor-creds` | Username with password | Harbor username and password from B |

5. New Item -> Pipeline -> "Pipeline script from SCM" (or paste the `Jenkinsfile`) -> Save.

**E. Code**
1. Push this project to the repo and branch the Jenkinsfile clones (`Backend-sample`, branch `adding/Harbor`). Change the URL/branch in the Jenkinsfile if you use another. The clone uses an https URL, so the repo must be public, or switch it to the SSH URL.

**F. Run and check**
1. Jenkins -> Build Now. Stages run in order: Checkout, Sonar, Quality Gate, Copy Source, Add Environment File, Build Images, Push to Harbor, Deploy, Smoke Test.
2. In Harbor, `shetty-coastal-dine` should now list seven repositories: frontend, api-gateway, user-service, product-service, cart-service, order-service, payment-service.
3. On the server: `docker ps` shows eight containers (frontend, six backend services and postgres).
4. From your laptop: `curl http://<server>:<FRONTEND_PORT>/api/health/all` must return `"status":"ok"`.
5. Open `http://<server>:<FRONTEND_PORT>` in a browser. You should see the restaurant. Log in, add a dish to the cart and place a test order.
6. To try the API directly (curl examples above) use `http://<server>:3000` as `API`.

**Common problems**

| Symptom | Fix |
|---|---|
| Build Images stage: "POSTGRES_PASSWORD is missing" | Add it to the `backend-sample` secret file |
| Push stage: "http: server gave HTTP response to HTTPS client" | Step A4 (insecure-registries) |
| Push stage: "project not found" or "unauthorized" | Create the Harbor project (B1), check `harbor-creds` |
| Quality Gate stage waits 5 minutes then fails | Sonar webhook missing (C2) |
| Smoke Test fails | On the server run `docker compose logs <service>` in `/home/ubuntu/Backend` |
| Website does not open from outside | Open the website port in the security group (A3) |
| Smoke Test: `/health/all` is fine but the website check returns 404 | Another program (often Harbor) owns port 80. Set `FRONTEND_PORT=8081` in the `.env` credential and open that port; the smoke test reads it from the server's `.env` |
| Deploy fails: "port is already allocated" | Same cause: pick a free `FRONTEND_PORT` |
| Website loads but shows "Could not reach the restaurant" | The gateway is not healthy yet. Run `docker compose logs api-gateway` and check `/api/health/all` |
| Cannot reach port 3000 from outside | Security group (A3) |

## CI/CD (Jenkinsfile)

Sonar scan -> Quality Gate -> copy source to server -> `.env` -> build all images ->
push all seven images to Harbor (`<build number>` tag + `latest`) -> deploy -> smoke test (every backend service via `/health/all`, and the website, on `FRONTEND_PORT` from the server's `.env`, reaching the gateway via `/api/health`).
PostgreSQL uses the public `postgres:16-alpine` image, so the server needs internet access to pull it once.

Create the Harbor project `shetty-coastal-dine` before the first run.
To add a service: new folder + Dockerfile, add it to `docker-compose.yml`, append it to `SERVICES` in the Jenkinsfile.

## Before real customers

- Set `OTP_DEV_MODE=false` and connect an SMS provider (in India this needs DLT registration), or send the OTP by email.
- The payment gateway is simulated. Integrate Razorpay/Cashfree/PayU and use their client-side tokenisation so card data never reaches your servers (PCI-DSS).
- Real UPI is asynchronous (collect request / intent + webhook); here it succeeds instantly.
- Food businesses in India need an FSSAI licence number on the site and receipts, and GST on bills; add them before launch.
- Delivery time, delivery area (pincode check) and restaurant open hours are not modelled yet.
- Put HTTPS in front of the website (an AWS load balancer with a certificate, or Caddy/Certbot with nginx). Without it, logins and card details travel unencrypted.
- Add real dish photos with `/admin.html` (see "Product photos"). Until then the site shows coloured icon tiles.

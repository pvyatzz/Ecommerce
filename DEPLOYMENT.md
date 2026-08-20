# Deploying for free (Render + Aiven MySQL)

> **Just want to deploy?** Follow
> **[DEPLOY-STEP-BY-STEP.md](DEPLOY-STEP-BY-STEP.md)** — a numbered checklist with
> copy-paste commands and a troubleshooting table.
>
> This document is the reference: what the setup does, why it is shaped this way,
> and what it deliberately leaves alone.

The whole app ships as **one** container: the Angular production bundle is baked
into the Spring Boot jar's `static/` folder, so the SPA and the API share a single
origin. That is why [`environment.prod.ts`](03-frontend/angular-ecommerce/src/environments/environment.prod.ts)
uses a relative `/api` — no CORS, no second host, one free service.

| Piece | Host | Cost |
| --- | --- | --- |
| Angular + Spring Boot (one Docker image) | Render, free web service | $0 |
| MySQL 8 | Aiven, free plan (1 GB) | $0 |

**Known limit of the free tier:** Render free web services sleep after ~15 minutes
of inactivity. The next request wakes the container, and a Spring Boot cold start
takes roughly **50–60 seconds**. Fine for a portfolio piece or a demo link; not
for real traffic. Everything else runs at normal speed once warm.

---

## Before you start

Do these two things first — both are security issues, not optional polish.

**1. Rotate the JWT secret.** The old signing key is committed in this repo's git
history, so anyone who reads the repo can forge a login token for any user.
Generate a fresh one and use it in step 4:

```bash
openssl rand -hex 32
```

**2. Plan to change the admin password.** [`08-create-admin-user.sql`](db-scripts/08-create-admin-user.sql)
seeds `admin` / `admin123`, and that password is written in the file. Change it
after the first login (step 6), or your deployed store has a publicly documented
admin account.

---

## 1. Push the repo to GitHub

Render deploys from a Git branch, so your commits need to be on GitHub first.

```bash
git add .
git commit -m "Add Docker + Render deployment configuration"
git push origin main
```

Confirm the repo is one Render can read. A public repo works with no extra setup;
a private repo just needs you to grant Render access when prompted.

## 2. Create the free MySQL database on Aiven

1. Sign up at [aiven.io](https://aiven.io) (no credit card needed for the free plan).
2. **Create service → MySQL**, and pick the plan labelled **Free**.
3. Choose a region close to `oregon` (US West) to keep query latency low, since
   that is where the Render service below runs.
4. Wait for the service state to become **Running** (a few minutes).
5. From the service **Overview** page, copy the *Host*, *Port*, *User*
   (`avnadmin`) and *Password*.

## 3. Load the schema and seed data

You need a `mysql` client locally. Set your connection details once:

```bash
export DB_HOST=your-service.aivencloud.com
export DB_PORT=12345
export DB_PASS='your-aiven-password'
```

Then run the scripts **in this order**. The first one creates the
`full-stack-ecommerce` schema, so it takes no `--database` flag; the rest do.

```bash
cd db-scripts

# Creates the schema plus the product tables and 100 products.
mysql --host=$DB_HOST --port=$DB_PORT --user=avnadmin --password=$DB_PASS \
      --ssl-mode=REQUIRED < refresh-database-with-100-products.sql

# Reference data and the order/customer/user tables.
for f in 03-countries-and-states.sql 04-create-order-tables.sql \
         07-create-users-table.sql 08-create-admin-user.sql; do
  echo "running $f"
  mysql --host=$DB_HOST --port=$DB_PORT --user=avnadmin --password=$DB_PASS \
        --ssl-mode=REQUIRED --database=full-stack-ecommerce < "$f"
done
```

Notes:

- **Skip `01-create-user.sql`.** It creates a local MySQL account
  (`'ecommerceapp'@'localhost'`) and grants it global privileges. Aiven already
  gave you a managed user, and the script would fail anyway.
- `refresh-database-with-100-products.sql` starts with `DROP SCHEMA IF EXISTS`,
  so re-running it wipes and rebuilds the catalog. Handy while setting up,
  destructive later — it will erase real orders.
- `08-create-admin-user.sql` has no `USE` statement of its own, which is why the
  `--database` flag matters for it specifically.

Sanity-check the load:

```bash
mysql --host=$DB_HOST --port=$DB_PORT --user=avnadmin --password=$DB_PASS \
      --ssl-mode=REQUIRED --database=full-stack-ecommerce \
      -e "SELECT COUNT(*) AS products FROM product;
          SELECT COUNT(*) AS countries FROM country;
          SELECT username, role FROM users;"
```

Expect 100 products, a populated country list, and the `admin` / `ROLE_ADMIN` row.

## 4. Deploy on Render

1. Sign up at [render.com](https://render.com) with your GitHub account.
2. **New → Blueprint**, and select this repository. Render reads
   [`render.yaml`](render.yaml) and proposes one free Docker web service.
3. Render will prompt for the four secret values. Fill them in:

   | Variable | Value |
   | --- | --- |
   | `SPRING_DATASOURCE_URL` | `jdbc:mysql://DB_HOST:DB_PORT/full-stack-ecommerce?sslMode=REQUIRED` |
   | `SPRING_DATASOURCE_USERNAME` | `avnadmin` |
   | `SPRING_DATASOURCE_PASSWORD` | your Aiven password |
   | `JWT_SECRET` | the fresh value you generated in *Before you start* |

   `sslMode=REQUIRED` is not optional — Aiven refuses unencrypted connections.

4. **Apply**. The first build takes about 5–10 minutes: it installs npm
   dependencies, builds the Angular bundle, then resolves the Maven dependencies
   and packages the jar. Later deploys are faster thanks to layer caching.

## 5. Point CORS at your real URL

Render assigns a hostname like `https://ecommerce-a1b2.onrender.com`, which won't
match the placeholder in `render.yaml`. Once you know the real URL, set
`APP_CORS_ALLOWED_ORIGINS` to it in **Environment** and save.

This only matters if you later host the frontend separately — same-origin requests
never trigger a CORS check — but leaving a wrong value there is a trap for the
next person.

## 6. Verify

Open your Render URL and check:

- The product grid loads with images (confirms the DB connection and that the
  bundled assets resolve).
- Category filtering and search return results.
- Refresh the page while on a deep route such as `/checkout` — it should render,
  not 404. That path goes through
  [`SpaWebConfig`](backend/src/main/java/com/example/demo/config/SpaWebConfig.java).
- Log in as `admin` / `admin123`, confirm the admin dashboard loads, **then
  change that password.**
- Register a new customer and place a test order.

If something fails, the Render **Logs** tab shows the Spring Boot startup output.

---

## Running the production image locally

Worth doing before you deploy — it reproduces the exact artifact Render builds and
surfaces config mistakes in seconds instead of after a 10-minute cloud build.

```bash
cp .env.example .env      # then edit in your real Aiven values
docker build -t ecommerce .
docker run -p 8080:8080 --env-file .env ecommerce
```

Open <http://localhost:8080>. Note that this serves the *bundled* SPA, so the
normal `ng serve` dev loop on port 4200 is unaffected.

## How the configuration fits together

- [`application.properties`](backend/src/main/resources/application.properties)
  reads every deployment-specific value from an environment variable with a
  local-development fallback, so the repo holds no production credentials.
- `server.port=${PORT:8080}` — Render injects `PORT` and the container must bind
  to it, or the deploy is marked unhealthy.
- [`SecurityConfig`](backend/src/main/java/com/example/demo/config/SecurityConfig.java)
  guards `/api/**` and leaves everything else public, because "everything else"
  is now the SPA's own HTML, JS and CSS. Before bundling the frontend, a blanket
  `anyRequest().authenticated()` was harmless; now it would lock users out of the
  login page itself.
- The Hikari `max-lifetime` of 270 s recycles connections before Aiven's idle
  timeout drops them, which otherwise shows up as an intermittent
  "connection is not available" error on the first request after a quiet period.

## Things this setup deliberately leaves alone

- The `@CrossOrigin("http://localhost:4200")` annotations on the DAO interfaces
  (for example [`ProductRepository`](backend/src/main/java/com/example/demo/dao/ProductRepository.java))
  are dead weight under same-origin serving and were left untouched. If you ever
  split the frontend onto its own host, these hardcoded origins will override
  your `APP_CORS_ALLOWED_ORIGINS` setting and cause confusing CORS failures.
- [`checkout.service.ts`](03-frontend/angular-ecommerce/src/app/services/checkout.service.ts)
  and [`luv2-shop-form.service.ts`](03-frontend/angular-ecommerce/src/app/services/luv2-shop-form.service.ts)
  still hardcode `http://localhost:8080`. They are unused — only their own `.spec`
  files reference them — so they cannot break the deployment, but they are
  landmines if someone injects them later.
- `checkout.component.css` is 3.6 kB against a 4 kB hard budget in
  [`angular.json`](03-frontend/angular-ecommerce/angular.json). Add much more CSS
  to that component and the production build will start failing.

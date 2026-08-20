# Deploy this app for free — step-by-step checklist

Follow these steps in order. Every command is copy-paste ready.

> **Which doc do I use?**
> This file is the **do-this-now checklist**.
> [DEPLOYMENT.md](DEPLOYMENT.md) explains *why* the setup looks the way it does
> and how the configuration fits together. You do not need it to deploy.

**What you're building:** one free Render service running the whole app (Angular
bundled inside the Spring Boot jar), talking to a free Aiven MySQL database.

**Time:** about 40 minutes, most of it waiting on builds.

**You need:** a GitHub account, an email address, and Docker Desktop running
(already installed on this machine). **No credit card. No MySQL install.**

---

## Progress checklist

- [ ] **Step 0** — Generate your JWT secret
- [ ] **Step 1** — Test locally with Docker *(optional but recommended)*
- [ ] **Step 2** — Push the code to GitHub
- [ ] **Step 3** — Create the free Aiven MySQL database
- [ ] **Step 4** — Load the database schema and products
- [ ] **Step 5** — Deploy on Render
- [ ] **Step 6** — Fix the CORS URL
- [ ] **Step 7** — Test the live site
- [ ] **Step 8** — Change the admin password

---

## Step 0 — Generate your JWT secret

This signs login tokens. The one currently in the repo is public in your git
history, so **anyone who reads your GitHub repo could log in as admin**. You need
a fresh one.

Run this in the terminal:

```bash
openssl rand -hex 32
```

You'll get a 64-character string like `9f2c...a71b`. **Copy it into a scratch note
now** — you'll paste it in Step 5. If `openssl` isn't found, use this instead:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> Any value works as long as it's **32+ characters**. Shorter and the app will
> refuse to start.

---

## Step 1 — Test locally first (optional, but saves time)

This runs the exact image Render will build. Catching a mistake here takes 30
seconds instead of a 10-minute cloud build.

```bash
cd /c/Workspace/Working_App/Ecommerce_v1
docker build -t ecommerce .
```

First build takes 5–10 minutes. Then start a local database and the app:

```bash
# Throwaway local MySQL
docker network create ecom-local
docker run -d --name local-mysql --network ecom-local -e MYSQL_ROOT_PASSWORD=rootpw mysql:8

# Wait ~30 seconds for MySQL to finish initialising, then load the data:
docker run --rm -i --network ecom-local mysql:8 \
  mysql --host=local-mysql --user=root --password=rootpw \
  < db-scripts/refresh-database-with-100-products.sql

for f in 03-countries-and-states.sql 04-create-order-tables.sql \
         07-create-users-table.sql 08-create-admin-user.sql; do
  docker run --rm -i --network ecom-local mysql:8 \
    mysql --host=local-mysql --user=root --password=rootpw \
    --database=full-stack-ecommerce < "db-scripts/$f"
done

# Run the app
docker run -d --name local-app --network ecom-local -p 8080:8080 \
  -e SPRING_DATASOURCE_URL='jdbc:mysql://local-mysql:3306/full-stack-ecommerce' \
  -e SPRING_DATASOURCE_USERNAME=root \
  -e SPRING_DATASOURCE_PASSWORD=rootpw \
  -e JWT_SECRET='paste-your-step-0-secret-here' \
  ecommerce
```

Open <http://localhost:8080>. You should see the product grid with images. Log in
with `admin` / `admin123` to check the admin panel.

When you're done, clean up:

```bash
docker rm -f local-app local-mysql
docker network rm ecom-local
```

---

## Step 2 — Push the code to GitHub

Render deploys from a GitHub branch, so your commits have to be up there first.

```bash
cd /c/Workspace/Working_App/Ecommerce_v1
git add .
git commit -m "Add Docker and Render deployment configuration"
git push origin main
```

**Before you push, confirm no secrets are going up:**

```bash
git status --short
```

You should **not** see a `.env` file listed. (It's gitignored, but check anyway.)
Seeing `.env.example` is correct and safe — it contains only placeholders.

---

## Step 3 — Create the free Aiven MySQL database

1. Go to [aiven.io](https://aiven.io) and sign up. No credit card needed for the
   free plan.
2. Click **Create service**.
3. Choose **MySQL**.
4. Under plan selection, pick the plan labelled **Free** (1 GB). Make sure you are
   not on a trial-only paid plan — look for the $0 price.
5. For region, pick something in **US West / Oregon** if offered, to sit near the
   Render service you'll create in Step 5. Anything works; closer is just faster.
6. Click **Create service** and wait until the status turns from *Rebuilding* to
   **Running**. This takes a few minutes.
7. On the service **Overview** page, find the connection details and copy these
   four values into your scratch note:

   | Aiven calls it | Looks like | You'll use it as |
   |---|---|---|
   | Host | `mysql-xxxx-yyyy.a.aivencloud.com` | `DB_HOST` |
   | Port | `12345` | `DB_PORT` |
   | User | `avnadmin` | username |
   | Password | (click to reveal) | password |

> Aiven occasionally reorganises its console, so button labels may differ
> slightly. You're looking for: create a MySQL service on the free plan, then
> read its host/port/user/password.

---

## Step 4 — Load the database schema and products

You don't need to install MySQL — you'll run the official client in a container.

**4a. Set your connection details** (paste your real values from Step 3):

```bash
export DB_HOST=mysql-xxxx-yyyy.a.aivencloud.com
export DB_PORT=12345
export DB_PASS='your-aiven-password'
```

> Keep the single quotes around the password — Aiven passwords often contain
> characters the shell would otherwise interpret.

**4b. Create the schema and load 100 products:**

```bash
cd /c/Workspace/Working_App/Ecommerce_v1

docker run --rm -i mysql:8 mysql \
  --host=$DB_HOST --port=$DB_PORT --user=avnadmin --password=$DB_PASS \
  --ssl-mode=REQUIRED < db-scripts/refresh-database-with-100-products.sql
```

**4c. Load the reference data and remaining tables:**

```bash
for f in 03-countries-and-states.sql 04-create-order-tables.sql \
         07-create-users-table.sql 08-create-admin-user.sql; do
  echo "loading $f"
  docker run --rm -i mysql:8 mysql \
    --host=$DB_HOST --port=$DB_PORT --user=avnadmin --password=$DB_PASS \
    --ssl-mode=REQUIRED --database=full-stack-ecommerce < "db-scripts/$f"
done
```

The last script prints the admin user row. That means it worked.

**4d. Verify the load:**

```bash
docker run --rm -i mysql:8 mysql \
  --host=$DB_HOST --port=$DB_PORT --user=avnadmin --password=$DB_PASS \
  --ssl-mode=REQUIRED --database=full-stack-ecommerce \
  -e "SELECT COUNT(*) AS products FROM product;
      SELECT COUNT(*) AS countries FROM country;
      SELECT COUNT(*) AS states FROM state;
      SELECT username, role FROM users;"
```

Expected output:

```
products
100
countries
6
states
223
username  role
admin     ROLE_ADMIN
```

If your numbers match, the database is ready.

**Important notes for this step:**

- **Do not run `01-create-user.sql`.** It creates a local MySQL account and would
  fail on Aiven — your managed `avnadmin` user already has what it needs.
- **Order matters.** `refresh-database-with-100-products.sql` must run first
  because it creates the schema. The others need `--database=full-stack-ecommerce`
  because they assume the schema already exists.
- **Re-running 4b wipes everything** (it starts with `DROP SCHEMA`). Safe now,
  destructive once you have real orders.

---

## Step 5 — Deploy on Render

1. Go to [render.com](https://render.com) and sign up **with your GitHub account** —
   this is what lets Render see your repo.
2. Click **New** → **Blueprint**.
3. Select your `Ecommerce` repository. If you don't see it, click the option to
   configure GitHub permissions and grant access to that repo.
4. Render reads [render.yaml](render.yaml) and shows one free web service named
   `ecommerce`. It will then prompt you for four secret values.

   Fill them in exactly like this:

   | Variable | What to enter |
   |---|---|
   | `SPRING_DATASOURCE_URL` | `jdbc:mysql://DB_HOST:DB_PORT/full-stack-ecommerce?sslMode=REQUIRED` |
   | `SPRING_DATASOURCE_USERNAME` | `avnadmin` |
   | `SPRING_DATASOURCE_PASSWORD` | your Aiven password from Step 3 |
   | `JWT_SECRET` | the 64-character string from Step 0 |

   For the URL, substitute your real host and port. A filled-in example:

   ```
   jdbc:mysql://mysql-abc123-myproject.a.aivencloud.com:12345/full-stack-ecommerce?sslMode=REQUIRED
   ```

   > **Three things people get wrong here:**
   > - `?sslMode=REQUIRED` is **mandatory**. Aiven rejects unencrypted connections.
   > - The database name must be `full-stack-ecommerce`, **not** `defaultdb`.
   > - It starts with `jdbc:mysql://`, not `mysql://`.

5. Click **Apply**.
6. The first build takes **5–10 minutes** (it installs npm packages, builds
   Angular, then packages the jar). Watch the **Logs** tab. You're looking for:

   ```
   Started DemoApplication in 6.7 seconds
   ```

7. Copy your live URL from the top of the service page. It looks like
   `https://ecommerce-a1b2.onrender.com`.

---

## Step 6 — Fix the CORS URL

`render.yaml` ships with a placeholder URL that won't match the hostname Render
actually gave you.

1. In your Render service, open the **Environment** tab.
2. Edit `APP_CORS_ALLOWED_ORIGINS` and set it to your real URL from Step 5, e.g.
   `https://ecommerce-a1b2.onrender.com`.
3. Save. Render redeploys automatically.

> The site works without this because the frontend and API share one origin, so
> no CORS check ever happens. Fix it anyway — a stale value here is a nasty
> surprise later if you ever split the frontend onto its own host.

---

## Step 7 — Test the live site

Open your Render URL and confirm each of these:

- [ ] The product grid loads **with images** — proves the database connection works
- [ ] Clicking a category filters the products
- [ ] Search returns results
- [ ] Open a product's detail page
- [ ] Add something to the cart; the navbar count updates
- [ ] Register a brand new customer account
- [ ] Place a test order through checkout
- [ ] Your order shows up under **My Orders**
- [ ] Navigate to `/checkout` and **press F5** — the page should reload normally,
      not show a 404
- [ ] Log in as `admin` / `admin123` and open the admin dashboard

**First load will be slow.** See *Known limits* below — that's expected, not a bug.

---

## Step 8 — Change the admin password

The seeded password `admin123` is written in plain text in
[08-create-admin-user.sql](db-scripts/08-create-admin-user.sql), which is public in
your repo. Your live store currently has a publicly documented admin account.

The simplest fix: register a fresh account through the site with a strong
password, then promote it to admin and delete the seeded one.

> If you've opened a new terminal since Step 4, re-run the three `export` commands
> from **4a** first — otherwise `$DB_HOST` and friends will be empty.

```bash
docker run --rm -i mysql:8 mysql \
  --host=$DB_HOST --port=$DB_PORT --user=avnadmin --password=$DB_PASS \
  --ssl-mode=REQUIRED --database=full-stack-ecommerce \
  -e "UPDATE users SET role='ROLE_ADMIN' WHERE username='your-new-username';
      DELETE FROM users WHERE username='admin';
      SELECT username, role FROM users;"
```

Log out and back in with the new account to pick up the admin role — the old
token still carries the old role until it's reissued.

---

## Known limits of the free tier

**The site sleeps.** Render free services shut down after ~15 minutes of no
traffic. The next visitor waits **50–60 seconds** while the container wakes up and
Spring Boot starts. After that it's normal speed until it idles again.

This is fine for a portfolio link or a demo you're showing someone. It's not
suitable for real customers. If you need it always-on and free, Google Cloud Run's
always-free tier avoids the sleep but requires a credit card on file.

**Storage is capped** at Aiven's 1 GB free plan — thousands of products and orders,
far more than a demo needs.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Deploy fails, logs show `Communications link failure` | Wrong DB host/port, or `?sslMode=REQUIRED` missing | Recheck `SPRING_DATASOURCE_URL` in Render → Environment |
| Logs show `Access denied for user` | Wrong DB password | Re-copy the password from Aiven; watch for trailing spaces |
| Logs show `Unknown database 'full-stack-ecommerce'` | Step 4 didn't run, or ran against the wrong service | Re-run Step 4, then verify with 4d |
| App starts but product grid is empty | Schema exists but seed data didn't load | Re-run Step 4b and 4c |
| Login always fails with a valid password | `JWT_SECRET` shorter than 32 characters | Generate a new one per Step 0 |
| Images are broken, everything else works | Build didn't bundle assets | Check the build log for the `ng build` step; rebuild |
| Refreshing `/checkout` gives a 404 | Deployed before this config existed | Confirm Step 2 pushed `SpaWebConfig.java`, then redeploy |
| First visit takes ~60 seconds | Free instance was asleep | Expected. See *Known limits* |
| Blank white page, console shows mixed-content errors | Proxy headers not honoured | Confirm `server.forward-headers-strategy` is in `application.properties` and redeploy |

**Where to look first:** Render dashboard → your service → **Logs**. Spring Boot
prints the real reason for almost every startup failure there.

---

## Redeploying after a code change

```bash
git add .
git commit -m "describe your change"
git push origin main
```

Render auto-deploys every push to `main` (`autoDeploy: true` in `render.yaml`).
Database changes are **not** automatic — re-run the relevant script from Step 4 by
hand if you alter the schema.

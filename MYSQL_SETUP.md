# ☕ Habesha Buna on XAMPP (MySQL / MariaDB)

The website supports **two databases with the same code**:

| Environment | Database | How it's selected |
|---|---|---|
| This online preview | PostgreSQL | `DATABASE_URL=postgresql://…` (default) |
| **Your local XAMPP** | **MySQL / MariaDB** | `DB_CLIENT=mysql` + a `mysql://` URL |

Everything — tables, demo products, packages, settings, admin account — is
**created automatically on first start**. No manual SQL import is required
(though `mysql/schema.sql` is provided if you prefer phpMyAdmin).

---

## 1. Start XAMPP
Open the XAMPP Control Panel and start **MySQL** (Apache is not needed —
Next.js runs its own server).

## 2. Create the database
Go to **http://localhost/phpmyadmin** → *New* →
- Database name: `habesha_buna`
- Collation: `utf8mb4_unicode_ci` (important for Amharic text ሐበሻ ቡና)

## 3. Configure the project
Copy the project to your machine, then edit **`.env`** in the project root:

```env
DB_CLIENT=mysql
DATABASE_URL=mysql://root:@127.0.0.1:3306/habesha_buna
```

> XAMPP's default MySQL user is `root` with **no password** — that's the `root:@`
> part. If you set a password, use `mysql://root:YOURPASSWORD@127.0.0.1:3306/habesha_buna`.

## 4. Install & run

```bash
npm install
npm run dev        # development at http://localhost:3000
```

or for production:

```bash
npm run build
npm start
```

On first start the app automatically:
1. Creates all 19 tables (from `mysql/schema.sql`)
2. Seeds 13 products, 7 categories, 4 ceremony packages, 6 add-ons,
   promo codes, business settings, demo orders/bookings & reviews

## 5. Sign in
- **Admin:** `admin@habeshabuna.com` / `Admin123!` → `/admin`
- **Customer (demo):** `selam@example.com` / `Customer123!`
- Or register your own account.

---

## Optional: manual import via phpMyAdmin
If you prefer to create tables yourself: select the `habesha_buna` database →
*Import* → choose **`mysql/schema.sql`** → Go. The app will detect existing
tables and only seed data when the users table is empty.

## Optional: Drizzle Kit push (instead of schema.sql)
```bash
npx drizzle-kit push --config=drizzle.mysql.config.json
```

## Notes
- Requires **MariaDB 10.2+** (all recent XAMPP versions) or **MySQL 8.0.13+**.
- Images uploaded from the admin panel are stored in the database
  (`MEDIUMTEXT`), so no file permissions are needed.
- telebirr payments run in **sandbox demo mode** (no real charges). The
  business owner can enable/disable methods in Admin → Business Settings.
- To switch back to PostgreSQL, just restore a `postgresql://` URL and remove
  `DB_CLIENT=mysql` — no code changes needed.
# Task 1: Cartiva, a Simple E-commerce Store

CodeAlpha Full Stack Development internship. A small online shop where visitors browse products, fill a cart, create an account and place orders.

## Features

- Product list with categories, search and sorting
- Product details page with stock status and related products
- Shopping cart for guests and logged-in users
- Registration, login and logout
- Checkout, order confirmation and order history
- Works on phones and computers

## Built with

- **Frontend:** HTML, CSS and vanilla JavaScript
- **Backend:** Node.js and Express.js
- **Database:** PostgreSQL with the `pg` package (no ORM)

## Screenshots

![Home page](screenshots/home.png)
![Product details](screenshots/product.png)
![Shopping cart](screenshots/cart.png)
![Checkout](screenshots/checkout.png)
![Order history](screenshots/orders.png)

## Run it (Windows PowerShell)

You need Node.js 20.11 or newer and PostgreSQL.

1. Create an empty PostgreSQL database named `ecommerce`.
2. Go to this folder and install the libraries:
   ```powershell
   npm install
   ```
3. Create your settings file, then put your database password in `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
4. Add a random secret for login cookies to `.env`:
   ```powershell
   node -e "const fs=require('fs');const s=require('crypto').randomBytes(32).toString('hex');fs.writeFileSync('.env',fs.readFileSync('.env','utf8').replace(/^JWT_SECRET=.*$/m,'JWT_SECRET='+s))"
   ```
5. Create the tables and add the products:
   ```powershell
   npm run db:setup
   npm run db:seed
   ```
6. Start the server and open http://localhost:3000
   ```powershell
   npm run dev
   ```

Demo account (for local testing only): `demo@shop.test` / `demo-password-1`

## Database

| Table | What it keeps |
|---|---|
| `users` | Accounts (passwords are stored only as hashes) |
| `products` | Name, price, stock, picture and category |
| `cart_items` | What each logged-in user has in the cart |
| `orders` | One row for each order, with delivery details |
| `order_items` | The products, prices and quantities in each order |

Money is stored in cents to avoid rounding mistakes.

## API

| Method and address | Purpose |
|---|---|
| `POST /api/auth/register`, `/login`, `/logout`; `GET /api/auth/me` | Accounts |
| `GET /api/products`, `/api/products/:slug` | Products |
| `POST /api/cart/quote` | Prices for a guest cart |
| `GET /api/cart`, `PUT` and `DELETE /api/cart/:slug`, `POST /api/cart/merge` | Cart (login needed) |
| `POST /api/orders`, `GET /api/orders`, `/api/orders/:id` | Orders (login needed) |

## Security

- Passwords are hashed with bcrypt.
- Login uses an HTTP-only cookie.
- Database queries use parameters, which blocks SQL injection.
- The server calculates all prices and totals.
- Orders are saved in one transaction, so the same last item cannot be sold twice.
- Users can only see their own cart and orders.
- Login and registration attempts are rate limited.

## Limitations

This is a learning project, not a real shop.

- No payment is taken.
- The contact form and "Forgot password?" are demos. No email is sent.
- There is no admin page, so new orders stay at "Processing".
- Ratings and review counts are sample data.
- Product photos are loaded from Pexels, so they need an internet connection.

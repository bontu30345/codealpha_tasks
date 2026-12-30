-- All money is stored in cents (1999 = $19.99) to avoid rounding mistakes.

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          VARCHAR(80)  NOT NULL,
  email         VARCHAR(254) NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash TEXT         NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug        VARCHAR(100) NOT NULL UNIQUE,
  name        VARCHAR(120) NOT NULL,
  description TEXT         NOT NULL,
  category    VARCHAR(50)  NOT NULL,
  icon        VARCHAR(16)  NOT NULL,
  price_cents INTEGER      NOT NULL CHECK (price_cents > 0),
  stock       INTEGER      NOT NULL CHECK (stock >= 0),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cart_items (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity   INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  PRIMARY KEY (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id          INTEGER     NOT NULL REFERENCES users(id),
  status           VARCHAR(20) NOT NULL DEFAULT 'placed' CHECK (status IN ('placed', 'cancelled')),
  subtotal_cents   INTEGER     NOT NULL CHECK (subtotal_cents >= 0),
  shipping_cents   INTEGER     NOT NULL CHECK (shipping_cents >= 0),
  total_cents      INTEGER     NOT NULL CHECK (total_cents = subtotal_cents + shipping_cents),
  shipping_name    VARCHAR(80) NOT NULL,
  shipping_address TEXT        NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Name and price are copied here so old receipts never change.
CREATE TABLE IF NOT EXISTS order_items (
  order_id         INTEGER      NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id       INTEGER      NOT NULL REFERENCES products(id),
  product_name     VARCHAR(120) NOT NULL,
  unit_price_cents INTEGER      NOT NULL CHECK (unit_price_cents > 0),
  quantity         INTEGER      NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (order_id, product_id)
);

CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id, created_at DESC);

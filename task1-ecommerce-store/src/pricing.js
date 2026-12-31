// The only place where prices are added up. The browser's numbers are never trusted.
const FREE_SHIPPING_FROM = 7500; // $75.00
const SHIPPING_FEE = 599; // $5.99

// lines: [{ id, name, category, imageUrl, priceCents, stock, quantity }]
function summarize(lines) {
  const items = lines.map((line) => ({ ...line, lineCents: line.priceCents * line.quantity }));
  const subtotalCents = items.reduce((sum, item) => sum + item.lineCents, 0);
  const shippingCents = subtotalCents === 0 || subtotalCents >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
  return {
    items,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    freeShippingFromCents: FREE_SHIPPING_FROM,
  };
}

module.exports = { summarize };

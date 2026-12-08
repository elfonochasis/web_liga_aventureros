/**
 * Precios de la tienda de liga: compra/venta con variación aleatoria.
 * La venta siempre queda por debajo del mínimo de compra teórico.
 */

export type ShopRates = {
  shop_buy_rate: number;
  shop_sell_rate: number;
  shop_buy_variance_pct: number;
  shop_sell_variance_pct: number;
};

function clampRate(buy: number, sell: number): { buy: number; sell: number } {
  const b = Math.max(0.01, buy);
  let s = Math.max(0, sell);
  if (s >= b) s = b * 0.5;
  return { buy: b, sell: s };
}

/** Precio de compra fijado en la transacción. */
export function priceBuy(base: number, rates: ShopRates, rng = Math.random): number {
  const { buy } = clampRate(rates.shop_buy_rate, rates.shop_sell_rate);
  const v = Math.max(0, rates.shop_buy_variance_pct) / 100;
  const factor = 1 + (rng() * 2 - 1) * v;
  return Math.max(1, Math.round(base * buy * factor));
}

/** Precio de venta; capped bajo el mínimo de compra para no arbitraje. */
export function priceSell(base: number, rates: ShopRates, rng = Math.random): number {
  const { buy, sell } = clampRate(rates.shop_buy_rate, rates.shop_sell_rate);
  const buyVar = Math.max(0, rates.shop_buy_variance_pct) / 100;
  const sellVar = Math.max(0, rates.shop_sell_variance_pct) / 100;
  const buyMin = base * buy * (1 - buyVar);
  const factor = 1 + (rng() * 2 - 1) * sellVar;
  let p = Math.round(base * sell * factor);
  const cap = Math.max(0, Math.floor(buyMin) - 1);
  if (p >= buyMin) p = cap;
  return Math.max(0, p);
}

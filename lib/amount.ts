// Пересчёт количества продуктов на другое число порций.
// «400 г» ×2 → «800 г», «1,5 кг» ×½ → «750 г»? — нет: единицы не конвертируем,
// только числа: «1,5 кг» ×½ → «0,8 кг» (округляем до удобных значений).

const FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };

/** Удобное для кухни округление и запись числа по-русски (запятая). */
export function formatQty(x: number): string {
  if (x <= 0) return "0";
  if (x < 1) {
    const nice: [number, string][] = [[0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"]];
    const best = nice.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a));
    return Math.abs(best[0] - x) < 0.09 ? best[1] : String(Math.round(x * 10) / 10).replace(".", ",");
  }
  let r: number;
  if (x < 10) r = Math.round(x * 2) / 2;
  else if (x < 100) r = Math.round(x);
  else r = Math.round(x / 10) * 10;
  return String(r).replace(".", ",");
}

/**
 * Умножает все количества в строке на factor.
 * Не трогает температуру (°C), сантиметры, проценты и размеры вида 10×10.
 */
export function scaleAmount(amount: string, factor: number): string {
  if (factor === 1) return amount;
  const re = /(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?|[½¼¾⅓⅔])(\s*)(°|см|%|×|x\d)?/g;
  return amount.replace(re, (full, num: string, space: string, unit?: string) => {
    if (unit) return full;
    let v: number;
    if (FRACTIONS[num] !== undefined) v = FRACTIONS[num];
    else if (num.includes("/")) {
      const [a, b] = num.split("/").map((s) => parseFloat(s));
      v = a / b;
    } else v = parseFloat(num.replace(",", "."));
    return formatQty(v * factor) + space;
  });
}

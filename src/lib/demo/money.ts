/** Money is stored as whole paise/cents. These turn 150000 + "INR" into "₹1,500". */

const formats = {
  INR: new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }),
  USD: new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }),
} as const;

export function formatMoney(minorUnits: number, currency: "INR" | "USD"): string {
  return formats[currency].format(minorUnits / 100);
}

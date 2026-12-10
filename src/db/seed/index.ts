/**
 * Every demo that can be reset, by name. The reset endpoint, the daily cron job and
 * `npm run db:seed` all go through this list.
 */
import type { Db } from "@/db";
import { seedBooking } from "./booking";
import { seedCrm } from "./crm";
import { seedSaas } from "./saas";
import { seedShop } from "./shop";

export const DEMO_SEEDS = {
  shop: seedShop,
  booking: seedBooking,
  saas: seedSaas,
  crm: seedCrm,
} satisfies Record<string, (db: Db, now?: Date) => Promise<Record<string, number>>>;

export type DemoName = keyof typeof DEMO_SEEDS;

export function isDemoName(value: string): value is DemoName {
  return Object.hasOwn(DEMO_SEEDS, value);
}

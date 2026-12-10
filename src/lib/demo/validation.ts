/**
 * Small Zod helpers shared by every demo's Server Actions.
 */
import { z } from "zod";
import type { ActionResult } from "./guard";

/**
 * Optional text: an empty box arrives as "", and a field that isn't on the form at all
 * arrives as undefined. Both mean "not given", stored as null.
 */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters.`)
    .optional()
    .transform((v) => v || null);

/** Required text with a friendly message when it's empty or too long. */
export const requiredText = (max: number, what: string) =>
  z
    .string(`Enter ${what}.`)
    .trim()
    .min(1, `Enter ${what}.`)
    .max(max, `Keep it under ${max} characters.`);

/**
 * A price typed by a person ("1499" or "1499.50") → whole paise/cents (149950).
 * Money is never stored as a decimal number: 0.1 + 0.2 isn't exactly 0.3 in floating point.
 */
export const moneyInput = (maxMajor = 10_000_000) =>
  z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "Enter an amount like 1499 or 1499.50.")
    .transform((v) => Math.round(Number(v) * 100))
    .refine((v) => v <= maxMajor * 100, `Keep it under ${maxMajor.toLocaleString("en-IN")}.`);

/** A whole number from a form box, within a range. */
export const intInput = (min: number, max: number, what: string) =>
  z.coerce
    .number(`Enter ${what}.`)
    .int(`Enter a whole number for ${what}.`)
    .min(min, `${what[0].toUpperCase()}${what.slice(1)} must be at least ${min}.`)
    .max(max, `${what[0].toUpperCase()}${what.slice(1)} must be at most ${max}.`);

/** Zod's problems → { field: "message" } for the form. */
export function fieldErrors(error: z.ZodError): ActionResult {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: errors };
}

/** FormData → a plain object (dropping React's internal "$ACTION_..." fields). */
export function formObject(formData: FormData) {
  return Object.fromEntries([...formData.entries()].filter(([k]) => !k.startsWith("$")));
}

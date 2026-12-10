import { createdAt, currency, idField, ref } from "../entities";
import type { Preset } from "./types";

export const ecommerce: Preset = {
  id: "ecommerce",
  name: "E-commerce store",
  tagline: "Products, cart, checkout, orders and shipping updates",
  demo: { href: "/demo/shop", label: "Shop demo" },
  needs: [
    "relational-reports",
    "payments",
    "user-accounts",
    "email",
    "file-uploads",
    "international-customers",
  ],
  blocks: [
    { key: "fe", category: "frontend", optionId: "nextjs" },
    { key: "api", category: "backend", optionId: "nextjs-api" },
    { key: "db", category: "database", optionId: "postgresql" },
    { key: "auth", category: "auth", optionId: "clerk" },
    { key: "pay", category: "payments", optionId: "stripe" },
    { key: "files", category: "storage", optionId: "r2" },
    { key: "mail", category: "email", optionId: "resend" },
    { key: "host", category: "hosting", optionId: "vercel" },
  ],
  connections: [
    ["fe", "auth"],
    ["fe", "api"],
    ["fe", "host"],
    ["api", "db"],
    ["api", "pay"],
    ["api", "files"],
    ["api", "mail"],
  ],
  entities: [
    {
      name: "products",
      description: "Things for sale, with stock levels",
      fields: [
        idField,
        { name: "name", type: "text", required: true },
        { name: "description", type: "long_text" },
        { name: "price", type: "money", required: true },
        currency,
        { name: "stock", type: "int", required: true, default: 0 },
        { name: "image_url", type: "text" },
        createdAt,
      ],
    },
    {
      name: "customers",
      description: "People who buy",
      fields: [
        idField,
        { name: "name", type: "text", required: true },
        { name: "email", type: "email", required: true, unique: true },
        { name: "phone", type: "text" },
        createdAt,
      ],
    },
    {
      name: "orders",
      description: "One checkout; moves pending → paid → shipped",
      fields: [
        idField,
        ref("customer_id", "customers"),
        {
          name: "status",
          type: "enum",
          values: ["pending", "paid", "shipped", "cancelled"],
          required: true,
          default: "pending",
        },
        { name: "total", type: "money", required: true },
        currency,
        createdAt,
      ],
    },
    {
      name: "order_items",
      description: "Each product line within an order",
      fields: [
        idField,
        ref("order_id", "orders"),
        ref("product_id", "products"),
        { name: "quantity", type: "int", required: true },
        { name: "unit_price", type: "money", required: true },
      ],
      uniqueTogether: [["order_id", "product_id"]],
    },
  ],
};

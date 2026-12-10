import type { CatalogOption } from "@/data/catalog";
import { pascal, pick, singular, type StarterInput } from "./types";

type Tree = { name: string; note?: string; children?: Tree[] };

const dir = (name: string, children: Tree[], note?: string): Tree => ({
  name: `${name}/`,
  note,
  children,
});
const file = (name: string, note?: string): Tree => ({ name, note });

/** Draw a tree with ├── └── lines and line up the # notes. */
function render(root: Tree): string {
  const rows: { prefix: string; name: string; note?: string }[] = [];
  const walk = (node: Tree, prefix: string, isLast: boolean, isRoot: boolean) => {
    rows.push({
      prefix: isRoot ? "" : prefix + (isLast ? "└── " : "├── "),
      name: node.name,
      note: node.note,
    });
    const kids = node.children ?? [];
    const childPrefix = isRoot ? "" : prefix + (isLast ? "    " : "│   ");
    kids.forEach((k, i) => walk(k, childPrefix, i === kids.length - 1, false));
  };
  walk(root, "", true, true);
  const width = Math.max(...rows.map((r) => r.prefix.length + r.name.length)) + 2;
  return rows
    .map((r) => {
      const left = r.prefix + r.name;
      return r.note ? `${left.padEnd(width)}# ${r.note}` : left;
    })
    .join("\n");
}

/** Shared facts every tree needs. */
type Ctx = {
  entities: string[];
  db?: CatalogOption;
  relational: boolean;
  options: Set<string>;
  frontend?: CatalogOption;
  backend?: CatalogOption;
};

/**
 * Files for the services reached from JavaScript/TypeScript server code.
 * `withPages`: the same project also has browser pages (one Next.js app).
 */
function jsServiceFiles(ctx: Ctx, withPages: boolean): Tree[] {
  const o = ctx.options;
  const lib: Tree[] = [];
  if (ctx.db?.id === "mongodb") lib.push(file("mongodb.ts", "one shared MongoDB client"));
  if (ctx.db?.id === "supabase" || o.has("supabase-auth"))
    lib.push(
      withPages
        ? dir("supabase", [
            file("client.ts", "for the browser"),
            file("server.ts", "for server code"),
          ])
        : file("supabase.ts", "Supabase server client"),
    );
  if (
    ["firestore", "firebase-auth", "firebase-storage"].some((id) => o.has(id) || ctx.db?.id === id)
  )
    lib.push(file("firebase.ts", "Firebase app setup (client + admin)"));
  if (o.has("stripe")) lib.push(file("stripe.ts", "Stripe client"));
  if (o.has("razorpay")) lib.push(file("razorpay.ts", "Razorpay client"));
  if (o.has("paypal")) lib.push(file("paypal.ts", "PayPal API calls"));
  if (o.has("resend") || o.has("sendgrid")) lib.push(file("email.ts", "send an email in one call"));
  if (o.has("s3") || o.has("r2")) lib.push(file("storage.ts", "upload URLs for files"));
  if (o.has("upstash-redis")) lib.push(file("redis.ts", "cache, rate limits, job queue"));
  return lib;
}

/** lib/ for a backend-only JS project, or nothing if no service needs a file. */
function libDir(ctx: Ctx): Tree[] {
  const lib = jsServiceFiles(ctx, false);
  return lib.length ? [dir("lib", lib)] : [];
}

/** The db/ folder for relational databases (Drizzle is the TypeScript ORM this project uses). */
function drizzleDb(ctx: Ctx): Tree[] {
  if (!ctx.relational) return [];
  return [
    dir("db", [
      file("schema.ts", `Drizzle tables: ${ctx.entities.join(", ")}`),
      file("index.ts", "the database client"),
    ]),
  ];
}

/** URL segments use dashes: daily_metrics → daily-metrics (/api/daily-metrics). */
const urlName = (entity: string) => entity.replace(/_/g, "-");

function nextApiRoutes(ctx: Ctx): Tree[] {
  const routes: Tree[] = ctx.entities.map((e) =>
    dir(urlName(e), [
      file("route.ts", `GET list / POST create ${e}`),
      dir("[id]", [file("route.ts", `GET / PATCH / DELETE one ${singular(e)}`)]),
    ]),
  );
  const hooks: Tree[] = [];
  if (ctx.options.has("stripe"))
    hooks.push(dir("stripe", [file("route.ts", "payment events from Stripe")]));
  if (ctx.options.has("razorpay"))
    hooks.push(dir("razorpay", [file("route.ts", "payment events from Razorpay")]));
  if (ctx.options.has("paypal"))
    hooks.push(dir("paypal", [file("route.ts", "payment events from PayPal")]));
  if (hooks.length)
    routes.push(dir("webhooks", hooks, "services calling YOU; verify their signature"));
  if (ctx.options.has("authjs"))
    routes.push(dir("auth", [dir("[...nextauth]", [file("route.ts", "Auth.js sign-in routes")])]));
  return routes;
}

function authProxy(ctx: Ctx): Tree[] {
  if (ctx.options.has("clerk") || ctx.options.has("authjs") || ctx.options.has("supabase-auth"))
    return [
      file(
        "proxy.ts",
        "runs before pages: redirects signed-out users (Next 16's name for middleware.ts)",
      ),
    ];
  return [];
}

function nextApp(ctx: Ctx, withApi: boolean, name: string): Tree {
  const pages = ctx.entities.map((e) =>
    dir(urlName(e), [file("page.tsx", `list of ${e.replace(/_/g, " ")}`)]),
  );
  const app: Tree[] = [
    file("layout.tsx", "shared page shell"),
    file("page.tsx", "home page"),
    dir("(dashboard)", pages, "signed-in pages; (brackets) don't appear in the URL"),
  ];
  if (withApi) app.push(dir("api", nextApiRoutes(ctx)));
  if (ctx.options.has("posthog") || ctx.options.has("google-analytics"))
    app.push(file("providers.tsx", "analytics setup for every page"));
  const lib = withApi
    ? jsServiceFiles(ctx, true)
    : [file("api.ts", "fetch helpers that call the backend")];
  const src: Tree[] = [
    dir("app", app),
    dir("components", [], "reusable UI pieces"),
    ...(withApi ? drizzleDb(ctx) : []),
    ...(lib.length ? [dir("lib", lib)] : []),
    ...authProxy(ctx),
  ];
  return dir(name, [
    dir("src", src),
    ...(withApi && ctx.relational ? [dir("drizzle", [], "migrations Drizzle generates")] : []),
    dir("public", [], "images, favicon"),
    file("next.config.ts"),
    file("package.json"),
  ]);
}

function frontendTree(ctx: Ctx, name: string): Tree {
  const f = ctx.frontend!;
  switch (f.id) {
    case "nextjs":
      return nextApp(ctx, false, name);
    case "react-vite":
      return dir(name, [
        dir("src", [
          file("main.tsx", "starts React"),
          file("App.tsx", "routes"),
          dir(
            "pages",
            ctx.entities.map((e) => file(`${pascal(e)}Page.tsx`)),
          ),
          dir("components", []),
          dir("lib", [file("api.ts", "fetch helpers that call the backend")]),
        ]),
        file("index.html"),
        file("vite.config.ts"),
        file("package.json"),
      ]);
    case "wordpress":
      return dir(name, [
        dir("wp-content", [
          dir("themes", [
            dir("your-theme", [
              file("style.css", "theme name + styles"),
              file("functions.php", "theme setup"),
              dir("templates", [], "page layouts (block theme)"),
            ]),
          ]),
          dir("plugins", [
            dir("your-plugin", [
              file("your-plugin.php", `custom post types: ${ctx.entities.join(", ")}`),
            ]),
          ]),
        ]),
        file("wp-config.php", "database settings: never commit it"),
      ]);
    case "flutter":
      return dir(name, [
        dir("lib", [
          file("main.dart", "starts the app"),
          dir(
            "models",
            ctx.entities.map((e) => file(`${singular(e)}.dart`)),
          ),
          dir(
            "screens",
            ctx.entities.map((e) => file(`${e}_screen.dart`)),
          ),
          dir("services", [file("api.dart", "calls the backend")]),
        ]),
        file("pubspec.yaml", "packages"),
      ]);
    case "react-native":
      return dir(name, [
        dir("app", [
          file("_layout.tsx", "navigation shell (Expo Router)"),
          dir(
            "(tabs)",
            ctx.entities.map((e) => file(`${e}.tsx`)),
          ),
        ]),
        dir("components", []),
        dir("lib", [file("api.ts", "calls the backend")]),
        file("app.json", "app name, icons"),
        file("package.json"),
      ]);
    default:
      return dir(name, []);
  }
}

function backendTree(ctx: Ctx, name: string): Tree {
  const b = ctx.backend!;
  switch (b.id) {
    case "nextjs-api":
      return dir(name, [
        dir("src", [
          dir("app", [dir("api", nextApiRoutes(ctx))]),
          ...drizzleDb(ctx),
          ...libDir(ctx),
        ]),
        file("package.json"),
      ]);
    case "express":
      return dir(name, [
        dir("src", [
          file("index.ts", "starts the server"),
          dir(
            "routes",
            ctx.entities.map((e) => file(`${e}.ts`, `/${e} endpoints`)),
          ),
          dir("middleware", [file("auth.ts", "checks who is calling")]),
          ...drizzleDb(ctx),
          ...libDir(ctx),
        ]),
        ...(ctx.relational ? [dir("drizzle", [], "migrations")] : []),
        file("package.json"),
      ]);
    case "fastapi":
      return dir(name, [
        dir("app", [
          file("main.py", "creates the FastAPI app"),
          dir(
            "routers",
            ctx.entities.map((e) => file(`${e}.py`, `/${e} endpoints`)),
          ),
          file("models.py", ctx.relational ? "SQLAlchemy tables" : "Pydantic shapes"),
          file("db.py", "database connection"),
          file("deps.py", "shared bits: current user, db session"),
        ]),
        ...(ctx.relational ? [dir("alembic", [], "migrations")] : []),
        file("requirements.txt", "packages"),
      ]);
    case "laravel":
      return dir(name, [
        dir("app", [
          dir(
            "Models",
            ctx.entities.map((e) => file(`${pascal(e)}.php`)),
          ),
          dir("Http", [
            dir(
              "Controllers",
              ctx.entities.map((e) => file(`${pascal(e)}Controller.php`)),
            ),
          ]),
        ]),
        dir("database", [dir("migrations", [], "one file per table change")]),
        dir("routes", [file("api.php", "API endpoints"), file("web.php", "pages")]),
        file(".env", "settings: never commit it"),
        file("composer.json", "packages"),
      ]);
    case "firebase-functions":
      return dir(name, [
        dir("functions", [
          dir("src", [
            file("index.ts", "exports every function"),
            ...ctx.entities.map((e) => file(`${e}.ts`, `functions for ${e}`)),
          ]),
          file("package.json"),
        ]),
        ...(ctx.db?.id === "firestore"
          ? [
              file("firestore.rules", "who can read/write what"),
              file("firestore.indexes.json", "composite indexes"),
            ]
          : []),
        file("firebase.json", "what to deploy"),
      ]);
    default:
      return dir(name, []);
  }
}

/** The suggested project tree, or null when the map has no frontend or backend yet. */
export function folderStructure(input: StarterInput): string | null {
  const db = pick(input, "database");
  const ctx: Ctx = {
    entities: input.entities.map((e) => e.name),
    db,
    relational: Boolean(db && db.capabilities.includes("relational") && db.id !== "firestore"),
    options: new Set(input.options.map((o) => o.id)),
    frontend: pick(input, "frontend"),
    backend: pick(input, "backend"),
  };
  const extras: Tree[] = [file(".env.example", "copy to .env.local and fill in")];
  if (db && ["postgresql", "mysql", "mariadb", "mongodb"].includes(db.id))
    extras.push(file("docker-compose.yml", "local database"));

  let root: Tree;
  let intro: string;
  const { frontend, backend } = ctx;

  if (frontend?.id === "nextjs" && (!backend || backend.id === "nextjs-api")) {
    // One project does both: pages and API routes live together.
    root = nextApp(ctx, true, "my-app");
    root.children!.push(...extras);
    intro = "One Next.js project holds both the pages and the API routes.";
  } else if (frontend && backend) {
    // Two projects side by side in one repository (a "monorepo").
    const app = frontend.capabilities.includes("mobile-app") ? "mobile" : "web";
    root = dir("my-app", [frontendTree(ctx, app), backendTree(ctx, "api"), ...extras]);
    intro = `Two projects in one repository: ${app}/ (${frontend.name}) calls api/ (${backend.name}) over HTTP.`;
  } else if (frontend) {
    root = frontendTree(ctx, "my-app");
    root.children!.push(...extras);
    intro = `Only a frontend so far (${frontend.name}). Add a Backend block to see where the API code goes.`;
  } else if (backend) {
    root = backendTree(ctx, "my-api");
    root.children!.push(...extras);
    intro = `Only a backend so far (${backend.name}). Add a Frontend block to see the whole project.`;
  } else {
    return null;
  }

  return [
    "# Suggested folder structure. Generated by System Map Builder.",
    `# ${intro}`,
    "# Folders end with /. One file per kind of record keeps code easy to find.",
    "",
    render(root),
    "",
  ].join("\n");
}

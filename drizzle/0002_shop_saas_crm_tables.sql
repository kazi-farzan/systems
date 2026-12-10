CREATE SCHEMA "crm";
--> statement-breakpoint
CREATE SCHEMA "saas";
--> statement-breakpoint
CREATE SCHEMA "shop";
--> statement-breakpoint
CREATE TABLE "crm"."campaign_metrics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"date" date NOT NULL,
	"impressions" integer DEFAULT 0 NOT NULL,
	"clicks" integer DEFAULT 0 NOT NULL,
	"conversions" integer DEFAULT 0 NOT NULL,
	"spend" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "campaign_metrics_campaign_date_unique" UNIQUE("campaign_id","date"),
	CONSTRAINT "campaign_metrics_funnel_check" CHECK ("crm"."campaign_metrics"."impressions" >= "crm"."campaign_metrics"."clicks" and "crm"."campaign_metrics"."clicks" >= "crm"."campaign_metrics"."conversions" and "crm"."campaign_metrics"."conversions" >= 0),
	CONSTRAINT "campaign_metrics_spend_check" CHECK ("crm"."campaign_metrics"."spend" >= 0)
);
--> statement-breakpoint
CREATE TABLE "crm"."campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"name" varchar(80) NOT NULL,
	"channel" varchar(10) NOT NULL,
	"budget" bigint DEFAULT 0 NOT NULL,
	"currency" varchar(3) DEFAULT 'INR' NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date,
	CONSTRAINT "campaigns_channel_check" CHECK ("crm"."campaigns"."channel" in ('email', 'social', 'search', 'display')),
	CONSTRAINT "campaigns_budget_check" CHECK ("crm"."campaigns"."budget" >= 0),
	CONSTRAINT "campaigns_currency_check" CHECK ("crm"."campaigns"."currency" in ('INR', 'USD')),
	CONSTRAINT "campaigns_dates_check" CHECK ("crm"."campaigns"."ends_on" is null or "crm"."campaigns"."ends_on" >= "crm"."campaigns"."starts_on")
);
--> statement-breakpoint
CREATE TABLE "crm"."clients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"industry" varchar(60),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crm"."leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid,
	"title" varchar(100) NOT NULL,
	"stage" varchar(10) DEFAULT 'new' NOT NULL,
	"value" bigint DEFAULT 0 NOT NULL,
	"currency" varchar(3) DEFAULT 'INR' NOT NULL,
	"owner" varchar(60),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"stage_changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "leads_stage_check" CHECK ("crm"."leads"."stage" in ('new', 'contacted', 'proposal', 'won', 'lost')),
	CONSTRAINT "leads_value_check" CHECK ("crm"."leads"."value" >= 0),
	CONSTRAINT "leads_currency_check" CHECK ("crm"."leads"."currency" in ('INR', 'USD'))
);
--> statement-breakpoint
CREATE TABLE "saas"."accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"country" varchar(2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saas"."events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"user_id" uuid,
	"name" varchar(40) NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saas"."subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"plan" varchar(10) NOT NULL,
	"status" varchar(10) DEFAULT 'active' NOT NULL,
	"mrr" bigint DEFAULT 0 NOT NULL,
	"currency" varchar(3) NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"canceled_at" timestamp with time zone,
	CONSTRAINT "subscriptions_plan_check" CHECK ("saas"."subscriptions"."plan" in ('free', 'pro', 'team')),
	CONSTRAINT "subscriptions_status_check" CHECK ("saas"."subscriptions"."status" in ('trialing', 'active', 'past_due', 'canceled')),
	CONSTRAINT "subscriptions_mrr_check" CHECK ("saas"."subscriptions"."mrr" >= 0),
	CONSTRAINT "subscriptions_currency_check" CHECK ("saas"."subscriptions"."currency" in ('INR', 'USD')),
	CONSTRAINT "subscriptions_canceled_at_check" CHECK (("saas"."subscriptions"."status" = 'canceled') = ("saas"."subscriptions"."canceled_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "saas"."users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"name" varchar(80) NOT NULL,
	"email" varchar(254) NOT NULL,
	"role" varchar(10) DEFAULT 'member' NOT NULL,
	"last_active_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_role_check" CHECK ("saas"."users"."role" in ('owner', 'admin', 'member'))
);
--> statement-breakpoint
CREATE TABLE "shop"."customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"email" varchar(254) NOT NULL,
	"phone" varchar(30),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customers_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "shop"."order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	"unit_price" bigint NOT NULL,
	CONSTRAINT "order_items_order_product_unique" UNIQUE("order_id","product_id"),
	CONSTRAINT "order_items_quantity_check" CHECK ("shop"."order_items"."quantity" > 0),
	CONSTRAINT "order_items_unit_price_check" CHECK ("shop"."order_items"."unit_price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "shop"."orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL,
	"status" varchar(10) DEFAULT 'pending' NOT NULL,
	"total" bigint NOT NULL,
	"currency" varchar(3) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"paid_at" timestamp with time zone,
	"shipped_at" timestamp with time zone,
	CONSTRAINT "orders_status_check" CHECK ("shop"."orders"."status" in ('pending', 'paid', 'shipped', 'cancelled')),
	CONSTRAINT "orders_total_check" CHECK ("shop"."orders"."total" >= 0),
	CONSTRAINT "orders_currency_check" CHECK ("shop"."orders"."currency" in ('INR', 'USD')),
	CONSTRAINT "orders_paid_at_check" CHECK ("shop"."orders"."status" not in ('paid', 'shipped') or "shop"."orders"."paid_at" is not null),
	CONSTRAINT "orders_shipped_at_check" CHECK (("shop"."orders"."status" = 'shipped') = ("shop"."orders"."shipped_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "shop"."products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"description" varchar(300),
	"price" bigint NOT NULL,
	"currency" varchar(3) DEFAULT 'INR' NOT NULL,
	"stock" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "products_price_check" CHECK ("shop"."products"."price" >= 0),
	CONSTRAINT "products_stock_check" CHECK ("shop"."products"."stock" >= 0),
	CONSTRAINT "products_currency_check" CHECK ("shop"."products"."currency" in ('INR', 'USD'))
);
--> statement-breakpoint
ALTER TABLE "crm"."campaign_metrics" ADD CONSTRAINT "campaign_metrics_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "crm"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm"."campaigns" ADD CONSTRAINT "campaigns_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "crm"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm"."leads" ADD CONSTRAINT "leads_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "crm"."clients"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saas"."events" ADD CONSTRAINT "events_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "saas"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saas"."events" ADD CONSTRAINT "events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "saas"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saas"."subscriptions" ADD CONSTRAINT "subscriptions_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "saas"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saas"."users" ADD CONSTRAINT "users_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "saas"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shop"."order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "shop"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shop"."order_items" ADD CONSTRAINT "order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "shop"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shop"."orders" ADD CONSTRAINT "orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "shop"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "campaigns_client_id_idx" ON "crm"."campaigns" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "leads_stage_idx" ON "crm"."leads" USING btree ("stage","stage_changed_at");--> statement-breakpoint
CREATE INDEX "leads_client_id_idx" ON "crm"."leads" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "accounts_created_at_idx" ON "saas"."accounts" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "events_occurred_at_idx" ON "saas"."events" USING btree ("occurred_at");--> statement-breakpoint
CREATE INDEX "events_account_id_idx" ON "saas"."events" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "events_user_id_idx" ON "saas"."events" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "subscriptions_one_live_per_account" ON "saas"."subscriptions" USING btree ("account_id") WHERE status <> 'canceled';--> statement-breakpoint
CREATE INDEX "users_account_id_idx" ON "saas"."users" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "order_items_product_id_idx" ON "shop"."order_items" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "orders_created_at_idx" ON "shop"."orders" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "orders_customer_id_idx" ON "shop"."orders" USING btree ("customer_id");
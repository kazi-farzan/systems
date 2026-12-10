CREATE SCHEMA "booking";
--> statement-breakpoint
CREATE SCHEMA "guard";
--> statement-breakpoint
CREATE TABLE "booking"."bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"service_id" uuid NOT NULL,
	"staff_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"status" varchar(10) DEFAULT 'booked' NOT NULL,
	"notes" varchar(280),
	"reminder_sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookings_time_check" CHECK ("booking"."bookings"."ends_at" > "booking"."bookings"."starts_at"),
	CONSTRAINT "bookings_status_check" CHECK ("booking"."bookings"."status" in ('booked', 'cancelled', 'completed'))
);
--> statement-breakpoint
CREATE TABLE "booking"."customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"email" varchar(254),
	"phone" varchar(30),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "booking"."services" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"duration_minutes" integer NOT NULL,
	"price" bigint NOT NULL,
	"currency" varchar(3) DEFAULT 'INR' NOT NULL,
	CONSTRAINT "services_duration_check" CHECK ("booking"."services"."duration_minutes" between 5 and 480),
	CONSTRAINT "services_price_check" CHECK ("booking"."services"."price" >= 0),
	CONSTRAINT "services_currency_check" CHECK ("booking"."services"."currency" in ('INR', 'USD'))
);
--> statement-breakpoint
CREATE TABLE "booking"."staff" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"email" varchar(254),
	"role" varchar(60),
	CONSTRAINT "staff_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "guard"."rate_limits" (
	"key" varchar(120) PRIMARY KEY NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "booking"."bookings" ADD CONSTRAINT "bookings_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "booking"."services"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking"."bookings" ADD CONSTRAINT "bookings_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "booking"."staff"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking"."bookings" ADD CONSTRAINT "bookings_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "booking"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bookings_starts_at_idx" ON "booking"."bookings" USING btree ("starts_at");--> statement-breakpoint
CREATE INDEX "bookings_service_id_idx" ON "booking"."bookings" USING btree ("service_id");--> statement-breakpoint
CREATE INDEX "bookings_customer_id_idx" ON "booking"."bookings" USING btree ("customer_id");
CREATE TABLE "agency_settings" (
	"id" varchar(50) PRIMARY KEY NOT NULL,
	"agency_name" varchar(255) NOT NULL,
	"timezone" varchar(100) DEFAULT 'Asia/Kolkata' NOT NULL,
	"default_geofence_radius_meters" integer DEFAULT 100 NOT NULL,
	"overtime_threshold_hours" double precision DEFAULT 8 NOT NULL,
	"dpdp_dpo_name" varchar(255),
	"dpdp_dpo_email" varchar(255),
	"emergency_contact_number" varchar(50),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"action" varchar(100) NOT NULL,
	"resource_type" varchar(100) NOT NULL,
	"resource_id" varchar(100),
	"ip_address" varchar(45),
	"user_agent" text,
	"timestamp" timestamp with time zone DEFAULT now() NOT NULL,
	"details" jsonb
);
--> statement-breakpoint
CREATE TABLE "care_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visit_id" uuid NOT NULL,
	"task_title" varchar(255) NOT NULL,
	"task_category" varchar(100) NOT NULL,
	"is_mandatory" boolean DEFAULT false NOT NULL,
	"is_completed" boolean DEFAULT false NOT NULL,
	"completed_at" timestamp with time zone,
	"nurse_remarks" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"abha_id" varchar(255),
	"full_name" varchar(255) NOT NULL,
	"dob" timestamp,
	"gender" varchar(50),
	"phone" varchar(20),
	"address_line1" text,
	"address_line2" text,
	"pincode" varchar(10),
	"area_locality" varchar(255),
	"latitude" varchar(50),
	"longitude" varchar(50),
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "patients_abha_id_unique" UNIQUE("abha_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"auth_user_id" varchar(255) NOT NULL,
	"email" varchar(255) NOT NULL,
	"phone" varchar(20),
	"full_name" varchar(255) NOT NULL,
	"role" varchar(50) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_auth_user_id_unique" UNIQUE("auth_user_id"),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "visit_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visit_id" uuid NOT NULL,
	"subjective" text,
	"objective" text,
	"assessment" text,
	"plan" text,
	"family_instructions" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "visit_notes_visit_id_unique" UNIQUE("visit_id")
);
--> statement-breakpoint
CREATE TABLE "visits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" uuid NOT NULL,
	"nurse_id" uuid NOT NULL,
	"scheduled_date" date NOT NULL,
	"scheduled_start_time" timestamp with time zone,
	"scheduled_end_time" timestamp with time zone,
	"service_type" varchar(100) NOT NULL,
	"status" varchar(50) NOT NULL,
	"priority" varchar(50) NOT NULL,
	"clock_in_time" timestamp with time zone,
	"clock_in_lat" double precision,
	"clock_in_lng" double precision,
	"clock_in_accuracy_meters" double precision,
	"clock_in_distance_meters" double precision,
	"clock_in_status" varchar(50),
	"clock_out_time" timestamp with time zone,
	"clock_out_lat" double precision,
	"clock_out_lng" double precision,
	"clock_out_accuracy_meters" double precision,
	"clock_out_distance_meters" double precision,
	"clock_out_status" varchar(50),
	"override_reason" text,
	"cancellation_reason" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vitals_readings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visit_id" uuid NOT NULL,
	"patient_id" uuid NOT NULL,
	"nurse_id" uuid NOT NULL,
	"device_recorded_at" timestamp with time zone NOT NULL,
	"synced_at" timestamp with time zone,
	"systolic_bp" integer,
	"diastolic_bp" integer,
	"pulse_bpm" integer,
	"spo2_percent" double precision,
	"glucose_mg_dl" double precision,
	"glucose_context" varchar(50),
	"temperature_f" double precision,
	"respiratory_rate" integer,
	"pain_score" integer,
	"is_abnormal" boolean DEFAULT false NOT NULL,
	"abnormal_severity" varchar(50),
	"abnormal_summary" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_tasks" ADD CONSTRAINT "care_tasks_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_notes" ADD CONSTRAINT "visit_notes_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_nurse_id_users_id_fk" FOREIGN KEY ("nurse_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vitals_readings" ADD CONSTRAINT "vitals_readings_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vitals_readings" ADD CONSTRAINT "vitals_readings_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vitals_readings" ADD CONSTRAINT "vitals_readings_nurse_id_users_id_fk" FOREIGN KEY ("nurse_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_audit_logs_timestamp" ON "audit_logs" USING btree ("timestamp");--> statement-breakpoint
CREATE INDEX "idx_patients_pincode_locality" ON "patients" USING btree ("pincode","area_locality");--> statement-breakpoint
CREATE INDEX "idx_patients_abha_id" ON "patients" USING btree ("abha_id");--> statement-breakpoint
CREATE INDEX "idx_visits_nurse_date_status" ON "visits" USING btree ("nurse_id","scheduled_date","status");--> statement-breakpoint
CREATE INDEX "idx_visits_date_status" ON "visits" USING btree ("scheduled_date","status");--> statement-breakpoint
CREATE INDEX "idx_visits_patient_date" ON "visits" USING btree ("patient_id","scheduled_date");--> statement-breakpoint
CREATE INDEX "idx_vitals_patient_device_recorded" ON "vitals_readings" USING btree ("patient_id","device_recorded_at");--> statement-breakpoint
CREATE INDEX "idx_vitals_visit" ON "vitals_readings" USING btree ("visit_id");
import {
  pgTable,
  text,
  timestamp,
  varchar,
  boolean,
  uuid,
  integer,
  doublePrecision,
  jsonb,
  date,
  index,
  pgSchema,
} from 'drizzle-orm/pg-core';

// Map Neon Auth (Managed Better Auth) schema to avoid duplication
export const neonAuthSchema = pgSchema('neon_auth');

export const users = neonAuthSchema.table('user', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  emailVerified: boolean('emailVerified').notNull(),
  image: text('image'),
  role: text('role'),
  createdAt: timestamp('createdAt', { withTimezone: true }),
  updatedAt: timestamp('updatedAt', { withTimezone: true }),
});

// App-specific profile data for users (extends neon_auth.user)
export const userProfiles = pgTable('user_profiles', {
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).primaryKey(),
  phone: varchar('phone', { length: 20 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const patients = pgTable('patients', {
  id: uuid('id').defaultRandom().primaryKey(),
  abhaId: varchar('abha_id', { length: 255 }).unique(),
  fullName: varchar('full_name', { length: 255 }).notNull(),
  dob: timestamp('dob', { withTimezone: false }),
  gender: varchar('gender', { length: 50 }),
  phone: varchar('phone', { length: 20 }),
  addressLine1: text('address_line1'),
  addressLine2: text('address_line2'),
  pincode: varchar('pincode', { length: 10 }),
  areaLocality: varchar('area_locality', { length: 255 }),
  latitude: varchar('latitude', { length: 50 }),
  longitude: varchar('longitude', { length: 50 }),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('idx_patients_pincode_locality').on(table.pincode, table.areaLocality),
  index('idx_patients_abha_id').on(table.abhaId),
]);

export const agencySettings = pgTable('agency_settings', {
  id: varchar('id', { length: 50 }).primaryKey(),
  agencyName: varchar('agency_name', { length: 255 }).notNull(),
  timezone: varchar('timezone', { length: 100 }).default('Asia/Kolkata').notNull(),
  defaultGeofenceRadiusMeters: integer('default_geofence_radius_meters').default(100).notNull(),
  overtimeThresholdHours: doublePrecision('overtime_threshold_hours').default(8.0).notNull(),
  dpdpDpoName: varchar('dpdp_dpo_name', { length: 255 }),
  dpdpDpoEmail: varchar('dpdp_dpo_email', { length: 255 }),
  emergencyContactNumber: varchar('emergency_contact_number', { length: 50 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const visits = pgTable('visits', {
  id: uuid('id').defaultRandom().primaryKey(),
  patientId: uuid('patient_id').references(() => patients.id).notNull(),
  nurseId: uuid('nurse_id').references(() => users.id).notNull(),
  scheduledDate: date('scheduled_date').notNull(),
  scheduledStartTime: timestamp('scheduled_start_time', { withTimezone: true }),
  scheduledEndTime: timestamp('scheduled_end_time', { withTimezone: true }),
  serviceType: varchar('service_type', { length: 100 }).notNull(),
  status: varchar('status', { length: 50 }).notNull(),
  priority: varchar('priority', { length: 50 }).notNull(),
  
  clockInTime: timestamp('clock_in_time', { withTimezone: true }),
  clockInLat: doublePrecision('clock_in_lat'),
  clockInLng: doublePrecision('clock_in_lng'),
  clockInAccuracyMeters: doublePrecision('clock_in_accuracy_meters'),
  clockInDistanceMeters: doublePrecision('clock_in_distance_meters'),
  clockInStatus: varchar('clock_in_status', { length: 50 }),
  
  clockOutTime: timestamp('clock_out_time', { withTimezone: true }),
  clockOutLat: doublePrecision('clock_out_lat'),
  clockOutLng: doublePrecision('clock_out_lng'),
  clockOutAccuracyMeters: doublePrecision('clock_out_accuracy_meters'),
  clockOutDistanceMeters: doublePrecision('clock_out_distance_meters'),
  clockOutStatus: varchar('clock_out_status', { length: 50 }),
  
  overrideReason: text('override_reason'),
  cancellationReason: text('cancellation_reason'),
  
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('idx_visits_nurse_date_status').on(table.nurseId, table.scheduledDate, table.status),
  index('idx_visits_date_status').on(table.scheduledDate, table.status),
  index('idx_visits_patient_date').on(table.patientId, table.scheduledDate),
]);

export const vitalsReadings = pgTable('vitals_readings', {
  id: uuid('id').defaultRandom().primaryKey(),
  visitId: uuid('visit_id').references(() => visits.id).notNull(),
  patientId: uuid('patient_id').references(() => patients.id).notNull(),
  nurseId: uuid('nurse_id').references(() => users.id).notNull(),
  deviceRecordedAt: timestamp('device_recorded_at', { withTimezone: true }).notNull(),
  syncedAt: timestamp('synced_at', { withTimezone: true }),
  
  systolicBp: integer('systolic_bp'),
  diastolicBp: integer('diastolic_bp'),
  pulseBpm: integer('pulse_bpm'),
  spo2Percent: doublePrecision('spo2_percent'),
  glucoseMgDl: doublePrecision('glucose_mg_dl'),
  glucoseContext: varchar('glucose_context', { length: 50 }),
  temperatureF: doublePrecision('temperature_f'),
  respiratoryRate: integer('respiratory_rate'),
  painScore: integer('pain_score'),
  
  isAbnormal: boolean('is_abnormal').default(false).notNull(),
  abnormalSeverity: varchar('abnormal_severity', { length: 50 }),
  abnormalSummary: text('abnormal_summary'),
  
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('idx_vitals_patient_device_recorded').on(table.patientId, table.deviceRecordedAt),
  index('idx_vitals_visit').on(table.visitId),
]);

export const careTasks = pgTable('care_tasks', {
  id: uuid('id').defaultRandom().primaryKey(),
  visitId: uuid('visit_id').references(() => visits.id).notNull(),
  taskTitle: varchar('task_title', { length: 255 }).notNull(),
  taskCategory: varchar('task_category', { length: 100 }).notNull(),
  isMandatory: boolean('is_mandatory').default(false).notNull(),
  isCompleted: boolean('is_completed').default(false).notNull(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  nurseRemarks: text('nurse_remarks'),
  
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const visitNotes = pgTable('visit_notes', {
  id: uuid('id').defaultRandom().primaryKey(),
  visitId: uuid('visit_id').references(() => visits.id).notNull().unique(),
  subjective: text('subjective'),
  objective: text('objective'),
  assessment: text('assessment'),
  plan: text('plan'),
  familyInstructions: text('family_instructions'),
  
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id),
  action: varchar('action', { length: 100 }).notNull(),
  resourceType: varchar('resource_type', { length: 100 }).notNull(),
  resourceId: varchar('resource_id', { length: 100 }),
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: text('user_agent'),
  timestamp: timestamp('timestamp', { withTimezone: true }).defaultNow().notNull(),
  details: jsonb('details'),
}, (table) => [
  index('idx_audit_logs_timestamp').on(table.timestamp),
]);

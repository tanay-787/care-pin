import {
  pgTable,
  text,
  timestamp,
  varchar,
  boolean,
  uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  clerkId: varchar('clerk_id', { length: 255 }).unique().notNull(),
  email: varchar('email', { length: 255 }).unique().notNull(),
  phone: varchar('phone', { length: 20 }),
  fullName: varchar('full_name', { length: 255 }).notNull(),
  role: varchar('role', { length: 50 }).notNull(), // ADMIN, COORDINATOR, NURSE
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
});

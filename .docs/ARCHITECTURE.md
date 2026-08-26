# 🏛️ CarePin 2.0 — System Architecture & Technical Specification

> **Platform:** Turborepo Monorepo (Next.js Desktop Web + Expo Native Mobile + tRPC + PostgreSQL)  
> **Target Market:** India Home Healthcare & Visiting Nursing Operations  
> **Document Status:** Approved Architecture  
> **Last Updated:** 2026-08-25  

---

## 1. Executive Architecture Summary & Monorepo Topology

CarePin 2.0 is structured as a **TypeScript Monorepo** managed with **Turborepo** and **pnpm workspaces**. It enforces a clean separation of concerns across dedicated applications and shared packages:

```mermaid
flowchart TD
    subgraph Monorepo ["CarePin Monorepo (Turborepo)"]
        subgraph Applications ["Applications (apps/*)"]
            NurseMobile["📱 apps/nurse-mobile\n(Expo React Native + HeroUI Native + Native Maps)"]
            CoordinatorWeb["💻 apps/coordinator-web\n(Next.js App Router + HeroUI Web + MapCN / MapLibre)"]
            ApiBackend["⚙️ apps/api\n(tRPC Router + REST Route Handlers)"]
        end
        
        subgraph Packages ["Shared Internal Packages (packages/*)"]
            PkgDB["📦 packages/db\n(Prisma ORM + PostgreSQL Schema)"]
            PkgValidators["📦 packages/validators\n(Shared Zod Schemas & Haversine Math)"]
            PkgTypes["📦 packages/types\n(Domain Models & DTO Interfaces)"]
        end
    end

    NurseMobile -->|tRPC Queries & Mutations| ApiBackend
    CoordinatorWeb -->|tRPC Queries & Mutations| ApiBackend
    CoordinatorWeb -.->|REST Downloads (CSV/PDF)| ApiBackend
    
    ApiBackend --> PkgDB
    ApiBackend --> PkgValidators
    NurseMobile --> PkgValidators
    CoordinatorWeb --> PkgValidators
```

---

## 2. Core Architectural Pillars

### 2.1 Unified Design System: HeroUI (Web & Native)
* **Rationale:** Adopting **HeroUI** across both the Next.js desktop web app and the Expo native mobile app provides pre-styled, accessible, and responsive components out of the box.
* **Benefit:** Eliminates manual token design overhead so development can focus strictly on clinical business logic, data contracts, and field workflows.

---

### 2.2 API Paradigm: tRPC (Primary) + Targeted REST
* **tRPC as the Primary RPC Layer:**
  * Delivers compile-time end-to-end type safety directly from the Prisma database to both Next.js and Expo without code generation or GraphQL boilerplate.
  * Native integration with TanStack Query on mobile and web for caching, automatic revalidation, and mutation retries.
* **Targeted REST Endpoints (for Binary & External Integrations):**
  * `GET /api/reports/timesheet-export`: Streaming CSV downloads for coordinator payroll.
  * `GET /api/visits/:id/family-summary`: Dynamic PDF generation for patient family bulletins.
  * `POST /api/webhooks/clerk`: User identity synchronization with PostgreSQL.

---

### 2.3 Authentication & Session Management: Clerk
* **Cross-Platform Strategy:**
  * **Coordinator Web:** Authenticates via `@clerk/nextjs` using Email + Password.
  * **Nurse Mobile:** Authenticates via `@clerk/clerk-expo` using Email + Password, securely caching session tokens in hardware storage (`expo-secure-store`).
* **Role-Based Authorization (RBAC):**
  * Roles: `COORDINATOR`, `NURSE`, `ADMIN`.
  * Enforced at the tRPC backend layer via custom procedure middlewares (`coordinatorProcedure`, `nurseProcedure`).

---

### 2.4 Mapping & Geofencing Architecture
```
                                  ┌──────────────────────────────┐
                                  │      Mapping Architecture    │
                                  └──────────────┬───────────────┘
                                                 │
                  ┌──────────────────────────────┴──────────────────────────────┐
                  ▼                                                             ▼
     [ 📱 Nurse Mobile (Expo) ]                                    [ 💻 Coordinator Web (Next.js) ]
     • Native Maps (react-native-maps)                             • MapCN (built on MapLibre GL)
     • Native GPU-accelerated rendering                            • Vector map tiles for city-wide radar
     • 150m Geofence `<Circle>` overlay                            • Color-coded visit pins with live filters
     • 1-Tap intent to launch Google Maps navigation               • Dense multi-marker performance
```

* **Mathematical Engine (`packages/validators/src/geo.ts`):** Pure TypeScript implementation of the **Haversine formula** to calculate precise geodesic distances between the nurse's GPS coordinates and the patient's residence.
* **Soft-Geofence Policy (Clinical Reality):**
  * If `distance <= radius` (Default 150m): Clock-in is marked as **`VERIFIED`**.
  * If `distance > radius`: Nurse is **not blocked** from providing care; instead, a soft audit modal captures a brief exception reason (e.g., *"Parked outside society gate"*), and the visit is flagged as **`OUT_OF_PERIMETER`** on the coordinator radar.

---

### 2.5 Offline-First & Synchronization Protocol
To guarantee uninterrupted field operations in concrete apartment basements and elevators with zero cellular reception:

```
[ Nurse Action in Field (Clock-In / Vitals / Notes) ]
                         │
                         ▼
        [ Write to Local Mobile Storage (SQLite) ] ──► (Instant UI Checkmark)
                         │
               ┌─────────┴─────────┐
               ▼                   ▼
          [ Online ]          [ Offline ]
               │                   │
               ▼                   ▼
         Direct tRPC         Queue Event in Local DB
          Mutation                 │
                              Wait for Network Restore
                                   │
                                   ▼
                       [ Auto-Flush via syncBatch ]
```

* **Idempotency:** Each offline event contains a unique `eventId` (UUID) and local device timestamp, ensuring retries and batch syncs never duplicate attendance or vitals entries.

---

## 3. Monorepo Directory Structure

```
care-pin/
├── apps/
│   ├── coordinator-web/              # Next.js Desktop Operations Hub
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── (auth)/login/     # Clerk Web Login
│   │   │   │   ├── (dashboard)/
│   │   │   │   │   ├── radar/        # MapCN City Operations Radar
│   │   │   │   │   ├── schedule/     # Roster & Dispatch Calendar
│   │   │   │   │   ├── patients/     # Patient & Gated Society Directory
│   │   │   │   │   ├── nurses/       # Nurse Registry & Credentials
│   │   │   │   │   └── reports/      # EVV Timesheets & Billing Audit
│   │   │   │   └── api/              # REST Endpoints (CSV/PDF Export, Webhooks)
│   │   │   └── components/           # HeroUI Coordinator UI Components
│   │   └── package.json
│   │
│   ├── nurse-mobile/                 # Expo Native Mobile App
│   │   ├── app/
│   │   │   ├── (auth)/login.tsx      # Clerk Mobile Login
│   │   │   ├── (tabs)/
│   │   │   │   ├── index.tsx         # Today's Itinerary & Route
│   │   │   │   ├── visit/[id].tsx    # Active Visit (Clock, Vitals, Checklist, Notes)
│   │   │   │   └── history.tsx       # Past Completed Shifts & Durations
│   │   │   └── _layout.tsx           # Navigation Root & Clerk Provider
│   │   ├── src/
│   │   │   ├── components/           # HeroUI Native Components & Map Views
│   │   │   └── lib/offline-store.ts  # Local Storage & Offline Event Queue
│   │   ├── app.json
│   │   └── package.json
│   │
│   └── api/                          # tRPC Backend Router & Context
│       ├── src/
│       │   ├── routers/
│       │   │   ├── nurse.ts          # Itinerary, Clock-In/Out, Vitals, Task, BatchSync
│       │   │   ├── coordinator.ts    # Radar, Dispatch, Patients, Staff, Reports
│       │   │   └── auth.ts           # Session & Profile resolution
│       │   ├── trpc.ts               # Context, Protected Middlewares, Role-Guards
│       │   └── root.ts               # AppRouter Type Definition
│       └── package.json
│
├── packages/
│   ├── db/                           # Prisma ORM & Database Layer
│   │   ├── prisma/
│   │   │   ├── schema.prisma         # Definitive Home Nursing Schema
│   │   │   └── seed.ts               # Realistic Indian demo dataset
│   │   ├── src/index.ts              # Prisma Client Singleton
│   │   └── package.json
│   │
│   ├── validators/                   # Shared Zod Schemas & Geofence Math
│   │   ├── src/
│   │   │   ├── vitals.ts             # BP, Sugar, SpO2, Pulse, Temp validators
│   │   │   ├── visit.ts              # Clock-in/out, Geofence, Schedule schemas
│   │   │   ├── patient.ts            # Indian address & society validation
│   │   │   ├── geo.ts                # Pure Haversine distance engine
│   │   │   └── sync.ts               # Offline event batch payload schema
│   │   └── package.json
│   │
│   └── types/                        # Shared TypeScript Domain Interfaces
│       ├── src/index.ts
│       └── package.json
│
├── turbo.json
├── package.json
└── pnpm-workspace.yaml
```

---

## 4. Definitive Database Schema (`packages/db/prisma/schema.prisma`)

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

// -------------------------------------------------------------
// ENUMS
// -------------------------------------------------------------

enum UserRole {
  COORDINATOR
  NURSE
  ADMIN
}

enum Gender {
  MALE
  FEMALE
  OTHER
}

enum VisitType {
  PROCEDURAL       // 30-90 min (wound dressing, IV injection, catheter, vitals)
  EXTENDED_SHIFT   // 8h / 12h duty shift
  ASSESSMENT       // Initial patient intake & care planning
}

enum VisitStatus {
  SCHEDULED
  EN_ROUTE
  IN_PROGRESS
  COMPLETED
  MISSED
  CANCELLED
}

enum GlucoseContext {
  FASTING
  POST_PRANDIAL
  RANDOM
}

// -------------------------------------------------------------
// 1. ORGANIZATIONS & USERS (STAFF)
// -------------------------------------------------------------

model Organization {
  id          String    @id @default(cuid())
  name        String
  city        String
  phone       String?
  email       String?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  users       User[]
  patients    Patient[]

  @@map("organizations")
}

model User {
  id                    String        @id @default(cuid())
  clerkId               String        @unique  // Clerk Authentication ID
  orgId                 String
  email                 String        @unique
  phone                 String?
  fullName              String
  role                  UserRole      @default(NURSE)
  
  // Nurse-Specific Clinical Credentials (NNMC Compliance)
  nursingCouncilRegNo   String?       // State Nursing Council Registration No.
  qualification         String?       // GNM, B.Sc Nursing, ANM
  hpId                  String?       // Healthcare Professional ID (ABDM)
  
  isActive              Boolean       @default(true)
  createdAt             DateTime      @default(now())
  updatedAt             DateTime      @updatedAt

  organization          Organization  @relation(fields: [orgId], references: [id], onDelete: Cascade)
  assignedVisits        Visit[]       @relation("AssignedNurse")
  auditLogs             AuditLog[]

  @@index([orgId, role])
  @@map("users")
}

// -------------------------------------------------------------
// 2. PATIENTS & HOMES (INDIAN SOCIETY METADATA)
// -------------------------------------------------------------

model Patient {
  id                    String        @id @default(cuid())
  orgId                 String
  fullName              String
  age                   Int
  gender                Gender
  phone                 String?
  abhaId                String?       // 14-digit Ayushman Bharat Health Account
  
  // Indian Address & Society Navigation
  addressLine           String        // Street address / Road
  societyBuilding       String?       // "Tower 4, Flat 902, Godrej Woods"
  landmark              String?       // "Near Sector 150 Metro Pillar 42"
  city                  String
  pincode               String
  gateAccessNotes       String?       // "MyGate pre-approval required. Intercom #902"
  
  // Geofence Coordinates
  latitude              Float
  longitude             Float
  geofenceRadiusMeters  Float         @default(150.0) // 150m standard radius
  
  // Emergency Contacts
  emergencyContactName  String
  emergencyContactPhone String
  primaryDoctorName     String?
  primaryDoctorPhone    String?
  
  // Care Notes
  carePlanSummary       String?       // Primary medical history, allergies
  isActive              Boolean       @default(true)
  createdAt             DateTime      @default(now())
  updatedAt             DateTime      @updatedAt

  organization          Organization  @relation(fields: [orgId], references: [id], onDelete: Cascade)
  visits                Visit[]

  @@index([orgId])
  @@map("patients")
}

// -------------------------------------------------------------
// 3. VISITS & ELECTRONIC VISIT VERIFICATION (EVV)
// -------------------------------------------------------------

model Visit {
  id                      String        @id @default(cuid())
  patientId               String
  nurseId                 String
  visitType               VisitType     @default(PROCEDURAL)
  status                  VisitStatus   @default(SCHEDULED)

  // Scheduling Window
  scheduledStartTime      DateTime
  scheduledEndTime        DateTime

  // Actual Clock-In (EVV Data)
  actualClockInTime       DateTime?
  clockInLatitude         Float?
  clockInLongitude        Float?
  clockInDistanceMeters   Float?
  isClockInWithinPerimeter Boolean?

  // Actual Clock-Out (EVV Data)
  actualClockOutTime      DateTime?
  clockOutLatitude        Float?
  clockOutLongitude       Float?
  clockOutDistanceMeters  Float?
  isClockOutWithinPerimeter Boolean?

  actualDurationMinutes   Int?
  geofenceExceptionReason String?       // Required if clocked in outside geofence

  createdAt               DateTime      @default(now())
  updatedAt               DateTime      @updatedAt

  patient                 Patient       @relation(fields: [patientId], references: [id], onDelete: Cascade)
  nurse                   User          @relation("AssignedNurse", fields: [nurseId], references: [id], onDelete: Restrict)
  vitalsReading           VitalsReading?
  tasks                   VisitTask[]
  notes                   VisitNote?

  @@index([patientId])
  @@index([nurseId, scheduledStartTime])
  @@index([status, scheduledStartTime])
  @@map("visits")
}

// -------------------------------------------------------------
// 4. POINT-OF-CARE CLINICAL DOCUMENTATION
// -------------------------------------------------------------

model VitalsReading {
  id                  String          @id @default(cuid())
  visitId             String          @unique
  
  // Blood Pressure (mmHg)
  systolicBp          Int?            // Normal: 90 - 140
  diastolicBp         Int?            // Normal: 60 - 90
  
  // Blood Glucose (mg/dL)
  bloodGlucoseMgDl    Float?          // Normal Fasting: 70-110, PP: <140
  glucoseContext      GlucoseContext?
  
  // Pulse & Oxygen
  spo2Percent         Int?            // Normal: 95 - 100
  pulseBpm            Int?            // Normal: 60 - 100
  
  // Temperature
  temperatureF        Float?          // Normal: 97.0 - 99.0
  
  hasAbnormalFlags    Boolean         @default(false)
  abnormalNotes       String?
  recordedAt          DateTime        @default(now())

  visit               Visit           @relation(fields: [visitId], references: [id], onDelete: Cascade)

  @@map("vitals_readings")
}

model VisitTask {
  id                  String          @id @default(cuid())
  visitId             String
  taskName            String          // e.g. "Sterile Wound Dressing", "IV Ceftriaxone 1g"
  isCompleted         Boolean         @default(false)
  completedAt         DateTime?

  visit               Visit           @relation(fields: [visitId], references: [id], onDelete: Cascade)

  @@map("visit_tasks")
}

model VisitNote {
  id                  String          @id @default(cuid())
  visitId             String          @unique
  clinicalNotes       String?         // Observations for doctor/coordinator
  familySummary       String?         // Human-friendly update for WhatsApp/Family
  recordedAt          DateTime        @default(now())

  visit               Visit           @relation(fields: [visitId], references: [id], onDelete: Cascade)

  @@map("visit_notes")
}

// -------------------------------------------------------------
// 5. IMMUTABLE AUDIT LOG (DPDP & CLINICAL COMPLIANCE)
// -------------------------------------------------------------

model AuditLog {
  id          String    @id @default(cuid())
  userId      String?
  action      String    // "CLOCK_IN", "CLOCK_OUT", "VITALS_RECORDED", "SCHEDULE_CREATED"
  entityType  String    // "VISIT", "PATIENT", "USER"
  entityId    String
  metadata    Json?     // IP, GPS, Old/New Values
  timestamp   DateTime  @default(now())

  user        User?     @relation(fields: [userId], references: [id], onDelete: SetNull)

  @@index([entityType, entityId])
  @@index([timestamp])
  @@map("audit_logs")
}
```

---

## 5. Phased Implementation Roadmap

```
Phase 1: Monorepo Scaffold & Database Layer
├── 1.1: Initialize Turborepo with pnpm workspaces
├── 1.2: Set up packages/db with Prisma schema & PostgreSQL connection
├── 1.3: Set up packages/validators with Zod schemas & Haversine formula
└── 1.4: Generate realistic Indian home nursing demo seed data

Phase 2: Backend API & tRPC Routers
├── 2.1: Configure tRPC router with Clerk authentication context
├── 2.2: Implement Nurse Router (todayItinerary, clockIn, clockOut, recordVitals, toggleTask, syncBatch)
├── 2.3: Implement Coordinator Router (radarView, scheduleVisit, reassignVisit, getStaff, getReports)
└── 2.4: Implement REST Route Handlers for CSV timesheets & family summary PDF

Phase 3: Coordinator Web App (Next.js + HeroUI + MapCN)
├── 3.1: Clerk Web Auth integration (Email & Password)
├── 3.2: MapCN City Radar with live color-coded visit markers & >15m delay alerts
├── 3.3: Patient Directory with Indian society landmarks and gate notes
├── 3.4: Roster & Dispatching Calendar Modal
└── 3.5: EVV Timesheet Reconciliation & CSV Export Page

Phase 4: Nurse Mobile App (Expo + HeroUI Native + Native Maps)
├── 4.1: Clerk Expo Auth integration (Email & Password)
├── 4.2: Today's Route Timeline with distance and 1-tap Google Maps navigation intent
├── 4.3: Active Visit Screen with Native Map 150m geofence circle
├── 4.4: 1-Tap Clock-In / Clock-Out with Soft-Geofence audit modal
├── 4.5: Point-of-Care Vitals Input Pad with abnormal range alerts
└── 4.6: Local Storage Offline Queue & Auto-Sync on network restore

Phase 5: Verification & End-to-End Testing
├── 5.1: End-to-end testing of full visit lifecycle (Scheduled ➔ Clock-In ➔ Vitals ➔ Clock-Out)
└── 5.2: Verification of DPDP compliance audit logs and timesheet exports
```

---

*This document serves as the approved, version-agnostic technical architecture for CarePin 2.0.*

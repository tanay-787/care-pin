# 📌 CarePin — Product Requirements & Specification Document (PRD)

> **Platform Version:** 2.0 (Clean-Slate Architecture)  
> **Target Market:** India Home Healthcare & Visiting Nursing  
> **Last Updated:** 2026-08-25  

---

## 1. Executive Summary & Vision

**CarePin** is an intelligent home nursing operations, geofenced visit verification (EVV), and point-of-care clinical documentation platform built specifically for the **Indian Home Healthcare Ecosystem**.

It connects home healthcare agencies, hospital home-care extensions (e.g., Apollo HomeCare, Max@Home, Portea, Nightingales), and local nursing bureaus with visiting clinical nurses in the field. 

CarePin solves three fundamental operational challenges:
1. **Proof of Care & Verification:** Guaranteeing that clinical visits occurred at the patient's residence for the full scheduled duration without invasive 24/7 surveillance.
2. **Frictionless Point-of-Care Documentation:** Enabling visiting nurses to log vital signs, medication administration, and care notes with zero friction on mobile devices.
3. **Real-Time Operations & Family Transparency:** Giving agency coordinators live visit visibility while providing working/NRI family members transparent, verified daily care summaries.

---

## 2. Target Market & Personas

### 2.1 Primary User Personas

```
                     ┌────────────────────────────────────────────────────────┐
                     │                 CarePin Stakeholders                   │
                     └───────────────────────────┬────────────────────────────┘
                                                 │
          ┌──────────────────────────────────────┼──────────────────────────────────────┐
          ▼                                      ▼                                      ▼
 [ 👩‍⚕️ Visiting Home Nurse ]           [ 💻 Care Coordinator / Ops ]           [ 👨‍👩‍👦 Patient & Family ]
  • Mobile-First PWA User               • Desktop Operations Hub               • Summary Consumer
  • 3–6 patient visits/day              • Dispatch, schedules & alerts         • NRI / Out-of-city children
  • Records vitals & procedures         • Audits payroll & billing             • Receives WhatsApp summaries
```

#### Persona 1: Sister Sunita (Visiting Home Nurse)
* **Profile:** GNM / B.Sc Registered Nurse conducting 3 to 6 procedural/clinical visits daily across an Indian metro or Tier-2 city.
* **Procedures:** Wound dressings, IV infusions, injections, catheter care, post-surgical care, and elderly vitals monitoring.
* **Pain Points:** 
  * Clunky paper records that get lost or soiled.
  * Navigating complex gated societies and finding correct flat/tower numbers.
  * Unfair disputes regarding attendance and arrival times.
  * Weak mobile reception in high-rise concrete apartments and basements.
* **Needs:** 1-tap navigation, instant society access notes, 1-tap geofenced clock-in, quick numeric vitals entry, and full offline functionality.

#### Persona 2: Rajesh (Care Coordinator / Operations Manager)
* **Profile:** Office-based manager responsible for 20–50 nurses and 100+ active home patients.
* **Pain Points:**
  * No real-time visibility into whether a nurse arrived on time for a critical insulin or post-op visit.
  * Manually cross-checking paper timesheets against client complaints at the end of the month.
  * Answering repeated anxious calls from family members asking if the nurse arrived.
* **Needs:** Live operations radar board, automated late-arrival alerts (>15 mins), instant notification of abnormal patient vitals, and one-click payroll/billing reconciliation.

#### Persona 3: Vikram (Son / Primary Family Sponsor)
* **Profile:** Working professional based in Bengaluru (or NRI abroad) paying for daily nursing care for his 78-year-old mother in Pune.
* **Needs:** Peace of mind that the nurse arrived on time, took prescribed vitals, administered medication, and left notes on his mother's daily well-being.

---

## 3. 🇮🇳 2026 Indian Regulatory & Legal Compliance Framework

CarePin is engineered to comply with Indian data protection laws, national digital health standards, and clinical nursing regulations:

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│ 1. Digital Personal Data Protection (DPDP) Act, 2023                                            │
│    • Purpose-Limited GPS: Location is strictly captured ONLY at Clock-In, Clock-Out, and at the │
│      moment of crossing the client's geofence boundary. No 24/7 continuous background tracking. │
│    • In-App Privacy Consent: Explicit, transparent consent notice presented to nurses.         │
│    • Encrypted Health Data: Patient clinical observations (vitals, notes) stored securely with   │
│      Role-Based Access Control (RBAC).                                                          │
├─────────────────────────────────────────────────────────────────────────────────────────────────┤
│ 2. Ayushman Bharat Digital Mission (ABDM) Readiness                                             │
│    • Patient ABHA ID: Profile field supporting the 14-digit Ayushman Bharat Health Account.     │
│    • Standardized Medical Units: Vitals aligned with Indian EHR / FHIR standards:               │
│      - Blood Pressure: mmHg (Systolic / Diastolic)                                              │
│      - Blood Glucose: mg/dL (Fasting, Post-Prandial, Random)                                    │
│      - Oxygen Saturation (SpO2): %                                                              │
│      - Pulse Rate: beats per minute (bpm)                                                       │
│      - Body Temperature: °F / °C                                                                │
├─────────────────────────────────────────────────────────────────────────────────────────────────┤
│ 3. National Nursing and Midwifery Commission (NNMC) Act, 2023                                  │
│    • Professional Registration Audit: Nurse profiles maintain State Nursing Council Reg No.     │
│      or Healthcare Professional ID (HP-ID).                                                     │
│    • Prescription Adherence: Clinical logs record "Prescribed Medication Administered" strictly │
│      against doctor orders (no independent prescribing).                                        │
│    • Immutable Audit Trail: Every visit log, vitals entry, and care note is cryptographically   │
│      tied to Nurse ID + Server Timestamp + GPS verification.                                    │
├─────────────────────────────────────────────────────────────────────────────────────────────────┤
│ 4. Code on Wages & Labour Standards                                                             │
│    • Verifiable Duty Records: Unforgeable proof of on-site visit durations for dispute-free     │
│      per-visit or duty-shift payouts.                                                           │
└─────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Core System Capabilities & Functional Modules

```mermaid
flowchart TD
    subgraph AdminHub ["Coordinator / Operations Web Hub"]
        M1["1. Patient & Society Directory\n(Geocoded Addresses & Gate Notes)"]
        M2["2. Nurse Staff Registry\n(State Council Reg & Skills)"]
        M3["3. Visit Scheduling & Rostering\n(One-off & Recurring Shifts)"]
        M4["4. Live Operations Radar\n(Real-time Map, Late Alerts, Abnormal Vitals)"]
        M5["5. Billing, Payroll & EVV Audits\n(Scheduled vs Actual Reconciliation)"]
    end

    subgraph FieldApp ["Nurse Mobile PWA (Offline-First)"]
        N1["Today's Route & 1-Tap Navigation"]
        N2["Geofenced 1-Tap Clock-In / Clock-Out"]
        N3["Point-of-Care Vitals Tracker"]
        N4["Care Checklist & Handover Notes"]
        N5["Emergency SOS Trigger"]
    end

    subgraph FamilySharing ["Transparency Layer"]
        F1["Daily Care & Vitals Summary (WhatsApp / PDF Ready)"]
    end

    M1 --> M3
    M2 --> M3
    M3 --> N1
    N1 --> N2
    N2 --> N3
    N3 --> N4
    N4 --> M4
    N4 --> M5
    N4 --> F1
```

---

### Module 1: Patient Profile & Society Directory
* **Standard Demographics:** Name, Age, Gender, Primary Diagnoses, ABHA ID (optional), Emergency Contact (Name, Relation, Phone).
* **Indian Address & Navigation Metadata:**
  * Full street address + Landmark (e.g. *"Opposite Fortis Hospital, Near Metro Pillar 142"*).
  * Society / Building details: Tower Name, Floor, Flat Number.
  * Entry protocols: Gate security procedures, MyGate / NoBrokerHood pre-approval notes, Intercom code.
* **Geofence Configuration:**
  * Auto-geocoded coordinates (Latitude, Longitude).
  * Geofence boundary radius: Default 150 meters (configurable 50m – 500m to account for large Indian apartment complexes).

---

### Module 2: Nurse Registry & Credentials
* **Personal & Professional Details:** Full name, phone number, email, photo.
* **Clinical Credentials:** Qualification (ANM, GNM, B.Sc Nursing), State Nursing Council Registration Number, HP-ID.
* **Operational Status:** Active / Inactive, primary coverage territory/zones.

---

### Module 3: Intelligent Visit Scheduling & Rostering
* **Visit Types:**
  * *Procedural Care Visits (30m – 90m):* Wound dressing, IV injection, catheterization, vitals check.
  * *Extended Shift Duties (8h / 12h):* Critical post-op or palliative home nursing.
* **Scheduling Engine:**
  * Create single visits or recurring visit plans (e.g., *"Daily 08:30 AM dressing for 14 days"*).
  * Assign to qualified nurse with automated schedule conflict detection.
  * Status Lifecycle: `SCHEDULED` ➔ `EN_ROUTE` ➔ `IN_PROGRESS` (Clocked In) ➔ `COMPLETED` | `MISSED` | `CANCELLED`.

---

### Module 4: Nurse Mobile Companion (In-Field Experience)
* **Daily Route Timeline:** Chronological list of today's assigned patient visits with scheduled windows, patient name, and distance away.
* **1-Tap Navigation:** Seamless launch into Google Maps or Apple Maps with precise coordinates.
* **Society Gate & Access Card:** Instant display of society tower, flat number, gate instructions, and emergency doctor contacts.
* **Geofenced Clock-In & Clock-Out:**
  * Proximity detection against patient's geofence.
  * 1-Tap Clock-In captures server timestamp and GPS location.
  * *Soft-Geofence Policy:* If GPS is outside perimeter (e.g., parking across the street), clock-in is permitted with an audit flag (`OUT_OF_PERIMETER`) for coordinator review.
* **Clinical Vitals Tracker:**
  * Numeric inputs with real-time normal range validation:
    * BP Systolic (90-140 mmHg) / Diastolic (60-90 mmHg)
    * Blood Sugar (70-200 mg/dL) with context (Fasting / PP / Random)
    * SpO2 (95-100%)
    * Pulse (60-100 bpm)
    * Temperature (97-99 °F)
  * Visual color-coded warning for out-of-range readings.
* **Care Task Checklist:** Procedural checkboxes (e.g. *[x] Sterile wound dressing changed, [x] Prescribed IV antibiotic administered, [x] Hydration encouraged*).
* **Handover & Clinical Notes:** Quick text/voice-to-text entry for clinical observations and instructions for family.
* **Emergency SOS Button:** 1-tap call to agency coordinator and primary family contact with immediate alert ping.
* **100% Offline-First Engine:** Local IndexedDB storage ensures full functionality inside concrete structures with zero connectivity, syncing seamlessly when network is restored.

---

### Module 5: Coordinator Live Operations Radar (Desktop Hub)
* **Real-Time City Map & Status Board:** Live operational view of all active visits across the city categorized by status (`Scheduled`, `In Progress`, `Completed`, `Delayed`).
* **Early-Warning Alerts:**
  * **Late Arrival Warning:** Flagged automatically if nurse has not clocked in within 15 minutes of scheduled time.
  * **Abnormal Vitals Alert:** Immediate visual flag if a nurse submits critical readings (e.g. SpO2 < 92% or Systolic BP > 170 mmHg).
* **Schedule Editor & Reassignment:** 1-click reassignment of delayed or emergency visits to nearby available nurses.

---

### Module 6: EVV Audits, Timesheets & Family Summaries
* **EVV & Timesheet Reconciliation:**
  * Automated comparison of *Scheduled Duration* vs. *Actual Verified GPS Duration*.
  * Audit log capturing exact clock-in/out timestamps and distances from patient residence.
* **Payroll & Billing Export:** 1-click export of verified hours/visits to CSV / Excel for agency accounting and nurse payouts.
* **WhatsApp / PDF Daily Care Summary:**
  * Automatically formats an attractive, readable care bulletin for families:
    * *Date & Visit Timing (Arrived: 08:32 AM, Departed: 09:18 AM)*
    * *Vitals Recorded (BP: 120/80, Sugar: 110 mg/dL, SpO2: 98%)*
    * *Tasks Completed & Nurse Sister Sunita's handover note*

---

## 5. Domain Data Model (High-Level Schema)

```mermaid
erDiagram
    ORGANIZATION ||--o{ USER : employs
    ORGANIZATION ||--o{ PATIENT : serves
    USER ||--o{ VISIT : "assigned to (Nurse)"
    PATIENT ||--o{ VISIT : "receives care"
    VISIT ||--o| VITALS_READING : records
    VISIT ||--o{ CARE_TASK : includes
    VISIT ||--o| VISIT_NOTE : logs

    USER {
        string id PK
        string email
        string fullName
        string phone
        enum role "COORDINATOR | NURSE | ADMIN"
        string nursingCouncilRegNo
        string hpId
        boolean isActive
    }

    PATIENT {
        string id PK
        string fullName
        int age
        enum gender "MALE | FEMALE | OTHER"
        string abhaId
        string addressLine
        string societyBuilding
        string landmark
        string gateAccessNotes
        float latitude
        float longitude
        float geofenceRadiusMeters
        string emergencyContactName
        string emergencyContactPhone
        string primaryDoctorPhone
    }

    VISIT {
        string id PK
        string patientId FK
        string nurseId FK
        string visitType "PROCEDURAL | EXTENDED_SHIFT"
        datetime scheduledStartTime
        datetime scheduledEndTime
        datetime actualClockInTime
        datetime actualClockOutTime
        float clockInLatitude
        float clockInLongitude
        float clockOutLatitude
        float clockOutLongitude
        enum status "SCHEDULED | EN_ROUTE | IN_PROGRESS | COMPLETED | MISSED | CANCELLED"
        boolean isGeofenceVerified
        string geofenceExceptionReason
    }

    VITALS_READING {
        string id PK
        string visitId FK
        int systolicBp
        int diastolicBp
        float bloodGlucoseMgDl
        enum glucoseContext "FASTING | POST_PRANDIAL | RANDOM"
        int spo2Percent
        int pulseBpm
        float temperatureF
        boolean hasAbnormalFlags
    }

    CARE_TASK {
        string id PK
        string visitId FK
        string taskName
        boolean isCompleted
        datetime completedAt
    }

    VISIT_NOTE {
        string id PK
        string visitId FK
        string clinicalNotes
        string familySummary
        datetime recordedAt
    }
```

---

## 6. Non-Functional Requirements & Design Principles

1. **Battery & Device Efficiency:** Built to run smoothly on standard Android smartphones (2GB–4GB RAM) with minimal battery drain during background geofencing.
2. **Zero-Latency Interactions:** High touch targets (minimum 48x48px), high contrast UI, and instantaneous visual feedback for fast point-of-care operation.
3. **Offline Resilience:** All nurse actions (clock-in, vitals, checklists, notes) are stored locally in IndexedDB with an automatic background synchronization queue.
4. **Data Privacy & Security:** All communication over HTTPS/TLS 1.3, encrypted database storage for health records, and role-based data visibility.

---

*This document represents the complete, definitive product blueprint for CarePin.*

# CarePin — Database Schema Requirements Specification

## 1. Document Overview & Purpose

This document specifies the complete, detailed data model requirements for **CarePin**, a single-tenant operational platform for Indian home nursing bureaus and visiting nurse operations.

The schema is built around three core pillars:
1. **Clinical Precision & Safety**: Standard Indian healthcare units, abnormal threshold alerting, and structured nursing task checklists.
2. **Indian Urban Operational Context**: Gated society access metadata (MyGate / NoBrokerHood entry protocols), 6-digit PIN codes, and geofenced Electronic Visit Verification (EVV).
3. **Regulatory & Statutory Compliance**: Ayushman Bharat Digital Mission (ABDM / ABHA ID), National Nursing and Midwifery Commission Act 2023 (NNMC), Digital Personal Data Protection Act 2023 (DPDP), and Indian Code on Wages.

---

## 2. Global Architecture & Schema Rules

1. **Single-Agency Architecture**: No multi-tenant complexity. All operational data belongs directly to the primary home care agency.
2. **Identifier Strategy**: All entities must use client-generatable unique identifiers (`CUID` or `UUID v4`) as primary keys to allow seamless offline record creation on mobile devices without ID collision upon synchronization.
3. **Temporal Tracking**: Every table must record `createdAt` and `updatedAt` timestamps in UTC (`TIMESTAMPTZ`), with application-level display in Indian Standard Time (`Asia/Kolkata`, IST, UTC+05:30).
4. **Soft Deletions**: Medical and patient-identifiable records (`Patient`, `Visit`, `VitalsReading`) must support soft-deletion (`deletedAt DateTime?`) to preserve statutory medical audit trails.
5. **Offline Synchronization Metadata**: Mobile-captured records (`Visit`, `VitalsReading`, `CareTask`, `VisitNote`) must store both `deviceRecordedAt` (when the nurse physically took the measurement) and `syncedAt` (when the server received the payload).

---

## 3. Detailed Entity Requirements

### 3.1 Agency Settings (`agency_settings`)
A single-row configuration entity storing global operational preferences for the home care bureau.

* **Attributes Required**:
  * `id`: Primary key (fixed singleton ID e.g., `"default"`).
  * `agencyName`: Legal or registered trade name of the agency.
  * `timezone`: IANA timezone string (default: `"Asia/Kolkata"`).
  * `defaultGeofenceRadiusMeters`: Default geofence distance in meters for EVV clock-in verification (default: `100` meters).
  * `overtimeThresholdHours`: Daily work duration in hours after which overtime applies (default: `8.0` hours).
  * `dpdpDpoName`: Name of the designated Data Protection Officer (DPDP Act 2023).
  * `dpdpDpoEmail`: Official contact email for patient data queries/erasure requests.
  * `emergencyContactNumber`: 24x7 agency hotline / escalation desk number.

---

### 3.2 User & Authentication (`users`)
Represents platform actors: Care Coordinators (Desktop Web), Visiting Nurses (Mobile App), and System Administrators.

* **Attributes Required**:
  * `id`: Primary key (UUID/CUID).
  * `clerkId`: External unique authentication ID from Clerk.
  * `email`: Unique email address.
  * `phone`: 10-digit Indian mobile number (e.g. `+91 98765 43210`).
  * `fullName`: Full legal name.
  * `role`: User authorization level (`ADMIN`, `COORDINATOR`, `NURSE`).
  * `isActive`: Account active/suspended flag.
  * `lastActiveAt`: Timestamp of latest platform activity.

---

### 3.3 Staff Profile & Credentials (`staff_profiles`)
Contains professional credentials, council registrations, and wage configuration for care workers and nurses.

* **Attributes Required**:
  * `id`: Primary key (UUID/CUID).
  * `userId`: Unique foreign key to `users.id` (1-to-1 relationship).
  * `nnmcRegNo`: National Nursing and Midwifery Commission / State Nursing Council Registration Number (e.g. `MNC-2019-48192`).
  * `councilState`: State Nursing Council granting registration (e.g., *Maharashtra Nursing Council*, *Karnataka State Nursing Council*, *Delhi Nursing Council*).
  * `designation`: Clinical level (`GNM` — General Nursing and Midwifery, `BSC_NURSING` — B.Sc. Nursing, `ANM` — Auxiliary Nurse Midwife, `HOME_CARE_ATTENDANT`, `PHYSIOTHERAPIST`).
  * `experienceYears`: Clinical bedside/home care experience in years.
  * `languagesSpoken`: Array of supported languages (e.g. `["Hindi", "Marathi", "English"]`).
  * `hourlyRateInr`: Hourly wage rate in INR (Code on Wages compliance).
  * `perVisitRateInr`: Flat per-visit compensation rate in INR.
  * `emergencyContactName`: Emergency contact person.
  * `emergencyContactPhone`: Emergency contact phone number.
  * `currentDutyStatus`: Real-time operational state (`OFF_DUTY`, `ON_DUTY_AVAILABLE`, `ON_DUTY_EN_ROUTE`, `ON_DUTY_IN_VISIT`).
  * `lastKnownLat`: Latest known latitude coordinate.
  * `lastKnownLng`: Latest known longitude coordinate.
  * `lastLocationAt`: Timestamp when location was last updated.

---

### 3.4 Patient (`patients`)
Represents the home care recipient with Ayushman Bharat identifiers, medical background, and Indian urban housing metadata.

* **Attributes Required**:
  * `id`: Primary key (UUID/CUID).
  * `abhaId`: Optional 14-digit Ayushman Bharat Health Account number or ABHA address (`e.g., sunil.sharma@abdm`).
  * `fullName`: Patient's full name.
  * `dateOfBirth`: Date of birth.
  * `age`: Computed or stated age in years.
  * `gender`: Biological sex / gender identity (`MALE`, `FEMALE`, `OTHER`).
  * `bloodGroup`: Optional blood group (`A_POSITIVE`, `B_POSITIVE`, `O_POSITIVE`, `AB_POSITIVE`, `A_NEGATIVE`, `B_NEGATIVE`, `O_NEGATIVE`, `AB_NEGATIVE`).
  * `primaryLanguage`: Primary spoken language for communication.
  * `medicalDiagnoses`: Array or text list of active clinical conditions (e.g. `["Post-CABG Recovery", "Type-2 Diabetes", "Hypertension"]`).
  * `knownAllergies`: Array of known drug, food, or material allergies (e.g. `["Penicillin", "Latex"]`).
  * `mobilityStatus`: Patient physical mobility (`BEDBOUND`, `WHEELCHAIR_BOUND`, `ASSISTED_WALKER`, `INDEPENDENT`).
  * `doNotResuscitate`: Boolean DNR/advance directive indicator.
  * `attendingDoctorName`: Primary consulting doctor/physician name.
  * `attendingDoctorPhone`: Contact number for primary doctor.

#### Gated Society & Address Attributes:
  * `flatWing`: Flat / Apartment / House / Floor number and Wing (e.g., `Flat 804, Wing C`).
  * `societyName`: Housing society, building, or apartment complex (e.g., `Hiranandani Meadows`, `Sobha Dream Acres`).
  * `street`: Road name, lane, or sector.
  * `landmark`: Key recognizable landmark (e.g., `Opposite HDFC Bank ATM, Behind City Hospital`).
  * `areaLocality`: Locality / Suburb (e.g., `Indiranagar`, `Bandra West`, `Gachibowli`).
  * `city`: City name (e.g., `Mumbai`, `Bengaluru`, `Pune`, `Delhi NCR`, `Hyderabad`).
  * `state`: Indian state (e.g., `Maharashtra`, `Karnataka`, `Telangana`, `Delhi`).
  * `pincode`: Valid 6-digit Indian Postal PIN code.
  * `latitude`: Precision GPS latitude for EVV destination geofence.
  * `longitude`: Precision GPS longitude for EVV destination geofence.
  * `customGeofenceRadiusMeters`: Optional patient-specific geofence radius override in meters (e.g. `150` for multi-acre townships).
  * `societyGateInstructions`: Detailed instructions for gate entry (e.g., `Use MyGate entry code shared on WhatsApp; tell security guard visiting patient on 8th floor`).

---

### 3.5 Emergency Contact (`emergency_contacts`)
Family members, caregivers, or guardians attached to a patient.

* **Attributes Required**:
  * `id`: Primary key (UUID/CUID).
  * `patientId`: Foreign key to `patients.id`.
  * `name`: Contact person's full name.
  * `relationship`: Relationship to patient (e.g., `Son`, `Daughter`, `Spouse`, `Primary Attendant`).
  * `phone`: 10-digit primary phone number.
  * `alternatePhone`: Secondary phone number.
  * `isPrimary`: Boolean indicating primary point of contact.

---

### 3.6 Visit / Service Appointment (`visits`)
The central operational unit linking patients, assigned nurses, schedules, EVV verification logs, and clinical records.

* **Attributes Required**:
  * `id`: Primary key (UUID/CUID).
  * `patientId`: Foreign key to `patients.id`.
  * `nurseId`: Foreign key to `users.id` (the assigned visiting nurse).
  * `scheduledDate`: The calendar date of the visit (`DATE`).
  * `scheduledStartTime`: Window start time (`TIMESTAMPTZ`).
  * `scheduledEndTime`: Window end time (`TIMESTAMPTZ`).
  * `serviceType`: Primary clinical service required (`WOUND_DRESSING`, `POST_OPERATIVE_CARE`, `VITALS_MONITORING`, `IV_INFUSION_THERAPY`, `CATHETER_CARE`, `ELDERLY_ASSISTANCE`, `PALLIATIVE_CARE`, `PHYSIOTHERAPY_SESSION`).
  * `status`: Visit lifecycle state (`SCHEDULED`, `EN_ROUTE`, `IN_PROGRESS`, `COMPLETED`, `MISSED`, `CANCELLED`).
  * `priority`: Urgency level (`ROUTINE`, `PRIORITY`, `CRITICAL_URGENT`).

#### Electronic Visit Verification (EVV) Log Attributes:
  * `clockInTime`: Server/device timestamp when nurse started visit.
  * `clockInLat`: GPS latitude captured at clock-in.
  * `clockInLng`: GPS longitude captured at clock-in.
  * `clockInAccuracyMeters`: GPS horizontal accuracy radius in meters reported by device.
  * `clockInDistanceMeters`: Calculated Haversine distance in meters between nurse's clock-in point and patient's address coordinates.
  * `clockInStatus`: Verification verdict (`VERIFIED_ON_SITE`, `GEOFENCE_EXCEPTION`, `MANUAL_OVERRIDE`).

  * `clockOutTime`: Timestamp when nurse ended visit.
  * `clockOutLat`: GPS latitude captured at clock-out.
  * `clockOutLng`: GPS longitude captured at clock-out.
  * `clockOutAccuracyMeters`: GPS horizontal accuracy radius in meters at clock-out.
  * `clockOutDistanceMeters`: Calculated Haversine distance in meters between nurse's clock-out point and patient's address coordinates.
  * `clockOutStatus`: Verification verdict (`VERIFIED_ON_SITE`, `GEOFENCE_EXCEPTION`, `MANUAL_OVERRIDE`).

  * `overrideReason`: Mandatory explanation if clock-in or clock-out was performed outside the authorized geofence radius (e.g., `High-rise cellular deadzone`, `Elevator GPS drift`, `Emergency arrival`).
  * `cancellationReason`: Explanation if visit was cancelled or missed.

---

### 3.7 Clinical Vitals Reading (`vitals_readings`)
Structured physiological measurements recorded by the visiting nurse during a visit.

* **Attributes Required**:
  * `id`: Primary key (UUID/CUID).
  * `visitId`: Foreign key to `visits.id`.
  * `patientId`: Foreign key to `patients.id`.
  * `nurseId`: Foreign key to `users.id`.
  * `deviceRecordedAt`: Exact timestamp when the nurse recorded the values on device.
  * `syncedAt`: Timestamp when the payload was synced to the cloud server.

#### Physiological Parameters (Standard Indian Clinical Units):
  * `systolicBp`: Blood pressure systolic in `mmHg` (e.g. `120`).
  * `diastolicBp`: Blood pressure diastolic in `mmHg` (e.g. `80`).
  * `pulseBpm`: Heart rate / pulse in beats per minute `bpm` (e.g. `76`).
  * `spo2Percent`: Oxygen saturation in percentage `%` (e.g. `98.5`).
  * `glucoseMgDl`: Blood glucose in `mg/dL` (e.g. `142.0`).
  * `glucoseContext`: Context for glucose reading (`FASTING`, `POST_PRANDIAL`, `RANDOM`).
  * `temperatureF`: Body temperature in Fahrenheit `°F` (e.g. `98.6`).
  * `respiratoryRate`: Breaths per minute (e.g. `18`).
  * `painScore`: Numerical rating scale `0` to `10` (0 = no pain, 10 = worst possible pain).

#### Clinical Alerting Flags:
  * `isAbnormal`: Boolean flag indicating one or more parameters crossed safety thresholds.
  * `abnormalSeverity`: Level of alert (`NONE`, `WARNING_MILD`, `CRITICAL_ALERT`).
  * `abnormalSummary`: Human-readable summary of violated thresholds (e.g. `CRITICAL: SpO2 89% (<92%), Severe Hypertension: BP 184/112 mmHg`).

---

### 3.8 Care Tasks / Nursing Checklist (`care_tasks`)
Specific clinical and personal care interventions assigned to a visit.

* **Attributes Required**:
  * `id`: Primary key (UUID/CUID).
  * `visitId`: Foreign key to `visits.id`.
  * `taskTitle`: Description of the action (e.g., `Aseptic cleaning & dressing of right sacral wound`, `Administer 10 units Insulin Glargine Subcutaneously`).
  * `taskCategory`: Classification (`MEDICATION_ADMINISTRATION`, `WOUND_CARE`, `VITALS_CHECK`, `PERSONAL_HYGIENE`, `MOBILITY_EXERCISE`, `NUTRITION_FEEDING`).
  * `isMandatory`: Boolean indicating if visit can be completed without this task.
  * `isCompleted`: Boolean completion status.
  * `completedAt`: Timestamp of task completion.
  * `nurseRemarks`: Optional clinical observations or reasons if omitted.

---

### 3.9 Visit Clinical Notes (`visit_notes`)
Professional clinical summary following standard SOAP medical documentation guidelines.

* **Attributes Required**:
  * `id`: Primary key (UUID/CUID).
  * `visitId`: Foreign key to `visits.id` (1-to-1 relationship).
  * `subjective`: Patient's symptoms, complaints, and self-reported state in their own words.
  * `objective`: Objective clinical observations made by the nurse (e.g., wound appearance, edema, lung sounds).
  * `assessment`: Nurse's clinical assessment of patient's current trajectory.
  * `plan`: Care plan for subsequent visits, doctor escalation recommendations, and instructions left with family.
  * `familyInstructions`: Plain-language instructions provided to family members.

---

### 3.10 Audit Log & Statutory Compliance (`audit_logs`)
Immutable regulatory trail mandated by DPDP Act 2023 for all access and modifications to protected health information (PHI).

* **Attributes Required**:
  * `id`: Primary key (UUID/CUID).
  * `userId`: Foreign key to `users.id` (who performed the action).
  * `action`: Action category (`VIEW_PATIENT_PHI`, `EXPORT_PATIENT_RECORDS`, `CREATE_VISIT`, `UPDATE_VITALS`, `OVERRIDE_GEOFENCE`, `CANCEL_VISIT`, `DOWNLOAD_TIMESHEET`).
  * `resourceType`: Target entity (`PATIENT`, `VISIT`, `VITALS`, `USER`, `REPORT`).
  * `resourceId`: Identifier of target entity.
  * `ipAddress`: Network IP address from request context.
  * `userAgent`: Device / Browser / App user agent string.
  * `timestamp`: Precise UTC timestamp of the event.
  * `details`: JSON field capturing change diffs, filter parameters, or override explanations.

---

## 4. Indexing & Query Performance Strategy

To ensure sub-100ms response times for mobile itinerary sync and coordinator live radar views, the database includes the following indices:

| Table | Index Columns | Query Use Case |
| :--- | :--- | :--- |
| `visits` | `(nurseId, scheduledDate, status)` | Fast loading of nurse's daily mobile itinerary |
| `visits` | `(scheduledDate, status)` | Coordinator daily timeline & dispatch board |
| `visits` | `(patientId, scheduledDate)` | Patient visit history & longitudinal care review |
| `vitals_readings` | `(patientId, deviceRecordedAt)` | Patient historical vitals trend charts |
| `vitals_readings` | `(visitId)` | Quick lookup of vitals for a specific visit |
| `patients` | `(pincode, areaLocality)` | Geographic patient clustering & route optimization |
| `patients` | `(abhaId)` | ABDM patient record lookup |
| `audit_logs` | `(timestamp)` | Regulatory DPDP audit exports |
| `staff_profiles` | `(currentDutyStatus)` | Coordinator live radar availability filter |

---

## 5. Clinical Safety & Data Integrity Constraints

1. **Vitals Validation Bounds**:
   * `systolicBp` must be between `40` and `300` mmHg.
   * `diastolicBp` must be between `30` and `200` mmHg.
   * `spo2Percent` must be between `50.0` and `100.0` %.
   * `glucoseMgDl` must be between `20.0` and `1000.0` mg/dL.
   * `temperatureF` must be between `90.0` and `110.0` °F.
   * `pulseBpm` must be between `30` and `250` bpm.
2. **Geofence Consistency**:
   * If `clockInStatus == 'MANUAL_OVERRIDE'`, `overrideReason` must not be null or empty.
3. **PIN Code Format**:
   * Patient `pincode` must match `^[1-9][0-9]{5}$` (valid 6-digit Indian Postal PIN).
4. **ABHA Format**:
   * Patient `abhaId` (if provided) must match 14-digit numeric pattern or standard `@abdm` handle.

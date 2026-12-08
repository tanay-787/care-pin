export const typeDefs = /* GraphQL */ `
  type User {
    id: String!
    email: String!
    name: String
    role: Role
    createdAt: String!
    auth0Id: String
    autoGeoAlerts: Boolean!
    isInPerimeter: Boolean!
  }

  type Shift {
    id: String!
    userId: String!
    clockInTime: String!
    clockOutTime: String
    clockInLatitude: Float
    clockInLongitude: Float
    clockOutLatitude: Float
    clockOutLongitude: Float
    """Whole elapsed minutes, rounded down; null while the shift is open."""
    duration: Int
    notes: String @deprecated(reason: "Use action-specific notes or legacyNotes.")
    legacyNotes: String
    clockInNotes: String
    clockOutNotes: String
    status: ShiftStatus!
    createdAt: String!
    updatedAt: String!
    user: User!
    corrections: [ShiftCorrection!]!
  }

  type ShiftCorrection {
    id: String!
    reason: String!
    previousClockOutTime: String
    correctedClockOutTime: String!
    createdAt: String!
    actor: User!
  }

  type ShiftLogPage {
    items: [Shift!]!
    totalCount: Int!
  }

  type ShiftSummary {
    shiftCount: Int!
    totalCompletedDurationMinutes: Int!
  }

  type WorkerShiftSummary {
    totalShiftCount: Int!
    completedShiftCount: Int!
    totalCompletedDurationMinutes: Int!
    lastSevenDaysDurationMinutes: Int!
  }

  type LocationPerimeter {
    id: String!
    centerLatitude: Float!
    centerLongitude: Float!
    radiusKm: Float!
    address: String!
    timeZone: String!
    isActive: Boolean!
    updatedAt: String!
    updatedBy: User
  }

  enum Role {
    MANAGER
    CARE_WORKER
  }

  enum ShiftStatus {
    CLOCKED_IN
    CLOCKED_OUT
  }

  type Query {
    serverTime: String!
    getCurrentUser: User
    getAllUsers: [User!]!
    getMyActiveShift: Shift
    getMyShiftSummary: WorkerShiftSummary!
    getMyShiftLogs(page: Int!, pageSize: Int!): ShiftLogPage!
    getActiveShifts: [Shift!]!
    getShiftSummary: ShiftSummary!
    getShiftLogs(page: Int!, pageSize: Int!, userId: String): ShiftLogPage!
    getLocationPerimeter: LocationPerimeter
  }

  type Mutation {
    greetUser: Boolean!
    updateAutoGeo(enabled: Boolean!): User!
    createOrUpdateUser(email: String!, name: String!, role: Role!): User!
    clockIn(latitude: Float!, longitude: Float!, notes: String): Shift!
    clockOut(shiftId: String!, latitude: Float!, longitude: Float!, notes: String): Shift!
    correctOpenShift(shiftId: String!, clockOutTime: String!, reason: String!): Shift!
    updateLocationPerimeter(
      centerLatitude: Float!
      centerLongitude: Float!
      radiusKm: Float! = 0.7
      address: String!
      timeZone: String!
      isActive: Boolean!
    ): LocationPerimeter!
    subscribePush(endpoint: String!, p256dh: String!, auth: String!): Boolean!
    unsubscribePush(endpoint: String!): Boolean!
    triggerGeo(latitude: Float!, longitude: Float!): Boolean!
  }
`;

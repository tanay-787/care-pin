import { gql } from '@apollo/client';

const USER_FRAGMENT = gql`
  fragment UserFields on User {
    id
    email
    name
    role
    createdAt
    auth0Id
    autoGeoAlerts
    isInPerimeter
  }
`;

// User Queries
export const GET_CURRENT_USER = gql`
  ${USER_FRAGMENT}
  query GetCurrentUser {
    getCurrentUser {
      ...UserFields
    }
  }
`;

export const GET_ALL_USERS = gql`
  ${USER_FRAGMENT}
  query GetAllUsers {
    getAllUsers {
      ...UserFields
    }
  }
`;

// User Mutations
export const CREATE_OR_UPDATE_USER = gql`
  ${USER_FRAGMENT}
  mutation CreateOrUpdateUser($email: String!, $name: String!, $role: Role!) {
    createOrUpdateUser(email: $email, name: $name, role: $role) {
      ...UserFields
    }
  }
`;

export const UPDATE_AUTO_GEO = gql`
  ${USER_FRAGMENT}
  mutation UpdateAutoGeo($enabled: Boolean!) {
    updateAutoGeo(enabled: $enabled) {
      ...UserFields
    }
  }
`;


// Shift Mutations
export const CLOCK_IN = gql`
  ${USER_FRAGMENT}
  mutation ClockIn($latitude: Float!, $longitude: Float!, $notes: String) {
    clockIn(latitude: $latitude, longitude: $longitude, notes: $notes) {
      id
      userId
      clockInTime
      clockOutTime
      clockInLatitude
      clockInLongitude
      clockOutLatitude
      clockOutLongitude
      duration
      notes
      legacyNotes
      clockInNotes
      clockOutNotes
      status
      createdAt
      updatedAt
      user {
        ...UserFields
      }
    }
  }
`;

export const CLOCK_OUT = gql`
  ${USER_FRAGMENT}
  mutation ClockOut($shiftId: String!, $latitude: Float!, $longitude: Float!, $notes: String) {
    clockOut(shiftId: $shiftId, latitude: $latitude, longitude: $longitude, notes: $notes) {
      id
      userId
      clockInTime
      clockOutTime
      clockInLatitude
      clockInLongitude
      clockOutLatitude
      clockOutLongitude
      duration
      notes
      legacyNotes
      clockInNotes
      clockOutNotes
      status
      createdAt
      updatedAt
      user {
        ...UserFields
      }
    }
  }
`;

// Shift Queries
export const GET_MY_ACTIVE_SHIFT = gql`
  ${USER_FRAGMENT}
  query GetMyActiveShift {
    getMyActiveShift {
      id
      userId
      clockInTime
      clockOutTime
      clockInLatitude
      clockInLongitude
      clockOutLatitude
      clockOutLongitude
      duration
      notes
      legacyNotes
      clockInNotes
      clockOutNotes
      status
      createdAt
      updatedAt
      user {
        ...UserFields
      }
    }
  }
`;

export const GET_MY_SHIFT_SUMMARY = gql`
  query GetMyShiftSummary {
    getMyShiftSummary {
      totalShiftCount
      completedShiftCount
      totalCompletedDurationMinutes
      lastSevenDaysDurationMinutes
    }
  }
`;

export const GET_MY_SHIFT_LOGS = gql`
  query GetMyShiftLogs($page: Int!, $pageSize: Int!) {
    serverTime
    getMyShiftLogs(page: $page, pageSize: $pageSize) {
      totalCount
      items {
        id
        clockInTime
        clockOutTime
        duration
        status
        clockInNotes
        clockOutNotes
        legacyNotes
      }
    }
  }
`;

export const GET_MANAGER_OVERVIEW = gql`
  ${USER_FRAGMENT}
  query GetManagerOverview {
    serverTime
    getActiveShifts {
      id
      userId
      clockInTime
      clockOutTime
      clockInLatitude
      clockInLongitude
      clockOutLatitude
      clockOutLongitude
      duration
      notes
      legacyNotes
      clockInNotes
      clockOutNotes
      status
      createdAt
      updatedAt
      user {
        ...UserFields
      }
    }
    getShiftSummary {
      shiftCount
      totalCompletedDurationMinutes
    }
  }
`;

export const GET_SHIFT_LOGS = gql`
  ${USER_FRAGMENT}
  query GetShiftLogs($page: Int!, $pageSize: Int!, $userId: String) {
    getShiftLogs(page: $page, pageSize: $pageSize, userId: $userId) {
      totalCount
      items {
        id
        userId
        clockInTime
        clockOutTime
        clockInLatitude
        clockInLongitude
        clockOutLatitude
        clockOutLongitude
        duration
        notes
        legacyNotes
        clockInNotes
        clockOutNotes
        status
        createdAt
        updatedAt
        user {
          ...UserFields
        }
        corrections {
          id
          reason
          previousClockOutTime
          correctedClockOutTime
          createdAt
          actor {
            ...UserFields
          }
        }
      }
    }
  }
`;

export const CORRECT_OPEN_SHIFT = gql`
  ${USER_FRAGMENT}
  mutation CorrectOpenShift(
    $shiftId: String!
    $clockOutTime: String!
    $reason: String!
  ) {
    correctOpenShift(
      shiftId: $shiftId
      clockOutTime: $clockOutTime
      reason: $reason
    ) {
      id
      userId
      clockInTime
      clockOutTime
      clockInLatitude
      clockInLongitude
      clockOutLatitude
      clockOutLongitude
      duration
      notes
      legacyNotes
      clockInNotes
      clockOutNotes
      status
      createdAt
      updatedAt
      user {
        ...UserFields
      }
      corrections {
        id
        reason
        previousClockOutTime
        correctedClockOutTime
        createdAt
        actor {
          ...UserFields
        }
      }
    }
  }
`;

// Location Perimeter Queries
export const GET_LOCATION_PERIMETER = gql`
  ${USER_FRAGMENT}
  query GetLocationPerimeter {
    getLocationPerimeter {
      id
      centerLatitude
      centerLongitude
      radiusKm
      address
      timeZone
      isActive
      updatedAt
      updatedBy {
        ...UserFields
      }
    }
  }
`;

// Location Perimeter Mutations
export const UPDATE_LOCATION_PERIMETER = gql`
  ${USER_FRAGMENT}
  mutation UpdateLocationPerimeter(
    $centerLatitude: Float!
    $centerLongitude: Float!
    $radiusKm: Float!
    $address: String!
    $timeZone: String!
    $isActive: Boolean!
  ) {
    updateLocationPerimeter(
      centerLatitude: $centerLatitude
      centerLongitude: $centerLongitude
      radiusKm: $radiusKm
      address: $address
      timeZone: $timeZone
      isActive: $isActive
    ) {
      id
      centerLatitude
      centerLongitude
      radiusKm
      address
      timeZone
      isActive
      updatedAt
      updatedBy {
        ...UserFields
      }
    }
  }
`;

// Push Subscription Mutations
export const SUBSCRIBE_PUSH = gql`
  mutation SubscribePush($endpoint: String!, $p256dh: String!, $auth: String!) {
    subscribePush(endpoint: $endpoint, p256dh: $p256dh, auth: $auth)
  }
`;

export const UNSUBSCRIBE_PUSH = gql`
  mutation UnsubscribePush($endpoint: String!) {
    unsubscribePush(endpoint: $endpoint)
  }
`;

export const TRIGGER_GEO = gql`
  mutation TriggerGeo($latitude: Float!, $longitude: Float!) {
    triggerGeo(latitude: $latitude, longitude: $longitude)
  }
`;

// Greet User Mutation (Assuming this is still needed)
export const GREET_USER = gql`
  mutation GreetUser {
    greetUser
  }
`;
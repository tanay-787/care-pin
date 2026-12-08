import prisma from "@/lib/prisma"
import webpush from "web-push";
import { GraphQLError } from "graphql"
import {
  DEFAULT_WORKPLACE_TIME_ZONE,
  getWorkplaceDayRange,
  isValidTimeZone,
} from "@/lib/workplace-time"

// helper: Haversine distance (km)
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371; // km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function assertClockActionLocation(
  latitude: number,
  longitude: number,
  perimeter: {
    centerLatitude: number;
    centerLongitude: number;
    radiusKm: number;
    address: string;
  } | null,
) {
  if (
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new GraphQLError("A valid location is required to clock in or out.", {
      extensions: { code: "BAD_USER_INPUT" },
    })
  }

  if (!perimeter) return

  const distance = haversineKm(
    latitude,
    longitude,
    perimeter.centerLatitude,
    perimeter.centerLongitude,
  )
  if (distance > perimeter.radiusKm) {
    throw new GraphQLError(
      `You must be within ${perimeter.radiusKm} km of ${perimeter.address} to clock in or out.`,
      { extensions: { code: "LOCATION_OUTSIDE_PERIMETER" } },
    )
  }
}

function getShiftPageBounds(page: number, pageSize: number) {
  if (
    !Number.isInteger(page) ||
    page < 1 ||
    page > 1_000_000 ||
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 100
  ) {
    throw new GraphQLError("Page must be positive and page size must be between 1 and 100.", {
      extensions: { code: "BAD_USER_INPUT" },
    })
  }

  return { skip: (page - 1) * pageSize, take: pageSize }
}

export const resolvers = {
  Shift: {
    clockInTime: (shift: { clockInTime: Date | string }) =>
      new Date(shift.clockInTime).toISOString(),
    clockOutTime: (shift: { clockOutTime: Date | string | null }) =>
      shift.clockOutTime ? new Date(shift.clockOutTime).toISOString() : null,
    createdAt: (shift: { createdAt: Date | string }) =>
      new Date(shift.createdAt).toISOString(),
    updatedAt: (shift: { updatedAt: Date | string }) =>
      new Date(shift.updatedAt).toISOString(),
    duration: (shift: {
      clockInTime: Date | string;
      clockOutTime: Date | string | null;
    }) =>
      shift.clockOutTime === null
        ? null
        : Math.floor(
            (new Date(shift.clockOutTime).getTime() -
              new Date(shift.clockInTime).getTime()) /
              (1000 * 60),
          ),
    notes: (shift: {
      legacyNotes: string | null;
      clockInNotes: string | null;
      clockOutNotes: string | null;
    }) => shift.clockOutNotes ?? shift.clockInNotes ?? shift.legacyNotes,
    legacyNotes: (shift: { legacyNotes: string | null }) => shift.legacyNotes,
    status: (shift: { clockOutTime: Date | string | null }) =>
      shift.clockOutTime === null ? "CLOCKED_IN" : "CLOCKED_OUT",
    corrections: (shift: { corrections: unknown[] }) => shift.corrections,
  },

  ShiftCorrection: {
    previousClockOutTime: (correction: { previousClockOutTime: Date | string | null }) =>
      correction.previousClockOutTime
        ? new Date(correction.previousClockOutTime).toISOString()
        : null,
    correctedClockOutTime: (correction: { correctedClockOutTime: Date | string }) =>
      new Date(correction.correctedClockOutTime).toISOString(),
    createdAt: (correction: { createdAt: Date | string }) =>
      new Date(correction.createdAt).toISOString(),
  },

  Query: {
    serverTime: () => new Date().toISOString(),

    getCurrentUser: async (_: unknown, __: unknown, context: any) => {
      return context.currentUser
    },


    getAllUsers: async (_: unknown, __: unknown, context: any) => {
      const currentUser = context.currentUser
      if (!currentUser || currentUser.role !== "MANAGER") {
        throw new Error("Manager access required")
      }

      return await prisma.user.findMany({
        orderBy: { createdAt: "desc" },
      })
    },



    getMyActiveShift: async (_: unknown, __: unknown, context: any) => {
      const currentUser = context.currentUser
      if (!currentUser) throw new Error("Authentication required")

      return await prisma.shift.findFirst({
        where: { userId: currentUser.id, clockOutTime: null },
        include: { user: true },
        orderBy: { clockInTime: "desc" },
      })
    },

    getMyShiftSummary: async (_: unknown, __: unknown, context: any) => {
      const currentUser = context.currentUser
      if (!currentUser) throw new Error("Authentication required")

      const lastSevenDaysStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      const [summary] = await prisma.$queryRaw<
        {
          totalShiftCount: number
          completedShiftCount: number
          totalCompletedDurationMinutes: number
          lastSevenDaysDurationMinutes: number
        }[]
      >`
        SELECT
          COUNT(*)::int AS "totalShiftCount",
          COUNT(*) FILTER (WHERE "clockOutTime" IS NOT NULL)::int AS "completedShiftCount",
          COALESCE(
            SUM(FLOOR(EXTRACT(EPOCH FROM ("clockOutTime" - "clockInTime")) / 60))
              FILTER (WHERE "clockOutTime" IS NOT NULL),
            0
          )::int AS "totalCompletedDurationMinutes",
          COALESCE(
            SUM(FLOOR(EXTRACT(EPOCH FROM ("clockOutTime" - "clockInTime")) / 60))
              FILTER (
                WHERE "clockOutTime" IS NOT NULL
                AND "clockInTime" >= ${lastSevenDaysStart}
              ),
            0
          )::int AS "lastSevenDaysDurationMinutes"
        FROM "public"."shifts"
        WHERE "userId" = ${currentUser.id}
      `

      return summary
    },

    getMyShiftLogs: async (
      _: unknown,
      { page, pageSize }: { page: number; pageSize: number },
      context: any,
    ) => {
      const currentUser = context.currentUser
      if (!currentUser) throw new Error("Authentication required")

      const { skip, take } = getShiftPageBounds(page, pageSize)
      const where = { userId: currentUser.id }
      const [items, totalCount] = await prisma.$transaction([
        prisma.shift.findMany({
          where,
          skip,
          take,
          orderBy: [{ clockInTime: "desc" }, { id: "desc" }],
        }),
        prisma.shift.count({ where }),
      ])

      return { items, totalCount }
    },

    getActiveShifts: async (_: unknown, __: unknown, context: any) => {
      const currentUser = context.currentUser
      if (!currentUser || currentUser.role !== "MANAGER") {
        throw new Error("Manager access required")
      }

      return await prisma.shift.findMany({
        where: { clockOutTime: null },
        include: { user: true },
        orderBy: { clockInTime: "desc" },
      })
    },

    getShiftSummary: async (_: unknown, __: unknown, context: any) => {
      const currentUser = context.currentUser
      if (!currentUser || currentUser.role !== "MANAGER") {
        throw new Error("Manager access required")
      }

      const workplace = await prisma.locationPerimeter.findFirst({
        orderBy: { updatedAt: "desc" },
        select: { timeZone: true },
      })
      const { start, end } = getWorkplaceDayRange(
        workplace?.timeZone ?? DEFAULT_WORKPLACE_TIME_ZONE,
      )

      const [summary] = await prisma.$queryRaw<
        { shiftCount: number; totalCompletedDurationMinutes: number }[]
      >`
        SELECT
          COUNT(*)::int AS "shiftCount",
          COALESCE(
            SUM(FLOOR(EXTRACT(EPOCH FROM ("clockOutTime" - "clockInTime")) / 60))
              FILTER (WHERE "clockOutTime" IS NOT NULL),
            0
          )::int AS "totalCompletedDurationMinutes"
        FROM "public"."shifts"
        WHERE "clockInTime" >= ${start}
          AND "clockInTime" < ${end}
      `

      return summary
    },

    getShiftLogs: async (
      _: unknown,
      {
        page,
        pageSize,
        userId,
      }: { page: number; pageSize: number; userId?: string | null },
      context: any,
    ) => {
      const currentUser = context.currentUser
      if (!currentUser || currentUser.role !== "MANAGER") {
        throw new Error("Manager access required")
      }
      const { skip, take } = getShiftPageBounds(page, pageSize)

      const where = userId ? { userId } : {}
      const [items, totalCount] = await prisma.$transaction([
        prisma.shift.findMany({
          where,
          skip,
          take,
          include: {
            user: true,
            corrections: {
              include: { actor: true },
              orderBy: { createdAt: "desc" },
            },
          },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        }),
        prisma.shift.count({ where }),
      ])

      return { items, totalCount }
    },

    getLocationPerimeter: async () => {
      return await prisma.locationPerimeter.findFirst({
        where: { isActive: true },
        include: { updatedBy: true },
      })
    },
  },

  Mutation: {
    greetUser: async (_: any, __: any, context: any) => {
      const user = context.currentUser;
      if (!user) throw new Error("Authentication required");

      const subs = await prisma.pushSubscription.findMany({
        where: { userId: user.id },
      });
      if (!subs.length) return false;

      const payload = JSON.stringify({
        title: "Welcome!",
        body: `Hi ${user.name || "there"}, welcome back!`
      });

      await Promise.all(subs.map(async (s) => {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } } as any,
            payload
          );
        } catch (err: any) {
          if (err.statusCode === 410 || err.statusCode === 404) {
            await prisma.pushSubscription.deleteMany({ where: { endpoint: s.endpoint } });
          }
        }
      }));

      return true;
    },

    createOrUpdateUser: async (
      _: unknown,
      { name, role }: { name: string | null | undefined; role: "MANAGER" | "CARE_WORKER" | undefined },
      context: any,
    ) => {
      const user = context.currentUser
      if (!user) throw new Error("Authentication required")

      // Prepare data for update
      const updateData: { name?: string | null; role?: "MANAGER" | "CARE_WORKER" } = {};

      updateData.name = name;

      if (role !== undefined && user.role === null) { // Check if role input is provided AND user has no role in DB
        updateData.role = role; // Set the role
      } else if (role !== undefined && user.role !== null && user.role !== role) {
        throw new Error("Role cannot be changed after it has been set.");
      }


      // If no update data is provided (e.g., called the mutation with no name or role input),
      // return the existing user without performing an update.
      if (Object.keys(updateData).length === 0) {
        return user;
      }

      // Update the user's profile
      return await prisma.user.update({
        where: { email: user.email },
        data: updateData,
        include: { shifts: true, locationPerimetersUpdated: true }
      });
    },


    clockIn: async (
      _: unknown,
      { latitude, longitude, notes }: { latitude: number; longitude: number; notes?: string },
      context: any,
    ) => {
      const user = context.currentUser
      if (!user) throw new Error("Authentication required")

      const activeShift = await prisma.shift.findFirst({
        where: { userId: user.id, clockOutTime: null },
        select: { id: true },
      })
      if (activeShift) {
        throw new GraphQLError(
          "You already have an active shift. Contact your manager to correct it.",
          {
          extensions: { code: "CONFLICT" },
          },
        )
      }

      const perimeter = await prisma.locationPerimeter.findFirst({
        where: { isActive: true },
        select: {
          centerLatitude: true,
          centerLongitude: true,
          radiusKm: true,
          address: true,
        },
      })
      assertClockActionLocation(latitude, longitude, perimeter)

      try {
        return await prisma.shift.create({
          data: {
            userId: user.id,
            clockInTime: new Date(),
            clockInLatitude: latitude,
            clockInLongitude: longitude,
            clockInNotes: notes,
          },
          include: { user: true },
        })
      } catch (error) {
        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === "P2002"
        ) {
          throw new GraphQLError(
            "You already have an active shift. Contact your manager to correct it.",
            {
              extensions: { code: "CONFLICT" },
            },
          )
        }
        throw error
      }
    },

    clockOut: async (
      _: unknown,
      { shiftId, latitude, longitude, notes }: { shiftId: string; latitude: number; longitude: number; notes?: string },
      context: any,
    ) => {
      const user = context.currentUser
      if (!user) throw new Error("Authentication required")

      return await prisma.$transaction(async (transaction) => {
        const shift = await transaction.shift.findUnique({
          where: { id: shiftId },
        })

        if (!shift) throw new Error("Shift not found")

        if (user.role !== "MANAGER" && shift.userId !== user.id) {
          throw new Error("Access denied")
        }

        if (shift.clockOutTime !== null) {
          throw new GraphQLError("This shift has already been closed.", {
            extensions: { code: "CONFLICT" },
          })
        }

        const perimeter = await transaction.locationPerimeter.findFirst({
          where: { isActive: true },
          select: {
            centerLatitude: true,
            centerLongitude: true,
            radiusKm: true,
            address: true,
          },
        })
        assertClockActionLocation(latitude, longitude, perimeter)

        const clockOutTime = new Date()
        const result = await transaction.shift.updateMany({
          where: { id: shiftId, clockOutTime: null },
          data: {
            clockOutTime,
            clockOutLatitude: latitude,
            clockOutLongitude: longitude,
            clockOutNotes: notes,
          },
        })

        if (result.count !== 1) {
          throw new GraphQLError("This shift has already been closed.", {
            extensions: { code: "CONFLICT" },
          })
        }

        return transaction.shift.findUniqueOrThrow({
          where: { id: shiftId },
          include: { user: true },
        })
      })
    },

    correctOpenShift: async (
      _: unknown,
      {
        shiftId,
        clockOutTime,
        reason,
      }: { shiftId: string; clockOutTime: string; reason: string },
      context: any,
    ) => {
      const user = context.currentUser
      if (!user || user.role !== "MANAGER") {
        throw new GraphQLError("Manager access required", {
          extensions: { code: "FORBIDDEN" },
        })
      }

      const normalizedReason = reason.trim()
      if (!normalizedReason || normalizedReason.length > 500) {
        throw new GraphQLError("A reason of 1 to 500 characters is required.", {
          extensions: { code: "BAD_USER_INPUT" },
        })
      }

      const correctedClockOutTime = new Date(clockOutTime)
      const now = new Date()
      if (
        Number.isNaN(correctedClockOutTime.getTime()) ||
        correctedClockOutTime > now
      ) {
        throw new GraphQLError("Clock-out time must be a valid time in the past.", {
          extensions: { code: "BAD_USER_INPUT" },
        })
      }

      return prisma.$transaction(async (transaction) => {
        const shift = await transaction.shift.findUnique({
          where: { id: shiftId },
        })
        if (!shift) throw new Error("Shift not found")
        if (shift.clockOutTime !== null) {
          throw new GraphQLError("Only an open shift can be corrected.", {
            extensions: { code: "CONFLICT" },
          })
        }
        if (correctedClockOutTime <= shift.clockInTime) {
          throw new GraphQLError("Clock-out time must be after clock-in.", {
            extensions: { code: "BAD_USER_INPUT" },
          })
        }

        const result = await transaction.shift.updateMany({
          where: { id: shiftId, clockOutTime: null },
          data: {
            clockOutTime: correctedClockOutTime,
          },
        })
        if (result.count !== 1) {
          throw new GraphQLError("Only an open shift can be corrected.", {
            extensions: { code: "CONFLICT" },
          })
        }

        await transaction.shiftCorrection.create({
          data: {
            shiftId,
            actorUserId: user.id,
            previousClockOutTime: shift.clockOutTime,
            correctedClockOutTime,
            reason: normalizedReason,
          },
        })

        return transaction.shift.findUniqueOrThrow({
          where: { id: shiftId },
          include: {
            user: true,
            corrections: {
              include: { actor: true },
              orderBy: { createdAt: "desc" },
            },
          },
        })
      })
    },

    updateLocationPerimeter: async (
      _: unknown,
      {
        centerLatitude,
        centerLongitude,
        radiusKm = 0.7,
        address,
        timeZone,
        isActive,
      }: {
        centerLatitude: number
        centerLongitude: number
        radiusKm: number
        address: string
        timeZone: string
        isActive: boolean
      },
      context: any,
    ) => {
      const user = context.currentUser
      if (!user || user.role !== "MANAGER") {
        throw new Error("Manager access required")
      }
      const normalizedTimeZone = timeZone.trim()
      if (!isValidTimeZone(normalizedTimeZone)) {
        throw new GraphQLError(
          "Enter a valid IANA timezone, such as Asia/Kolkata.",
          { extensions: { code: "BAD_USER_INPUT" } },
        )
      }

      return await prisma.$transaction(async (transaction) => {
        await transaction.locationPerimeter.updateMany({
          where: { isActive: true },
          data: { isActive: false },
        })

        return transaction.locationPerimeter.create({
          data: {
            centerLatitude,
            centerLongitude,
            radiusKm,
            address,
            timeZone: normalizedTimeZone,
            isActive,
            updatedById: user.id,
          },
          include: { updatedBy: true },
        })
      })
    },
    subscribePush: async (_: any, { endpoint, p256dh, auth }: any, context: any) => {
      const user = context.currentUser;
      if (!user) throw new Error("Authentication required");

      await prisma.pushSubscription.upsert({
        where: { endpoint },
        update: { p256dh, auth, userId: user.id },
        create: { endpoint, p256dh, auth, userId: user.id },
      });
      return true;
    },
    unsubscribePush: async (_: any, { endpoint }: any, context: any) => {
      const user = context.currentUser;
      if (!user) throw new Error("Authentication required");
      await prisma.pushSubscription.deleteMany({
        where: { endpoint, userId: user.id },
      });
      return true;
    },
    updateAutoGeo: async (_: any, { enabled }: { enabled: boolean }, context: any) => {
      const user = context.currentUser
      if (!user) throw new Error("Authentication required")

      const updated = await prisma.user.update({
        where: { id: user.id },
        data: { autoGeoAlerts: enabled },
      })

      return updated
    },
    triggerGeo: async (_: any, { latitude, longitude }: { latitude: number; longitude: number }, context: any) => {
      const user = context.currentUser;
      if (!user) throw new Error("Authentication required");

      // find active perimeter
      const perimeter = await prisma.locationPerimeter.findFirst({
        where: { isActive: true }
      });
      if (!perimeter) return false;

      const distance = haversineKm(latitude, longitude, perimeter.centerLatitude, perimeter.centerLongitude);
      const inside = distance <= perimeter.radiusKm;

      // check previous state from User.isInPerimeter
      const prev = !!user.isInPerimeter;
      if (prev === inside) {
        // no state change, do nothing
        await prisma.user.update({ where: { id: user.id }, data: { isInPerimeter: inside } });
        return false;
      }

      // update user's isInPerimeter
      await prisma.user.update({ where: { id: user.id }, data: { isInPerimeter: inside } });

      // Check for active shift
      const activeShift = await prisma.shift.findFirst({
        where: {
          userId: user.id,
          clockOutTime: null,
        }
      });

      // If user is leaving (inside = false) but has NO active shift, do not send "Clock Out" reminder.
      if (!inside && !activeShift) {
        return false;
      }

      // build notification
      const payload = JSON.stringify({
        title: inside ? "Clock In Reminder" : "Clock Out Reminder",
        body: inside
          ? `You entered ${perimeter.address}. Tap to clock in.`
          : `You left ${perimeter.address}. Tap to clock out.`,
        data: { type: "geo", inside }
      });

      // fetch this user's subscriptions and send
      const subs = await prisma.pushSubscription.findMany({ where: { userId: user.id } });
      await Promise.all(subs.map(async s => {
        const pushSub = {
          endpoint: s.endpoint,
          keys: {
            p256dh: s.p256dh,
            auth: s.auth
          }
        };
        try {
          await webpush.sendNotification(pushSub as any, payload);
        } catch (err: any) {
          if (err?.statusCode === 410 || err?.statusCode === 404) {
            await prisma.pushSubscription.deleteMany({ where: { endpoint: s.endpoint } });
          } else {
            console.error("webpush error:", err);
          }
        }
      }));

      return true;
    },
  },
}

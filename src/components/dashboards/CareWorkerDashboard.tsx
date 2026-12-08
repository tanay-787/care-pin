"use client";

import { useState, useEffect, useCallback } from "react"
import { useQuery, useMutation } from "@apollo/client"
import { Grid, message } from "antd"
import { Button, Popup, TabBar, TextArea } from "antd-mobile"
const { useBreakpoint } = Grid;
import { AppOutline, UnorderedListOutline } from "antd-mobile-icons"
import {
  GET_LOCATION_PERIMETER,
  GET_USER_SHIFTS,
  CLOCK_IN,
  CLOCK_OUT,
} from "@/lib/graphql-queries"
import { getUserLocation } from "@/lib/get-location"
import { getAddressFromCoords } from "@/lib/get-address"
import type { Shift, User } from "@/lib/types"
import ClockScreen from "@/components/careworker/ClockScreen";
import HistoryScreen from "@/components/careworker/HistoryScreen";
import WorkerNavBar from "@/components/careworker/WorkerNavBar"
import { useDashboardSection } from "@/hooks/useDashboardSection"
import { isShiftActive } from "@/lib/shift-state"

const workerSections = ["home", "history"] as const

const CareWorkerDashboard = ({ user }: { user: User }) => {
  const [location, setLocation] = useState<any>(null)
  const [locationLoading, setLocationLoading] = useState(false)
  const [clockLoading, setClockLoading] = useState(false)
  const [noteModalVisible, setNoteModalVisible] = useState(false)
  const [clockAction, setClockAction] = useState<"in" | "out">("in")
  const [note, setNote] = useState("")
  const [messageApi, contextHolder] = message.useMessage();
  const [activeTab, setActiveTab] = useDashboardSection(workerSections, "home")


  const {
    data: shiftsData,
    loading: shiftsLoading,
    error: shiftsError,
    refetch: refetchShifts,
  } = useQuery<{ getUserShifts: Shift[] }>(GET_USER_SHIFTS, {
    variables: { userId: user.id },
  })

  const { data: perimeterData } = useQuery(GET_LOCATION_PERIMETER, {
    pollInterval: 30000, // Poll every 30 seconds for perimeter updates
  })

  const [clockInMutation] = useMutation(CLOCK_IN, {
    update(cache, { data }) {
      const newShift = data?.clockIn
      if (!newShift) return

      cache.updateQuery<{ getUserShifts: Shift[] }>({
        query: GET_USER_SHIFTS,
        variables: { userId: user.id },
      }, (existing) =>
        existing
          ? { ...existing, getUserShifts: [newShift, ...existing.getUserShifts] }
          : existing,
      )
    },
  })

  const [clockOutMutation] = useMutation(CLOCK_OUT, {
    update(cache, { data }) {
      const updatedShift = data?.clockOut
      if (!updatedShift) return

      cache.updateQuery<{ getUserShifts: Shift[] }>({
        query: GET_USER_SHIFTS,
        variables: { userId: user.id },
      }, (existing) =>
        existing
          ? {
              ...existing,
              getUserShifts: existing.getUserShifts.map((shift) =>
                shift.id === updatedShift.id ? updatedShift : shift,
              ),
            }
          : existing,
      )
    },
  })

  const getCurrentLocation = useCallback(async () => {
    setLocationLoading(true);

    try {
      const { lat, lon } = await getUserLocation();
      const address = await getAddressFromCoords(lat, lon);

      setLocation({
        latitude: lat,
        longitude: lon,
        address: address,
      });
      setLocationLoading(false);
    } catch (error: any) {
      setLocation(null); // Set location to null on error
      setLocationLoading(false);
      messageApi.error(error.message || "Failed to get your current location.");
    }
  }, [messageApi]);


  useEffect(() => {
    getCurrentLocation()
  }, [getCurrentLocation])

  const currentShift =
    shiftsData?.getUserShifts.find(isShiftActive) ?? null
  const shiftStateReady =
    !shiftsLoading && !shiftsError && Array.isArray(shiftsData?.getUserShifts)

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371 // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLon = ((lon2 - lon1) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  const isWithinPerimeter = () => {
    if (!location) return false

    const perimeter = perimeterData?.getLocationPerimeter
    if (!perimeter || !perimeter.isActive) return true

    const distance = calculateDistance(location.latitude, location.longitude, perimeter.centerLatitude, perimeter.centerLongitude)
    return distance <= perimeter.radiusKm
  }

  const handleClockAction = (action: "in" | "out") => {
    if (!location) {
      messageApi.error("Location not available. Please wait for GPS to load.")
      return
    }

    const perimeter = perimeterData?.getLocationPerimeter
    if (perimeter?.isActive && !isWithinPerimeter()) {
      messageApi.error(
        `You are outside the allowed perimeter (${perimeter.radiusKm}km radius). Please move closer to the workplace.`,
      )
      return
    }

    setClockAction(action)
    setNote("")
    setNoteModalVisible(true)
  }

  const confirmClockAction = async () => {
    setClockLoading(true)

    try {
      if (clockAction === "in") {
        await clockInMutation({
          variables: {
            latitude: location.latitude,
            longitude: location.longitude,
            notes: note || undefined,
          },
        })
      } else {
        if (!currentShift) {
          throw new Error("No active shift is available to clock out.")
        }
        await clockOutMutation({
          variables: {
            shiftId: currentShift.id,
            latitude: location.latitude,
            longitude: location.longitude,
            notes: note || undefined,
          },
        })
      }

      messageApi.success(
        clockAction === "in"
          ? "Successfully clocked in!"
          : "Successfully clocked out!",
      )
      setNoteModalVisible(false)
    } catch (error) {
      messageApi.error(
        error instanceof Error ? error.message : "Unable to update your shift.",
      )
    } finally {
      setClockLoading(false)
    }
  }

  const formatDuration = (startTime: string | number) => {
    const now = Date.now()
    const start =
      typeof startTime === "string"
        ? new Date(startTime).getTime()
        : startTime
    const diff = now - start
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    return `${hours}h ${minutes}m`
  }


  const getWorkerHistory = () => {
    if (!shiftsData?.getUserShifts) return []

    return shiftsData.getUserShifts
      .map((shift) => {
        const clockIn = new Date(shift.clockInTime).getTime()
        const clockOut = shift.clockOutTime
          ? new Date(shift.clockOutTime).getTime()
          : null

        const durationHours = clockOut
          ? (clockOut - clockIn) / (1000 * 60 * 60) // convert ms diff → hours
          : null

        return {
          ...shift,
          key: shift.id,
          durationLabel: durationHours !== null
            ? `${durationHours.toFixed(2)}h`
            : formatDuration(clockIn),
          totalHours: durationHours !== null ? durationHours : 0,
        }
      })
      .sort(
        (a, b) =>
          new Date(b.clockInTime).getTime() -
          new Date(a.clockInTime).getTime(),
      )
  }


  const getWorkerStats = () => {
    const history = getWorkerHistory()
    const completedShifts = history.filter((shift) => !isShiftActive(shift))

    const totalHours = completedShifts.reduce((acc: number, shift: any) => acc + (shift.totalHours || 0), 0)
    const avgHoursPerShift = completedShifts.length > 0 ? totalHours / completedShifts.length : 0

    // This week's hours
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    const thisWeekShifts = completedShifts.filter(
      (shift) => new Date(shift.clockInTime) >= weekAgo,
    )
    const thisWeekHours = thisWeekShifts.reduce((acc: number, shift: any) => acc + (shift.totalHours || 0), 0)

    return {
      totalShifts: history.length,
      completedShifts: completedShifts.length,
      totalHours: totalHours.toFixed(1),
      avgHoursPerShift: avgHoursPerShift.toFixed(1),
      thisWeekHours: thisWeekHours.toFixed(1),
    }
  }

  const workerHistory = getWorkerHistory()
  const workerStats = getWorkerStats()
  const perimeter = perimeterData?.getLocationPerimeter

  const screens = useBreakpoint();
  const isMobile = !screens.md;

  return (
    <>
      {contextHolder}

      <div style={{ height: "100dvh", display: "flex", flexDirection: "column" }}>
        <WorkerNavBar />

        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflow: "auto",
            padding: activeTab === "home" ? 0 : isMobile ? "8px 4px" : 16,
          }}
        >
          {activeTab === "home" ? (
            <ClockScreen
              currentShift={currentShift}
              shiftStateReady={shiftStateReady}
              shiftStateError={Boolean(shiftsError)}
              onRetryShiftState={() => {
                void refetchShifts()
              }}
              clockLoading={clockLoading}
              perimeter={perimeter}
              isWithinPerimeter={isWithinPerimeter}
              handleClockAction={handleClockAction}
            />
          ) : (
            <HistoryScreen
              workerStats={workerStats}
              workerHistory={workerHistory}
              shiftsLoading={shiftsLoading}
            />
          )}
        </div>

        <nav
          aria-label="Care worker navigation"
          style={{
            flexShrink: 0,
            borderTop: "1px solid var(--adm-color-border)",
            background: "var(--adm-color-background)",
          }}
        >
          <TabBar
            activeKey={activeTab}
            onChange={(key) =>
              setActiveTab(key as (typeof workerSections)[number])
            }
            safeArea
          >
            <TabBar.Item key="home" icon={<AppOutline />} title="Home" />
            <TabBar.Item
              key="history"
              icon={<UnorderedListOutline />}
              title="Shift History"
            />
          </TabBar>
        </nav>
      </div>

      <Popup
        visible={noteModalVisible}
        position="bottom"
        closeOnMaskClick={!clockLoading}
        onMaskClick={() => setNoteModalVisible(false)}
        bodyStyle={{
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          padding: "20px 16px calc(16px + env(safe-area-inset-bottom))",
        }}
      >
        <div style={{ display: "grid", gap: 16 }}>
          <div>
            <strong>
              {clockAction === "in" ? "Clock in" : "Clock out"}
            </strong>
            <div style={{ color: "var(--adm-color-weak)", marginTop: 4 }}>
              Add an optional note for this shift action.
            </div>
          </div>
          <TextArea
            rows={3}
            value={note}
            onChange={setNote}
            placeholder={`Optional note for ${clockAction === "in" ? "starting" : "ending"} your shift...`}
            maxLength={200}
            showCount
          />
          <div style={{ display: "flex", gap: 12 }}>
            <Button
              block
              fill="outline"
              disabled={clockLoading}
              onClick={() => setNoteModalVisible(false)}
            >
              Cancel
            </Button>
            <Button
              block
              color="primary"
              loading={clockLoading}
              onClick={confirmClockAction}
            >
              {clockAction === "in" ? "Clock In" : "Clock Out"}
            </Button>
          </div>
        </div>
      </Popup>
    </>
  )
}

export default CareWorkerDashboard;
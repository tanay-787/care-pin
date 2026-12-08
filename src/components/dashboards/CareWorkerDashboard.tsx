"use client";

import { useState, useEffect } from "react"
import { useQuery, useMutation } from "@apollo/client"
import { Grid, message } from "antd"
import { Button, Popup, TabBar, TextArea } from "antd-mobile"
const { useBreakpoint } = Grid;
import { AppOutline, UnorderedListOutline } from "antd-mobile-icons"
import {
  GET_LOCATION_PERIMETER,
  GET_MY_ACTIVE_SHIFT,
  CLOCK_IN,
  CLOCK_OUT,
} from "@/lib/graphql-queries"
import { getUserLocation } from "@/lib/get-location"
import { AutoGeoAlertsProvider } from "@/hooks/useAutoGeoAlerts"
import type { Shift } from "@/lib/types"
import ClockScreen from "@/components/careworker/ClockScreen";
import HistoryScreen from "@/components/careworker/HistoryScreen";
import WorkerNavBar from "@/components/careworker/WorkerNavBar"
import { useDashboardSection } from "@/hooks/useDashboardSection"

const workerSections = ["home", "history"] as const

interface WorkerLocation {
  latitude: number
  longitude: number
}

const CareWorkerDashboard = () => {
  const [initialLocation, setInitialLocation] = useState<WorkerLocation | null>(null)
  const [locationLoading, setLocationLoading] = useState(true)
  const [clockLoading, setClockLoading] = useState(false)
  const [clockActionLocation, setClockActionLocation] =
    useState<WorkerLocation | null>(null)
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
  } = useQuery<{ getMyActiveShift: Shift | null }>(GET_MY_ACTIVE_SHIFT)

  const { data: perimeterData } = useQuery(GET_LOCATION_PERIMETER, {
    pollInterval: 30000, // Poll every 30 seconds for perimeter updates
  })

  const [clockInMutation] = useMutation(CLOCK_IN, {
    update(cache, { data }) {
      const newShift = data?.clockIn
      if (!newShift) return

      cache.writeQuery<{ getMyActiveShift: Shift | null }>({
        query: GET_MY_ACTIVE_SHIFT,
        data: { getMyActiveShift: newShift },
      })
    },
  })

  const [clockOutMutation] = useMutation(CLOCK_OUT, {
    update(cache, { data }) {
      const updatedShift = data?.clockOut
      if (!updatedShift) return

      cache.writeQuery<{ getMyActiveShift: Shift | null }>({
        query: GET_MY_ACTIVE_SHIFT,
        data: { getMyActiveShift: null },
      })
    },
  })

  useEffect(() => {
    if (activeTab !== "home" || initialLocation) return

    let cancelled = false
    const loadLocation = async () => {
      try {
        const { lat, lon } = await getUserLocation()
        if (cancelled) return

        setInitialLocation({ latitude: lat, longitude: lon })
      } catch (error) {
        if (cancelled) return

        messageApi.error(
          error instanceof Error
            ? error.message
            : "Failed to get your current location.",
        )
      } finally {
        if (!cancelled) setLocationLoading(false)
      }
    }

    void loadLocation()
    return () => {
      cancelled = true
    }
  }, [activeTab, initialLocation, messageApi])

  useEffect(() => {
    const refreshShiftWhenVisible = () => {
      if (document.visibilityState === "visible") {
        void refetchShifts()
      }
    }

    document.addEventListener("visibilitychange", refreshShiftWhenVisible)
    return () =>
      document.removeEventListener("visibilitychange", refreshShiftWhenVisible)
  }, [refetchShifts])

  const currentShift = shiftsData?.getMyActiveShift ?? null
  const shiftStateReady =
    !shiftsLoading &&
    !shiftsError &&
    shiftsData !== undefined &&
    Object.prototype.hasOwnProperty.call(shiftsData, "getMyActiveShift")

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

  const isWithinPerimeter = (location: WorkerLocation) => {
    const perimeter = perimeterData?.getLocationPerimeter
    if (!perimeter || !perimeter.isActive) return true

    const distance = calculateDistance(location.latitude, location.longitude, perimeter.centerLatitude, perimeter.centerLongitude)
    return distance <= perimeter.radiusKm
  }

  const handleClockAction = (
    action: "in" | "out",
    location: WorkerLocation,
  ) => {
    const perimeter = perimeterData?.getLocationPerimeter
    if (perimeter?.isActive && !isWithinPerimeter(location)) {
      messageApi.error(
        `You are outside the allowed perimeter (${perimeter.radiusKm}km radius). Please move closer to the workplace.`,
      )
      return
    }

    setClockActionLocation(location)
    setClockAction(action)
    setNote("")
    setNoteModalVisible(true)
  }

  const confirmClockAction = async () => {
    if (!clockActionLocation) {
      messageApi.error("Location is not available. Please wait for GPS to load.")
      return
    }

    const currentLocation = clockActionLocation
    setClockLoading(true)

    try {
      if (clockAction === "in") {
        await clockInMutation({
          variables: {
            latitude: currentLocation.latitude,
            longitude: currentLocation.longitude,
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
            latitude: currentLocation.latitude,
            longitude: currentLocation.longitude,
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

  const perimeter = perimeterData?.getLocationPerimeter

  const screens = useBreakpoint();
  const isMobile = !screens.md;

  return (
    <AutoGeoAlertsProvider>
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
              initialLocation={initialLocation}
              locationLoading={locationLoading}
              perimeter={perimeter}
              isWithinPerimeter={isWithinPerimeter}
              handleClockAction={handleClockAction}
            />
          ) : (
            <HistoryScreen />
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
    </AutoGeoAlertsProvider>
  )
}

export default CareWorkerDashboard;
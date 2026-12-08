"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useMutation, useQuery } from "@apollo/client";
import { GET_CURRENT_USER, TRIGGER_GEO } from "@/lib/graphql-queries";

export interface AutoGeoLocation {
  latitude: number;
  longitude: number;
}

interface AutoGeoLocationStore {
  getSnapshot: () => AutoGeoLocation | null;
  subscribe: (listener: () => void) => () => void;
  setLocation: (location: AutoGeoLocation | null) => void;
}

function createAutoGeoLocationStore(): AutoGeoLocationStore {
  let location: AutoGeoLocation | null = null;
  const listeners = new Set<() => void>();

  return {
    getSnapshot: () => location,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setLocation: (nextLocation) => {
      if (
        location?.latitude === nextLocation?.latitude &&
        location?.longitude === nextLocation?.longitude
      ) {
        return;
      }

      location = nextLocation;
      listeners.forEach((listener) => listener());
    },
  };
}

const AutoGeoLocationContext = createContext<AutoGeoLocationStore | null>(null);

function getServerLocationSnapshot(): AutoGeoLocation | null {
  return null;
}

export function useAutoGeoLocation() {
  const locationStore = useContext(AutoGeoLocationContext);
  if (!locationStore) {
    throw new Error("useAutoGeoLocation must be used within AutoGeoAlertsProvider");
  }

  return useSyncExternalStore(
    locationStore.subscribe,
    locationStore.getSnapshot,
    getServerLocationSnapshot,
  );
}

export function AutoGeoAlertsProvider({ children }: { children: ReactNode }) {
  const { data } = useQuery(GET_CURRENT_USER);
  const autoEnabled = data?.getCurrentUser?.autoGeoAlerts ?? false;
  const [locationStore] = useState(createAutoGeoLocationStore);

  return (
    <AutoGeoLocationContext.Provider value={locationStore}>
      <AutoGeoAlertsWatcher
        key={autoEnabled ? "enabled" : "disabled"}
        autoEnabled={autoEnabled}
        locationStore={locationStore}
      />
      {children}
    </AutoGeoLocationContext.Provider>
  );
}

function AutoGeoAlertsWatcher({
  autoEnabled,
  locationStore,
}: {
  autoEnabled: boolean;
  locationStore: AutoGeoLocationStore;
}) {
  const lastTriggerTimeRef = useRef(0);
  const [triggerGeo] = useMutation(TRIGGER_GEO);

  useEffect(() => {
    locationStore.setLocation(null);
    if (!autoEnabled) return;

    if (!navigator.geolocation) {
      console.error("Geolocation is not supported by this browser.");
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        locationStore.setLocation(location);

        const currentTime = Date.now();
        const fiveMinutes = 5 * 60 * 1000;

        if (currentTime - lastTriggerTimeRef.current <= fiveMinutes) return;

        lastTriggerTimeRef.current = currentTime;
        void triggerGeo({
          variables: location,
        }).catch(console.error);
      },
      (error) => {
        locationStore.setLocation(null);
        console.error("Unable to watch location for automatic alerts:", error);
      },
      { enableHighAccuracy: true, maximumAge: 5000 },
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
      locationStore.setLocation(null);
    };
  }, [autoEnabled, locationStore, triggerGeo]);

  return null;
}

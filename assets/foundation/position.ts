import type { SupabaseClient } from "@supabase/supabase-js";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { supabase } from "./supabase";

/** Not oftener than this: the place is for "roughly where now", not for a trail. */
const SEND_EVERY = 60_000;
/** The functions of live_position.sql are not in the app's generated types until they are generated again. */
const db = () => supabase as unknown as SupabaseClient;

export type ShareStatus = "off" | "waiting" | "sharing" | "denied" | "unavailable";

/**
 * Sends the place while `enabled` is true, which is when the person has said yes to someone AND the work is going on.
 * A web page cannot follow anyone in the background: it ends when the app is closed or the phone is locked. Show the
 * status where the person sees it, always.
 */
export function useSharePosition(enabled: boolean): ShareStatus {
  const [status, setStatus] = useState<Exclude<ShareStatus, "off">>("waiting");
  useEffect(() => {
    if (!enabled) return undefined;
    if (!("geolocation" in navigator)) {
      setStatus("unavailable");
      return undefined;
    }
    setStatus("waiting");
    let sent: number | null = null;
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const now = Date.now();
        if (sent !== null && now - sent < SEND_EVERY) return;
        sent = now;
        void db()
          .rpc("report_position", {
            _lat: coords.latitude,
            _lng: coords.longitude,
            _accuracy: coords.accuracy,
          })
          .then(({ error }) => {
            // "Sharing" is said only when the place has arrived. After a failure the next one is sent at once.
            setStatus(error ? "waiting" : "sharing");
            if (error) sent = null;
          });
      },
      (error) => setStatus(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable"),
      { enableHighAccuracy: true, maximumAge: 30_000 },
    );
    return () => {
      navigator.geolocation.clearWatch(watch);
      // The work is over, or the page is closed: the last place does not stay behind.
      void db().rpc("stop_position").then();
    };
  }, [enabled]);
  return enabled ? status : "off";
}

/** The person's yes or no to one company. Only the person can change it. */
export async function sharePosition(companyId: string, allowed: boolean): Promise<void> {
  const { error } = await db().rpc("share_position", { _company_id: companyId, _allowed: allowed });
  if (error) throw new Error(error.message);
}

export type Position = { userId: string; lat: number; lng: number; at: number };

/**
 * Where those who share with my company are, asked for again every minute. The database gives only the latest place, and
 * nothing older than a quarter of an hour. Put names on them and give them to `PointMap` (map.tsx).
 */
export function usePositions() {
  return useQuery({
    queryKey: ["positions"],
    refetchInterval: SEND_EVERY,
    queryFn: async (): Promise<Position[]> => {
      const { data, error } = await db().from("positions").select("user_id, lat, lng, recorded_at");
      if (error) throw new Error(error.message);
      return (data as { user_id: string; lat: number; lng: number; recorded_at: string }[]).map((p) => ({
        userId: p.user_id,
        lat: p.lat,
        lng: p.lng,
        at: Date.parse(p.recorded_at),
      }));
    },
  });
}

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import type { Map as LeafletMap, LayerGroup as LeafletLayerGroup } from "leaflet";
import {
  Camera,
  CheckCircle2,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  Compass,
  Eye,
  Filter,
  Grid2x2,
  History,
  Layers,
  MapPin,
  Pencil,
  PlayCircle,
  RefreshCw,
  Repeat,
  Search,
  Send,
  Settings,
  Share2,
  Star,
  ThumbsUp,
  UserRound,
  Video,
  X,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SharedSidebar } from "@/components/routes-master/shared-sidebar";
import { buildShuttleCpSummary } from "@/components/tracking/shuttle-cp-helpers";
import { ShuttleAlertCard, type ShuttleAlertEntry } from "@/components/tracking/shuttle-alert-card";
import { ShuttleStatusIcon, type ShuttleKpiIconKind } from "@/components/tracking/shuttle-status-icons";
import {
  ACTUAL_PATH_COORDS,
  DEFINED_PATH_COORDS,
  ENGINE_OBD_PARAMS,
  LIVE_TRIPS_DATA,
  LiveTripItem,
  TRACKING_CHECKPOINTS,
  TRACKING_STUDENTS,
  VIDEO_SCHOOL_GROUPS,
  VideoBusItem,
} from "@/components/tracking/mock-tracking-data";
import {
  SHUTTLE_TRIPS_DATA,
  ShuttleTripItem,
  ShuttleVehicleRun,
} from "@/components/tracking/mock-shuttle-data";

export const Route = createFileRoute("/tracking")({
  head: () => ({
    meta: [
      { title: "Live Tracking | Uffizio SmartBus" },
      { name: "description", content: "Live SmartBus fleet and trip tracking screen." },
    ],
  }),
  component: LiveTrackingPage,
});

function getVehicleSpriteUrl(status: string) {
  if (status === "running") return "/sb-assets/images/Advance_vehicletype/SchoolBus_Running_NORTH.png";
  if (status === "completed") return "/sb-assets/images/Advance_vehicletype/SchoolBus_Stopped_NORTH.png";
  if (status === "fail") return "/sb-assets/images/Advance_vehicletype/SchoolBus_InActive_NORTH.png";
  return "/sb-assets/images/Advance_vehicletype/SchoolBus_Idle_NORTH.png";
}

function getTripStatusIconUrl(status: string) {
  if (status === "running" || status === "ongoing") return "/sb-assets/images/smartbus/job_status_inprogress_new.svg";
  if (status === "completed") return "/sb-assets/images/smartbus/job_status_completed_new.svg";
  if (status === "fail" || status === "delayed" || status === "not_started" || status === "cancelled") {
    return "/sb-assets/images/smartbus/job_missed.svg";
  }
  return "/sb-assets/images/smartbus/job_status_upcoming_new.svg";
}

function SchoolBusSvg() {
  return (
    <div className="flex justify-center my-1.5">
      <img
        src="/sb-assets/images/truck_front.png"
        alt="SmartBus Vehicle"
        className="h-[76px] w-auto object-contain drop-shadow-sm"
      />
    </div>
  );
}

function MiniBusIcon() {
  return (
    <svg viewBox="0 0 24 16" width="16" height="11" className="shrink-0">
      <rect x="2" y="2" width="20" height="10" rx="2" fill="#f5b800" stroke="#9a6b00" strokeWidth="1" />
      <rect x="4" y="4" width="4" height="3.5" fill="#2c3a47" />
      <rect x="9.5" y="4" width="4" height="3.5" fill="#2c3a47" />
      <rect x="15" y="4" width="5" height="3.5" fill="#2c3a47" />
      <circle cx="6.5" cy="13" r="2" fill="#222" />
      <circle cx="17.5" cy="13" r="2" fill="#222" />
    </svg>
  );
}

function getSmartBusVehicleStatusInfo(vr: ShuttleVehicleRun): {
  color: string;
  label: string;
  meaning: string;
} {
  if (!vr.vehOnline) {
    return { color: "#3535ff", label: "Inactive", meaning: "Offline · No GPS" };
  }
  if ((vr.status === "ongoing" || vr.status === "delayed") && vr.speed > 0) {
    return { color: "#2e972e", label: "Running", meaning: `Moving · ${vr.speed} km/h` };
  }
  if (vr.status === "scheduled") {
    return { color: "#dbb239", label: "Idle", meaning: "Ignition ON · 0 km/h" };
  }
  return { color: "#ff4545", label: "Stopped", meaning: "Parked · 0 km/h" };
}

function getSmartBusVehicleStatusColor(vr: ShuttleVehicleRun): string {
  return getSmartBusVehicleStatusInfo(vr).color;
}

function BusFrontIcon({
  color,
  statusLabel,
  statusMeaning,
}: {
  color: string;
  statusLabel?: string;
  statusMeaning?: string;
}) {
  return (
    <span
      className="trk-bus-tip-wrap"
      aria-label={statusLabel ? `${statusLabel}: ${statusMeaning}` : undefined}
    >
      <svg
        viewBox="0 0 20 20"
        width="15"
        height="15"
        fill={color}
        className="shrink-0 mt-0.5"
        aria-hidden="true"
      >
        <path d="M5 2.5A2.5 2.5 0 0 0 2.5 5v9.2c0 .7.4 1.3 1 1.6v1.2a1 1 0 0 0 2 0v-1h9v1a1 1 0 0 0 2 0v-1.2c.6-.3 1-.9 1-1.6V5A2.5 2.5 0 0 0 15 2.5H5zm0 2h10v4.5H5V4.5zm1.5 8.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm7 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z" />
      </svg>
      {statusLabel && (
        <span className="trk-bus-tip" role="tooltip">
          {statusLabel}
        </span>
      )}
    </span>
  );
}

function getShuttleCycleCols(label: string): {
  dir: string;
  dirTip: string;
  count: string;
  countTip: string;
} {
  const m = label.match(/Cycle\s+(\d+)/i);
  const count = m ? m[1] : "0";
  const countTip = `Cycle ${count}`;
  if (label.includes("S → E → S") || label.includes("A → B → A")) {
    return { dir: "S ↔ E", dirTip: "Start Point → End Point → Start Point", count, countTip };
  }
  if (label.includes("E → S") || label.includes("B → A")) {
    return { dir: "E → S", dirTip: "End Point → Start Point", count, countTip };
  }
  if (label.includes("S → E") || label.includes("A → B")) {
    return { dir: "S → E", dirTip: "Start Point → End Point", count, countTip };
  }
  return { dir: "--", dirTip: "Not Started", count, countTip };
}

function getShuttleTagClass(tag: string) {
  const t = tag.toLowerCase();
  if (t.includes("early")) return "trk-tag-orange";
  if (t.includes("delay") || t.includes("not completed") || t.includes("partial")) return "trk-tag-red";
  if (t.includes("force")) return "trk-tag-purple";
  if (t.includes("on time") || t.includes("running")) return "trk-tag-green";
  return "trk-tag-gray";
}

function LiveTrackingPage() {
  const [leftTab, setLeftTab] = useState<"trips" | "shuttle" | "video">("trips");
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);

  // Dedicated Shuttle Tab State (Isolated from Trips tab)
  const [shuttleTrips, setShuttleTrips] = useState<ShuttleTripItem[]>(SHUTTLE_TRIPS_DATA);
  const [selectedShuttleTripId, setSelectedShuttleTripId] = useState<string | null>("shuttle-route-01");
  const [selectedShuttleVehId, setSelectedShuttleVehId] = useState<string | null>("vr-i084521");
  const [shuttleExpandedIds, setShuttleExpandedIds] = useState<Record<string, boolean>>({
    "shuttle-route-01": true,
    "shuttle-route-03": true,
  });
  const [shuttleKpiFilter, setShuttleKpiFilter] = useState<string>("all");
  const [shuttleSearch, setShuttleSearch] = useState<string>("");
  const [shuttleFilterOpen, setShuttleFilterOpen] = useState<boolean>(false);
  const [shuttleSchoolFilter, setShuttleSchoolFilter] = useState<string>("ALL");
  const [shuttleTagFilter, setShuttleTagFilter] = useState<string>("ALL");
  const [shuttleDirFilter, setShuttleDirFilter] = useState<"both" | "outbound" | "return">("both");
  const [shuttleCycleFilter, setShuttleCycleFilter] = useState<string>("all");
  const [shuttleCpCycle, setShuttleCpCycle] = useState<number>(2);
  const [shuttleCpOpen, setShuttleCpOpen] = useState<boolean>(false);
  const [shuttleCpHeight, setShuttleCpHeight] = useState<number>(268);

  const handleShuttleCpResizeStart = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const startY = e.clientY;
    const startH = shuttleCpHeight;
    let moved = false;

    const onMove = (ev: MouseEvent) => {
      const delta = startY - ev.clientY;
      if (Math.abs(delta) > 3) moved = true;
      const nextH = Math.max(180, Math.min(540, startH + delta));
      setShuttleCpHeight(nextH);
    };

    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      if (!moved) {
        setShuttleCpHeight((prev) => (prev < 340 ? 440 : 268));
      }
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };
  const [shuttleMenuVehId, setShuttleMenuVehId] = useState<string | null>(null);
  const [forceCompleteTarget, setForceCompleteTarget] = useState<{
    trip: ShuttleTripItem;
    run: ShuttleVehicleRun;
  } | null>(null);
  const [playbackTarget, setPlaybackTarget] = useState<{
    tripName: string;
    regNo: string;
    cycles: number[];
    selectedCycle: string;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3000);
  };
  const [activeVideoStream, setActiveVideoStream] = useState<{
    bus: VideoBusItem;
    channel: "CH1" | "CH2";
  } | null>(null);
  const [videoViewMode, setVideoViewMode] = useState<"single" | "grid">("single");
  const [videoFilter, setVideoFilter] = useState<string>("all");
  const [videoSearch, setVideoSearch] = useState<string>("");

  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [leftPanelCollapsed, setLeftPanelCollapsed] = useState<boolean>(false);
  const [tripsPanelWidth, setTripsPanelWidth] = useState<number>(560);
  const [videoPanelWidth, setVideoPanelWidth] = useState<number>(340);
  const [isResizingPanel, setIsResizingPanel] = useState<boolean>(false);
  const [hoveredTripTooltip, setHoveredTripTooltip] = useState<{
    name: string;
    sub: string;
    x: number;
    y: number;
  } | null>(null);
  const [drawerTab, setDrawerTab] = useState<"overview" | "engine">("overview");
  const [cpDrawerOpen, setCpDrawerOpen] = useState<boolean>(false);
  const [cpTab, setCpTab] = useState<"trips" | "student">("trips");
  const [tripsListExpanded, setTripsListExpanded] = useState<boolean>(true);
  const [scaleLabel, setScaleLabel] = useState<string>("2 km");

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const routeLayerRef = useRef<LeafletLayerGroup | null>(null);
  const overviewLayerRef = useRef<LeafletLayerGroup | null>(null);
  const busMarkersRef = useRef<Map<string, any>>(new Map());
  const shuttleMarkersRef = useRef<
    Map<
      string,
      {
        marker: any;
        run: ShuttleVehicleRun;
        loopPath: [number, number][];
        focused: boolean;
        dimmed: boolean;
      }
    >
  >(new Map());
  const busProgressRef = useRef<Map<string, { segIdx: number; t: number }>>(new Map());
  const [livePositions, setLivePositions] = useState<
    Record<string, { coords: [number, number]; speed: number }>
  >({});

  const selectedTrip = useMemo(
    () => LIVE_TRIPS_DATA.find((t) => t.id === selectedTripId) || null,
    [selectedTripId]
  );

  const selectedShuttleTrip = useMemo(
    () => shuttleTrips.find((t) => t.id === selectedShuttleTripId) || null,
    [shuttleTrips, selectedShuttleTripId]
  );

  const selectedShuttleRun = useMemo(() => {
    if (!selectedShuttleTrip) return null;
    if (selectedShuttleVehId) {
      return selectedShuttleTrip.vehicleRuns.find((v) => v.id === selectedShuttleVehId) || null;
    }
    return selectedShuttleTrip.vehicleRuns.length === 1 ? selectedShuttleTrip.vehicleRuns[0] : null;
  }, [selectedShuttleTrip, selectedShuttleVehId]);

  const shuttleKpiCounts = useMemo(() => {
    let ongoing = 0;
    let completed = 0;
    let scheduled = 0;
    let delayed = 0;
    let notStarted = 0;
    let cancelled = 0;
    shuttleTrips.forEach((t) =>
      t.vehicleRuns.forEach((vr) => {
        if (vr.status === "ongoing") ongoing += 1;
        else if (vr.status === "completed") completed += 1;
        else if (vr.status === "scheduled") scheduled += 1;
        else if (vr.status === "delayed") delayed += 1;
        else if (vr.status === "not_started") notStarted += 1;
        else if (vr.status === "cancelled") cancelled += 1;
      })
    );
    return {
      ongoing,
      completed,
      scheduled,
      delayed,
      notStarted,
      cancelled,
      total: ongoing + completed + scheduled + delayed + notStarted + cancelled,
    };
  }, [shuttleTrips]);

  const shuttleGroupedEntries = useMemo(() => {
    const q = shuttleSearch.trim().toLowerCase();
    const entries: { groupKey: string; trip: ShuttleTripItem; runs: ShuttleVehicleRun[] }[] = [];
    shuttleTrips.forEach((trip) => {
      if (shuttleSchoolFilter !== "ALL" && !trip.schoolsList.includes(shuttleSchoolFilter)) return;
      const runs = trip.vehicleRuns.filter((vr) => {
        const matchesKpi = shuttleKpiFilter === "all" || vr.status === shuttleKpiFilter;
        const matchesTag =
          shuttleTagFilter === "ALL" ||
          vr.status === shuttleTagFilter ||
          vr.tags.some((tg) => tg.toLowerCase().includes(shuttleTagFilter.toLowerCase()));
        const matchesQ =
          !q ||
          trip.name.toLowerCase().includes(q) ||
          trip.routeName.toLowerCase().includes(q) ||
          trip.schoolsList.some((s) => s.toLowerCase().includes(q)) ||
          vr.regNo.toLowerCase().includes(q) ||
          vr.driver.toLowerCase().includes(q);
        return matchesKpi && matchesTag && matchesQ;
      });
      if (runs.length === 0) return;
      entries.push({ groupKey: trip.id, trip, runs });
    });
    return entries;
  }, [shuttleTrips, shuttleKpiFilter, shuttleSearch, shuttleSchoolFilter, shuttleTagFilter]);

  const handleConfirmForceComplete = () => {
    if (!forceCompleteTarget) return;
    const { trip, run } = forceCompleteTarget;
    const computedStatus: "completed" | "delayed" =
      run.cyclesDone > 0 ? "completed" : "delayed";
    const statusLabel = run.cyclesDone > 0 ? "Completed" : "Delayed";
    setShuttleTrips((prev) =>
      prev.map((t) =>
        t.id !== trip.id
          ? t
          : {
              ...t,
              vehicleRuns: t.vehicleRuns.map((vr) =>
                vr.id === run.id
                  ? {
                      ...vr,
                      status: computedStatus,
                      speed: 0,
                      tripEndStatus: `Force Completed (${statusLabel})`,
                      tags: Array.from(new Set([...vr.tags.filter((x) => x !== "Running"), "Force Completed"])),
                    }
                  : vr
              ),
            }
      )
    );
    showToast(`Vehicle run closed. Status: ${statusLabel}.`);
    setForceCompleteTarget(null);
  };

  const tripKpiCounts = useMemo(
    () => ({
      running: LIVE_TRIPS_DATA.filter((t) => t.status === "running").length,
      completed: LIVE_TRIPS_DATA.filter((t) => t.status === "completed").length,
      upcoming: LIVE_TRIPS_DATA.filter((t) => t.status === "upcoming").length,
      fail: LIVE_TRIPS_DATA.filter((t) => t.status === "fail").length,
      total: LIVE_TRIPS_DATA.length,
    }),
    []
  );

  const filteredTrips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = LIVE_TRIPS_DATA.filter((trip) => {
      const matchesFilter = activeFilter === "all" || trip.status === activeFilter;
      const matchesSearch =
        !q ||
        trip.name.toLowerCase().includes(q) ||
        trip.vehicle.toLowerCase().includes(q) ||
        trip.sub.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
    return sortAsc ? list : [...list].reverse();
  }, [activeFilter, searchQuery, sortAsc]);

  useEffect(() => {
    let mounted = true;
    async function initMap() {
      if (!mapContainerRef.current || mapRef.current) return;
      const L = await import("leaflet");
      if (!mounted || !mapContainerRef.current) return;

      const map = L.map(mapContainerRef.current, {
        center: [21.225, 72.845],
        zoom: 12,
        zoomControl: false,
        attributionControl: false,
      });

      L.tileLayer("https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&apistyle=s.t:2%7Cp.v:off,s.t:4%7Cp.v:off", {
        maxZoom: 19,
        subdomains: ["0", "1", "2", "3"],
      }).addTo(map);

      routeLayerRef.current = L.layerGroup().addTo(map);
      overviewLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
    }

    initMap();
    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function syncLayers() {
      if (!mapRef.current || !routeLayerRef.current || !overviewLayerRef.current) return;
      const L = await import("leaflet");
      if (cancelled || !mapRef.current) return;

      const routeGroup = routeLayerRef.current;
      const overviewGroup = overviewLayerRef.current;
      routeGroup.clearLayers();
      overviewGroup.clearLayers();
      busMarkersRef.current.clear();
      shuttleMarkersRef.current.clear();

      const buildBusIcon = (trip: LiveTripItem, speed: number, headingDeg = 26) => {
        const isRunning = trip.status === "running";
        const isCompleted = trip.status === "completed";
        const isFail = trip.status === "fail";
        const speedText = isRunning
          ? `${trip.vehicle} - ${speed} km/h`
          : isCompleted
          ? `${trip.vehicle} - Completed`
          : isFail
          ? `${trip.vehicle} - Inactive`
          : `${trip.vehicle} - Idle`;
        const stateCls = isRunning
          ? ""
          : isCompleted
          ? " is-completed"
          : isFail
          ? " is-offline"
          : " is-idle";

        const spriteUrl = getVehicleSpriteUrl(trip.status);
        return L.divIcon({
          className: "",
          html: `<div class="trk-vehicle-wrap" title="Click to open ${trip.vehicle} (${trip.status})">
            <img src="${spriteUrl}" alt="" style="width:28px;height:28px;object-fit:contain;transform:rotate(${headingDeg}deg);filter:drop-shadow(0 1px 2px rgba(0,0,0,0.45));flex-shrink:0;" />
            <div class="trk-speed-pill${stateCls}">${speedText}</div>
          </div>`,
          iconSize: [180, 32],
          iconAnchor: [14, 16],
        });
      };

      const makeVehicleMarker = (trip: LiveTripItem) => {
        const live = livePositions[trip.id];
        const coords = live ? live.coords : trip.coords;
        const speed = live ? live.speed : trip.speed;
        const icon = buildBusIcon(trip, speed, 26);
        const marker = L.marker(coords, { icon, zIndexOffset: trip.status === "running" ? 600 : 450 });
        marker.on("click", () => {
          setActiveVideoStream(null);
          setSelectedTripId(trip.id);
        });
        busMarkersRef.current.set(trip.id, marker);
        return marker;
      };

      if (leftTab === "shuttle") {
        if (!selectedShuttleTrip) {
          mapRef.current.setView([18.465, -69.94], 13, { animate: true });
          setScaleLabel("2 km");
          return;
        }
        const showOutbound = shuttleDirFilter === "both" || shuttleDirFilter === "outbound";
        const showReturn = shuttleDirFilter === "both" || shuttleDirFilter === "return";

        if (showOutbound && selectedShuttleTrip.outboundPath.length > 1) {
          L.polyline(selectedShuttleTrip.outboundPath, {
            color: "#3c4758",
            weight: 5,
            opacity: 0.9,
            lineCap: "round",
            lineJoin: "round",
          }).addTo(routeGroup);
        }
        if (showReturn && selectedShuttleTrip.returnPath.length > 1) {
          L.polyline(selectedShuttleTrip.returnPath, {
            color: "#8e99ab",
            weight: 4,
            opacity: 0.85,
            dashArray: "9, 7",
            lineCap: "round",
          }).addTo(routeGroup);
        }
        if (selectedShuttleRun) {
          if (showOutbound && selectedShuttleRun.actualOutboundPath?.length) {
            L.polyline(selectedShuttleRun.actualOutboundPath, {
              color: "#00a6eb",
              weight: 5,
              opacity: 0.95,
              lineCap: "round",
            }).addTo(routeGroup);
          }
          if (showReturn && selectedShuttleRun.actualReturnPath?.length) {
            L.polyline(selectedShuttleRun.actualReturnPath, {
              color: "#00a6eb",
              weight: 4,
              opacity: 0.85,
              dashArray: "6, 6",
            }).addTo(routeGroup);
          }
        }
        selectedShuttleTrip.stops.forEach((st) => {
          const cls = st.index === "S" || st.index === "A" ? "trk-stop-a" : st.index === "E" || st.index === "B" ? "trk-stop-b" : "trk-stop-num";
          const icon = L.divIcon({
            className: "",
            html: `<div class="trk-shuttle-stop ${cls}">${st.index}</div>`,
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          });
          L.marker(st.coords, { icon, zIndexOffset: 500 })
            .addTo(routeGroup)
            .bindTooltip(`<strong>${st.name}</strong><br/>Students: ${st.students}`);
        });
        const schoolsForRoute =
          selectedShuttleTrip.nearbySchools ??
          selectedShuttleTrip.stops.map((st, i) => ({
            name: `${selectedShuttleTrip.schoolsList[i % selectedShuttleTrip.schoolsList.length] || "School"} (${st.name.split(" ")[0]})`,
            nearStop: st.index,
            distanceLabel: `${550 + (i % 4) * 110}m`,
            coords: [
              st.coords[0] + (i % 2 === 0 ? 0.0052 : -0.0052),
              st.coords[1] + (i % 2 === 0 ? 0.0018 : -0.0018),
            ] as [number, number],
          }));
        schoolsForRoute.forEach((sc) => {
          const schIcon = L.divIcon({
            className: "",
            html: `<div class="trk-school-pin" title="${sc.name}">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
                <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zm-7 9.18V16l7 3.82L19 16v-3.82l-7 3.82-7-3.82z"/>
              </svg>
            </div>`,
            iconSize: [26, 26],
            iconAnchor: [13, 13],
          });
          L.marker(sc.coords, { icon: schIcon, zIndexOffset: 460 })
            .addTo(routeGroup)
            .bindTooltip(`<strong>${sc.name}</strong><br/>${sc.distanceLabel} from Stop ${sc.nearStop}`);
        });
        const loopPath: [number, number][] = [
          ...selectedShuttleTrip.outboundPath,
          ...selectedShuttleTrip.returnPath,
        ];
        selectedShuttleTrip.vehicleRuns.forEach((vr, vrIdx) => {
          const isFocused = selectedShuttleVehId === vr.id;
          const dimmed = !!selectedShuttleVehId && !isFocused;
          const isRunning = (vr.status === "ongoing" || vr.status === "delayed") && vr.vehOnline && vr.speed > 0;

          let startCoords = vr.coords;
          let bearing = 65;
          if (isRunning && loopPath.length >= 2) {
            let prog = busProgressRef.current.get(vr.id);
            if (!prog) {
              const staggeredIdx = Math.floor(
                (vrIdx * Math.max(1, loopPath.length - 1)) / Math.max(1, selectedShuttleTrip.vehicleRuns.length)
              );
              prog = { segIdx: staggeredIdx, t: 0.15 };
              busProgressRef.current.set(vr.id, prog);
            }
            const p1 = loopPath[prog.segIdx % (loopPath.length - 1)];
            const p2 = loopPath[(prog.segIdx % (loopPath.length - 1)) + 1];
            startCoords = [
              p1[0] + (p2[0] - p1[0]) * prog.t,
              p1[1] + (p2[1] - p1[1]) * prog.t,
            ];
            bearing = (Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180) / Math.PI;
          }

          const spriteUrl = !vr.vehOnline
            ? "/sb-assets/images/Advance_vehicletype/SchoolBus_InActive_NORTH.png"
            : isRunning
            ? "/sb-assets/images/Advance_vehicletype/SchoolBus_Running_NORTH.png"
            : vr.status === "scheduled"
            ? "/sb-assets/images/Advance_vehicletype/SchoolBus_Idle_NORTH.png"
            : "/sb-assets/images/Advance_vehicletype/SchoolBus_Stopped_NORTH.png";

          const speedText = !vr.vehOnline
            ? `${vr.regNo} - Inactive`
            : isRunning
            ? `${vr.regNo} - ${vr.speed} km/h`
            : vr.status === "completed"
            ? `${vr.regNo} - Completed`
            : `${vr.regNo} - Stopped`;

          const stateCls = !vr.vehOnline
            ? " is-offline"
            : isRunning
            ? ""
            : vr.status === "completed"
            ? " is-completed"
            : " is-idle";

          const icon = L.divIcon({
            className: "",
            html: `<div class="trk-vehicle-wrap" style="opacity:${dimmed ? 0.45 : 1};" title="Click to select ${vr.regNo}">
              <img src="${spriteUrl}" alt="" style="width:28px;height:28px;object-fit:contain;transform:rotate(${Math.round(bearing)}deg);filter:drop-shadow(0 1px 2px rgba(0,0,0,0.45));flex-shrink:0;" />
              <div class="trk-speed-pill${stateCls}">${speedText}</div>
            </div>`,
            iconSize: [180, 32],
            iconAnchor: [14, 16],
          });
          const m = L.marker(startCoords, { icon, zIndexOffset: isFocused ? 800 : 650 });
          m.on("click", () => setSelectedShuttleVehId(vr.id));
          m.addTo(routeGroup);
          shuttleMarkersRef.current.set(vr.id, {
            marker: m,
            run: vr,
            loopPath,
            focused: isFocused,
            dimmed,
          });
        });
        const pts = [
          ...selectedShuttleTrip.outboundPath,
          ...selectedShuttleTrip.vehicleRuns.map((v) => v.coords),
        ];
        if (pts.length > 1) {
          mapRef.current.fitBounds(pts as [number, number][], {
            paddingTopLeft: [leftPanelCollapsed ? 60 : Math.min(activePanelWidth + 28, 600), 68],
            paddingBottomRight: [225, 65],
          });
        }
        setScaleLabel("1 km");
        return;
      }

      if (!selectedTrip) {
        // Show all unique vehicles on overview map; running buses move live along their routes!
        const seen = new Set<string>();
        LIVE_TRIPS_DATA.forEach((trip) => {
          if (!seen.has(trip.vehicle)) {
            seen.add(trip.vehicle);
            // Draw faint route preview for running buses
            if (trip.status === "running" && trip.routePath) {
              L.polyline(trip.routePath, {
                color: "#00a6eb",
                weight: 3,
                opacity: 0.45,
                dashArray: "6, 6",
              }).addTo(overviewGroup);
            }
            makeVehicleMarker(trip).addTo(overviewGroup);
          }
        });
        mapRef.current.setView([21.198, 72.815], 12, { animate: true });
        setScaleLabel("2 km");
        return;
      }

      if (selectedTrip.id === "amroli-morning-pickup" || selectedTrip.id === "amroli-evening-drop") {
        L.polyline(DEFINED_PATH_COORDS, {
          color: "#6e6e6e",
          weight: 6,
          opacity: 0.92,
          lineCap: "round",
          lineJoin: "round",
        }).addTo(routeGroup);

        L.polyline(DEFINED_PATH_COORDS, {
          color: "#ffffff",
          weight: 2,
          opacity: 0.9,
          dashArray: "8, 8",
        }).addTo(routeGroup);

        if (selectedTrip.id === "amroli-morning-pickup") {
          L.polyline(ACTUAL_PATH_COORDS, {
            color: "#00a6eb",
            weight: 5,
            opacity: 0.95,
            lineCap: "round",
            lineJoin: "round",
          }).addTo(routeGroup);
        }

        TRACKING_CHECKPOINTS.forEach((cp) => {
          if (cp.index === "Start") {
            const icon = L.divIcon({
              className: "trk-flag-marker",
              html: `<svg viewBox="0 0 28 28" width="26" height="26"><line x1="6" y1="4" x2="6" y2="25" stroke="#222" stroke-width="2.2" stroke-linecap="round"/><rect x="7" y="5" width="16" height="11" rx="1" fill="#2e7d1e" stroke="#1b4d12" stroke-width="1"/><circle cx="6" cy="25" r="2.2" fill="#1a73e8"/></svg>`,
              iconSize: [26, 26],
              iconAnchor: [6, 24],
            });
            L.marker(cp.coords, { icon }).addTo(routeGroup);
          } else if (cp.index === "End") {
            const icon = L.divIcon({
              className: "trk-flag-marker",
              html: `<svg viewBox="0 0 28 28" width="26" height="26"><line x1="6" y1="4" x2="6" y2="25" stroke="#222" stroke-width="2.2" stroke-linecap="round"/><rect x="7" y="5" width="16" height="11" fill="#fff" stroke="#333" stroke-width="1"/><rect x="7" y="5" width="4" height="3.6" fill="#2b3a67"/><rect x="15" y="5" width="4" height="3.6" fill="#2b3a67"/><rect x="11" y="8.6" width="4" height="3.6" fill="#2b3a67"/><rect x="19" y="8.6" width="4" height="3.6" fill="#2b3a67"/><rect x="7" y="12.2" width="4" height="3.8" fill="#2b3a67"/><rect x="15" y="12.2" width="4" height="3.8" fill="#2b3a67"/></svg>`,
              iconSize: [26, 26],
              iconAnchor: [6, 24],
            });
            L.marker(cp.coords, { icon }).addTo(routeGroup);
          } else {
            const icon = L.divIcon({
              className: "",
              html: `<div class="trk-cp-marker${cp.status === "Visited" ? " is-visited" : ""}${cp.returnPoint ? " has-badge" : ""}">${cp.index}</div>`,
              iconSize: [24, 24],
              iconAnchor: [12, 12],
            });
            L.marker(cp.coords, { icon })
              .addTo(routeGroup)
              .bindTooltip(`${cp.name} (${cp.status})`);
          }
        });

        makeVehicleMarker(selectedTrip).addTo(routeGroup);
        mapRef.current.setView([21.236, 72.852], 13, { animate: true });
        setScaleLabel("1 km");
      } else {
        if (selectedTrip.routePath && selectedTrip.routePath.length > 1) {
          L.polyline(selectedTrip.routePath, {
            color: "#6e6e6e",
            weight: 5,
            opacity: 0.9,
          }).addTo(routeGroup);
          L.polyline(selectedTrip.routePath, {
            color: "#ffffff",
            weight: 2,
            dashArray: "7, 7",
          }).addTo(routeGroup);
        }
        makeVehicleMarker(selectedTrip).addTo(routeGroup);
        mapRef.current.setView(selectedTrip.coords, 14, { animate: true });
        setScaleLabel("500 m");
      }
    }

    const timer = setTimeout(syncLayers, 80);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [leftTab, selectedTrip, selectedShuttleTrip, selectedShuttleRun, selectedShuttleVehId, shuttleDirFilter, shuttleCycleFilter, shuttleTrips]);

  // Smooth Real-Time Bus Movement Loop (ONLY status === "running" buses move along their routePath!)
  useEffect(() => {
    let LMod: any = null;
    import("leaflet").then((mod) => {
      LMod = mod;
    });

    const interval = setInterval(() => {
      if (!LMod || (busMarkersRef.current.size === 0 && shuttleMarkersRef.current.size === 0)) return;

      const nextPosUpdate: Record<string, { coords: [number, number]; speed: number }> = {};

      LIVE_TRIPS_DATA.forEach((trip) => {
        if (trip.status !== "running" || !trip.routePath || trip.routePath.length < 2) return;
        const marker = busMarkersRef.current.get(trip.id);
        if (!marker) return;

        const path = trip.routePath;
        const state = busProgressRef.current.get(trip.id) || { segIdx: 0, t: 0 };
        // Realistic slow GPS movement (~6x slower than before)
        state.t += 0.008;
        if (state.t >= 1) {
          state.t = 0;
          state.segIdx = (state.segIdx + 1) % (path.length - 1);
        }
        busProgressRef.current.set(trip.id, state);

        const p1 = path[state.segIdx];
        const p2 = path[state.segIdx + 1];
        const lat = p1[0] + (p2[0] - p1[0]) * state.t;
        const lng = p1[1] + (p2[1] - p1[1]) * state.t;

        // Calculate real compass bearing so bus faces direction of travel
        const bearing =
          (Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180) / Math.PI;
        const liveSpeed = Math.max(
          24,
          Math.round(trip.speed + Math.sin(state.segIdx * 2 + state.t * Math.PI) * 5)
        );

        marker.setLatLng([lat, lng]);
        marker.setIcon(
          LMod.divIcon({
            className: "",
            html: `<div class="trk-vehicle-wrap" title="Click to open ${trip.vehicle} (Running)">
              <img src="/sb-assets/images/Advance_vehicletype/SchoolBus_Running_NORTH.png" alt="" style="width:28px;height:28px;object-fit:contain;transform:rotate(${Math.round(bearing)}deg);filter:drop-shadow(0 1px 2px rgba(0,0,0,0.45));flex-shrink:0;" />
              <div class="trk-speed-pill">${trip.vehicle} - ${liveSpeed} km/h</div>
            </div>`,
            iconSize: [180, 32],
            iconAnchor: [14, 16],
          })
        );

        nextPosUpdate[trip.id] = { coords: [lat, lng], speed: liveSpeed };
      });

      shuttleMarkersRef.current.forEach((entry, vrId) => {
        const { marker, run, loopPath, dimmed } = entry;
        if (run.status !== "running" || !run.vehOnline || run.speed <= 0 || loopPath.length < 2) return;

        const state = busProgressRef.current.get(vrId) || { segIdx: 0, t: 0 };
        state.t += 0.018;
        if (state.t >= 1) {
          state.t = 0;
          state.segIdx = (state.segIdx + 1) % (loopPath.length - 1);
        }
        busProgressRef.current.set(vrId, state);

        const p1 = loopPath[state.segIdx];
        const p2 = loopPath[state.segIdx + 1];
        const lat = p1[0] + (p2[0] - p1[0]) * state.t;
        const lng = p1[1] + (p2[1] - p1[1]) * state.t;
        const bearing = (Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180) / Math.PI;
        const liveSpeed = Math.max(
          22,
          Math.round(run.speed + Math.sin(state.segIdx * 2 + state.t * Math.PI) * 5)
        );

        marker.setLatLng([lat, lng]);
        marker.setIcon(
          LMod.divIcon({
            className: "",
            html: `<div class="trk-vehicle-wrap" style="opacity:${dimmed ? 0.45 : 1};" title="Click to select ${run.regNo}">
              <img src="/sb-assets/images/Advance_vehicletype/SchoolBus_Running_NORTH.png" alt="" style="width:28px;height:28px;object-fit:contain;transform:rotate(${Math.round(bearing)}deg);filter:drop-shadow(0 1px 2px rgba(0,0,0,0.45));flex-shrink:0;" />
              <div class="trk-speed-pill">${run.regNo} - ${liveSpeed} km/h</div>
            </div>`,
            iconSize: [180, 32],
            iconAnchor: [14, 16],
          })
        );
      });

      if (Object.keys(nextPosUpdate).length > 0) {
        setLivePositions((prev) => ({ ...prev, ...nextPosUpdate }));
      }
    }, 260);

    return () => clearInterval(interval);
  }, []);

  // Horizontal Drag-to-Resize for Left Floating Panel (min = current width, max = 940px)
  const activePanelWidth = leftTab === "video" ? videoPanelWidth : tripsPanelWidth;

  const handleStartPanelResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const minW = leftTab === "video" ? 340 : 560;
    const maxW = Math.min(940, window.innerWidth - 320);
    const startW = activePanelWidth;
    setIsResizingPanel(true);

    const onMouseMove = (ev: MouseEvent) => {
      const nextW = Math.max(minW, Math.min(maxW, startW + (ev.clientX - startX)));
      if (leftTab === "video") {
        setVideoPanelWidth(nextW);
      } else {
        setTripsPanelWidth(nextW);
      }
    };

    const onMouseUp = () => {
      setIsResizingPanel(false);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const handleCloseDrawer = () => {
    setSelectedTripId(null);
    setCpDrawerOpen(false);
    setSelectedShuttleTripId(null);
    setSelectedShuttleVehId(null);
    setShuttleCpOpen(false);
  };

  const handleOpenVideoChannel = (bus: VideoBusItem, channel: "CH1" | "CH2") => {
    // Red video icon = no video device -> strictly no action!
    if (!bus.hasVideoDevice) return;
    setSelectedTripId(null);
    setCpDrawerOpen(false);
    setActiveVideoStream({ bus, channel });
    setVideoViewMode("single");
    mapRef.current?.setView(bus.coords, 14, { animate: true });
  };

  const filteredVideoGroups = useMemo(() => {
    const q = videoSearch.trim().toLowerCase();
    return VIDEO_SCHOOL_GROUPS.map((group) => ({
      ...group,
      buses: group.buses.filter((bus) => {
        const matchesStatus = videoFilter === "all" || bus.vehicleStatus === videoFilter;
        const matchesQuery =
          !q ||
          bus.name.toLowerCase().includes(q) ||
          group.school.toLowerCase().includes(q) ||
          group.branch.toLowerCase().includes(q);
        return matchesStatus && matchesQuery;
      }),
    })).filter((g) => g.buses.length > 0);
  }, [videoFilter, videoSearch]);

  const videoCounts = useMemo(() => {
    const all = VIDEO_SCHOOL_GROUPS.flatMap((g) => g.buses);
    return {
      running: all.filter((b) => b.vehicleStatus === "running").length,
      idle: all.filter((b) => b.vehicleStatus === "idle").length,
      stopped: all.filter((b) => b.vehicleStatus === "stopped").length,
      inactive: all.filter((b) => b.vehicleStatus === "inactive").length,
      total: all.length,
    };
  }, []);

  const statClasses = [
    "trk-stat-visited",
    "trk-stat-partial",
    "trk-stat-upcoming",
    "trk-stat-missed",
    "trk-stat-na",
    "trk-stat-students",
  ];

  const hasActiveDrawer =
    leftTab === "trips" ? !!selectedTrip : leftTab === "shuttle" ? !!selectedShuttleTrip : false;
  const hasCpOpen = leftTab === "trips" ? !!selectedTrip && cpDrawerOpen : leftTab === "shuttle" ? !!selectedShuttleTrip && shuttleCpOpen : false;

  return (
    <div className="trk-page-shell">
      <SharedSidebar activeModule="Tracking" />

      <main
        className={`trk-main-frame${!hasActiveDrawer ? " drawer-collapsed" : ""}${
          hasCpOpen ? " cp-drawer-open" : ""
        }${activeVideoStream ? " video-panel-open" : ""}`}
      >
        {/* Leaflet Map Canvas */}
        <div ref={mapContainerRef} className="trk-map-canvas" />

        {/* Top-Center Playback Pill */}
        {hasActiveDrawer && (
          <button
            type="button"
            className="trk-playback-pill"
            title="Open Playback"
            onClick={() => {
              if (leftTab === "shuttle" && selectedShuttleTrip) {
                const regNo = selectedShuttleRun?.regNo || selectedShuttleTrip.vehicleRuns[0]?.regNo || "";
                const cycles = selectedShuttleRun?.cycles.map((c) => c.cycleNo) || [1, 2, 3];
                setPlaybackTarget({ tripName: selectedShuttleTrip.name, regNo, cycles, selectedCycle: "all" });
              }
            }}
          >
            <span className="trk-play-tri" />
            <span>Playback</span>
          </button>
        )}

        {toastMsg && <div className="trk-toast-banner">{toastMsg}</div>}

        {/* Floating Left Panel (Trips + Video Module Tabs, Draggable Horizontal Resize) */}
        <section
          className={`trk-side-panel${leftPanelCollapsed ? " is-collapsed" : ""}${
            leftTab === "video" ? " is-video-mode" : ""
          }${isResizingPanel ? " is-resizing" : ""}`}
          style={{
            transform: leftPanelCollapsed ? `translateX(-${activePanelWidth}px)` : undefined,
          }}
        >
          <div
            className="trk-side-panel-card"
            style={{ width: `${activePanelWidth}px` }}
          >
            <div className="trk-panel-tabs">
              <button
                type="button"
                onClick={() => {
                  setLeftTab("trips");
                  setActiveVideoStream(null);
                }}
                className={`trk-tab-btn${leftTab === "trips" ? " is-active" : " trk-tab-icon"}`}
                title="Trips"
              >
                <svg
                  viewBox="0 0 20 20"
                  width="15"
                  height="15"
                  fill="none"
                  stroke={leftTab === "trips" ? "#234292" : "#ffffff"}
                  strokeWidth="1.6"
                >
                  <circle cx="5" cy="5.5" r="2.2" />
                  <circle cx="15" cy="14.5" r="2.2" />
                  <path d="M7.2 5.5h3.5a2.5 2.5 0 0 1 0 5H9.3a2.5 2.5 0 0 0 0 5h3.5" strokeLinecap="round" />
                </svg>
                {leftTab === "trips" && <span>Trips</span>}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLeftTab("shuttle");
                  setActiveVideoStream(null);
                }}
                className={`trk-tab-btn${leftTab === "shuttle" ? " is-active" : " trk-tab-icon"}`}
                title="Shuttle"
              >
                <Repeat
                  className="w-3.5 h-3.5"
                  style={{ color: leftTab === "shuttle" ? "#234292" : "#ffffff" }}
                />
                {leftTab === "shuttle" && <span>Shuttle</span>}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLeftTab("video");
                  setSelectedTripId(null);
                  setCpDrawerOpen(false);
                }}
                className={`trk-tab-btn${leftTab === "video" ? " is-active" : " trk-tab-icon"}`}
                title="Video"
              >
                <Video
                  className="w-4 h-4"
                  style={{ color: leftTab === "video" ? "#2e972e" : "#ffffff" }}
                />
                {leftTab === "video" && <span>Video</span>}
              </button>
            </div>

            {leftTab === "trips" ? (
              <>

            {/* KPI Summary Strip (Live Counts from Fleet Data) */}
            <div className="trk-kpi-strip">
              {[
                { key: "running", count: tripKpiCounts.running, label: "Running", cls: "kpi-running" },
                { key: "completed", count: tripKpiCounts.completed, label: "Completed", cls: "kpi-completed" },
                { key: "upcoming", count: tripKpiCounts.upcoming, label: "Upcoming", cls: "kpi-upcoming" },
                { key: "fail", count: tripKpiCounts.fail, label: "Fail", cls: "kpi-fail" },
                { key: "all", count: tripKpiCounts.total, label: "Total", cls: "kpi-total" },
              ].map((k) => (
                <button
                  key={k.key}
                  type="button"
                  onClick={() => setActiveFilter(k.key)}
                  className={`trk-kpi-box ${k.cls}${activeFilter === k.key ? " is-active" : ""}`}
                >
                  <span className="trk-kpi-count">{k.count}</span>
                  <span className="trk-kpi-label">{k.label}</span>
                </button>
              ))}
            </div>

            {/* Search & Vector Toolbar (Search + Refresh + Filter + Sort A-Z) */}
            <div className="trk-search-bar">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search"
                  className="trk-search-input w-full pr-7"
                />
                <img
                  src="/sb-assets/images/new/search.svg"
                  alt=""
                  className="w-3.5 h-3.5 object-contain absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
                />
              </div>
              <button
                type="button"
                className="trk-tool-btn"
                title="Refresh Trips"
                onClick={() => setSearchQuery("")}
              >
                <img src="/sb-assets/images/tracking/new/refresh-color.svg" alt="Refresh" className="w-3.5 h-3.5 object-contain" />
              </button>
              <button
                type="button"
                className="trk-tool-btn"
                title="Filter Trips"
                onClick={() => setActiveFilter("all")}
              >
                <img src="/sb-assets/images/new/filter.svg" alt="Filter" className="w-3.5 h-3.5 object-contain" />
              </button>
              <button
                type="button"
                className="trk-tool-btn"
                title="Sort A-Z"
                onClick={() => setSortAsc((prev) => !prev)}
              >
                <svg viewBox="0 0 20 20" width="15" height="15" fill="#333">
                  <path d="M5.5 4v11.5M5.5 15.5L3.3 13.3M5.5 15.5l2.2-2.2" stroke="#333" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                  <text x="10" y="9.5" fontSize="7.5" fontWeight="700">A</text>
                  <text x="10.2" y="16.5" fontSize="7.5" fontWeight="700">Z</text>
                </svg>
              </button>
            </div>

            {/* Table Header with Official SmartBus v04.213.32 Icons */}
            <div className="trk-table-head">
              <div className="text-center">Trip</div>
              <div className="text-center">Vehicle</div>
              <div className="flex justify-center" title="Trip Type">
                <img src="/sb-assets/images/smartbus/job_type.svg" alt="Trip Type" className="w-3.5 h-3.5 object-contain" />
              </div>
              <div className="flex justify-center" title="Visited">
                <img src="/sb-assets/images/smartbus/job_visited.svg" alt="Visited" className="w-3.5 h-3.5 object-contain" />
              </div>
              <div className="flex justify-center" title="Partial">
                <img src="/sb-assets/images/smartbus/job_partially_visited.svg" alt="Partial" className="w-3.5 h-3.5 object-contain" />
              </div>
              <div className="flex justify-center" title="Upcoming">
                <img src="/sb-assets/images/smartbus/job_upcoming.svg" alt="Upcoming" className="w-3.5 h-3.5 object-contain" />
              </div>
              <div className="flex justify-center" title="Missed">
                <img src="/sb-assets/images/smartbus/job_missed.svg" alt="Missed" className="w-3.5 h-3.5 object-contain" />
              </div>
              <div className="flex justify-center" title="N/A">
                <img src="/sb-assets/images/smartbus/job-notapplicable.svg" alt="N/A" className="w-3.5 h-3.5 object-contain" />
              </div>
              <div className="flex justify-center" title="Students">
                <img src="/sb-assets/images/smartbus/job_student.svg" alt="Students" className="w-3.5 h-3.5 object-contain" />
              </div>
              <div />
            </div>

            {/* Dynamic School -> Branch Group Headers + Trip Rows */}
            <div className="trk-rows-list">
              {filteredTrips.map((trip, rowIdx) => {
                const prevTrip = rowIdx > 0 ? filteredTrips[rowIdx - 1] : null;
                const showSchool = !prevTrip || prevTrip.school !== trip.school;
                const showBranch = showSchool || !prevTrip || prevTrip.branch !== trip.branch;
                return (
                  <Fragment key={trip.id}>
                    {showSchool && <div className="trk-group-row is-l1">{trip.school}</div>}
                    {showBranch && <div className="trk-group-row is-l2">{trip.branch}</div>}
                    <div
                      onClick={() => setSelectedTripId(trip.id)}
                      onMouseEnter={(e) =>
                        setHoveredTripTooltip({
                          name: trip.name,
                          sub: trip.sub,
                          x: e.clientX + 12,
                          y: e.clientY + 14,
                        })
                      }
                      onMouseMove={(e) =>
                        setHoveredTripTooltip((prev) =>
                          prev ? { ...prev, x: e.clientX + 12, y: e.clientY + 14 } : null
                        )
                      }
                      onMouseLeave={() => setHoveredTripTooltip(null)}
                      className={`trk-trip-row${selectedTripId === trip.id ? " is-selected" : ""}`}
                    >
                      <div className="trk-cell-trip">
                        <input
                          type="checkbox"
                          checked={selectedTripId === trip.id}
                          onChange={() => setSelectedTripId(trip.id)}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <img
                          src={getTripStatusIconUrl(trip.status)}
                          alt={trip.status}
                          className="w-3.5 h-3.5 object-contain shrink-0 mt-0.5"
                        />
                        <div className="min-w-0 flex-1 overflow-hidden">
                          <div className="trk-trip-name">
                            <span className="trk-trip-name-text">{trip.name}</span>
                            {trip.onTime && <span className="trk-ontime-pill">Start On Time</span>}
                          </div>
                          <div className="trk-trip-sub">{trip.sub}</div>
                        </div>
                      </div>

                      <div className="trk-cell-veh">
                        <span className={`trk-veh-dot ${trip.vehOnline ? "is-online" : "is-offline"}`} />
                        <div className="min-w-0 flex-1 overflow-hidden">
                          <div className="trk-veh-name">{trip.vehicle}</div>
                          <div className="trk-veh-ts">{trip.timestamp}</div>
                        </div>
                      </div>

                      <div className="flex justify-center">
                        <img
                          src={
                            trip.type === "D"
                              ? "/sb-assets/images/smartbus/job_drop_trip.svg"
                              : "/sb-assets/images/smartbus/job_pickup_trip.svg"
                          }
                          alt={trip.type}
                          title={trip.tripTypeLabel}
                          className="w-4 h-4 object-contain"
                        />
                      </div>

                      {trip.stats.map((val, idx) => (
                        <div key={idx} className={`trk-cell-stat ${val === 0 ? "is-zero" : statClasses[idx]}`}>
                          {val}
                        </div>
                      ))}

                      <div className="text-center text-muted-foreground text-[10px]">•••</div>
                    </div>
                  </Fragment>
                );
              })}
            </div>
              </>
            ) : leftTab === "shuttle" ? (
              /* DEDICATED SHUTTLE TAB (FRS-SB-10350-1) */
              <>
                <div className="trk-kpi-strip is-v2-six">
                  {(
                    [
                      { key: "ongoing", icon: "ongoing", count: shuttleKpiCounts.ongoing, label: "Ongoing", cls: "kpi-running" },
                      { key: "completed", icon: "completed", count: shuttleKpiCounts.completed, label: "Completed", cls: "kpi-completed" },
                      { key: "scheduled", icon: "scheduled", count: shuttleKpiCounts.scheduled, label: "Scheduled", cls: "kpi-upcoming" },
                      { key: "delayed", icon: "delayed", count: shuttleKpiCounts.delayed, label: "Delayed", cls: "kpi-fail" },
                      { key: "not_started", icon: "not_started", count: shuttleKpiCounts.notStarted, label: "Not Started", cls: "kpi-notstarted" },
                      { key: "all", icon: "total", count: shuttleKpiCounts.total, label: "Total", cls: "kpi-total" },
                    ] as const
                  ).map((k) => (
                    <button
                      key={k.key}
                      type="button"
                      onClick={() => setShuttleKpiFilter(k.key)}
                      className={`trk-kpi-box ${k.cls}${shuttleKpiFilter === k.key ? " is-active" : ""}`}
                    >
                      <ShuttleStatusIcon kind={k.icon} size={22} />
                      <div className="trk-kpi-meta">
                        <span className="trk-kpi-count">{k.count}</span>
                        <span className="trk-kpi-label">{k.label}</span>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="trk-search-bar">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={shuttleSearch}
                      onChange={(e) => setShuttleSearch(e.target.value)}
                      placeholder="Search shuttle / bus / driver / route"
                      className="trk-search-input w-full pr-7"
                    />
                    <img
                      src="/sb-assets/images/new/search.svg"
                      alt=""
                      className="w-3.5 h-3.5 object-contain absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                  </div>
                  <button
                    type="button"
                    className="trk-tool-btn"
                    title="Refresh Shuttle"
                    onClick={() => showToast("Shuttle tracking refreshed.")}
                  >
                    <img src="/sb-assets/images/tracking/new/refresh-color.svg" alt="Refresh" className="w-3.5 h-3.5 object-contain" />
                  </button>
                  <button
                    type="button"
                    className={`trk-tool-btn${shuttleFilterOpen ? " is-active-tool" : ""}`}
                    title="Filter Shuttle"
                    onClick={() => setShuttleFilterOpen((p) => !p)}
                  >
                    <img src="/sb-assets/images/new/filter.svg" alt="Filter" className="w-3.5 h-3.5 object-contain" />
                  </button>
                </div>

                {shuttleFilterOpen && (
                  <div className="trk-frs-filter-panel">
                    <div className="trk-frs-filter-grid">
                      <select value={shuttleSchoolFilter} onChange={(e) => setShuttleSchoolFilter(e.target.value)}>
                        <option value="ALL">School: All</option>
                        <option value="Colegio Carol Morgan">Colegio Carol Morgan</option>
                        <option value="St. George School">St. George School</option>
                        <option value="Colegio La Salle">Colegio La Salle</option>
                      </select>
                      <select value={shuttleTagFilter} onChange={(e) => setShuttleTagFilter(e.target.value)}>
                        <option value="ALL">Status: All</option>
                        <option value="ongoing">Ongoing</option>
                        <option value="completed">Completed</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="delayed">Delayed</option>
                        <option value="not_started">Not Started</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          className="trk-mini-link-btn"
                          onClick={() => {
                            const next: Record<string, boolean> = {};
                            shuttleTrips.forEach((t) => { next[t.id] = true; });
                            setShuttleExpandedIds(next);
                          }}
                        >
                          Expand
                        </button>
                        <span className="text-[#bbb]">|</span>
                        <button
                          type="button"
                          className="trk-mini-link-btn"
                          onClick={() => setShuttleExpandedIds({})}
                        >
                          Collapse
                        </button>
                        <span className="text-[#bbb]">|</span>
                        <button
                          type="button"
                          className="trk-mini-link-btn text-[#c81e1e]"
                          onClick={() => {
                            setShuttleSchoolFilter("ALL");
                            setShuttleTagFilter("ALL");
                            setShuttleKpiFilter("all");
                            setShuttleSearch("");
                          }}
                        >
                          Reset
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="trk-shuttle-head">
                  <div className="pl-2 text-left">Shuttle Route / Vehicle</div>
                  <div className="flex justify-center" title="Direction (S → E / E → S)">
                    <span className="text-[10px] font-bold text-[#475569]">Direction</span>
                  </div>
                  <div className="flex justify-center" title="Cycle Count">
                    <Repeat className="w-3.5 h-3.5 text-[#234292]" />
                  </div>
                  <div className="flex justify-center" title="Visited">
                    <img src="/sb-assets/images/smartbus/job_visited.svg" alt="Visited" className="w-3.5 h-3.5 object-contain" />
                  </div>
                  <div className="flex justify-center" title="Upcoming">
                    <img src="/sb-assets/images/smartbus/job_upcoming.svg" alt="Upcoming" className="w-3.5 h-3.5 object-contain" />
                  </div>
                  <div className="flex justify-center" title="Missed">
                    <img src="/sb-assets/images/smartbus/job_missed.svg" alt="Missed" className="w-3.5 h-3.5 object-contain" />
                  </div>
                  <div className="flex justify-center" title="Students">
                    <img src="/sb-assets/images/smartbus/job_student.svg" alt="Students" className="w-3.5 h-3.5 object-contain" />
                  </div>
                </div>

                <div className="trk-rows-list">
                  {shuttleGroupedEntries.map((entry) => {
                    const { trip, runs } = entry;
                    const isExpanded = shuttleSearch.trim() ? true : !!shuttleExpandedIds[trip.id];
                    const ongoingCount = runs.filter((r) => r.status === "ongoing").length;
                    const completedCount = runs.filter((r) => r.status === "completed").length;
                    const delayedCount = runs.filter((r) => r.status === "delayed").length;
                    const aggStatus =
                      ongoingCount > 0
                        ? "ongoing"
                        : delayedCount > 0
                        ? "delayed"
                        : completedCount === runs.length
                        ? "completed"
                        : runs.every((r) => r.status === "not_started")
                        ? "not_started"
                        : "scheduled";

                    return (
                      <Fragment key={entry.groupKey}>
                        <div className="trk-hier-block">
                          <div
                            onClick={() => {
                              setSelectedShuttleTripId(trip.id);
                              setSelectedShuttleVehId(runs.length === 1 ? runs[0].id : null);
                              setShuttleMenuVehId(null);
                            }}
                            className={`trk-hier-trip-row${
                              selectedShuttleTripId === trip.id && !selectedShuttleVehId ? " is-selected" : ""
                            }`}
                          >
                            <div className="trk-hier-trip-left">
                              <div className="trk-tree-lead">
                                <button
                                  type="button"
                                  className="trk-expand-chevron"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setShuttleExpandedIds((m) => ({ ...m, [trip.id]: !m[trip.id] }));
                                  }}
                                  title={isExpanded ? "Collapse buses" : "Expand buses"}
                                >
                                  {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                                </button>
                                <input
                                  type="checkbox"
                                  checked={selectedShuttleTripId === trip.id}
                                  onChange={() => {
                                    setSelectedShuttleTripId(trip.id);
                                    setSelectedShuttleVehId(null);
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                  className="trk-tree-checkbox"
                                />
                                <ShuttleStatusIcon kind={aggStatus as ShuttleKpiIconKind} size={15} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="trk-hier-trip-title truncate" title={trip.name}>
                                    {trip.name}
                                  </span>
                                  {ongoingCount > 0 ? (
                                    <span className="trk-tag-green shrink-0">Ongoing</span>
                                  ) : delayedCount > 0 ? (
                                    <span className="trk-tag-red shrink-0">Delayed</span>
                                  ) : null}
                                </div>
                                <div className="trk-hier-trip-sub">
                                  <span>{trip.sub}</span>
                                  {trip.schoolsList.length > 0 && (
                                    <>
                                      <span className="mx-1 text-[#bbb]">|</span>
                                      <span
                                        className="text-[#1a56c4] font-semibold"
                                        title={`Assigned Schools: ${trip.schoolsList.join(", ")}`}
                                      >
                                        {trip.schoolsList.length === 1
                                          ? "1 School"
                                          : `${trip.schoolsList.length} Schools`}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div />
                            <div />
                            <div />
                            <div />
                            <div />
                            <div
                              className="trk-cell-stat trk-stat-students text-center"
                              title={`Students: ${trip.allocatedStudents} / ${trip.studentsTotal}`}
                            >
                              {trip.studentsTotal}
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="trk-child-vehicles">
                              {runs.map((vr) => {
                                const isVehSel = selectedShuttleTripId === trip.id && selectedShuttleVehId === vr.id;
                                return (
                                  <div
                                    key={vr.id}
                                    onClick={() => {
                                      setSelectedShuttleTripId(trip.id);
                                      setSelectedShuttleVehId(vr.id);
                                      setShuttleMenuVehId(null);
                                    }}
                                    className={`trk-child-veh-row${isVehSel ? " is-selected" : ""}`}
                                  >
                                    <div className="trk-child-veh-main">
                                      {(() => {
                                        const st = getSmartBusVehicleStatusInfo(vr);
                                        return (
                                          <BusFrontIcon
                                            color={st.color}
                                            statusLabel={st.label}
                                            statusMeaning={st.meaning}
                                          />
                                        );
                                      })()}
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span className="trk-child-reg">{vr.regNo}</span>
                                        </div>
                                        <div className="trk-child-meta">
                                          <span>{vr.lastUpdate}</span>
                                        </div>
                                      </div>
                                    </div>
                                    {(() => {
                                      const cyc = getShuttleCycleCols(vr.currentCycleLabel);
                                      const statusText =
                                        vr.status === "delayed"
                                          ? "Delayed"
                                          : vr.status === "not_started"
                                          ? "Not Started"
                                          : vr.status === "scheduled"
                                          ? "Scheduled"
                                          : vr.status === "completed"
                                          ? "Completed"
                                          : vr.status === "cancelled"
                                          ? "Cancelled"
                                          : "Ongoing";
                                      const cycleHoverText = `Cycle ${cyc.count} · ${statusText}`;
                                      return (
                                        <>
                                          <div
                                            className={`trk-cell-stat text-center text-[10px] whitespace-nowrap ${
                                              cyc.dir === "--" ? "is-zero" : "text-[#234292]"
                                            }`}
                                            title={cyc.dirTip}
                                          >
                                            {cyc.dir}
                                          </div>
                                          <div className="trk-cell-stat text-center">
                                            <span
                                              className={`trk-bus-tip-wrap justify-center ${
                                                vr.status === "delayed"
                                                  ? "text-[#b91c1c]"
                                                  : cyc.count === "0"
                                                  ? "is-zero"
                                                  : "text-[#1542b7]"
                                              }`}
                                            >
                                              <span>{cyc.count}</span>
                                              <span className="trk-bus-tip is-center">{cycleHoverText}</span>
                                            </span>
                                          </div>
                                        </>
                                      );
                                    })()}
                                    {[0, 2, 3].map((sIdx) => {
                                      const val = vr.stats[sIdx];
                                      return (
                                        <div
                                          key={sIdx}
                                          className={`trk-cell-stat text-center ${val === 0 ? "is-zero" : statClasses[sIdx]}`}
                                        >
                                          {val}
                                        </div>
                                      );
                                    })}
                                    <div />
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </Fragment>
                    );
                  })}
                </div>
              </>
            ) : (
              /* VIDEO MODULE LEFT PANEL: School -> Bus -> CH1 / CH2 */
              <>
                <div className="trk-kpi-strip">
                  {[
                    { key: "running", count: videoCounts.running, label: "Running", cls: "kpi-running" },
                    { key: "idle", count: videoCounts.idle, label: "Idle", cls: "kpi-upcoming" },
                    { key: "stopped", count: videoCounts.stopped, label: "Stopped", cls: "kpi-fail" },
                    { key: "inactive", count: videoCounts.inactive, label: "Inactive", cls: "kpi-completed" },
                    { key: "all", count: videoCounts.total, label: "Total", cls: "kpi-total" },
                  ].map((k) => (
                    <button
                      key={k.key}
                      type="button"
                      onClick={() => setVideoFilter(k.key)}
                      className={`trk-kpi-box ${k.cls}${videoFilter === k.key ? " is-active" : ""}`}
                    >
                      <span className="trk-kpi-count">{k.count}</span>
                      <span className="trk-kpi-label">{k.label}</span>
                    </button>
                  ))}
                </div>

                <div className="trk-search-bar">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={videoSearch}
                      onChange={(e) => setVideoSearch(e.target.value)}
                      placeholder="Search"
                      className="trk-search-input w-full pr-7"
                    />
                    <Search className="w-3.5 h-3.5 text-[#333] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  <button
                    type="button"
                    className="trk-tool-btn"
                    title="Reset Search"
                    onClick={() => {
                      setVideoSearch("");
                      setVideoFilter("all");
                    }}
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#333]" />
                  </button>
                  <button type="button" className="trk-tool-btn" title="Filter Video">
                    <Filter className="w-3.5 h-3.5 text-[#333]" />
                  </button>
                </div>

                <div className="trk-video-list">
                  {filteredVideoGroups.map((group) => (
                    <div key={group.school}>
                      <div className="trk-group-row is-l1 justify-between">
                        <span>{group.school}</span>
                        <span className="text-[10px] font-bold">[{group.buses.length}]</span>
                      </div>
                      <div className="trk-group-row is-l2 justify-between">
                        <span>{group.branch}</span>
                        <span className="text-[10px]">[{group.buses.length}]</span>
                      </div>

                      {group.buses.map((bus) => {
                        const dotCls =
                          bus.vehicleStatus === "running"
                            ? "bg-[#2e972e]"
                            : bus.vehicleStatus === "idle"
                            ? "bg-[#dbb239]"
                            : bus.vehicleStatus === "inactive"
                            ? "bg-[#3535ff]"
                            : "bg-[#e52626]";

                        return (
                          <div key={bus.id} className="trk-vbus-block">
                            <div className="trk-vbus-header">
                              <input type="checkbox" aria-label={bus.name} />
                              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotCls}`} />
                              <div className="min-w-0 flex-1">
                                <div className="text-[11px] font-bold text-[#234292] truncate">
                                  {bus.name}
                                </div>
                                <div className="text-[9.5px] text-[#666]">{bus.timestamp}</div>
                              </div>
                              <span
                                className={`trk-vdev-badge ${
                                  bus.hasVideoDevice ? "is-online" : "is-offline"
                                }`}
                                title={
                                  bus.hasVideoDevice
                                    ? "Video device online"
                                    : "No video device connected"
                                }
                              >
                                <Video className="w-3 h-3" />
                              </span>
                            </div>

                            {/* Indented CH1 / CH2 Rows */}
                            <div className="trk-vch-list">
                              {bus.channels.map((ch) => {
                                const isPlaying =
                                  activeVideoStream?.bus.id === bus.id &&
                                  activeVideoStream?.channel === ch;
                                return (
                                  <div
                                    key={ch}
                                    className={`trk-vch-row${isPlaying ? " is-playing" : ""}`}
                                  >
                                    <span className="trk-vch-label">{ch}</span>
                                    <div className="trk-vch-actions">
                                      <button
                                        type="button"
                                        onClick={() => handleOpenVideoChannel(bus, ch)}
                                        className={`trk-vicon-btn ${
                                          bus.hasVideoDevice ? "is-green" : "is-red"
                                        }`}
                                        title={
                                          bus.hasVideoDevice
                                            ? `Open Live Video (${bus.name} - ${ch})`
                                            : "No video device connected (no action)"
                                        }
                                      >
                                        <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor">
                                          <rect x="2" y="5" width="11" height="10" rx="1.8" />
                                          <path d="M13.5 8.5L18 5.8v8.4l-4.5-2.7V8.5z" />
                                        </svg>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenVideoChannel(bus, ch)}
                                        className={`trk-vicon-btn ${
                                          bus.hasVideoDevice ? "is-green" : "is-red"
                                        }`}
                                        title={
                                          bus.hasVideoDevice
                                            ? `Play Stream (${ch})`
                                            : "No video device connected"
                                        }
                                      >
                                        <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                                          <path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm-1.8 4.8l5.2 3.2-5.2 3.2V6.8z" />
                                        </svg>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenVideoChannel(bus, ch)}
                                        className={`trk-vicon-btn ${
                                          bus.hasVideoDevice ? "is-green" : "is-red"
                                        }`}
                                        title={
                                          bus.hasVideoDevice
                                            ? `Video Playback (${ch})`
                                            : "No video device connected"
                                        }
                                      >
                                        <History className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        className="trk-vicon-btn is-neutral"
                                        title="Snapshot"
                                      >
                                        <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                                          <path d="M7.2 4l-1.2 1.8H3.5A1.5 1.5 0 0 0 2 7.3v8.2A1.5 1.5 0 0 0 3.5 17h13a1.5 1.5 0 0 0 1.5-1.5V7.3a1.5 1.5 0 0 0-1.5-1.5H14L12.8 4H7.2zM10 8a3.2 3.2 0 1 1 0 6.4A3.2 3.2 0 0 1 10 8z" />
                                        </svg>
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </>
            )}
            {/* Right-Edge Drag Resize Handle */}
            <div
              className="trk-panel-resize-edge"
              onMouseDown={handleStartPanelResize}
              title="Drag horizontally to expand panel width"
              aria-label="Resize panel horizontally"
            />
          </div>

          <button
            type="button"
            className="trk-collapse-handle"
            onClick={() => setLeftPanelCollapsed((p) => !p)}
            title="Toggle Trips Panel"
          >
            {leftPanelCollapsed ? "▶" : "◀"}
          </button>
        </section>

        {/* SmartBus Pale-Yellow Hover Tooltip for Full Trip Name */}
        {hoveredTripTooltip && (
          <div
            className="trk-hover-tooltip"
            style={{ left: `${hoveredTripTooltip.x}px`, top: `${hoveredTripTooltip.y}px` }}
          >
            <div className="font-semibold text-[#222]">{hoveredTripTooltip.name}</div>
            <div className="text-[#444]">{hoveredTripTooltip.sub}</div>
          </div>
        )}

        {/* Full Floating Map Controls Stack (Matches Original: », Search, 4-icon tools, +/-) */}
        <div className="trk-map-controls">
          {hasActiveDrawer && (
            <button
              type="button"
              className="trk-ctrl-blue"
              onClick={handleCloseDrawer}
              title="Close Bus Info Panel"
            >
              »
            </button>
          )}

          <button type="button" className="trk-ctrl-btn trk-ctrl-single" title="Search Location">
            <img src="/sb-assets/images/new/search.svg" alt="Search" className="w-4 h-4 object-contain" />
          </button>

          <div className="trk-ctrl-group">
            <button type="button" className="trk-ctrl-btn" title="Points of Interest">
              <img src="/sb-assets/images/new/poi_icon.svg" alt="POI" className="w-4 h-4 object-contain" />
            </button>
            <button type="button" className="trk-ctrl-btn" title="Draw / Measure">
              <img src="/sb-assets/images/new/geofence_icon.svg" alt="Geofence" className="w-4 h-4 object-contain" />
            </button>
            <button type="button" className="trk-ctrl-btn" title="Map Layers">
              <img src="/sb-assets/images/new/globe.svg" alt="Layers" className="w-4 h-4 object-contain brightness-0 opacity-75" />
            </button>
            <button type="button" className="trk-ctrl-btn" title="Nearby / Geofence">
              <img src="/sb-assets/images/new/map_traffic.svg" alt="Traffic" className="w-4 h-4 object-contain" />
            </button>
          </div>

          <div className="trk-ctrl-group">
            <button type="button" className="trk-ctrl-btn" onClick={() => mapRef.current?.zoomIn()} title="Zoom In">
              <img src="/sb-assets/images/new/zoom-in.svg" alt="+" className="w-3.5 h-3.5 object-contain" />
            </button>
            <button type="button" className="trk-ctrl-btn" onClick={() => mapRef.current?.zoomOut()} title="Zoom Out">
              <img src="/sb-assets/images/new/zoom-out.svg" alt="-" className="w-3.5 h-3.5 object-contain" />
            </button>
          </div>
        </div>

        {/* Bottom-Right Legends & Scale */}
        <div className="trk-bottom-overlays">
          {hasActiveDrawer && (
            <>
              <div className="trk-legend-pill">
                <span><i className="trk-sw sw-actual" /> Live (100.00%)</span>
                <span><i className="trk-sw sw-history" /> History (0.00%)</span>
              </div>
              <div className="trk-legend-pill">
                <span><i className="trk-sw sw-actual" /> Actual Path</span>
                <span><i className="trk-sw sw-history" /> History Path</span>
                <span>
                  <i className="trk-sw sw-defined" />{" "}
                  {leftTab === "shuttle" ? "Defined Path (solid out, dashed return)" : "Defined Path"}
                </span>
                <span><i className="trk-sw sw-deviation" /> Route Deviation Path</span>
              </div>
            </>
          )}
          <div className="trk-scale-bar">
            <span>{scaleLabel}</span>
            <div className="trk-scale-bracket" />
          </div>
        </div>

        {/* Dedicated Shuttle Checkpoint Drawer (SmartBus Bottom Drawer Design) */}
        {leftTab === "shuttle" && selectedShuttleTrip && shuttleCpOpen && (() => {
          const cpData = buildShuttleCpSummary(
            selectedShuttleTrip.stops,
            selectedShuttleRun?.cycles,
            selectedShuttleRun?.checkpointsByCycle,
            shuttleCpCycle,
            "en",
            "v2"
          );
          const cycleStatusSlug = cpData.cycleStatus.toLowerCase().replace(/\s+/g, "-");

          return (
            <section
              className="trk-cp-drawer is-shuttle-sheet"
              style={{ height: `${shuttleCpHeight}px` }}
            >
              <div className="trk-cp-sheet-chrome">
                <div className="trk-cp-sheet-tabs">
                  <button type="button" className="trk-cp-sheet-tab">
                    <Repeat className="w-3 h-3" />
                    <span>Shuttle</span>
                  </button>
                  <span
                    className="trk-cp-sheet-status-slant"
                    title={`Cycle ${shuttleCpCycle} Status: ${cpData.cycleStatusLabel}`}
                  >
                    <span className={`trk-cp-sheet-status-pill is-${cycleStatusSlug}`}>
                      {cpData.cycleStatusLabel}
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  className="trk-cp-resize-handle"
                  onMouseDown={handleShuttleCpResizeStart}
                  title="Drag up/down or click to expand/collapse"
                  aria-label="Resize checkpoint drawer"
                >
                  <span className="trk-cp-resize-grip" />
                </button>

                <button
                  type="button"
                  className="trk-cp-close-slant"
                  onClick={() => setShuttleCpOpen(false)}
                  title="Close Checkpoint Drawer"
                  aria-label="Close Checkpoint Drawer"
                >
                  ✕
                </button>
              </div>

              <div className="trk-cp-sheet-body">
                <div className="trk-cp-summary">
                  <div className="trk-cp-cycle-controls">
                    <select
                      aria-label="Select Cycle"
                      value={shuttleCpCycle}
                      onChange={(e) => setShuttleCpCycle(Number(e.target.value))}
                      className="trk-cp-cycle-select"
                    >
                      {(selectedShuttleRun?.cycles || [{ cycleNo: 3 }, { cycleNo: 2 }, { cycleNo: 1 }]).map((c) => (
                        <option key={c.cycleNo} value={c.cycleNo}>
                          Cycle {c.cycleNo}
                        </option>
                      ))}
                    </select>

                    <div className="trk-cp-timing-group" title="Outbound Leg: Point S Start Time to Point E End Time">
                      <span className="trk-cp-timing-label">S → E</span>
                      <span className="trk-cp-timing-bracket" aria-hidden="true" />
                      <div className="trk-cp-timing-lines">
                        <span className={cpData.outboundStartTime === "00:00:00" ? "is-pending" : ""}>
                          <span className="trk-cp-timing-tag">S:</span>
                          {cpData.outboundStartTime}
                        </span>
                        <span className={cpData.outboundEndTime === "00:00:00" ? "is-pending" : ""}>
                          <span className="trk-cp-timing-tag">E:</span>
                          {cpData.outboundEndTime}
                        </span>
                      </div>
                    </div>

                    <div className="trk-cp-timing-group" title="Return Leg: Point E Start Time to Point S End Time">
                      <span className="trk-cp-timing-label">E → S</span>
                      <span className="trk-cp-timing-bracket is-return" aria-hidden="true" />
                      <div className="trk-cp-timing-lines">
                        <span className={cpData.returnStartTime === "00:00:00" ? "is-pending" : ""}>
                          <span className="trk-cp-timing-tag">E:</span>
                          {cpData.returnStartTime}
                        </span>
                        <span className={cpData.returnEndTime === "00:00:00" ? "is-pending" : ""}>
                          <span className="trk-cp-timing-tag">S:</span>
                          {cpData.returnEndTime}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="trk-cp-summary-pills">
                    <span className="trk-cp-stat-pill is-visited">
                      <MapPin className="w-3 h-3" />
                      Visited {cpData.visitedCount}
                    </span>
                    <span className="trk-cp-stat-pill is-upcoming">
                      <MapPin className="w-3 h-3" />
                      Upcoming {cpData.upcomingCount}
                    </span>
                    <span className="trk-cp-stat-pill is-missed">
                      <MapPin className="w-3 h-3" />
                      Missed {cpData.missedCount}
                    </span>
                  </div>
                </div>

                <div className="trk-cp-table-wrap">
                  <table className="trk-cp-table">
                    <thead>
                      <tr>
                        <th style={{ width: "54px" }}>Index</th>
                        <th style={{ width: "80px" }}>Status</th>
                        <th style={{ width: "168px" }}>Direction</th>
                        <th style={{ width: "185px" }}>Checkpoint</th>
                        <th>Address</th>
                        <th style={{ width: "152px" }}>Arrival Time</th>
                        <th style={{ width: "152px" }}>Depart Time</th>
                        <th style={{ width: "92px" }}>Actual Halt (MM:SS)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cpData.rows.map((row, idx) => (
                        <tr
                          key={`${row.index}-${row.checkpoint}-${row.dir}-${idx}`}
                          onClick={() => mapRef.current?.setView(row.coords, 15, { animate: true })}
                        >
                          <td>{row.index}</td>
                          <td className="text-[#334155]">{row.statusLabel}</td>
                          <td>
                            <span className={`trk-cp-dir-full ${row.dir === "Out" ? "is-out" : "is-ret"}`}>
                              {row.directionFull}
                            </span>
                          </td>
                          <td>{row.checkpoint}</td>
                          <td className="text-[#475569]">{row.address}</td>
                          <td className="tabular-nums text-[#334155]">{row.arrivalTime}</td>
                          <td className="tabular-nums text-[#334155]">{row.departTime}</td>
                          <td className="tabular-nums text-[#334155]">{row.actualHalt}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          );
        })()}

        {/* Full-Width Bottom Checkpoint List Drawer */}
        {selectedTrip && cpDrawerOpen && (
          <section className="trk-cp-drawer">
            <div className="trk-cp-top">
              <div className="trk-cp-tabs">
                <button
                  type="button"
                  className={`trk-cp-tab${cpTab === "trips" ? " is-active" : ""}`}
                  onClick={() => setCpTab("trips")}
                >
                  Trips
                </button>
                <button
                  type="button"
                  className={`trk-cp-tab${cpTab === "student" ? " is-active" : ""}`}
                  onClick={() => setCpTab("student")}
                >
                  Student
                </button>
              </div>
              <div className="trk-cp-status-inline">
                <span className="trk-pill-soft-green">Running</span>
                <span className="text-[11px] text-muted-foreground">43 min ago</span>
                <span className="trk-pill-green">Start On Time</span>
              </div>
              <button
                type="button"
                className="trk-cp-close"
                onClick={() => setCpDrawerOpen(false)}
                title="Close Checkpoint Drawer"
              >
                ✕
              </button>
            </div>

            <div className="trk-cp-summary">
              <div className="flex items-center gap-5 text-[10.5px]">
                <div><strong>Estimated:</strong> {selectedTrip.estStart} → {selectedTrip.estEnd}</div>
                <div><strong>Actual:</strong> {selectedTrip.actualStart} → 11:33 AM</div>
              </div>
              <div className="flex items-center gap-2 text-[10.5px] font-semibold">
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">Visited 3</span>
                <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-800">Partially Visited 1</span>
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800">Upcoming 6</span>
                <span className="px-2 py-0.5 rounded bg-yellow-400 text-slate-900">Distance {selectedTrip.distance}</span>
              </div>
            </div>

            <div className="trk-cp-table-wrap">
              {cpTab === "trips" ? (
                <table className="trk-cp-table">
                  <thead>
                    <tr>
                      <th>Index</th>
                      <th>Status</th>
                      <th>Checkpoint</th>
                      <th>Address</th>
                      <th>Arrival Time</th>
                      <th>Depart Time</th>
                      <th>Actual Halt</th>
                      <th>Student</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TRACKING_CHECKPOINTS.map((cp) => (
                      <tr
                        key={cp.index}
                        onClick={() => mapRef.current?.setView(cp.coords, 15, { animate: true })}
                      >
                        <td><strong>{cp.index}</strong></td>
                        <td>{cp.status}</td>
                        <td>{cp.name}</td>
                        <td>{cp.address}</td>
                        <td>{cp.arrival}</td>
                        <td>{cp.depart}</td>
                        <td>{cp.halt}</td>
                        <td><strong>{cp.students}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="trk-cp-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Student Name</th>
                      <th>Checkpoint</th>
                      <th>Pickup Address</th>
                      <th>Attendance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TRACKING_STUDENTS.map((st, idx) => (
                      <tr key={st.name}>
                        <td>{idx + 1}</td>
                        <td><strong>{st.name}</strong></td>
                        <td>{st.cp}</td>
                        <td>{st.addr}</td>
                        <td>
                          <span className={st.status === "Boarded" ? "trk-pill-green" : "trk-pill-amber"}>
                            {st.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}

        {/* Floating Right-Side "Map + Video" Panel (Opens ONLY on Green Video Icon Click) */}
        {activeVideoStream && (
          <section className="trk-video-panel" aria-label="Map and Video Live Feed">
            <div className="trk-video-panel-header">
              <div className="flex items-end gap-1">
                <button
                  type="button"
                  onClick={() => setVideoViewMode("single")}
                  className={`trk-vtab${videoViewMode === "single" ? " is-active" : ""}`}
                >
                  <MapPin className="w-3.5 h-3.5 text-[#2e972e]" />
                  <span>Map + Video</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVideoViewMode("grid")}
                  className={`trk-vtab${videoViewMode === "grid" ? " is-active" : ""}`}
                  title="Multi-Camera Grid View"
                >
                  <Grid2x2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                className="trk-vclose"
                onClick={() => setActiveVideoStream(null)}
                title="Close Video Panel"
                aria-label="Close Video Panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {videoViewMode === "single" ? (
              <div className="trk-video-stage">
                {/* Top Telemetry HUD Overlay */}
                <div className="trk-video-hud-top">
                  <div className="flex justify-between font-bold text-[11px]">
                    <span>
                      {activeVideoStream.bus.name.split(" - ")[0]} | {activeVideoStream.channel}
                    </span>
                    <span>
                      {activeVideoStream.bus.fps} | {activeVideoStream.bus.dataUsage} |{" "}
                      {activeVideoStream.bus.bitrate}
                    </span>
                  </div>
                  <div className="text-[10px] opacity-90 truncate mt-0.5">
                    {activeVideoStream.bus.address}
                  </div>
                  <div className="flex justify-between text-[10px] mt-0.5">
                    <span className="inline-flex items-center gap-1 text-[#76bf2c] font-semibold">
                      <span className="w-2 h-2 rounded-full bg-[#76bf2c] animate-pulse" />
                      Active
                    </span>
                    <span>{activeVideoStream.bus.resolution}</span>
                  </div>
                </div>

                {/* 4-Second Looping Bus Cabin Driver Dashcam Video */}
                <video
                  key={`${activeVideoStream.bus.id}-${activeVideoStream.channel}`}
                  src="/videos/cabin-driver-loop.mp4"
                  className="w-full h-full object-cover block"
                  autoPlay
                  loop
                  muted
                  playsInline
                />

                {/* Bottom Timestamp & GPS Overlay */}
                <div className="trk-video-hud-bottom">
                  <span>
                    {activeVideoStream.channel} &nbsp; {activeVideoStream.bus.timestamp}
                  </span>
                  <span>
                    {activeVideoStream.bus.coords[0].toFixed(4)}°N,{" "}
                    {activeVideoStream.bus.coords[1].toFixed(4)}°E
                  </span>
                </div>
              </div>
            ) : (
              <div className="trk-video-grid-stage">
                {["CH1 Front Cabin", "CH2 Passenger Seats", "CH3 Road View", "CH4 Entry Door"].map(
                  (cam) => (
                    <div key={cam} className="trk-vgrid-cell relative overflow-hidden">
                      <video
                        src="/videos/cabin-driver-loop.mp4"
                        className="absolute inset-0 w-full h-full object-cover opacity-80"
                        autoPlay
                        loop
                        muted
                        playsInline
                      />
                      <span className="trk-vgrid-label relative z-10 bg-black/55 px-1.5 py-0.5 rounded self-start">
                        {cam}
                      </span>
                      <span className="relative z-10 text-[10px] text-[#76bf2c] font-semibold bg-black/55 px-1.5 py-0.5 rounded self-start">
                        ● Live 25 fps
                      </span>
                    </div>
                  )
                )}
              </div>
            )}
          </section>
        )}

        {/* Smooth Sliding Right-Side Bus & Trip Detail Drawer (Matches Original Screenshot) */}
        <aside className="trk-right-drawer" aria-label="Trip and Vehicle Details">
          {/* Exact Vector Header Bar: Location Pin tab + Cloud/OBD tab + Right Settings Gear */}
          <div className="trk-drawer-header">
            <div className="flex items-end gap-1">
              <button
                type="button"
                className={`trk-dtab${drawerTab === "overview" ? " is-active" : ""}`}
                onClick={() => setDrawerTab("overview")}
                title="Trip & Vehicle Overview"
              >
                <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                  <path d="M10 2.5a5 5 0 0 0-5 5c0 3.7 5 9.5 5 9.5s5-5.8 5-9.5a5 5 0 0 0-5-5zm0 6.8a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z" />
                </svg>
              </button>
              <button
                type="button"
                className={`trk-dtab${drawerTab === "engine" ? " is-active" : ""}`}
                onClick={() => setDrawerTab("engine")}
                title="Engine Parameters (OBD/EV)"
              >
                <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor">
                  <path d="M5.5 14h9a3 3 0 0 0 .4-5.97A4.5 4.5 0 0 0 6.2 7.2 3.2 3.2 0 0 0 5.5 14z" />
                </svg>
              </button>
            </div>
            <button
              type="button"
              className="trk-drawer-gear"
              title="Widget Settings"
              aria-label="Widget Settings"
            >
              <Settings className="w-3.5 h-3.5 text-white" />
            </button>
          </div>

          {leftTab === "shuttle" && selectedShuttleTrip && drawerTab === "overview" && (
            <div className="trk-drawer-scroll">
              {selectedShuttleRun && (
                <div className="trk-detail-card">
                  <div className="font-semibold text-[12px] text-[#222] mb-1">
                    {selectedShuttleRun.regNo}
                  </div>

                  {/* Shuttle Bus Illustration */}
                  <div className="flex justify-center my-1">
                    <img
                      src="/sb-assets/images/shuttle_bus_card.jpg"
                      alt={`Shuttle ${selectedShuttleRun.regNo}`}
                      className="h-[82px] w-auto object-contain"
                    />
                  </div>

                  {/* Tinted Status Strip */}
                  <div className="trk-status-strip">
                    <span
                      className={
                        !selectedShuttleRun.vehOnline
                          ? "trk-pill-blue"
                          : selectedShuttleRun.speed > 0
                          ? "trk-pill-green"
                          : "trk-pill-red"
                      }
                    >
                      {!selectedShuttleRun.vehOnline
                        ? "InActive"
                        : selectedShuttleRun.speed > 0
                        ? "Running"
                        : "Stopped"}
                    </span>
                    <span className="text-[11px] font-semibold text-[#333] tabular-nums">
                      {selectedShuttleRun.duration}
                    </span>
                  </div>

                  <div className="trk-odo-row">
                    {"0098459".split("").map((d, i) => (
                      <span key={i}>{d}</span>
                    ))}
                  </div>

                  <div className="trk-kv">
                    <span>Driver</span>
                    <strong className="inline-flex items-center gap-1">
                      {selectedShuttleRun.driver}
                      <Pencil className="w-2.5 h-2.5 text-[#555] cursor-pointer" />
                    </strong>
                  </div>
                  <div className="trk-kv">
                    <span>Mobile</span>
                    <strong>{selectedShuttleRun.mobile}</strong>
                  </div>
                  <div className="trk-kv">
                    <span>Seat Capacity</span>
                    <strong>
                      {selectedShuttleRun.seatCapacity ? String(selectedShuttleRun.seatCapacity) : "--"}
                    </strong>
                  </div>
                  <div className="trk-kv">
                    <span>Cycle</span>
                    <strong>{selectedShuttleRun.currentCycleLabel.replace(/>/g, "→")}</strong>
                  </div>

                  {/* 5-Icon Solid Filled Quick Action Bar */}
                  <div className="trk-vehicle-action-bar">
                    <button
                      type="button"
                      title="Follow Vehicle"
                      onClick={() => mapRef.current?.setView(selectedShuttleRun.coords, 15, { animate: true })}
                    >
                      <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                        <path d="M10 4.5C5.5 4.5 2 10 2 10s3.5 5.5 8 5.5 8-5.5 8-5.5-3.5-5.5-8-5.5zm0 8.5a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      title="Playback"
                      onClick={() =>
                        setPlaybackTarget({
                          tripName: selectedShuttleTrip.name,
                          regNo: selectedShuttleRun.regNo,
                          cycles: selectedShuttleRun.cycles.map((c) => c.cycleNo),
                          selectedCycle: "all",
                        })
                      }
                    >
                      <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                        <path d="M14.5 2.5a2.5 2.5 0 1 0 2.1 3.8l-6.1 3.4a2.5 2.5 0 0 0 0 0.6l6.1 3.4a2.5 2.5 0 1 0-.9 1.6l-6.1-3.4a2.5 2.5 0 1 1 0-3.8l6.1-3.4a2.5 2.5 0 0 0 1.2-2.2z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      title="Show Checkpoint List"
                      onClick={() => setShuttleCpOpen(true)}
                    >
                      <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                        <path d="M17.8 2.2L2.5 8.8l5.8 2.4 2.4 5.8 7.1-14.8z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      title="Driver Info"
                    >
                      <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                        <circle cx="10" cy="6.2" r="3.2" />
                        <path d="M4 16.5c0-3 2.6-4.8 6-4.8s6 1.8 6 4.8H4z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      title="Force Complete"
                      onClick={() => setForceCompleteTarget({ trip: selectedShuttleTrip, run: selectedShuttleRun })}
                    >
                      <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                        <path d="M2.5 9.5h3v7.5h-3V9.5zm4.5 0l3.2-6a1.5 1.5 0 0 1 2.7 1v3.5h3.2a1.4 1.4 0 0 1 1.3 1.8l-1.4 5.5A1.8 1.8 0 0 1 14.3 17H7V9.5z" />
                      </svg>
                    </button>
                  </div>
                </div>
              )}

              {(() => {
                const activeScheduleStatus = selectedShuttleRun
                  ? selectedShuttleRun.status
                  : selectedShuttleTrip.vehicleRuns.some((v) => v.status === "ongoing")
                  ? "ongoing"
                  : selectedShuttleTrip.vehicleRuns.some((v) => v.status === "delayed")
                  ? "delayed"
                  : selectedShuttleTrip.vehicleRuns.every((v) => v.status === "completed")
                  ? "completed"
                  : selectedShuttleTrip.vehicleRuns.every((v) => v.status === "not_started")
                  ? "not_started"
                  : "scheduled";
                const tripStatusLabel =
                  activeScheduleStatus === "ongoing"
                    ? "Ongoing"
                    : activeScheduleStatus === "delayed"
                    ? "Delayed"
                    : activeScheduleStatus === "completed"
                    ? "Completed"
                    : activeScheduleStatus === "not_started"
                    ? "Not Started"
                    : activeScheduleStatus === "cancelled"
                    ? "Cancelled"
                    : "Scheduled";
                const tripStatusCls =
                  activeScheduleStatus === "ongoing"
                    ? "trk-pill-green"
                    : activeScheduleStatus === "delayed" || activeScheduleStatus === "not_started" || activeScheduleStatus === "cancelled"
                    ? "trk-pill-red"
                    : activeScheduleStatus === "completed"
                    ? "trk-pill-blue"
                    : "trk-pill-amber";
                const [shiftStart = "--", shiftEnd = "--"] = selectedShuttleTrip.shiftWindow.split(" - ");

                return (
                  <div className="trk-detail-card">
                    <div className="trk-card-head">
                      <span>Route Info</span>
                      <span className={tripStatusCls}>{tripStatusLabel}</span>
                    </div>
                    <div className="trk-kv">
                      <span>Route Information</span>
                      <strong>{selectedShuttleTrip.name}</strong>
                    </div>
                    <div className="trk-kv">
                      <span>Route Type</span>
                      <strong>SHUTTLE</strong>
                    </div>
                    <div className="trk-kv">
                      <span>Creation</span>
                      <strong>{selectedShuttleTrip.creationMode}</strong>
                    </div>
                    <div className="trk-kv">
                      <span>Route</span>
                      <strong className="text-[#1542b7] underline">{selectedShuttleTrip.routeName}</strong>
                    </div>
                    <div className="trk-kv">
                      <span>School(s)</span>
                      <strong title={selectedShuttleTrip.schoolsList.join(", ")}>
                        {selectedShuttleTrip.schoolsList.length}
                      </strong>
                    </div>
                    <div className="trk-kv">
                      <span>Attendant</span>
                      <strong>{selectedShuttleRun ? selectedShuttleRun.attendant : "NA"}</strong>
                    </div>
                    <div className="trk-kv">
                      <span>Est Start</span>
                      <strong>{selectedShuttleRun ? selectedShuttleRun.estStart : shiftStart}</strong>
                    </div>
                    <div className="trk-kv">
                      <span>Est End</span>
                      <strong>{selectedShuttleRun ? selectedShuttleRun.estEnd : shiftEnd}</strong>
                    </div>
                    <div className="trk-kv">
                      <span>Actual Start</span>
                      <strong>{selectedShuttleRun ? selectedShuttleRun.actualStart : "--"}</strong>
                    </div>
                    <div className="trk-kv">
                      <span>Actual End</span>
                      <strong>{selectedShuttleRun ? selectedShuttleRun.actualEnd : "--"}</strong>
                    </div>
                    <div className="trk-kv">
                      <span>Grace Cut-off</span>
                      <strong className="text-[#9a3412]">{selectedShuttleTrip.graceCutoff}</strong>
                    </div>
                    <div className="trk-kv">
                      <span>Route Duration</span>
                      <strong>{selectedShuttleRun ? selectedShuttleRun.duration : "--"}</strong>
                    </div>
                    <div className="trk-kv">
                      <span>Total Distance</span>
                      <strong>{selectedShuttleRun ? selectedShuttleRun.distance : "--"}</strong>
                    </div>
                    <div className="trk-kv">
                      <span>Validity</span>
                      <strong>{selectedShuttleTrip.validity || "--"}</strong>
                    </div>
                    <button
                      type="button"
                      className="trk-card-footer-btn"
                      onClick={() => setShuttleCpOpen((p) => !p)}
                    >
                      {shuttleCpOpen ? "▼ Hide Checkpoint List" : "▶ Show Checkpoint List"}
                    </button>
                  </div>
                );
              })()}

              {(() => {
                const targetRuns = selectedShuttleRun
                  ? [selectedShuttleRun]
                  : selectedShuttleTrip.vehicleRuns;
                const cardAlerts: ShuttleAlertEntry[] = targetRuns.flatMap((vr) =>
                  (vr.alerts || []).map((al) => ({
                    ...al,
                    regNo: selectedShuttleRun ? undefined : vr.regNo,
                  }))
                );
                const targetVehId = selectedShuttleRun?.id || selectedShuttleTrip.vehicleRuns[0]?.id;

                return (
                  <ShuttleAlertCard
                    alerts={cardAlerts}
                    onAddAlert={(newAl) => {
                      if (!targetVehId) return;
                      setShuttleTrips((prev) =>
                        prev.map((t) =>
                          t.id !== selectedShuttleTrip.id
                            ? t
                            : {
                                ...t,
                                vehicleRuns: t.vehicleRuns.map((vr) =>
                                  vr.id !== targetVehId
                                    ? vr
                                    : { ...vr, alerts: [newAl, ...(vr.alerts || [])] }
                                ),
                              }
                        )
                      );
                      showToast(`Alert "${newAl.type}" added.`);
                    }}
                  />
                );
              })()}
            </div>
          )}

          {leftTab === "trips" && selectedTrip && drawerTab === "overview" && (
            <div className="trk-drawer-scroll">
              {/* 1. Vehicle Card (With Yellow School Bus Photo + Tinted Status Strip + 5-Icon Bar) */}
              <div className="trk-detail-card">
                <div className="font-semibold text-[12px] text-[#222] mb-1">
                  {selectedTrip.vehicle}
                </div>

                {/* Yellow 3/4 School Bus Illustration */}
                <SchoolBusSvg />

                {/* Tinted Status Strip */}
                <div className="trk-status-strip">
                  <span className={selectedTrip.vehOnline ? "trk-pill-green" : "trk-pill-blue"}>
                    {selectedTrip.vehOnline ? "Running" : "InActive"}
                  </span>
                  <span className="text-[11px] font-semibold text-[#333] tabular-nums">
                    {selectedTrip.vehTime}
                  </span>
                </div>

                <div className="trk-kv">
                  <span>Current Trip</span>
                  <strong>{selectedTrip.currTrip}</strong>
                </div>

                <div className="trk-odo-row">
                  {selectedTrip.odometer.split("").map((d, i) => (
                    <span key={i}>{d}</span>
                  ))}
                </div>

                <div className="trk-kv">
                  <span>Driver</span>
                  <strong className="inline-flex items-center gap-1">
                    {selectedTrip.driver}
                    <Pencil className="w-2.5 h-2.5 text-[#555] cursor-pointer" />
                  </strong>
                </div>
                <div className="trk-kv">
                  <span>Mobile</span>
                  <strong>{selectedTrip.mobile}</strong>
                </div>
                <div className="trk-kv">
                  <span>Seat Capacity</span>
                  <strong>--</strong>
                </div>

                {/* 5-Icon Solid Filled Quick Action Bar */}
                <div className="trk-vehicle-action-bar">
                  <button type="button" title="Follow Vehicle">
                    <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                      <path d="M10 4.5C5.5 4.5 2 10 2 10s3.5 5.5 8 5.5 8-5.5 8-5.5-3.5-5.5-8-5.5zm0 8.5a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" />
                    </svg>
                  </button>
                  <button type="button" title="Share Live Location">
                    <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                      <path d="M14.5 2.5a2.5 2.5 0 1 0 2.1 3.8l-6.1 3.4a2.5 2.5 0 0 0 0 0.6l6.1 3.4a2.5 2.5 0 1 0-.9 1.6l-6.1-3.4a2.5 2.5 0 1 1 0-3.8l6.1-3.4a2.5 2.5 0 0 0 1.2-2.2z" />
                    </svg>
                  </button>
                  <button type="button" title="Navigate">
                    <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                      <path d="M17.8 2.2L2.5 8.8l5.8 2.4 2.4 5.8 7.1-14.8z" />
                    </svg>
                  </button>
                  <button type="button" title="Driver Info">
                    <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                      <circle cx="10" cy="6.2" r="3.2" />
                      <path d="M4 16.5c0-3 2.6-4.8 6-4.8s6 1.8 6 4.8H4z" />
                    </svg>
                  </button>
                  <button type="button" title="Rating / Feedback">
                    <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
                      <path d="M2.5 9.5h3v7.5h-3V9.5zm4.5 0l3.2-6a1.5 1.5 0 0 1 2.7 1v3.5h3.2a1.4 1.4 0 0 1 1.3 1.8l-1.4 5.5A1.8 1.8 0 0 1 14.3 17H7V9.5z" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* 2. Complete Trip Info Card */}
              <div className="trk-detail-card">
                <div className="trk-card-head">
                  <span>Trip Info</span>
                  <span
                    className={
                      selectedTrip.status === "running"
                        ? "trk-pill-green"
                        : selectedTrip.status === "fail"
                        ? "trk-pill-red"
                        : "trk-pill-amber"
                    }
                  >
                    {selectedTrip.status.toUpperCase()}
                  </span>
                </div>
                <div className="trk-kv"><span>Trip Information</span><strong>{selectedTrip.name}</strong></div>
                {selectedTrip.onTime && (
                  <div className="trk-kv">
                    <span>Trip Start Status</span>
                    <span className="trk-pill-green">Start On Time</span>
                  </div>
                )}
                <div className="trk-kv"><span>Trip Type</span><strong>{selectedTrip.tripTypeLabel}</strong></div>
                <div className="trk-kv"><span>Driver</span><strong className="cursor-pointer">{selectedTrip.driver.slice(0, 10)}... ›</strong></div>
                <div className="trk-kv"><span>Attendant</span><strong className="cursor-pointer">Ravi Verma ›</strong></div>
                <div className="trk-kv"><span>Est Start</span><strong>{selectedTrip.estStart}</strong></div>
                <div className="trk-kv"><span>Est End</span><strong>{selectedTrip.estEnd}</strong></div>
                <div className="trk-kv"><span>Actual Start</span><strong>{selectedTrip.actualStart}</strong></div>
                <div className="trk-kv"><span>Actual End</span><strong>--</strong></div>
                <div className="trk-kv"><span>Trip Duration</span><strong>{selectedTrip.duration}</strong></div>
                <div className="trk-kv"><span>Total Distance</span><strong>{selectedTrip.distance}</strong></div>
                <div className="trk-kv"><span>Validity</span><strong>--</strong></div>
                <div className="trk-kv">
                  <span>Seat Utilisation</span>
                  <div className="flex flex-col items-end gap-0.5">
                    <strong className="text-[#1a66cc]">{selectedTrip.studentsTotal}</strong>
                    <span className="trk-under-limit-pill">Under limit</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="trk-card-footer-btn"
                  onClick={() => setCpDrawerOpen((p) => !p)}
                >
                  {cpDrawerOpen ? "▼ Hide Checkpoint List" : "▶ Show Checkpoint List"}
                </button>
              </div>

              {/* 3. Number Of Trips Card (With EST/ACT Timelines + Mini Bus Icon) */}
              {(() => {
                const vehicleTrips = LIVE_TRIPS_DATA.filter((t) => t.vehicle === selectedTrip.vehicle);
                return (
                  <div className="trk-detail-card">
                    <div
                      className="trk-card-head cursor-pointer"
                      onClick={() => setTripsListExpanded((p) => !p)}
                    >
                      <span>Number Of Trips &nbsp;<strong>{vehicleTrips.length}</strong></span>
                      {tripsListExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5 text-[#444]" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-[#444]" />
                      )}
                    </div>

                    {tripsListExpanded && (
                      <div className="space-y-2">
                        {vehicleTrips.map((vt) => (
                          <div
                            key={vt.id}
                            className="trk-mini-trip"
                            onClick={() => setSelectedTripId(vt.id)}
                          >
                            <div className="flex justify-between items-center gap-1">
                              <strong className="text-[11px] text-[#222] truncate">{vt.name}</strong>
                              <span
                                className={
                                  vt.status === "running"
                                    ? "trk-pill-green shrink-0"
                                    : vt.status === "fail"
                                    ? "trk-pill-red shrink-0"
                                    : "trk-pill-amber shrink-0"
                                }
                              >
                                {vt.status.charAt(0).toUpperCase() + vt.status.slice(1)}
                              </span>
                            </div>
                            <div className="text-[9.5px] font-bold text-[#158a24] my-0.5">{vt.tripTypeLabel}</div>
                            <div className="trk-mini-tl">
                              <span><b className="text-[#1f5fd6]">EST</b> {vt.estStart.split(" ").slice(1).join(" ")}</span>
                              <span className="trk-tl-dots" />
                              <MiniBusIcon />
                              <span className="trk-tl-dots" />
                              <span>{vt.estEnd.split(" ").slice(1).join(" ")}</span>
                            </div>
                            <div className="trk-mini-tl">
                              <span><b className="text-[#1f5fd6]">ACT</b> {vt.actualStart === "--" ? "--" : vt.actualStart.split(" ").slice(1).join(" ")}</span>
                              <span className="trk-tl-dots" />
                              {vt.status === "running" && (
                                <>
                                  <MiniBusIcon />
                                  <span className="trk-tl-dots" />
                                </>
                              )}
                              <span>{vt.status === "running" ? vt.timestamp.split(" ").slice(1, 3).join(" ") : "--"}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 4. Student Attendance */}
              <div className="trk-detail-card">
                <div className="trk-card-head"><span>Student Attendance</span></div>
                <div className="trk-kv"><span>Total</span><strong>{selectedTrip.studentsTotal}</strong></div>
                <div className="trk-kv"><span className="text-emerald-700">Present</span><strong className="text-emerald-700">0</strong></div>
                <div className="trk-kv"><span className="text-red-600">Absent</span><strong className="text-red-600">0</strong></div>
              </div>

              {/* 5. Attendant Information */}
              <div className="trk-detail-card">
                <div className="trk-card-head"><span>Attendant Information</span></div>
                <div className="trk-kv"><span>Attendant</span><strong>Ravi Verma</strong></div>
                <div className="trk-kv"><span>RFID Number</span><strong>--</strong></div>
                <div className="trk-kv"><span>Mobile</span><strong>85675675</strong></div>
              </div>

              {/* 6. Location */}
              <div className="trk-detail-card">
                <div className="trk-card-head"><span>Location</span></div>
                <p className="text-[10px] text-slate-600 leading-snug mb-1">{selectedTrip.location}</p>
                <div className="text-[10px] font-semibold text-[#234292]">
                  {(livePositions[selectedTrip.id]?.coords[0] ?? selectedTrip.coords[0]).toFixed(5)},{" "}
                  {(livePositions[selectedTrip.id]?.coords[1] ?? selectedTrip.coords[1]).toFixed(5)}
                </div>
              </div>

              {/* 7. Today Activity */}
              <div className="trk-detail-card">
                <div className="trk-card-head"><span>Today Activity (313 km)</span></div>
                <div className="trk-kv"><span>Running</span><strong className="text-emerald-700">11:29 hrs</strong></div>
                <div className="trk-kv"><span>Idle</span><strong className="text-amber-600">00:01 hrs</strong></div>
                <div className="trk-kv"><span>Stop</span><strong className="text-red-600">00:00 hrs</strong></div>
                <div className="trk-kv"><span>Inactive</span><strong className="text-blue-600">00:00 hrs</strong></div>
                <div className="trk-kv"><span>Work Hour</span><strong>11:29 hrs</strong></div>
              </div>

              {/* 8. Fuel */}
              <div className="trk-detail-card text-center">
                <div className="trk-card-head"><span>Fuel</span></div>
                <div className="text-[14px] font-bold my-1">NA</div>
                <div className="text-[9.5px] text-slate-500">Due to 0 hrs idling</div>
              </div>

              {/* 9. Avg / Max Speed */}
              <div className="grid grid-cols-2 gap-1.5">
                <div className="rounded p-2 text-center text-white bg-gradient-to-br from-[#2d73d2] to-[#1d4fa8]">
                  <div className="text-[9px] opacity-90">Avg Speed</div>
                  <div className="text-[11px] font-bold">{selectedTrip.avgSpeed}</div>
                </div>
                <div className="rounded p-2 text-center text-white bg-gradient-to-br from-[#f25f5c] to-[#d63031]">
                  <div className="text-[9px] opacity-90">Max Speed</div>
                  <div className="text-[11px] font-bold">{selectedTrip.maxSpeed}</div>
                </div>
              </div>

              {/* 10. Alert */}
              <div className="trk-detail-card">
                <div className="trk-card-head"><span>Alert</span><strong className="text-red-600">38 ›</strong></div>
                <div className="text-[9.5px] text-slate-700 space-y-1">
                  <div>Over Speed <span className="text-slate-400">• 18 min ago</span></div>
                  <div>Route deviated <span className="text-slate-400">• 39 min ago</span></div>
                </div>
              </div>

              {/* 11. Temperature */}
              <div className="rounded p-2.5 text-white text-[10px] font-semibold bg-gradient-to-br from-[#3c424d] to-[#262b33]">
                No Temperature Sensor Found
              </div>

              {/* 12–16. GPS, Network, ADAS, DMS */}
              <div className="trk-detail-card">
                <div className="trk-card-head"><span>GPS &amp; Network</span></div>
                <div className="trk-kv"><span>Int Battery</span><strong>29.30</strong></div>
                <div className="trk-kv"><span>Satellite</span><strong>15</strong></div>
                <div className="trk-kv"><span>Ext Power</span><strong>1.00 V</strong></div>
                <div className="trk-kv"><span>GSM / Cell Id</span><strong>NA / 0</strong></div>
                <div className="trk-kv"><span>ADAS / DMS</span><strong>0 / 0</strong></div>
              </div>
            </div>
          )}

          {selectedTrip && drawerTab === "engine" && (
            <div className="trk-drawer-scroll">
              <div className="trk-detail-card">
                <div className="trk-card-head"><span>Engine Parameters (58)</span></div>
                {ENGINE_OBD_PARAMS.map(([k, v]) => (
                  <div key={k} className="trk-kv">
                    <span className="truncate max-w-[100px]" title={k}>{k}</span>
                    <strong>{v}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </main>

      <Dialog open={!!forceCompleteTarget} onOpenChange={(o) => !o && setForceCompleteTarget(null)}>
        <DialogContent className="routes-modal-content max-w-sm">
          <DialogHeader>
            <DialogTitle>Force Complete Vehicle Run</DialogTitle>
            <DialogDescription>
              Force complete vehicle <strong>{forceCompleteTarget?.run.regNo}</strong> on trip{" "}
              <strong>{forceCompleteTarget?.trip.name}</strong>? Cycles done:{" "}
              <strong>{forceCompleteTarget?.run.cyclesDone}</strong>. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-3 gap-2">
            <Button variant="outline" onClick={() => setForceCompleteTarget(null)} className="h-7 text-xs rounded-none">
              Cancel
            </Button>
            <Button onClick={handleConfirmForceComplete} className="h-7 text-xs rounded-none bg-[#234292] text-white">
              Confirm Force Complete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!playbackTarget} onOpenChange={(o) => !o && setPlaybackTarget(null)}>
        <DialogContent className="routes-modal-content max-w-sm">
          <DialogHeader>
            <DialogTitle>Playback — {playbackTarget?.regNo}</DialogTitle>
            <DialogDescription>
              Replay recorded GPS telemetry for <strong>{playbackTarget?.tripName}</strong>.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 text-[11px] flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <label className="font-semibold">Cycle Selection:</label>
              <select
                value={playbackTarget?.selectedCycle || "all"}
                onChange={(e) =>
                  setPlaybackTarget((prev) => (prev ? { ...prev, selectedCycle: e.target.value } : null))
                }
                className="border border-[#cfd4dd] px-2 py-1 text-[11px]"
              >
                <option value="all">All Cycles</option>
                {playbackTarget?.cycles.map((c) => (
                  <option key={c} value={String(c)}>Cycle {c}</option>
                ))}
              </select>
            </div>
            <div className="bg-[#f5f7fb] border border-[#dce1eb] p-2.5 text-[10.5px] text-[#333]">
              Vehicle telemetry loaded (speed, stops, outbound/return legs). Ready to replay on map.
            </div>
          </div>
          <DialogFooter className="mt-2 gap-2">
            <Button variant="outline" onClick={() => setPlaybackTarget(null)} className="h-7 text-xs rounded-none">
              Close
            </Button>
            <Button
              onClick={() => {
                showToast(
                  `Playback started for ${playbackTarget?.regNo} (${
                    playbackTarget?.selectedCycle === "all" ? "All Cycles" : `Cycle ${playbackTarget?.selectedCycle}`
                  }).`
                );
                setPlaybackTarget(null);
              }}
              className="h-7 text-xs rounded-none bg-[#234292] text-white"
            >
              Start Playback
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export interface GenericShuttleCycle {
  cycleNo: number;
  outboundEstAct: string;
  returnEstAct: string;
  status: string;
}

export interface GenericShuttleCheckpointVisit {
  stop: string;
  dir: "Out" | "Ret";
  eta: string;
  ata: string;
  variance: string;
  status: "on-time" | "delayed" | "missed" | "upcoming";
  coords: [number, number];
}

export interface GenericShuttleStop {
  index: string;
  name: string;
  coords: [number, number];
}

export interface FormattedShuttleCpRow {
  index: string;
  checkpoint: string;
  address: string;
  dir: "Out" | "Ret";
  directionFull: string;
  status: "on-time" | "delayed" | "missed" | "upcoming";
  statusLabel: string;
  arrivalTime: string;
  departTime: string;
  actualHalt: string;
  coords: [number, number];
}

export interface ShuttleCpSummaryData {
  rows: FormattedShuttleCpRow[];
  outboundStartTime: string;
  outboundEndTime: string;
  returnStartTime: string;
  returnEndTime: string;
  cycleStatus:
    | "Completed"
    | "Running"
    | "Upcoming"
    | "Partial"
    | "Not Completed"
    | "Returned"
    | "Outbound"
    | "Incomplete";
  cycleStatusLabel: string;
  visitedCount: number;
  upcomingCount: number;
  missedCount: number;
}

function getSantoDomingoAddress(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("bandera")) {
    return "Av. 27 de Febrero esq. Av. Gregorio Luperón, Plaza de la Bandera, Santo Domingo, 10114, Dominican Republic";
  }
  if (lower.includes("núñez") || lower.includes("nunez")) {
    return "Av. 27 de Febrero esq. Av. Núñez de Cáceres, Los Prados, Santo Domingo, 10130, Dominican Republic";
  }
  if (lower.includes("churchill") || lower.includes("piantini")) {
    return "Av. Winston Churchill esq. C/ Gustavo Mejía Ricart, Piantini, Santo Domingo, 10127, Dominican Republic";
  }
  if (lower.includes("mejía") || lower.includes("mejia") || lower.includes("tiradentes")) {
    return "Av. Gustavo Mejía Ricart esq. Av. Tiradentes, Ensanche Naco, Santo Domingo, 10122, Dominican Republic";
  }
  if (lower.includes("olímpico") || lower.includes("olimpico") || lower.includes("carol morgan")) {
    return "Av. 27 de Febrero esq. Av. Máximo Gómez, Centro Olímpico, Santo Domingo, 10105, Dominican Republic";
  }
  if (lower.includes("kennedy") || lower.includes("carrefour")) {
    return "Autopista Duarte Km 10.5, Av. John F. Kennedy, Santo Domingo, 10602, Dominican Republic";
  }
  if (lower.includes("ágora") || lower.includes("agora") || lower.includes("lincoln")) {
    return "Av. John F. Kennedy esq. Av. Abraham Lincoln, Ensanche Kennedy, Santo Domingo, 10129, Dominican Republic";
  }
  if (lower.includes("malecón") || lower.includes("malecon") || lower.includes("washington")) {
    return "Av. George Washington (Malecón), Zona Universitaria, Santo Domingo, 10103, Dominican Republic";
  }
  return `${name}, Distrito Nacional, Santo Domingo, Dominican Republic`;
}

function formatFullTimestamp(hhmm?: string, addSeconds = 0): string | null {
  if (!hhmm || hhmm === "--" || hhmm.trim() === "") return null;
  const match = hhmm.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return null;
  const baseSecs =
    parseInt(match[1], 10) * 3600 +
    parseInt(match[2], 10) * 60 +
    parseInt(match[3] || "0", 10) +
    addSeconds;
  const norm = ((baseSecs % 86400) + 86400) % 86400;
  const h24 = Math.floor(norm / 3600);
  const m = String(Math.floor((norm % 3600) / 60)).padStart(2, "0");
  const s = String(norm % 60).padStart(2, "0");
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const hh = String(h12).padStart(2, "0");
  return `04-12-2026 ${hh}:${m}:${s} ${period}`;
}

function addMinutesToHHMM(hhmm: string, delta: number): string {
  const match = hhmm.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return hhmm;
  const total = parseInt(match[1], 10) * 60 + parseInt(match[2], 10) + delta;
  const h = Math.floor(((total % 1440) + 1440) % 1440 / 60);
  const m = ((total % 60) + 60) % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function parseStopLabel(rawStop: string): { index: string; checkpoint: string } {
  const trimmed = rawStop.trim();
  const match = trimmed.match(/^([A-Za-z0-9]+)\s+(.+)$/);
  if (match && (match[1] === "S" || match[1] === "E" || /^\d+$/.test(match[1]))) {
    return { index: match[1], checkpoint: match[2].trim() };
  }
  return { index: "-", checkpoint: trimmed };
}

export function buildShuttleCpSummary(
  stops: GenericShuttleStop[],
  cycles: GenericShuttleCycle[] | undefined,
  checkpointsByCycle: Record<number, GenericShuttleCheckpointVisit[]> | undefined,
  selectedCycleNo: number,
  lang: "en" | "es" = "en",
  mode: "v1" | "v2" = "v1"
): ShuttleCpSummaryData {
  const cycleRec = cycles?.find((c) => c.cycleNo === selectedCycleNo);
  let rawRows: GenericShuttleCheckpointVisit[] = [];

  if (checkpointsByCycle && checkpointsByCycle[selectedCycleNo]?.length) {
    rawRows = checkpointsByCycle[selectedCycleNo];
  } else {
    // Synthesize outbound + return leg rows for cycles without explicit mock overrides
    const isCompleted = cycleRec?.status === "Completed" || cycleRec?.status === "Returned";
    const isOutboundOnly = cycleRec?.status === "Outbound";
    const isFailed =
      cycleRec?.status === "Not Completed" ||
      cycleRec?.status === "Partial" ||
      cycleRec?.status === "Incomplete";
    const outActBase = cycleRec?.outboundEstAct?.split("/")?.[1]?.trim();
    const outEstBase = cycleRec?.outboundEstAct?.split("/")?.[0]?.trim() || "06:30";
    const retActBase = cycleRec?.returnEstAct?.split("/")?.[1]?.trim();
    const retEstBase = cycleRec?.returnEstAct?.split("/")?.[0]?.trim() || "07:00";

    const outRows: GenericShuttleCheckpointVisit[] = stops.map((st, idx) => {
      const hasTime = (isCompleted || isOutboundOnly) && outActBase && outActBase !== "--";
      return {
        stop: `${st.index} ${st.name}`,
        dir: "Out",
        eta: addMinutesToHHMM(outEstBase, idx * 7),
        ata: hasTime ? addMinutesToHHMM(outActBase, idx * 7) : "--",
        variance: hasTime ? "+1" : "--",
        status: hasTime ? "on-time" : isFailed ? "missed" : "upcoming",
        coords: st.coords,
      };
    });

    const retStops = [...stops].reverse().slice(1);
    const retRows: GenericShuttleCheckpointVisit[] = retStops.map((st, idx) => {
      const hasTime = isCompleted && retActBase && retActBase !== "--";
      return {
        stop: `${st.index} ${st.name}`,
        dir: "Ret",
        eta: addMinutesToHHMM(retEstBase, (idx + 1) * 7),
        ata: hasTime ? addMinutesToHHMM(retActBase, (idx + 1) * 7) : "--",
        variance: hasTime ? "+1" : "--",
        status: hasTime ? "on-time" : isFailed ? "missed" : "upcoming",
        coords: st.coords,
      };
    });

    rawRows = [...outRows, ...retRows];
  }

  const HALT_DURATIONS_SEC = [75, 52, 68, 95, 60, 48, 80];

  const rows: FormattedShuttleCpRow[] = rawRows.map((row, idx) => {
    const { index, checkpoint } = parseStopLabel(row.stop);
    const fullArrival = formatFullTimestamp(row.ata);
    const haltSec = fullArrival ? HALT_DURATIONS_SEC[idx % HALT_DURATIONS_SEC.length] : 0;
    const fullDepart = fullArrival ? formatFullTimestamp(row.ata, haltSec) : null;
    const actualHalt = fullArrival
      ? `${String(Math.floor(haltSec / 60)).padStart(2, "0")}:${String(haltSec % 60).padStart(2, "0")}`
      : "00:00";

    const statusLabel =
      row.status === "on-time"
        ? lang === "es"
          ? "Visitado"
          : "Visited"
        : row.status === "delayed"
        ? lang === "es"
          ? "Retrasado"
          : "Delayed"
        : row.status === "missed"
        ? lang === "es"
          ? "Omitido"
          : "Missed"
        : lang === "es"
        ? "Pendiente"
        : "Upcoming";

    const directionFull =
      row.dir === "Out"
        ? lang === "es"
          ? "Punto Inicial → Punto Final"
          : "Start Point → End Point"
        : lang === "es"
        ? "Punto Final → Punto Inicial"
        : "End Point → Start Point";

    return {
      index,
      checkpoint,
      address: getSantoDomingoAddress(checkpoint),
      dir: row.dir,
      directionFull,
      status: row.status,
      statusLabel,
      arrivalTime: fullArrival || "--",
      departTime: fullDepart || "--",
      actualHalt,
      coords: row.coords,
    };
  });

  const outRows = rows.filter((r) => r.dir === "Out");
  const retRows = rows.filter((r) => r.dir === "Ret");

  const outFirst = outRows[0];
  const outLast = outRows[outRows.length - 1];
  const retLast = retRows[retRows.length - 1];
  const retHasStarted = retRows.some((r) => r.arrivalTime !== "--");

  const outboundStartTime = outFirst && outFirst.arrivalTime !== "--" ? outFirst.arrivalTime : "00:00:00";
  const outboundEndTime = outLast && outLast.arrivalTime !== "--" ? outLast.arrivalTime : "00:00:00";
  const returnStartTime =
    retHasStarted && outboundEndTime !== "00:00:00" ? outboundEndTime : "00:00:00";
  const returnEndTime = retLast && retLast.arrivalTime !== "--" ? retLast.arrivalTime : "00:00:00";

  const visitedCount = rows.filter((r) => r.status === "on-time" || r.status === "delayed").length;
  const upcomingCount = rows.filter((r) => r.status === "upcoming").length;
  const missedCount = rows.filter((r) => r.status === "missed").length;

  if (mode === "v2") {
    let cycleStatus: "Returned" | "Outbound" | "Incomplete" = "Incomplete";
    if (
      cycleRec?.status === "Returned" ||
      cycleRec?.status === "Outbound" ||
      cycleRec?.status === "Incomplete"
    ) {
      cycleStatus = cycleRec.status;
    } else if (returnEndTime !== "00:00:00") {
      cycleStatus = "Returned";
    } else if (outboundEndTime !== "00:00:00") {
      cycleStatus = "Outbound";
    } else {
      cycleStatus = "Incomplete";
    }

    const cycleStatusLabel =
      lang === "es"
        ? cycleStatus === "Returned"
          ? "Retornado"
          : cycleStatus === "Outbound"
          ? "Ida"
          : "Incompleto"
        : cycleStatus;

    return {
      rows,
      outboundStartTime,
      outboundEndTime,
      returnStartTime,
      returnEndTime,
      cycleStatus,
      cycleStatusLabel,
      visitedCount,
      upcomingCount,
      missedCount,
    };
  }

  let cycleStatus: "Completed" | "Running" | "Upcoming" | "Partial" | "Not Completed" = "Running";
  if (
    cycleRec?.status === "Completed" ||
    cycleRec?.status === "Running" ||
    cycleRec?.status === "Upcoming" ||
    cycleRec?.status === "Partial" ||
    cycleRec?.status === "Not Completed"
  ) {
    cycleStatus = cycleRec.status;
  } else if (returnEndTime !== "00:00:00" && missedCount === 0 && upcomingCount === 0) {
    cycleStatus = "Completed";
  } else if (visitedCount === 0 && missedCount === 0) {
    cycleStatus = "Upcoming";
  } else if (missedCount > 0 && visitedCount === 0) {
    cycleStatus = "Not Completed";
  } else if (missedCount > 0) {
    cycleStatus = "Partial";
  }

  const cycleStatusLabel =
    lang === "es"
      ? cycleStatus === "Completed"
        ? "Completado"
        : cycleStatus === "Running"
        ? "En curso"
        : cycleStatus === "Upcoming"
        ? "Próximo"
        : cycleStatus === "Partial"
        ? "Parcial"
        : "No completado"
      : cycleStatus;

  return {
    rows,
    outboundStartTime,
    outboundEndTime,
    returnStartTime,
    returnEndTime,
    cycleStatus,
    cycleStatusLabel,
    visitedCount,
    upcomingCount,
    missedCount,
  };
}

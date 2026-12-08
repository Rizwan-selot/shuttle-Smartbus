export type Phase1V1ScheduleStatus =
  | "ongoing"
  | "completed"
  | "scheduled"
  | "delayed"
  | "not_started"
  | "cancelled";

export interface ShuttleCycleRecord {
  cycleNo: number;
  outboundEstAct: string;
  returnEstAct: string;
  status: "Returned" | "Outbound" | "Incomplete";
}

export interface ShuttleCheckpointVisit {
  stop: string;
  dir: "Out" | "Ret";
  eta: string;
  ata: string;
  variance: string;
  status: "on-time" | "delayed" | "missed" | "upcoming";
  coords: [number, number];
}

export interface ShuttleAlertRecord {
  id: string;
  type: string;
  detail: string;
  time: string;
  severity: "critical" | "warning";
}

export interface ShuttleVehicleRun {
  id: string;
  regNo: string;
  color: string;
  status: Phase1V1ScheduleStatus;
  tags: string[];
  alerts?: ShuttleAlertRecord[];
  currentCycleLabel: string;
  driver: string;
  attendant: string;
  mobile: string;
  seatCapacity: number;
  seatUsed: number;
  vehOnline: boolean;
  speed: number;
  lastUpdate: string;
  tripEndStatus: string;
  estStart: string;
  estEnd: string;
  actualStart: string;
  actualEnd: string;
  duration: string;
  distance: string;
  validity: string;
  coords: [number, number];
  actualOutboundPath?: [number, number][];
  actualReturnPath?: [number, number][];
  stats: [number, number, number, number, number, number];
  cyclesDone: number;
  cycles: ShuttleCycleRecord[];
  checkpointsByCycle?: Record<number, ShuttleCheckpointVisit[]>;
}

export interface ShuttleTripItem {
  id: string;
  school: string;
  schoolsList: string[];
  branch: string;
  name: string;
  sub: string;
  creationMode: "Route Master" | "Manual";
  routeCode: string;
  routeName: string;
  shiftWindow: string;
  graceCutoff: string;
  validity: string;
  allocatedStudents: number;
  studentsTotal: number;
  coords: [number, number];
  outboundPath: [number, number][];
  returnPath: [number, number][];
  stops: { index: string; name: string; coords: [number, number]; students: number }[];
  nearbySchools?: { name: string; nearStop: string; distanceLabel: string; coords: [number, number] }[];
  vehicleRuns: ShuttleVehicleRun[];
}

export const SHUTTLE_TRIPS_DATA: ShuttleTripItem[] = [
  {
    id: "shuttle-route-01",
    school: "Colegio Carol Morgan",
    schoolsList: ["Colegio Carol Morgan", "St. George School"],
    branch: "Multi-School Shuttle",
    name: "Route 01 Av. 27 de Febrero",
    sub: "Morning Shuttle 06:30 - 09:00",
    creationMode: "Route Master",
    routeCode: "RT-SD-01",
    routeName: "Route 01 – Av. 27 de Febrero",
    shiftWindow: "06:30 - 09:00",
    graceCutoff: "09:40 AM (+40 min grace)",
    validity: "11-06-2027",
    allocatedStudents: 84,
    studentsTotal: 96,
    coords: [18.4665, -69.9415],
    outboundPath: [
      [18.4508, -69.9735],
      [18.4518, -69.9688],
      [18.4535, -69.9636],
      [18.4556, -69.9582],
      [18.4580, -69.9522],
      [18.4606, -69.9462],
      [18.4626, -69.9412],
      [18.4658, -69.9422],
      [18.4690, -69.9432],
      [18.4718, -69.9440],
      [18.4730, -69.9392],
      [18.4742, -69.9344],
      [18.4754, -69.9296],
      [18.4724, -69.9284],
      [18.4694, -69.9272],
      [18.4708, -69.9228],
      [18.4722, -69.9184],
    ],
    returnPath: [
      [18.4716, -69.9182],
      [18.4702, -69.9226],
      [18.4688, -69.9270],
      [18.4718, -69.9282],
      [18.4748, -69.9294],
      [18.4736, -69.9342],
      [18.4724, -69.9390],
      [18.4712, -69.9438],
      [18.4684, -69.9430],
      [18.4652, -69.9420],
      [18.4620, -69.9410],
      [18.4600, -69.9460],
      [18.4574, -69.9520],
      [18.4550, -69.9580],
      [18.4529, -69.9634],
      [18.4512, -69.9686],
      [18.4502, -69.9733],
    ],
    stops: [
      { index: "S", name: "Plaza de la Bandera (Santo Domingo)", coords: [18.4508, -69.9735], students: 18 },
      { index: "1", name: "Av. Núñez de Cáceres", coords: [18.4580, -69.9522], students: 22 },
      { index: "2", name: "Av. Winston Churchill (Piantini)", coords: [18.4718, -69.9440], students: 20 },
      { index: "3", name: "Av. Gustavo Mejía Ricart / Tiradentes", coords: [18.4754, -69.9296], students: 24 },
      { index: "E", name: "Centro Olímpico / Carol Morgan Gate", coords: [18.4722, -69.9184], students: 0 },
    ],
    nearbySchools: [
      { name: "Escuela Primaria Las Caobas", nearStop: "S", distanceLabel: "620m", coords: [18.4555, -69.9718] },
      { name: "Colegio Carol Morgan", nearStop: "1", distanceLabel: "580m", coords: [18.4534, -69.9502] },
      { name: "St. George School", nearStop: "2", distanceLabel: "680m", coords: [18.4765, -69.9468] },
      { name: "Colegio Quisqueya", nearStop: "3", distanceLabel: "540m", coords: [18.4796, -69.9278] },
      { name: "Liceo Unión Panamericana", nearStop: "E", distanceLabel: "640m", coords: [18.4672, -69.9162] },
    ],
    vehicleRuns: [
      {
        id: "vr-i084521",
        regNo: "I084521",
        color: "#1a73e8",
        status: "delayed",
        tags: ["Delayed"],
        alerts: [
          {
            id: "v1-al-1",
            type: "Over-speed",
            detail: "86 km/h (>80 km/h) on Av. 27 de Febrero",
            time: "08:11 AM",
            severity: "critical",
          },
          {
            id: "v1-al-2",
            type: "Route deviation",
            detail: "Detoured 180m off return path near Piantini",
            time: "08:06 AM",
            severity: "warning",
          },
          {
            id: "v1-al-3",
            type: "Schedule delay",
            detail: "Not back at Point S by 08:40 AM (+40 min grace)",
            time: "08:41 AM",
            severity: "critical",
          },
        ],
        currentCycleLabel: "Cycle 2 · E → S",
        driver: "Carlos Martínez",
        attendant: "María Gómez",
        mobile: "+1 809-555-0142",
        seatCapacity: 42,
        seatUsed: 31,
        vehOnline: true,
        speed: 36,
        lastUpdate: "02-12-2026 08:41:22 AM",
        tripEndStatus: "Delayed",
        estStart: "07:00",
        estEnd: "08:25",
        actualStart: "06:59",
        actualEnd: "09:00",
        duration: "01:16",
        distance: "29.31 km",
        validity: "11-06-2027",
        coords: [18.4616, -69.9413],
        actualOutboundPath: [
          [18.4508, -69.9735],
          [18.4535, -69.9636],
          [18.4580, -69.9522],
          [18.4626, -69.9412],
          [18.4690, -69.9432],
          [18.4718, -69.9440],
          [18.4742, -69.9344],
          [18.4754, -69.9296],
          [18.4694, -69.9272],
          [18.4722, -69.9184],
        ],
        actualReturnPath: [
          [18.4716, -69.9182],
          [18.4688, -69.9270],
          [18.4748, -69.9294],
          [18.4712, -69.9438],
          [18.4620, -69.9410],
        ],
        stats: [4, 0, 2, 0, 0, 31],
        cyclesDone: 2,
        cycles: [
          { cycleNo: 3, outboundEstAct: "08:00/08:03", returnEstAct: "08:30/--", status: "Outbound" },
          { cycleNo: 2, outboundEstAct: "07:15/07:17", returnEstAct: "07:45/07:48", status: "Returned" },
          { cycleNo: 1, outboundEstAct: "06:30/06:31", returnEstAct: "07:00/07:02", status: "Returned" },
        ],
        checkpointsByCycle: {
          3: [
            { stop: "S Plaza de la Bandera", dir: "Out", eta: "08:00", ata: "08:03", variance: "+3", status: "delayed", coords: [18.4512, -69.9728] },
            { stop: "1 Av. Núñez de Cáceres", dir: "Out", eta: "08:08", ata: "08:11", variance: "+3", status: "delayed", coords: [18.4570, -69.9570] },
            { stop: "2 Av. Winston Churchill", dir: "Out", eta: "08:16", ata: "08:20", variance: "+4", status: "delayed", coords: [18.4622, -69.9415] },
            { stop: "E Centro Olímpico", dir: "Out", eta: "08:28", ata: "08:32", variance: "+4", status: "delayed", coords: [18.4702, -69.9185] },
            { stop: "2 Av. Winston Churchill", dir: "Ret", eta: "08:40", ata: "08:44", variance: "+4", status: "delayed", coords: [18.4622, -69.9415] },
            { stop: "1 Av. Núñez de Cáceres", dir: "Ret", eta: "08:50", ata: "--", variance: "--", status: "upcoming", coords: [18.4570, -69.9570] },
            { stop: "S Plaza de la Bandera", dir: "Ret", eta: "09:00", ata: "--", variance: "--", status: "upcoming", coords: [18.4512, -69.9728] },
          ],
          2: [
            { stop: "S Plaza de la Bandera", dir: "Out", eta: "07:15", ata: "07:17", variance: "+2", status: "on-time", coords: [18.4512, -69.9728] },
            { stop: "1 Av. Núñez de Cáceres", dir: "Out", eta: "07:22", ata: "07:24", variance: "+2", status: "on-time", coords: [18.4570, -69.9570] },
            { stop: "2 Av. Winston Churchill", dir: "Out", eta: "07:30", ata: "07:33", variance: "+3", status: "on-time", coords: [18.4622, -69.9415] },
            { stop: "E Centro Olímpico", dir: "Out", eta: "07:45", ata: "07:48", variance: "+3", status: "on-time", coords: [18.4702, -69.9185] },
            { stop: "2 Av. Winston Churchill", dir: "Ret", eta: "07:58", ata: "07:59", variance: "+1", status: "on-time", coords: [18.4622, -69.9415] },
            { stop: "1 Av. Núñez de Cáceres", dir: "Ret", eta: "08:06", ata: "08:08", variance: "+2", status: "on-time", coords: [18.4570, -69.9570] },
            { stop: "S Plaza de la Bandera", dir: "Ret", eta: "08:15", ata: "08:17", variance: "+2", status: "on-time", coords: [18.4512, -69.9728] },
          ],
        },
      },
      {
        id: "vr-i084522",
        regNo: "I084522",
        color: "#8e24aa",
        status: "ongoing",
        tags: ["Ongoing"],
        currentCycleLabel: "Cycle 3 · S → E",
        driver: "Not Assigned",
        attendant: "Ana Rosario",
        mobile: "+1 809-555-0188",
        seatCapacity: 40,
        seatUsed: 28,
        vehOnline: true,
        speed: 41,
        lastUpdate: "02-12-2026 08:15:04 AM",
        tripEndStatus: "Ongoing",
        estStart: "06:40",
        estEnd: "08:50",
        actualStart: "06:40",
        actualEnd: "--",
        duration: "01:42",
        distance: "26.40 km",
        validity: "11-06-2027",
        coords: [18.4570, -69.9570],
        actualOutboundPath: [
          [18.4512, -69.9728],
          [18.4542, -69.9648],
          [18.4570, -69.9570],
        ],
        actualReturnPath: [],
        stats: [5, 0, 1, 0, 0, 28],
        cyclesDone: 3,
        cycles: [
          { cycleNo: 3, outboundEstAct: "07:50/07:50", returnEstAct: "08:20/--", status: "Outbound" },
          { cycleNo: 2, outboundEstAct: "07:15/07:15", returnEstAct: "07:45/07:44", status: "Returned" },
          { cycleNo: 1, outboundEstAct: "06:40/06:40", returnEstAct: "07:10/07:10", status: "Returned" },
        ],
      },
      {
        id: "vr-i084523",
        regNo: "I084523",
        color: "#00897b",
        status: "ongoing",
        tags: ["Ongoing"],
        currentCycleLabel: "Cycle 1 · E → S",
        driver: "Miguel Rodríguez",
        attendant: "Rosa Mejía",
        mobile: "+1 809-555-0219",
        seatCapacity: 45,
        seatUsed: 25,
        vehOnline: true,
        speed: 34,
        lastUpdate: "02-12-2026 08:13:47 AM",
        tripEndStatus: "Ongoing",
        estStart: "07:10",
        estEnd: "09:00",
        actualStart: "07:11",
        actualEnd: "--",
        duration: "00:52",
        distance: "14.80 km",
        validity: "11-06-2027",
        coords: [18.4669, -69.9258],
        actualOutboundPath: [
          [18.4512, -69.9728],
          [18.4542, -69.9648],
          [18.4570, -69.9570],
          [18.4622, -69.9415],
          [18.4648, -69.9338],
          [18.4702, -69.9185],
        ],
        actualReturnPath: [
          [18.4696, -69.9183],
          [18.4669, -69.9258],
        ],
        stats: [3, 0, 3, 0, 0, 25],
        cyclesDone: 1,
        cycles: [
          { cycleNo: 1, outboundEstAct: "07:10/07:11", returnEstAct: "07:45/--", status: "Outbound" },
        ],
      },
    ],
  },
  {
    id: "shuttle-route-02",
    school: "Colegio Carol Morgan",
    schoolsList: ["Colegio Carol Morgan"],
    branch: "Multi-School Shuttle",
    name: "Route 02 Av. J.F. Kennedy",
    sub: "Afternoon Shuttle 14:00 - 16:30",
    creationMode: "Route Master",
    routeCode: "RT-SD-02",
    routeName: "Route 02 – Av. John F. Kennedy",
    shiftWindow: "14:00 - 16:30",
    graceCutoff: "17:10 PM (+40 min grace)",
    validity: "11-06-2027",
    allocatedStudents: 48,
    studentsTotal: 52,
    coords: [18.4834, -69.9395],
    outboundPath: [
      [18.4852, -69.9610],
      [18.4848, -69.9538],
      [18.4842, -69.9465],
      [18.4835, -69.9395],
      [18.4828, -69.9325],
      [18.4820, -69.9250],
      [18.4812, -69.9175],
    ],
    returnPath: [
      [18.4806, -69.9175],
      [18.4814, -69.9250],
      [18.4822, -69.9325],
      [18.4829, -69.9395],
      [18.4836, -69.9465],
      [18.4842, -69.9538],
      [18.4846, -69.9610],
    ],
    stops: [
      { index: "S", name: "Km 9 / Los Prados (Santo Domingo)", coords: [18.4852, -69.9610], students: 16 },
      { index: "1", name: "Ágora Mall / Av. Abraham Lincoln", coords: [18.4828, -69.9325], students: 18 },
      { index: "E", name: "Naco / Colegio Santo Domingo", coords: [18.4812, -69.9175], students: 14 },
    ],
    vehicleRuns: [
      {
        id: "vr-i091204",
        regNo: "I091204",
        color: "#1a73e8",
        status: "delayed",
        tags: ["Delayed"],
        alerts: [
          {
            id: "v1-al-4",
            type: "Long stop",
            detail: "Stopped 18 min at non-stop location on Av. J.F. Kennedy",
            time: "02:30 PM",
            severity: "warning",
          },
        ],
        currentCycleLabel: "Cycle 1 · S → E",
        driver: "Luis Fernández",
        attendant: "Carmen Díaz",
        mobile: "+1 829-555-0134",
        seatCapacity: 40,
        seatUsed: 26,
        vehOnline: true,
        speed: 0,
        lastUpdate: "02-12-2026 02:45:12 PM",
        tripEndStatus: "Delayed",
        estStart: "14:00",
        estEnd: "16:30",
        actualStart: "14:05",
        actualEnd: "15:10",
        duration: "01:05",
        distance: "12.40 km",
        validity: "11-06-2027",
        coords: [18.4828, -69.9325],
        actualOutboundPath: [
          [18.4852, -69.9610],
          [18.4842, -69.9465],
          [18.4828, -69.9325],
        ],
        actualReturnPath: [],
        stats: [2, 1, 0, 1, 0, 26],
        cyclesDone: 0,
        cycles: [
          { cycleNo: 1, outboundEstAct: "14:00/14:05", returnEstAct: "14:40/--", status: "Incomplete" },
        ],
      },
      {
        id: "vr-i091208",
        regNo: "I091208",
        color: "#ef6c00",
        status: "not_started",
        tags: ["Not Started"],
        alerts: [
          {
            id: "v1-al-5",
            type: "Device offline",
            detail: "GPS sent no data during schedule hours",
            time: "02:10 PM",
            severity: "critical",
          },
        ],
        currentCycleLabel: "Cycle 0 · Not Started",
        driver: "José Santana",
        attendant: "Sofía Vargas",
        mobile: "+1 829-555-0177",
        seatCapacity: 38,
        seatUsed: 22,
        vehOnline: false,
        speed: 0,
        lastUpdate: "02-12-2026 02:10:05 PM",
        tripEndStatus: "Not Started",
        estStart: "14:00",
        estEnd: "16:30",
        actualStart: "--",
        actualEnd: "--",
        duration: "00:00",
        distance: "0.00 km",
        validity: "11-06-2027",
        coords: [18.4852, -69.9610],
        actualOutboundPath: [],
        actualReturnPath: [],
        stats: [0, 0, 0, 2, 0, 22],
        cyclesDone: 0,
        cycles: [
          { cycleNo: 1, outboundEstAct: "14:00/--", returnEstAct: "14:40/--", status: "Incomplete" },
        ],
      },
    ],
  },
  {
    id: "shuttle-route-03",
    school: "Colegio La Salle",
    schoolsList: ["Colegio La Salle"],
    branch: "Zona Colonial Campus",
    name: "Route 03 Malecón Loop",
    sub: "Morning Shuttle 07:00 - 08:30",
    creationMode: "Route Master",
    routeCode: "RT-SD-03",
    routeName: "Route 03 – Av. George Washington",
    shiftWindow: "07:00 - 08:30",
    graceCutoff: "09:10 AM (+40 min grace)",
    validity: "11-06-2027",
    allocatedStudents: 24,
    studentsTotal: 24,
    coords: [18.4585, -69.9150],
    outboundPath: [
      [18.4512, -69.9345],
      [18.4530, -69.9285],
      [18.4548, -69.9225],
      [18.4575, -69.9155],
      [18.4602, -69.9085],
      [18.4630, -69.9020],
      [18.4658, -69.8955],
    ],
    returnPath: [
      [18.4652, -69.8953],
      [18.4624, -69.9018],
      [18.4596, -69.9083],
      [18.4569, -69.9153],
      [18.4542, -69.9223],
      [18.4524, -69.9283],
      [18.4506, -69.9343],
    ],
    stops: [
      { index: "S", name: "Mirador Sur / Av. Jiménez Moya", coords: [18.4512, -69.9345], students: 10 },
      { index: "1", name: "Malecón / Av. Abraham Lincoln", coords: [18.4548, -69.9225], students: 8 },
      { index: "2", name: "Malecón / Av. Máximo Gómez", coords: [18.4602, -69.9085], students: 6 },
      { index: "E", name: "Colegio La Salle (Zona Colonial)", coords: [18.4658, -69.8955], students: 0 },
    ],
    vehicleRuns: [
      {
        id: "vr-i073415",
        regNo: "I073415",
        color: "#00897b",
        status: "completed",
        tags: ["Early End"],
        currentCycleLabel: "Cycle 2 · S → E → S",
        driver: "Ramón Castillo",
        attendant: "Elena Cruz",
        mobile: "+1 849-555-0165",
        seatCapacity: 32,
        seatUsed: 24,
        vehOnline: true,
        speed: 0,
        lastUpdate: "02-12-2026 08:22:30 AM",
        tripEndStatus: "Early End",
        estStart: "07:00",
        estEnd: "08:30",
        actualStart: "07:00",
        actualEnd: "08:18",
        duration: "01:18",
        distance: "16.20 km",
        validity: "11-06-2027",
        coords: [18.4506, -69.9343],
        actualOutboundPath: [
          [18.4512, -69.9345],
          [18.4548, -69.9225],
          [18.4602, -69.9085],
          [18.4658, -69.8955],
        ],
        actualReturnPath: [
          [18.4652, -69.8953],
          [18.4596, -69.9083],
          [18.4542, -69.9223],
          [18.4506, -69.9343],
        ],
        stats: [6, 0, 0, 0, 0, 24],
        cyclesDone: 2,
        cycles: [
          { cycleNo: 2, outboundEstAct: "07:45/07:42", returnEstAct: "08:10/08:18", status: "Returned" },
          { cycleNo: 1, outboundEstAct: "07:00/07:00", returnEstAct: "07:25/07:24", status: "Returned" },
        ],
      },
    ],
  },
  {
    id: "shuttle-route-04",
    school: "St. George School",
    schoolsList: ["St. George School"],
    branch: "Piantini Campus",
    name: "Route 04 Av. Abraham Lincoln",
    sub: "Midday Shuttle 12:00 - 14:00",
    creationMode: "Route Master",
    routeCode: "RT-SD-04",
    routeName: "Route 04 – Av. Abraham Lincoln",
    shiftWindow: "12:00 - 14:00",
    graceCutoff: "02:40 PM (+40 min grace)",
    validity: "11-06-2027",
    allocatedStudents: 36,
    studentsTotal: 40,
    coords: [18.4695, -69.9395],
    outboundPath: [
      [18.4565, -69.9365],
      [18.4628, -69.9382],
      [18.4695, -69.9395],
      [18.4768, -69.9410],
      [18.4832, -69.9422],
    ],
    returnPath: [
      [18.4830, -69.9416],
      [18.4766, -69.9404],
      [18.4693, -69.9389],
      [18.4626, -69.9376],
      [18.4563, -69.9359],
    ],
    stops: [
      { index: "S", name: "Av. Independencia / Lincoln", coords: [18.4565, -69.9365], students: 12 },
      { index: "1", name: "Av. 27 de Febrero / Lincoln", coords: [18.4695, -69.9395], students: 14 },
      { index: "2", name: "Piantini / St. George Gate", coords: [18.4768, -69.9410], students: 10 },
      { index: "E", name: "Av. John F. Kennedy / Ágora", coords: [18.4832, -69.9422], students: 0 },
    ],
    vehicleRuns: [
      {
        id: "vr-i094112",
        regNo: "I094112",
        color: "#dbb239",
        status: "scheduled",
        tags: ["Scheduled"],
        alerts: [],
        currentCycleLabel: "Cycle 0 · Scheduled",
        driver: "Pedro Morales",
        attendant: "Lucía Herrera",
        mobile: "+1 809-555-0244",
        seatCapacity: 40,
        seatUsed: 36,
        vehOnline: true,
        speed: 0,
        lastUpdate: "02-12-2026 11:45:00 AM",
        tripEndStatus: "Scheduled",
        estStart: "12:00",
        estEnd: "14:00",
        actualStart: "--",
        actualEnd: "--",
        duration: "00:00",
        distance: "0.00 km",
        validity: "11-06-2027",
        coords: [18.4565, -69.9365],
        actualOutboundPath: [],
        actualReturnPath: [],
        stats: [0, 0, 4, 0, 0, 36],
        cyclesDone: 0,
        cycles: [
          { cycleNo: 1, outboundEstAct: "12:00/--", returnEstAct: "12:40/--", status: "Incomplete" },
        ],
      },
    ],
  },
  {
    id: "shuttle-route-05",
    school: "Liceo Unión Panamericana",
    schoolsList: ["Liceo Unión Panamericana"],
    branch: "Centro Olímpico Campus",
    name: "Route 05 Av. Máximo Gómez",
    sub: "Morning Shuttle 06:00 - 08:00",
    creationMode: "Route Master",
    routeCode: "RT-SD-05",
    routeName: "Route 05 – Av. Máximo Gómez",
    shiftWindow: "06:00 - 08:00",
    graceCutoff: "08:40 AM (+40 min grace)",
    validity: "11-06-2027",
    allocatedStudents: 30,
    studentsTotal: 34,
    coords: [18.4745, -69.9158],
    outboundPath: [
      [18.4638, -69.9135],
      [18.4702, -69.9148],
      [18.4776, -69.9162],
      [18.4852, -69.9178],
    ],
    returnPath: [
      [18.4850, -69.9172],
      [18.4774, -69.9156],
      [18.4700, -69.9142],
      [18.4636, -69.9129],
    ],
    stops: [
      { index: "S", name: "Malecón / Máximo Gómez", coords: [18.4638, -69.9135], students: 12 },
      { index: "1", name: "Centro Olímpico Norte", coords: [18.4776, -69.9162], students: 18 },
      { index: "E", name: "Av. Nicolás de Ovando", coords: [18.4852, -69.9178], students: 0 },
    ],
    vehicleRuns: [
      {
        id: "vr-i095209",
        regNo: "I095209",
        color: "#3535ff",
        status: "not_started",
        tags: ["Not Started"],
        alerts: [
          {
            id: "v1-al-6",
            type: "Device offline",
            detail: "Bus never reached first stop Point S",
            time: "06:15 AM",
            severity: "critical",
          },
        ],
        currentCycleLabel: "Cycle 0 · Not Started",
        driver: "Not Assigned",
        attendant: "NA",
        mobile: "+1 829-555-0291",
        seatCapacity: 38,
        seatUsed: 0,
        vehOnline: false,
        speed: 0,
        lastUpdate: "02-12-2026 06:15:00 AM",
        tripEndStatus: "Not Started",
        estStart: "06:00",
        estEnd: "08:00",
        actualStart: "--",
        actualEnd: "--",
        duration: "00:00",
        distance: "0.00 km",
        validity: "11-06-2027",
        coords: [18.4638, -69.9135],
        actualOutboundPath: [],
        actualReturnPath: [],
        stats: [0, 0, 0, 3, 0, 0],
        cyclesDone: 0,
        cycles: [
          { cycleNo: 1, outboundEstAct: "06:00/--", returnEstAct: "06:35/--", status: "Incomplete" },
        ],
      },
    ],
  },
];

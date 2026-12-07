import {
  AdminSettings,
  AssignmentAuditEntry,
  BatteryEvent,
  BatteryPack,
  ChargePoint,
  CustomerAccount,
} from '../types/battery';

// Reference timestamp for deterministic, realistic IST display (08-12-2026, 14:30 IST)
export const DEMO_REFERENCE_NOW_ISO = '2026-12-08T09:00:00.000Z';

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  lowBatteryThresholdPct: 20,
  simWarningDays: 7,
  offlineTimeoutMins: 10,
  stationarySpeedThresholdKmh: 1.5,
  notifications: {
    bmsFaultEmail: true,
    simExpiryEmail: true,
    offlineAlertEmail: false,
    lowSocInApp: true,
  },
};

export const INITIAL_CUSTOMERS: CustomerAccount[] = [
  {
    id: 'cust-01',
    name: 'Aarav Mehta',
    email: 'aarav.mehta@voltmove.in',
    company: 'VoltMove Logistics',
    city: 'Bengaluru',
    phone: '+91 98450 21409',
    createdAtIso: '2026-03-14T06:30:00.000Z',
  },
  {
    id: 'cust-02',
    name: 'Priya Nair',
    email: 'priya.nair@greenmile.co.in',
    company: 'GreenMile Delivery',
    city: 'Bengaluru',
    phone: '+91 98801 44512',
    createdAtIso: '2026-04-02T09:15:00.000Z',
  },
  {
    id: 'cust-03',
    name: 'Rohan Deshmukh',
    email: 'rohan.d@puneevtransit.in',
    company: 'Pune EV Transit',
    city: 'Pune',
    phone: '+91 97654 88321',
    createdAtIso: '2026-04-19T11:00:00.000Z',
  },
  {
    id: 'cust-04',
    name: 'Sneha Kulkarni',
    email: 'sneha.k@swiftcargo.in',
    company: 'SwiftCargo Fleet',
    city: 'Pune',
    phone: '+91 98220 71904',
    createdAtIso: '2026-05-08T08:40:00.000Z',
  },
  {
    id: 'cust-05',
    name: 'Vikram Reddy',
    email: 'vikram.reddy@deccanrides.in',
    company: 'Deccan EV Rides',
    city: 'Hyderabad',
    phone: '+91 99490 30118',
    createdAtIso: '2026-06-11T05:20:00.000Z',
  },
  {
    id: 'cust-06',
    name: 'Ananya Iyer',
    email: 'ananya.iyer@coromandelfleet.in',
    company: 'Coromandel EV Fleet',
    city: 'Chennai',
    phone: '+91 98401 66782',
    createdAtIso: '2026-07-03T10:05:00.000Z',
  },
  {
    id: 'cust-07',
    name: 'Kabir Sharma',
    email: 'kabir.sharma@ncrmobility.in',
    company: 'NCR Urban Mobility',
    city: 'Delhi NCR',
    phone: '+91 98111 50439',
    createdAtIso: '2026-08-21T07:50:00.000Z',
  },
  {
    id: 'cust-08',
    name: 'Meera Joshi',
    email: 'meera.joshi@westcoastev.in',
    company: 'WestCoast EV Ops',
    city: 'Mumbai',
    phone: '+91 98204 92310',
    createdAtIso: '2026-09-12T06:10:00.000Z',
  },
];

interface CityHub {
  city: string;
  hubName: string;
  lat: number;
  lng: number;
}

const CITY_HUBS: CityHub[] = [
  { city: 'Bengaluru', hubName: 'Koramangala Depot', lat: 12.9352, lng: 77.6245 },
  { city: 'Bengaluru', hubName: 'Whitefield Charging Hub', lat: 12.9698, lng: 77.75 },
  { city: 'Pune', hubName: 'Hinjewadi Phase 2 Hub', lat: 18.5913, lng: 73.7389 },
  { city: 'Pune', hubName: 'Kharadi Logistics Park', lat: 18.5515, lng: 73.947 },
  { city: 'Hyderabad', hubName: 'HITEC City Station', lat: 17.4435, lng: 78.3772 },
  { city: 'Chennai', hubName: 'Guindy EV Yard', lat: 13.0067, lng: 80.2206 },
  { city: 'Delhi NCR', hubName: 'Gurugram Cyber Hub', lat: 28.4949, lng: 77.0895 },
  { city: 'Mumbai', hubName: 'Andheri East Depot', lat: 19.1136, lng: 72.8697 },
];

function subtractMinutes(baseIso: string, mins: number): string {
  return new Date(new Date(baseIso).getTime() - mins * 60000).toISOString();
}

function addDays(baseIso: string, days: number): string {
  return new Date(new Date(baseIso).getTime() + days * 86400000).toISOString();
}

function seeded(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function generateChargeHistory(
  seed: number,
  currentSoc: number,
  rawStatus: BatteryPack['rawStatus']
): ChargePoint[] {
  const points: ChargePoint[] = [];
  // Realistic 60V 16S NMC pack voltage curve (51.2V empty -> 66.8V full)
  const baseVoltage = 52.0 + (currentSoc / 100) * 13.6;
  const startHour = 8;
  const startMin = 40;

  for (let i = 0; i < 18; i++) {
    const totalMins = startHour * 60 + startMin + i * 20;
    const hh = String(Math.floor(totalMins / 60) % 24).padStart(2, '0');
    const mm = String(totalMins % 60).padStart(2, '0');
    const noise = (seeded(seed + i * 7) - 0.5) * 0.4;

    let current = 0;
    let voltageOffset = 0;

    if (rawStatus === 'charging') {
      if (i < 5) {
        current = -8.5 + i * 1.4 + noise * 2;
        voltageOffset = -1.1 + i * 0.16;
      } else {
        const taper = i > 13 ? (i - 13) * 1.8 : 0;
        current = Math.max(4.2, 18.6 - taper + noise * 1.4);
        voltageOffset = 0.8 + (i - 5) * 0.18;
      }
    } else if (rawStatus === 'discharging') {
      if (i < 6) {
        current = 14.5 - i * 0.8 + noise;
        voltageOffset = 1.4 - i * 0.1;
      } else if (i < 9) {
        current = 0.0;
        voltageOffset = 0.2;
      } else {
        current = -(12 + seeded(seed + i * 13) * 14);
        voltageOffset = -0.9 - (i - 9) * 0.14;
      }
    } else if (rawStatus === 'fault') {
      if (i < 12) {
        current = 15.2 + noise * 1.5;
        voltageOffset = 0.9;
      } else {
        current = 0.0;
        voltageOffset = -1.6;
      }
    } else if (rawStatus === 'idle') {
      if (i < 8) {
        current = 13.0 - i * 1.1 + noise;
        voltageOffset = 1.0 - i * 0.08;
      } else {
        current = 0.0;
        voltageOffset = 0.0;
      }
    } else {
      if (i < 10) {
        current = -(9 + seeded(seed + i * 5) * 8);
        voltageOffset = -0.5;
      } else {
        current = 0.0;
        voltageOffset = -0.2;
      }
    }

    const terminalVoltage = Number(
      Math.max(49.6, Math.min(67.2, baseVoltage + voltageOffset + noise * 0.35)).toFixed(1)
    );

    points.push({
      time: `${hh}:${mm}`,
      terminalVoltage,
      current: Number(current.toFixed(1)),
    });
  }
  return points;
}

function generateTripRoute(lat: number, lng: number, seed: number): [number, number][] {
  const pts: [number, number][] = [];
  let curLat = lat - 0.012 * (seeded(seed + 1) - 0.3);
  let curLng = lng - 0.014 * (seeded(seed + 2) - 0.3);
  for (let i = 0; i < 6; i++) {
    pts.push([Number(curLat.toFixed(5)), Number(curLng.toFixed(5))]);
    curLat += (lat - curLat) * 0.34 + (seeded(seed + i * 11) - 0.5) * 0.0028;
    curLng += (lng - curLng) * 0.34 + (seeded(seed + i * 17) - 0.5) * 0.0028;
  }
  pts.push([lat, lng]);
  return pts;
}

interface HeroSpec {
  id: string;
  nickname: string;
  rawStatus: BatteryPack['rawStatus'];
  soc: number;
  terminalVoltage: number;
  current: number;
  customerIdx: number | null;
  hubIdx: number;
  simDaysRemaining: number;
  lastSeenMinsAgo: number;
  faultCode?: string;
  faultMessage?: string;
}

const HERO_PACKS: HeroSpec[] = [
  {
    id: 'NMC-0248',
    nickname: 'Pack Alpha-48',
    rawStatus: 'charging',
    soc: 78,
    terminalVoltage: 64.2, // 60V 16S NMC under charge
    current: 18.4,
    customerIdx: 0,
    hubIdx: 0,
    simDaysRemaining: 24,
    lastSeenMinsAgo: 1,
  },
  {
    id: 'NMC-0186',
    nickname: 'Pack Delta-86',
    rawStatus: 'fault',
    soc: 41,
    terminalVoltage: 57.4,
    current: 0.0,
    customerIdx: 1,
    hubIdx: 1,
    simDaysRemaining: 19,
    lastSeenMinsAgo: 2,
    faultCode: 'BMS-E04',
    faultMessage: 'Daly BMS cell over-temperature & voltage imbalance (delta 142 mV)',
  },
  {
    id: 'NMC-0312',
    nickname: 'Pack Sigma-12',
    rawStatus: 'discharging',
    soc: 14,
    terminalVoltage: 53.2,
    current: -9.6,
    customerIdx: 2,
    hubIdx: 2,
    simDaysRemaining: 4,
    lastSeenMinsAgo: 1,
  },
  {
    id: 'NMC-0204',
    nickname: 'Pack Orion-04',
    rawStatus: 'discharging',
    soc: 64,
    terminalVoltage: 60.4,
    current: -24.2,
    customerIdx: 3,
    hubIdx: 3,
    simDaysRemaining: 38,
    lastSeenMinsAgo: 1,
  },
  {
    id: 'NMC-0097',
    nickname: 'Pack Vega-97',
    rawStatus: 'idle',
    soc: 88,
    terminalVoltage: 64.8,
    current: 0.0,
    customerIdx: null,
    hubIdx: 4,
    simDaysRemaining: 51,
    lastSeenMinsAgo: 3,
  },
  {
    id: 'NMC-0153',
    nickname: 'Pack Nova-53',
    rawStatus: 'offline',
    soc: 52,
    terminalVoltage: 59.1,
    current: 0.0,
    customerIdx: 5,
    hubIdx: 5,
    simDaysRemaining: 2,
    lastSeenMinsAgo: 42,
  },
  {
    id: 'NMC-0261',
    nickname: 'Pack Pulse-61',
    rawStatus: 'charging',
    soc: 62,
    terminalVoltage: 62.8,
    current: 16.8,
    customerIdx: 6,
    hubIdx: 6,
    simDaysRemaining: 16,
    lastSeenMinsAgo: 1,
  },
  {
    id: 'NMC-0289',
    nickname: 'Pack Terra-89',
    rawStatus: 'discharging',
    soc: 55,
    terminalVoltage: 59.4,
    current: -19.5,
    customerIdx: 7,
    hubIdx: 7,
    simDaysRemaining: 29,
    lastSeenMinsAgo: 2,
  },
];

function buildBatteryPack(spec: HeroSpec, seed: number): BatteryPack {
  const customer =
    spec.customerIdx !== null ? INITIAL_CUSTOMERS[spec.customerIdx % INITIAL_CUSTOMERS.length] : null;
  const hub = CITY_HUBS[spec.hubIdx % CITY_HUBS.length];
  const jitterLat = Number((hub.lat + (seeded(seed + 3) - 0.5) * 0.032).toFixed(5));
  const jitterLng = Number((hub.lng + (seeded(seed + 4) - 0.5) * 0.032).toFixed(5));

  const lastTripDist = Number((14 + seeded(seed + 5) * 44).toFixed(1));
  const estShare = Number((4 + seeded(seed + 6) * 24).toFixed(1));
  const estDist = Number(((lastTripDist * estShare) / 100).toFixed(1));
  const gnssDist = Number((lastTripDist - estDist).toFixed(1));
  const lifetimeKm = Number((1850 + seeded(seed + 7) * 14200).toFixed(1));
  const lifetimeEstShare = Number((5 + seeded(seed + 21) * 14).toFixed(1));
  const lifetimeEstKm = Number(((lifetimeKm * lifetimeEstShare) / 100).toFixed(1));
  const lifetimeGnssKm = Number((lifetimeKm - lifetimeEstKm).toFixed(1));
  const capacityAh: 40 | 45 = seed % 2 === 0 ? 45 : 40;

  const carriers: BatteryPack['sim']['carrier'][] = ['Airtel IoT', 'Jio IoT', 'Vi Business M2M'];
  const carrier = carriers[seed % carriers.length];
  const validityDays = 90;
  const rechargeDaysAgo = Math.max(5, validityDays - spec.simDaysRemaining);

  const lastSeenIso = subtractMinutes(DEMO_REFERENCE_NOW_ISO, spec.lastSeenMinsAgo);
  const lastGnssFixIso = subtractMinutes(
    DEMO_REFERENCE_NOW_ISO,
    spec.rawStatus === 'offline' ? spec.lastSeenMinsAgo + 2 : Math.max(1, spec.lastSeenMinsAgo)
  );

  const chargeEndMinsAgo = spec.rawStatus === 'charging' ? 0 : 95 + Math.floor(seeded(seed + 8) * 240);
  const chargeDuration = 85 + Math.floor(seeded(seed + 9) * 90);
  const startSoc = Math.max(12, spec.soc - (28 + Math.floor(seeded(seed + 10) * 30)));
  const endSoc = Math.min(99, spec.rawStatus === 'charging' ? spec.soc : Math.max(startSoc + 25, 86));

  return {
    id: spec.id,
    nickname: spec.nickname,
    capacityAh,
    customerId: customer?.id ?? null,
    customerName: customer?.name ?? null,
    customerEmail: customer?.email ?? null,
    rawStatus: spec.rawStatus,
    soc: spec.soc,
    terminalVoltage: spec.terminalVoltage,
    current: spec.current,
    packTempC:
      spec.rawStatus === 'fault'
        ? 54.2
        : Number((27.5 + seeded(seed + 12) * 11.5).toFixed(1)),
    dalyBmsFirmware: 'Daly-BMS v4.2.1',
    faultCode: spec.faultCode,
    faultMessage: spec.faultMessage,
    lastSeenIso,
    lastUpdatedIso: lastSeenIso,
    chargeHistory: generateChargeHistory(seed, spec.soc, spec.rawStatus),
    lastChargeSession: {
      startTimeIso: subtractMinutes(DEMO_REFERENCE_NOW_ISO, chargeEndMinsAgo + chargeDuration),
      endTimeIso: subtractMinutes(DEMO_REFERENCE_NOW_ISO, chargeEndMinsAgo),
      durationMins: chargeDuration,
      startSoc,
      endSoc,
      energyAddedKwh: Number((((endSoc - startSoc) / 100) * 3.84).toFixed(2)),
      peakCurrentA: Number((16.5 + seeded(seed + 14) * 5.2).toFixed(1)),
    },
    odometer: {
      lastTripDistanceKm: lastTripDist,
      gnssDistanceKm: gnssDist,
      estimatedDistanceKm: estDist,
      estimatedSharePct: estShare,
      lifetimeOdometerKm: lifetimeKm,
      lifetimeGnssKm,
      lifetimeEstimatedKm: lifetimeEstKm,
      lifetimeEstimatedSharePct: lifetimeEstShare,
      calibrationKWhPerKm: Number((29.5 + seeded(seed + 15) * 6.8).toFixed(1)),
      lastCalibrationIso: addDays(DEMO_REFERENCE_NOW_ISO, -Math.floor(2 + seeded(seed + 16) * 5)),
    },
    location: {
      city: hub.city,
      hubName: hub.hubName,
      lat: jitterLat,
      lng: jitterLng,
      accuracyMeters: Math.round(9 + seeded(seed + 17) * 24),
      lastGnssFixIso,
      isLiveFix: spec.rawStatus !== 'offline',
      lastTripRoute: generateTripRoute(jitterLat, jitterLng, seed),
    },
    sim: {
      iccid: `8991${String(100000000000 + seed * 7919).slice(0, 14)}`,
      carrier,
      rechargeDateIso: addDays(DEMO_REFERENCE_NOW_ISO, -rechargeDaysAgo),
      expiryDateIso: addDays(DEMO_REFERENCE_NOW_ISO, spec.simDaysRemaining),
      balanceInr: spec.simDaysRemaining <= 0 ? 0 : Math.round(18 + spec.simDaysRemaining * 2.6),
      validityDays,
      daysRemaining: spec.simDaysRemaining,
      dataUsedMb: Math.round(140 + seeded(seed + 18) * 680),
      dataLimitMb: 1024,
      apiIntegrationStatus: 'Pending Carrier API',
    },
  };
}

/**
 * Build exactly 128 fleet battery packs matching the exact KPI specification:
 * - Total: 128
 * - Online: 120 (Offline: 8)
 * - Charging: 34 (2 hero + 32 generated)
 * - Fault: 3 (1 hero + 2 generated)
 * - Low (<20% SOC): 12 (1 hero + 11 generated)
 * - Discharging (>=20% SOC): 45 (2 hero + 43 generated)
 * - Idle: 26 (1 hero + 25 generated)
 * - SIM Recharge Due (<=7 days): 9 (2 hero + 7 generated)
 */
export function generateInitialFleet(): BatteryPack[] {
  const packs: BatteryPack[] = HERO_PACKS.map((spec, idx) => buildBatteryPack(spec, idx + 1));

  // Remaining 120 packs to hit exact spec counts
  const quotas: Array<{
    rawStatus: BatteryPack['rawStatus'];
    isLow?: boolean;
    count: number;
  }> = [
    { rawStatus: 'fault', count: 2 }, // total faults = 3
    { rawStatus: 'offline', count: 7 }, // total offline = 8 -> online = 120
    { rawStatus: 'charging', count: 32 }, // total charging = 34
    { rawStatus: 'discharging', isLow: true, count: 11 }, // total low = 12
    { rawStatus: 'discharging', isLow: false, count: 43 }, // total discharging = 45
    { rawStatus: 'idle', count: 25 }, // total idle = 26
  ];

  // Exactly 7 more SIMs due within 7 days (total = 9)
  const simDueIndices = new Set([0, 3, 11, 24, 41, 63, 88]);
  const usedIds = new Set(HERO_PACKS.map((h) => h.id));
  const faultMessages = [
    {
      code: 'BMS-E09',
      msg: 'Daly BMS MOSFET discharge over-current protection triggered',
    },
    {
      code: 'BMS-E12',
      msg: 'Pack thermistor #3 open circuit / sensor disconnect',
    },
  ];

  let genIndex = 0;
  let faultMsgCursor = 0;
  let idNum = 101;

  for (const q of quotas) {
    for (let i = 0; i < q.count; i++) {
      while (usedIds.has(`NMC-${String(idNum).padStart(4, '0')}`)) {
        idNum++;
      }
      const id = `NMC-${String(idNum).padStart(4, '0')}`;
      usedIds.add(id);
      idNum++;

      const seed = 200 + genIndex;
      const isUnassigned = genIndex % 11 === 4;
      const customerIdx = isUnassigned ? null : genIndex % INITIAL_CUSTOMERS.length;
      const hubIdx = genIndex % CITY_HUBS.length;

      let soc: number;
      let terminalVoltage: number;
      let current: number;
      let lastSeenMinsAgo = 1 + (genIndex % 4);
      let faultCode: string | undefined;
      let faultMessage: string | undefined;

      if (q.rawStatus === 'charging') {
        soc = 26 + Math.floor(seeded(seed + 1) * 68);
        terminalVoltage = Number((56.8 + (soc / 100) * 9.8).toFixed(1));
        current = Number((12.4 + seeded(seed + 2) * 9.2).toFixed(1));
      } else if (q.rawStatus === 'fault') {
        soc = 28 + Math.floor(seeded(seed + 1) * 48);
        terminalVoltage = Number((54.0 + (soc / 100) * 8.2).toFixed(1));
        current = 0.0;
        const fm = faultMessages[faultMsgCursor % faultMessages.length];
        faultCode = fm.code;
        faultMessage = fm.msg;
        faultMsgCursor++;
      } else if (q.rawStatus === 'offline') {
        soc = 25 + Math.floor(seeded(seed + 1) * 65);
        terminalVoltage = Number((54.6 + (soc / 100) * 9.2).toFixed(1));
        current = 0.0;
        lastSeenMinsAgo = 18 + Math.floor(seeded(seed + 2) * 340);
      } else if (q.isLow) {
        soc = 8 + Math.floor(seeded(seed + 1) * 11);
        terminalVoltage = Number((51.2 + (soc / 100) * 8.5).toFixed(1));
        current = Number((-(6.2 + seeded(seed + 2) * 10.5)).toFixed(1));
      } else if (q.rawStatus === 'discharging') {
        soc = 24 + Math.floor(seeded(seed + 1) * 70);
        terminalVoltage = Number((54.2 + (soc / 100) * 10.0).toFixed(1));
        current = Number((-(10.5 + seeded(seed + 2) * 18.0)).toFixed(1));
      } else {
        soc = 35 + Math.floor(seeded(seed + 1) * 60);
        terminalVoltage = Number((55.4 + (soc / 100) * 10.4).toFixed(1));
        current = 0.0;
      }

      const simDaysRemaining = simDueIndices.has(genIndex)
        ? genIndex === 0
          ? 0
          : 1 + (genIndex % 6) // 0..6 days (within 7-day warning)
        : 12 + Math.floor(seeded(seed + 19) * 74);

      const prefixes = ['Pack Volt', 'Pack Flux', 'Pack Ion', 'Pack Apex', 'Pack Core', 'Pack Zen'];
      const nickname = `${prefixes[genIndex % prefixes.length]}-${id.slice(-2)}`;

      packs.push(
        buildBatteryPack(
          {
            id,
            nickname,
            rawStatus: q.rawStatus,
            soc,
            terminalVoltage,
            current,
            customerIdx,
            hubIdx,
            simDaysRemaining,
            lastSeenMinsAgo,
            faultCode,
            faultMessage,
          },
          seed
        )
      );

      genIndex++;
    }
  }

  return packs;
}

export function generateInitialEvents(fleet: BatteryPack[]): BatteryEvent[] {
  const events: BatteryEvent[] = [];
  let idx = 1;

  // Generate unique, pack-specific chronological events for ALL 128 batteries
  for (let i = 0; i < fleet.length; i++) {
    const pack = fleet[i];
    const jitter = (i % 19) * 2;

    if (pack.rawStatus === 'fault') {
      events.push({
        id: `evt-${String(idx++).padStart(4, '0')}`,
        batteryId: pack.id,
        timestampIso: subtractMinutes(DEMO_REFERENCE_NOW_ISO, 6 + jitter),
        type: 'bms_fault',
        severity: 'critical',
        description: `${pack.faultCode ?? 'BMS-E04'}: ${pack.faultMessage ?? 'BMS fault reported by Daly controller'}`,
      });
    }
    if (pack.rawStatus === 'offline') {
      events.push({
        id: `evt-${String(idx++).padStart(4, '0')}`,
        batteryId: pack.id,
        timestampIso: pack.lastSeenIso,
        type: 'offline',
        severity: 'warning',
        description: `No telemetry packet received for over 10 minutes at ${pack.location.hubName}. Displaying last-known values (${pack.soc}% SOC, ${pack.terminalVoltage.toFixed(1)} V).`,
      });
    }
    if (pack.rawStatus === 'charging') {
      events.push({
        id: `evt-${String(idx++).padStart(4, '0')}`,
        batteryId: pack.id,
        timestampIso: pack.lastChargeSession.startTimeIso,
        type: 'charge_started',
        severity: 'info',
        description: `Charging started at ${pack.lastChargeSession.startSoc}% SOC (${pack.location.hubName}, peak +${pack.lastChargeSession.peakCurrentA} A).`,
      });
    } else {
      events.push({
        id: `evt-${String(idx++).padStart(4, '0')}`,
        batteryId: pack.id,
        timestampIso: pack.lastChargeSession.endTimeIso,
        type: 'charge_stopped',
        severity: 'info',
        description: `Charge session completed (${pack.lastChargeSession.startSoc}% → ${pack.lastChargeSession.endSoc}%, +${pack.lastChargeSession.energyAddedKwh} kWh in ${pack.lastChargeSession.durationMins}m).`,
      });
      events.push({
        id: `evt-${String(idx++).padStart(4, '0')}`,
        batteryId: pack.id,
        timestampIso: pack.lastChargeSession.startTimeIso,
        type: 'charge_started',
        severity: 'info',
        description: `Charging initiated at ${pack.lastChargeSession.startSoc}% SOC (${pack.capacityAh}Ah 60V pack).`,
      });
    }
    if (pack.soc < 20) {
      events.push({
        id: `evt-${String(idx++).padStart(4, '0')}`,
        batteryId: pack.id,
        timestampIso: subtractMinutes(DEMO_REFERENCE_NOW_ISO, 10 + jitter),
        type: 'low_soc',
        severity: 'warning',
        description: `Battery SOC dropped to ${pack.soc}% (${pack.terminalVoltage.toFixed(1)} V) — below configured 20% threshold.`,
      });
    }
    if (pack.sim.daysRemaining <= 7) {
      events.push({
        id: `evt-${String(idx++).padStart(4, '0')}`,
        batteryId: pack.id,
        timestampIso: subtractMinutes(DEMO_REFERENCE_NOW_ISO, 40 + jitter * 2),
        type: 'sim_warning',
        severity: 'warning',
        description:
          pack.sim.daysRemaining <= 0
            ? `SIM validity expired (${pack.sim.carrier}, ICCID …${pack.sim.iccid.slice(-4)}). Recharge required.`
            : `SIM recharge due in ${pack.sim.daysRemaining} day(s) (${pack.sim.carrier}).`,
      });
    }
  }

  return events.sort(
    (a, b) => new Date(b.timestampIso).getTime() - new Date(a.timestampIso).getTime()
  );
}

export const INITIAL_ASSIGNMENT_AUDIT: AssignmentAuditEntry[] = [
  {
    id: 'aud-001',
    batteryId: 'NMC-0248',
    previousCustomer: 'Unassigned',
    newCustomer: 'aarav.mehta@voltmove.in',
    timestampIso: subtractMinutes(DEMO_REFERENCE_NOW_ISO, 320),
    action: 'Assigned',
    performedBy: 'Admin (Fleet Ops)',
  },
  {
    id: 'aud-002',
    batteryId: 'NMC-0204',
    previousCustomer: 'rohan.d@puneevtransit.in',
    newCustomer: 'sneha.k@swiftcargo.in',
    timestampIso: subtractMinutes(DEMO_REFERENCE_NOW_ISO, 1480),
    action: 'Reassigned',
    performedBy: 'Admin (Fleet Ops)',
  },
  {
    id: 'aud-003',
    batteryId: 'NMC-0097',
    previousCustomer: 'vikram.reddy@deccanrides.in',
    newCustomer: 'Unassigned',
    timestampIso: subtractMinutes(DEMO_REFERENCE_NOW_ISO, 2890),
    action: 'Unassigned',
    performedBy: 'Admin (Fleet Ops)',
  },
];

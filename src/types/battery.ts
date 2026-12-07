export type BatteryStatus =
  | 'charging'
  | 'discharging'
  | 'idle'
  | 'low'
  | 'fault'
  | 'offline';

export type SimStatus = 'active' | 'due_soon' | 'expired';

export type EventSeverity = 'info' | 'warning' | 'critical';

export type EventType =
  | 'charge_started'
  | 'charge_stopped'
  | 'bms_fault'
  | 'offline'
  | 'online_restored'
  | 'low_soc'
  | 'sim_warning'
  | 'assignment_changed';

export type UserRole = 'owner' | 'admin' | 'customer';

export type NavRoute =
  | 'overview'
  | 'inventory'
  | 'customers'
  | 'fleet-gps'
  | 'telemetry'
  | 'alerts'
  | 'event-log'
  | 'sim-management'
  | 'settings';

export interface ChargePoint {
  time: string; // HH:mm IST
  terminalVoltage: number; // V
  current: number; // A (+ charging, - discharging)
}

export interface LastChargeSession {
  startTimeIso: string;
  endTimeIso: string;
  durationMins: number;
  startSoc: number;
  endSoc: number;
  energyAddedKwh: number;
  peakCurrentA: number;
}

export interface OdometerData {
  lastTripDistanceKm: number;
  gnssDistanceKm: number;
  estimatedDistanceKm: number;
  estimatedSharePct: number;
  lifetimeOdometerKm: number;
  lifetimeGnssKm: number;
  lifetimeEstimatedKm: number;
  lifetimeEstimatedSharePct: number;
  calibrationKWhPerKm: number;
  lastCalibrationIso: string;
}

export interface LocationData {
  city: string;
  hubName: string;
  lat: number;
  lng: number;
  accuracyMeters: number;
  lastGnssFixIso: string;
  isLiveFix: boolean;
  lastTripRoute: [number, number][];
}

export interface SimInfo {
  iccid: string;
  carrier: 'Airtel IoT' | 'Jio IoT' | 'Vi Business M2M';
  rechargeDateIso: string;
  expiryDateIso: string;
  balanceInr: number;
  validityDays: number;
  daysRemaining: number;
  dataUsedMb: number;
  dataLimitMb: number;
  apiIntegrationStatus: 'Pending Carrier API';
}

export interface BatteryEvent {
  id: string;
  batteryId: string;
  timestampIso: string;
  type: EventType;
  severity: EventSeverity;
  description: string;
}

export interface BatteryPack {
  id: string;
  nickname: string;
  capacityAh: 40 | 45; // 60V 16S 21700 NMC pack variant
  customerId: string | null;
  customerName: string | null;
  customerEmail: string | null;
  rawStatus: Exclude<BatteryStatus, 'low'>; // base status before low-SOC threshold check
  soc: number; // %
  terminalVoltage: number; // V (Daly BMS)
  current: number; // A (+ charging, - discharging)
  packTempC: number;
  dalyBmsFirmware: string;
  faultCode?: string;
  faultMessage?: string;
  lastSeenIso: string;
  lastUpdatedIso: string;
  chargeHistory: ChargePoint[];
  lastChargeSession: LastChargeSession;
  odometer: OdometerData;
  location: LocationData;
  sim: SimInfo;
}

export interface CustomerAccount {
  id: string;
  name: string;
  email: string;
  company: string;
  city: string;
  phone: string;
  createdAtIso: string;
}

export interface AssignmentAuditEntry {
  id: string;
  batteryId: string;
  previousCustomer: string;
  newCustomer: string;
  timestampIso: string;
  action: 'Assigned' | 'Reassigned' | 'Unassigned';
  performedBy: string;
}

export interface AdminSettings {
  lowBatteryThresholdPct: number; // default 20% (configurable — pending client confirmation)
  simWarningDays: number; // default 7 days
  offlineTimeoutMins: number; // fixed spec rule: 10 mins
  stationarySpeedThresholdKmh: number; // 1.5 km/h
  notifications: {
    bmsFaultEmail: boolean;
    simExpiryEmail: boolean;
    offlineAlertEmail: boolean;
    lowSocInApp: boolean;
  };
}

export interface AlertItem {
  id: string;
  batteryId: string;
  category: 'fault' | 'sim' | 'offline' | 'low_soc';
  severity: EventSeverity;
  title: string;
  description: string;
  timestampIso: string;
  acknowledged: boolean;
}

import React from "react";

export type ShuttleKpiIconKind =
  | "ongoing"
  | "completed"
  | "scheduled"
  | "delayed"
  | "failed"
  | "not_started"
  | "total";

interface ShuttleKpiIconProps {
  kind: ShuttleKpiIconKind;
  size?: number;
}

/**
 * Crisp SmartBus circular status icons matching the official Shuttle KPI & Route row style:
 * - ongoing: green half/three-quarter clock circle
 * - completed: blue solid circle with white check mark
 * - delayed: red solid circle with white check mark
 * - scheduled: amber solid circle with white forward curved arrow
 * - not_started: slate-grey solid circle with white horizontal dash (never reached first stop)
 * - total: dark charcoal rounded square with 4 white dots (official SmartBus Total icon)
 */
export function ShuttleStatusIcon({ kind, size = 22 }: ShuttleKpiIconProps) {
  switch (kind) {
    case "ongoing":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="shrink-0" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#ffffff" stroke="#159a0e" strokeWidth="2.2" />
          {/* Filled green 270-degree wedge (clock running) */}
          <path d="M12 4 A8 8 0 1 1 4 12 L12 12 Z" fill="#159a0e" />
        </svg>
      );

    case "completed":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="shrink-0" aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#1560d4" />
          <path
            d="M7.3 12.4 L10.5 15.6 L17.0 8.8"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "delayed":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="shrink-0" aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#c81e1e" />
          <path
            d="M7.3 12.4 L10.5 15.6 L17.0 8.8"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "failed":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="shrink-0" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#ef2323" />
          <path
            d="M8.2 8.2 L15.8 15.8 M15.8 8.2 L8.2 15.8"
            stroke="#ffffff"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      );

    case "scheduled":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="shrink-0" aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#c78300" />
          {/* Curved forward arrow matching SmartBus upcoming/scheduled icon */}
          <path
            d="M7.2 15.8 C7.6 12.2 10.1 10.4 13.4 10.4 L13.4 8.0 L17.6 11.7 L13.4 15.3 L13.4 12.9 C10.8 12.9 9.0 13.9 7.2 15.8 Z"
            fill="#ffffff"
          />
        </svg>
      );

    case "not_started":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="shrink-0" aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#64748b" />
          <line x1="7.5" y1="12" x2="16.5" y2="12" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case "total":
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="shrink-0" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#262626" />
          <circle cx="8.5" cy="8.5" r="2.3" fill="#ffffff" />
          <circle cx="15.5" cy="8.5" r="2.3" fill="#ffffff" />
          <circle cx="8.5" cy="15.5" r="2.3" fill="#ffffff" />
          <circle cx="15.5" cy="15.5" r="2.3" fill="#ffffff" />
        </svg>
      );
  }
}

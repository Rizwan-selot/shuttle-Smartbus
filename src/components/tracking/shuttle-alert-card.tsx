import { useState } from "react";
import { Plus } from "lucide-react";

export interface ShuttleAlertEntry {
  id: string;
  type: string;
  detail: string;
  time: string;
  severity: "critical" | "warning";
  regNo?: string;
}

const PHASE1_ALERT_TYPES = [
  "Over-speed",
  "Harsh driving / driver misbehavior",
  "Route deviation",
  "Skipped stop",
  "Long stop",
  "Schedule delay",
  "Device offline",
  "SOS / emergency",
] as const;

interface ShuttleAlertCardProps {
  alerts: ShuttleAlertEntry[];
  onAddAlert: (alert: ShuttleAlertEntry) => void;
  lang?: "en" | "es";
}

export function ShuttleAlertCard({ alerts, onAddAlert, lang = "en" }: ShuttleAlertCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newType, setNewType] = useState<string>(PHASE1_ALERT_TYPES[0]);
  const [newDetail, setNewDetail] = useState("");

  const handleSave = () => {
    const now = new Date();
    const hh = now.getHours() % 12 || 12;
    const mm = String(now.getMinutes()).padStart(2, "0");
    const period = now.getHours() >= 12 ? "PM" : "AM";
    const isCrit =
      newType === "Over-speed" ||
      newType === "Schedule delay" ||
      newType === "Device offline" ||
      newType === "SOS / emergency";

    onAddAlert({
      id: `al-custom-${Date.now()}`,
      type: newType,
      detail: newDetail.trim() || `${newType} logged by TRAE control center`,
      time: `${String(hh).padStart(2, "0")}:${mm} ${period}`,
      severity: isCrit ? "critical" : "warning",
    });
    setNewDetail("");
    setAdding(false);
    setExpanded(true);
  };

  return (
    <div className="trk-detail-card trk-sb-alert-card">
      <div className="trk-sb-alert-title">{lang === "es" ? "Alerta" : "Alert"}</div>

      <button
        type="button"
        className="trk-sb-alert-total-row"
        onClick={() => alerts.length > 0 && setExpanded((p) => !p)}
        title={alerts.length > 0 ? "Click to show/hide alert details" : undefined}
      >
        <span>{lang === "es" ? "Total" : "Total"}</span>
        <strong>{alerts.length}</strong>
      </button>

      {expanded && alerts.length > 0 && (
        <div className="trk-sb-alert-list">
          {alerts.map((al) => (
            <div key={al.id} className={`trk-v2-alert-item is-${al.severity}`}>
              <div className="flex items-center justify-between gap-1">
                <strong className="text-[10px]">
                  {al.regNo ? `${al.regNo} · ${al.type}` : al.type}
                </strong>
                <span className="text-[9px] opacity-75 shrink-0">{al.time}</span>
              </div>
              <div className="text-[9.5px] opacity-90">{al.detail}</div>
            </div>
          ))}
        </div>
      )}

      {adding && (
        <div className="trk-sb-alert-form">
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value)}
            className="trk-sb-alert-input"
          >
            {PHASE1_ALERT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={newDetail}
            onChange={(e) => setNewDetail(e.target.value)}
            placeholder={lang === "es" ? "Detalle de alerta (opcional)" : "Alert detail (optional)"}
            className="trk-sb-alert-input"
          />
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              className="trk-sb-alert-cancel"
              onClick={() => setAdding(false)}
            >
              {lang === "es" ? "Cancelar" : "Cancel"}
            </button>
            <button
              type="button"
              className="trk-sb-alert-save"
              onClick={handleSave}
            >
              {lang === "es" ? "Guardar" : "Save"}
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        className="trk-sb-alert-add-btn"
        onClick={() => setAdding((p) => !p)}
      >
        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
        <span>{lang === "es" ? "Alerta" : "Alert"}</span>
      </button>
    </div>
  );
}

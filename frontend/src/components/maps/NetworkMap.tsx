"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useState } from "react";
import { MapContainer, Polyline, TileLayer, CircleMarker, Tooltip, useMap } from "react-leaflet";
import L from "leaflet";
import type {
  Asset,
  AssetType,
  ExposureAssessment,
  HouseholdState,
  HydraulicSimulationResult,
  SegmentState,
} from "@/types";
import { cx } from "@/components/common/ui";

export type MapMode = "network" | "risk" | "hydraulic";

/**
 * Warm map palette. Neutral grey for normal pipes, charcoal for primary
 * infrastructure, muted terracotta for selected or suspected segments and a
 * muted rust for confirmed faults and affected households.
 */
const MAP = {
  ink: "#363632",
  neutralPipe: "#8E887E",
  lowExposure: "#A39C92",
  warmGrey: "#89847B",
  canvas: "#F5F1E9",
  white: "#FFFFFF",
  terracotta: "#A77B59",
  critical: "#A4523F",
  householdNormal: "#77736C",
  householdNone: "#E4DED4",
  junctionFill: "#F5F1E9",
} as const;

export const SEGMENT_STYLE: Record<SegmentState, L.PathOptions> = {
  normal: { color: MAP.neutralPipe, weight: 3.5, opacity: 0.95 },
  investigating: { color: MAP.ink, weight: 4, opacity: 0.96, dashArray: "7 5" },
  suspected: { color: MAP.terracotta, weight: 5, opacity: 1 },
  confirmed: { color: MAP.critical, weight: 5.5, opacity: 1 },
};

export const RISK_STYLE: Record<ExposureAssessment["class"], L.PathOptions> = {
  low: { color: MAP.lowExposure, weight: 3.5, opacity: 0.95 },
  moderate: { color: MAP.terracotta, weight: 4.5, opacity: 0.95 },
  high: { color: MAP.critical, weight: 5.5, opacity: 1 },
};

const HOUSEHOLD_FILL: Record<HouseholdState, string> = {
  affected: MAP.critical,
  normal: MAP.householdNormal,
  none: MAP.householdNone,
};

const TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

interface NetworkMapProps {
  assets: Asset[];
  visibleTypes: AssetType[];
  visibleBranches: string[];
  householdStates: Record<string, HouseholdState>;
  segmentStates: Record<string, SegmentState>;
  exposureClasses: Record<string, ExposureAssessment["class"]>;
  mode: MapMode;
  selectedId: string | null;
  onSelect: (id: string) => void;
  focusId?: string | null;
  hydraulicResult?: HydraulicSimulationResult | null;
  height?: number;
  ariaLabel?: string;
}

function FocusController({ target }: { target: [number, number] | null }) {
  const map = useMap();
  const key = target ? `${target[0]},${target[1]}` : "";
  useEffect(() => {
    if (!target) return;
    map.setView(target, Math.max(map.getZoom(), 16), { animate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  return null;
}

export default function NetworkMap({
  assets,
  visibleTypes,
  visibleBranches,
  householdStates,
  segmentStates,
  exposureClasses,
  mode,
  selectedId,
  onSelect,
  focusId,
  hydraulicResult,
  height = 480,
  ariaLabel = "Village water network map",
}: NetworkMapProps) {
  const [tileFailures, setTileFailures] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const byId = useMemo(() => new Map(assets.map((a) => [a.id, a])), [assets]);

  const bounds = useMemo(() => {
    const points = assets.map((a) => [a.lat, a.lng] as [number, number]);
    return L.latLngBounds(points);
  }, [assets]);

  const visible = useMemo(
    () =>
      assets.filter(
        (a) =>
          visibleTypes.includes(a.type) &&
          (visibleBranches.length === 0 || a.branch === null || visibleBranches.includes(a.branch)),
      ),
    [assets, visibleTypes, visibleBranches],
  );

  const pipelines = visible.filter((a) => a.type === "pipeline");
  const points = visible.filter((a) => a.type !== "pipeline");
  const focus = focusId ? byId.get(focusId) : undefined;
  const focusTarget: [number, number] | null = focus ? [focus.lat, focus.lng] : null;
  const tilesFailed = tileFailures >= 4;

  return (
    <div className="relative w-full overflow-hidden rounded-lg border border-line bg-sand" style={{ height }}>
      <MapContainer
        bounds={bounds}
        boundsOptions={{ padding: [28, 28] }}
        scrollWheelZoom
        style={{ height: "100%", width: "100%" }}
        attributionControl
        aria-label={ariaLabel}
      >
        <TileLayer
          url={TILE_URL}
          attribution={TILE_ATTRIBUTION}
          eventHandlers={{ tileerror: () => setTileFailures((n) => n + 1) }}
        />
        <FocusController target={focusTarget} />

        {pipelines.map((p) => {
          const from = p.from ? byId.get(p.from) : undefined;
          const to = p.to ? byId.get(p.to) : undefined;
          if (!from || !to) return null;
          const threshold = hydraulicResult?.pressure_threshold_m ?? 10;
          const simFlow = mode === "hydraulic" && hydraulicResult ? hydraulicResult.flows[p.id] : undefined;
          const isRestrictedTarget =
            mode === "hydraulic" &&
            hydraulicResult !== null &&
            hydraulicResult !== undefined &&
            hydraulicResult.target_pipeline === p.id &&
            hydraulicResult.diameter_factor < 1;

          const base: L.PathOptions =
            mode === "hydraulic" && hydraulicResult
              ? isRestrictedTarget
                ? { color: MAP.critical, weight: 6, opacity: 1, dashArray: "8 4" }
                : {
                    color: simFlow !== undefined && Math.abs(simFlow) > 0.0005 ? MAP.ink : MAP.neutralPipe,
                    weight: simFlow !== undefined && Math.abs(simFlow) > 0.001 ? 4.8 : 3.5,
                    opacity: 0.95,
                  }
              : mode === "risk"
                ? RISK_STYLE[exposureClasses[p.id] ?? "low"]
                : SEGMENT_STYLE[segmentStates[p.id] ?? "normal"];
          const selected = p.id === selectedId;
          const hovered = p.id === hoveredId;
          const selectedNormal = selected && mode === "network" && (segmentStates[p.id] ?? "normal") === "normal";
          return (
            <Polyline
              key={p.id}
              positions={[
                [from.lat, from.lng],
                [to.lat, to.lng],
              ]}
              pathOptions={{
                ...base,
                weight: (base.weight ?? 3.5) + (selected ? 2.5 : hovered ? 1.5 : 0),
                color: selectedNormal ? MAP.terracotta : base.color,
                opacity: 1,
              }}
              eventHandlers={{
                click: () => onSelect(p.id),
                mouseover: () => setHoveredId(p.id),
                mouseout: () => setHoveredId((prev) => (prev === p.id ? null : prev)),
              }}
            >
              <Tooltip sticky>
                <span className="font-mono font-semibold text-ink">{p.id}</span> · {p.name}
                {mode === "hydraulic" && simFlow !== undefined && (
                  <span className="block text-[11px] text-muted">
                    Flow: {(simFlow * 1000).toFixed(3)} L/s
                    {isRestrictedTarget ? ` · Restricted (${Math.round((hydraulicResult?.diameter_factor ?? 1) * 100)}%)` : ""}
                    {!isRestrictedTarget && threshold > 0 ? "" : ""}
                  </span>
                )}
              </Tooltip>
            </Polyline>
          );
        })}

        {points.map((a) => {
          const selected = a.id === selectedId;
          const hovered = a.id === hoveredId;
          const common = {
            eventHandlers: {
              click: () => onSelect(a.id),
              mouseover: () => setHoveredId(a.id),
              mouseout: () => setHoveredId((prev) => (prev === a.id ? null : prev)),
            },
          };
          const simPressure = mode === "hydraulic" && hydraulicResult ? hydraulicResult.pressures[a.id] : undefined;
          const pThreshold = hydraulicResult?.pressure_threshold_m ?? 10;

          if (a.type === "household") {
            const state = householdStates[a.id] ?? "none";
            const hydFill =
              simPressure === undefined
                ? MAP.householdNone
                : simPressure < pThreshold
                  ? MAP.critical
                  : simPressure < pThreshold + 10
                    ? MAP.terracotta
                    : MAP.householdNormal;
            return (
              <CircleMarker
                key={a.id}
                center={[a.lat, a.lng]}
                radius={selected ? 8 : hovered ? 7 : 5.5}
                pathOptions={{
                  color: selected ? MAP.ink : mode === "hydraulic" ? MAP.white : state === "none" ? MAP.warmGrey : MAP.white,
                  weight: selected ? 2.5 : 1.5,
                  fillColor: mode === "hydraulic" && hydraulicResult ? hydFill : HOUSEHOLD_FILL[state],
                  fillOpacity: 1,
                }}
                {...common}
              >
                <Tooltip>
                  <span className="font-mono font-semibold text-ink">{a.id}</span> ·{" "}
                  {mode === "hydraulic" && simPressure !== undefined
                    ? `${simPressure.toFixed(2)} m${simPressure < pThreshold ? " (below threshold)" : " (adequate)"}`
                    : state === "affected"
                      ? "supply problem reported"
                      : state === "normal"
                        ? "normal flow"
                        : "no verified report"}
                </Tooltip>
              </CircleMarker>
            );
          }
          if (a.type === "source" || a.type === "reservoir") {
            return (
              <CircleMarker
                key={a.id}
                center={[a.lat, a.lng]}
                radius={selected ? 11.5 : hovered ? 10.5 : 9.5}
                pathOptions={{ color: selected ? MAP.terracotta : MAP.white, weight: 2.5, fillColor: MAP.ink, fillOpacity: 1 }}
                {...common}
              >
                <Tooltip>
                  <span className="font-mono font-semibold text-ink">{a.id}</span> · {a.name}
                  {mode === "hydraulic" && simPressure !== undefined && (
                    <span className="block text-[11px] text-muted">Pressure: {simPressure.toFixed(2)} m</span>
                  )}
                </Tooltip>
              </CircleMarker>
            );
          }
          if (a.type === "valve") {
            return (
              <CircleMarker
                key={a.id}
                center={[a.lat, a.lng]}
                radius={selected ? 7.5 : hovered ? 6.5 : 5.5}
                pathOptions={{ color: MAP.ink, weight: 1.8, fillColor: MAP.terracotta, fillOpacity: 1 }}
                {...common}
              >
                <Tooltip>
                  <span className="font-mono font-semibold text-ink">{a.id}</span> · {a.name}
                </Tooltip>
              </CircleMarker>
            );
          }
          const junctionFill =
            mode === "hydraulic" && simPressure !== undefined
              ? simPressure < pThreshold
                ? MAP.critical
                : simPressure < pThreshold + 10
                  ? MAP.terracotta
                  : MAP.junctionFill
              : MAP.junctionFill;
          return (
            <CircleMarker
              key={a.id}
              center={[a.lat, a.lng]}
              radius={selected ? 7.5 : hovered ? 6 : 4.8}
              pathOptions={{ color: MAP.ink, weight: selected ? 3 : 2, fillColor: junctionFill, fillOpacity: 1 }}
              {...common}
            >
              <Tooltip>
                <span className="font-mono font-semibold text-ink">{a.id}</span> · {a.name}
                {mode === "hydraulic" && simPressure !== undefined && (
                  <span className="block text-[11px] text-muted">Pressure: {simPressure.toFixed(2)} m</span>
                )}
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {tilesFailed && (
        <div
          role="status"
          className="absolute left-3 top-3 z-[500] max-w-xs rounded-md border border-line bg-sand/95 px-3 py-2 text-xs leading-relaxed text-muted"
        >
          <span className="font-semibold text-ink">Base map unavailable.</span> Map tiles could not be loaded, so the network is shown on a plain stone background. Every node remains selectable.
        </div>
      )}
    </div>
  );
}

interface LegendProps {
  mode: MapMode;
  className?: string;
}

export function MapLegend({ mode, className }: LegendProps) {
  const item = (swatch: React.ReactNode, label: string) => (
    <li key={label} className="flex items-center gap-2 text-xs text-muted">
      {swatch}
      <span>{label}</span>
    </li>
  );
  const line = (color: string, dashed = false, weight = 3) => (
    <span
      aria-hidden="true"
      className="inline-block w-6"
      style={{ borderTop: `${weight}px ${dashed ? "dashed" : "solid"} ${color}` }}
    />
  );
  const dot = (color: string, border: string = MAP.white, size = 10) => (
    <span
      aria-hidden="true"
      className="inline-block rounded-full"
      style={{ width: size, height: size, background: color, border: `2px solid ${border}` }}
    />
  );

  return (
    <div className={cx("flex flex-wrap gap-x-5 gap-y-2", className)}>
      {mode === "network" ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Pipeline status legend">
          {item(line(MAP.neutralPipe, false, 3.5), "Normal segment")}
          {item(line(MAP.ink, true, 3.5), "Under investigation")}
          {item(line(MAP.terracotta, false, 4.5), "Suspected fault")}
          {item(line(MAP.critical, false, 5), "Confirmed fault")}
        </ul>
      ) : mode === "hydraulic" ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Hydraulic legend">
          {item(line(MAP.critical, true, 4.5), "Restricted target pipe")}
          {item(line(MAP.ink, false, 4), "Higher flow main")}
          {item(line(MAP.neutralPipe, false, 3), "Lower flow main")}
          {item(dot(MAP.critical), "Pressure below threshold")}
          {item(dot(MAP.terracotta), "Marginal pressure")}
          {item(dot(MAP.householdNormal), "Adequate pressure")}
        </ul>
      ) : (
        <ul className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Exposure legend">
          {item(line(MAP.lowExposure, false, 3.5), "Low exposure")}
          {item(line(MAP.terracotta, false, 4.5), "Moderate exposure")}
          {item(line(MAP.critical, false, 5), "High exposure")}
        </ul>
      )}
      {mode !== "hydraulic" && (
        <ul className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Asset legend">
          {item(dot(MAP.ink, MAP.ink, 11), "Source / reservoir")}
          {item(dot(MAP.junctionFill, MAP.ink, 9), "Junction")}
          {item(dot(MAP.terracotta, MAP.ink, 9), "Valve")}
          {item(dot(MAP.critical), "Household: supply problem")}
          {item(dot(MAP.householdNormal), "Household: normal flow")}
          {item(dot(MAP.householdNone, MAP.warmGrey), "Household: no report")}
        </ul>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";

type ComponentKey = "source" | "reservoir" | "trunk" | "branchA" | "pipelineC04" | "branchB";
type Accent = "ink" | "terracotta" | "stone";

interface TwinNodeInfo {
  id: string;
  label: string;
  meta: string;
  status: string;
  tone: Accent;
  detail: string;
}

/**
 * Warm architectural-drawing palette for the schematic. Kept in one place so
 * the illustration can be retuned without touching its geometry.
 */
const C = {
  ink: "#363632",
  inkSoft: "#504B44",
  muted: "#77736C",
  warmGrey: "#89847B",
  stone: "#D0C6B8",
  stoneDeep: "#BFB3A2",
  stoneDeeper: "#A6998A",
  sand: "#EDE8DF",
  canvas: "#F5F1E9",
  surface: "#FBFAF7",
  white: "#FFFFFF",
  line: "#E4DED4",
  terracotta: "#A77B59",
  /** Small technical detail only: standing water in the intake and reservoir. */
  water: "#9CA8AE",
} as const;

const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";
const SANS = "Inter, ui-sans-serif, system-ui, sans-serif";

const ACCENT_HEX: Record<Accent, string> = {
  ink: C.ink,
  terracotta: C.terracotta,
  stone: C.warmGrey,
};

const NODE_INFO: Record<ComponentKey, TwinNodeInfo> = {
  source: {
    id: "SRC-01",
    label: "Water Source",
    meta: "Spring intake · EL 2,862 m",
    status: "Gravity-fed intake",
    tone: "ink",
    detail: "Primary spring chamber feeding the village storage reservoir via insulated DN90 main.",
  },
  reservoir: {
    id: "RES-01",
    label: "Storage Reservoir",
    meta: "45 kL concrete tank · EL 2,841 m",
    status: "Operating",
    tone: "ink",
    detail: "Balances gravity head for all five distribution branches downstream of valve V-01.",
  },
  trunk: {
    id: "P-T1 / P-T2",
    label: "Buried Trunk Main",
    meta: "DN90 HDPE · Cover 85 cm",
    status: "Low relative exposure",
    tone: "stone",
    detail: "Sub-surface trunk line insulated beneath frost cover from intake chamber to central junction J-00.",
  },
  branchA: {
    id: "BR-A",
    label: "Distribution Branch A",
    meta: "Upper Terrace · 8 households",
    status: "Normal flow reported",
    tone: "stone",
    detail: "Buried distribution main serving upper terrace homes with verified normal-flow reports.",
  },
  pipelineC04: {
    id: "Pipeline C-04",
    label: "Vulnerable Segment · C-04",
    meta: "Exposed span · Uninsulated · EL 2,776 m",
    status: "Exposure 74/100 · Inspect on site",
    tone: "terracotta",
    detail: "Above-ground crossing lacking insulation. Highlighted for field inspection, not confirmed frozen.",
  },
  branchB: {
    id: "BR-B",
    label: "Distribution Branch B",
    meta: "Eastern Slope · 8 households",
    status: "Under monitoring",
    tone: "stone",
    detail: "Partially exposed lower span; monitored via household pressure reports and isolation valves.",
  },
};

function IsoHouse({
  x,
  y,
  scale = 1,
  affected = false,
  selected = false,
}: {
  x: number;
  y: number;
  scale?: number;
  affected?: boolean;
  selected?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {/* Ground shadow */}
      <polygon points="-13,8 2,16 17,8 2,0" fill={C.ink} opacity="0.08" />
      {/* Front-left wall (warm ivory) */}
      <polygon points="-11,7 1,13 1,1 -11,-5" fill={C.surface} stroke={C.warmGrey} strokeWidth="0.7" />
      {/* Front-right wall (sand shade) */}
      <polygon points="1,13 13,7 13,-5 1,1" fill={C.sand} stroke={C.warmGrey} strokeWidth="0.7" />
      {/* Recessed windows */}
      <polygon points="-7,2 -3,4 -3,0 -7,-2" fill={C.ink} opacity="0.7" />
      <polygon points="5,4 9,2 9,-2 5,0" fill={C.ink} opacity="0.5" />
      {/* Pitched roof left facet (warm grey) */}
      <polygon points="-13,-4 1,3 1,-9 -13,-13" fill={C.warmGrey} stroke={C.ink} strokeWidth="0.6" />
      {/* Pitched roof right facet (charcoal shade) */}
      <polygon points="1,3 15,-4 15,-13 1,-9" fill={C.inkSoft} stroke={C.ink} strokeWidth="0.6" />
      {/* Snow cap over roof ridge */}
      <polygon points="-13,-4 1,3 15,-4 12,-7 1,-12 -10,-7" fill={C.white} opacity="0.92" />
      <line x1="-10" y1="-7" x2="12" y2="-7" stroke={C.stone} strokeWidth="0.5" />
      {/* Status marker dot */}
      <circle
        cx="1"
        cy="-15"
        r={selected ? "3.8" : "2.8"}
        fill={affected ? C.terracotta : C.warmGrey}
        stroke={C.white}
        strokeWidth="1.2"
      />
    </g>
  );
}

function WinterConifer({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity="0.55">
      <line x1="0" y1="2" x2="0" y2="-13" stroke={C.ink} strokeWidth="1" />
      <polygon points="0,-16 -5,-6 5,-6" fill={C.warmGrey} />
      <polygon points="0,-11 -6.5,0 6.5,0" fill={C.inkSoft} />
      <polygon points="0,-16 -2.5,-11 2.5,-11" fill={C.white} opacity="0.7" />
    </g>
  );
}

function CalloutTag({
  x,
  y,
  title,
  sub,
  align = "left",
  accent = "ink",
  active = false,
}: {
  x: number;
  y: number;
  title: string;
  sub: string;
  align?: "left" | "right";
  accent?: Accent;
  active?: boolean;
}) {
  const w = Math.max(title.length * 6.5, sub.length * 5.6) + 22;
  const rx = align === "right" ? x - w : x;
  const dotColor = ACCENT_HEX[accent];
  const borderColor = active ? (accent === "terracotta" ? C.terracotta : C.ink) : C.line;

  return (
    <g>
      <rect
        x={rx}
        y={y}
        width={w}
        height={32}
        rx="4"
        fill={C.white}
        fillOpacity="0.96"
        stroke={borderColor}
        strokeWidth={active ? "1.35" : "0.9"}
      />
      <rect x={rx} y={y + 6} width="2.5" height="20" rx="1" fill={dotColor} />
      <text x={rx + 10} y={y + 13.5} fontSize="10" fontWeight="600" fill={C.ink} fontFamily={SANS}>
        {title}
      </text>
      <text x={rx + 10} y={y + 25} fontSize="8.8" fill={C.muted} fontFamily={MONO}>
        {sub}
      </text>
    </g>
  );
}

export default function HeroDigitalTwin() {
  const [selected, setSelected] = useState<ComponentKey>("pipelineC04");
  const [hovered, setHovered] = useState<ComponentKey | null>(null);
  const currentKey = hovered ?? selected;
  const info = NODE_INFO[currentKey];

  const interactive = (key: ComponentKey, label: string) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": label,
    className: "cursor-pointer outline-none",
    onMouseEnter: () => setHovered(key),
    onMouseLeave: () => setHovered(null),
    onFocus: () => setSelected(key),
    onClick: () => setSelected(key),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setSelected(key);
      }
    },
  });

  const isActive = (key: ComponentKey) => hovered === key || selected === key;

  return (
    <figure
      className="relative overflow-hidden rounded-xl border border-line bg-sand"
      aria-label="Interactive isometric digital twin diagram of the Himadri-01 winter water distribution network"
    >
      {/* Top engineering specification strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-2.5 text-[10px] font-medium uppercase tracking-[0.09em] text-muted">
        <span className="inline-flex items-center gap-2 font-mono text-ink">
          <span className="h-1.5 w-1.5 rounded-full bg-terracotta" aria-hidden="true" />
          Himadri-01 · Digital Twin Schematic
        </span>
        <span className="font-mono">ELEV 2,748–2,862 m · 40 HH</span>
      </div>

      {/* Light stone drafting canvas with a very subtle warm-grey grid */}
      <div className="bg-eng-grid relative px-2 pt-2 sm:px-4 sm:pt-3">
        <svg viewBox="0 0 680 430" className="h-auto w-full select-none" role="img" aria-labelledby="frostline-twin-title">
          <title id="frostline-twin-title">
            Isometric schematic of the Himadri-01 village water network showing snow-covered mountain ridges, water source SRC-01, storage reservoir RES-01, buried trunk pipelines, distribution branches, connected houses, and exposed Pipeline C-04 highlighted in muted terracotta.
          </title>

          <defs>
            <linearGradient id="skyWash" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.sand} stopOpacity="0.75" />
              <stop offset="100%" stopColor={C.canvas} stopOpacity="0" />
            </linearGradient>
            <linearGradient id="terrainTop" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={C.surface} />
              <stop offset="55%" stopColor={C.canvas} />
              <stop offset="100%" stopColor={C.sand} />
            </linearGradient>
            <pattern id="soilHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <line x1="0" y1="0" x2="0" y2="8" stroke={C.warmGrey} strokeWidth="0.6" opacity="0.3" />
            </pattern>
            <pattern id="subGrid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M24 0 L0 0 0 24" fill="none" stroke={C.warmGrey} strokeWidth="0.4" opacity="0.14" />
            </pattern>
          </defs>

          {/* Subtle background drafting wash */}
          <rect x="0" y="0" width="680" height="430" fill="url(#skyWash)" />
          <rect x="0" y="0" width="680" height="430" fill="url(#subGrid)" />

          {/* Corner drafting crosshairs */}
          <g stroke={C.warmGrey} strokeWidth="0.7" opacity="0.5">
            <path d="M12 18 H22 M17 13 V23" />
            <path d="M658 18 H668 M663 13 V23" />
          </g>

          {/* Altitude ticks on far left */}
          <g fontFamily={MONO} fontSize="7.5" fill={C.warmGrey} opacity="0.85">
            <line x1="12" y1="128" x2="20" y2="128" stroke={C.warmGrey} strokeWidth="0.6" />
            <text x="12" y="124">2860m</text>
            <line x1="12" y1="210" x2="20" y2="210" stroke={C.warmGrey} strokeWidth="0.6" />
            <text x="12" y="206">2820m</text>
            <line x1="12" y1="292" x2="20" y2="292" stroke={C.warmGrey} strokeWidth="0.6" />
            <text x="12" y="288">2780m</text>
          </g>

          {/* Distant background contour arcs */}
          <g fill="none" stroke={C.stone} strokeWidth="0.9" opacity="0.7">
            <path d="M-10 155 Q 150 96, 320 120 T 690 102" />
            <path d="M-10 170 Q 170 112, 340 135 T 690 118" />
          </g>

          {/* Snow-covered Himalayan range in beige and sandstone */}
          <g aria-hidden="true">
            {/* Far back ridge */}
            <polygon points="0,168 92,82 186,154 275,70 375,148 475,78 585,152 680,104 680,200 0,200" fill={C.line} opacity="0.85" />

            {/* Left peak */}
            <polygon points="-8,186 96,72 126,184" fill={C.surface} />
            <polygon points="96,72 198,176 126,184" fill={C.stoneDeep} />
            <polygon points="96,72 78,108 98,102 108,118 120,102" fill={C.white} />
            <polygon points="96,72 120,102 108,118 134,126 112,92" fill={C.sand} opacity="0.9" />

            {/* Tall central peak */}
            <polygon points="140,180 268,36 292,172" fill={C.white} />
            <polygon points="268,36 402,166 292,172" fill={C.stoneDeeper} opacity="0.8" />
            <polygon points="268,36 232,88 260,82 276,104 292,172" fill={C.surface} opacity="0.95" />
            <polygon points="268,36 308,92 288,96 276,104 292,118 268,36" fill={C.sand} />
            <line x1="268" y1="36" x2="292" y2="172" stroke={C.warmGrey} strokeWidth="0.6" opacity="0.45" />

            {/* Right peak */}
            <polygon points="354,174 476,66 498,174" fill={C.surface} />
            <polygon points="476,66 612,174 498,174" fill={C.stoneDeeper} opacity="0.7" />
            <polygon points="476,66 446,106 472,100 486,116 498,102" fill={C.white} />
            <polygon points="476,66 508,108 486,116 498,102" fill={C.sand} opacity="0.9" />

            {/* Far right flank */}
            <polygon points="545,180 628,108 692,170 692,208 545,208" fill={C.stone} opacity="0.8" />
            <polygon points="628,108 692,170 645,174" fill={C.stoneDeeper} opacity="0.6" />
          </g>

          {/* Main isometric terrain plateau with geological cross-section cutaway */}
          <g>
            {/* Soft drop silhouette under plateau */}
            <polygon points="46,246 312,396 644,282 372,162" fill={C.ink} opacity="0.05" transform="translate(0, 12)" />

            {/* Left subterranean cutaway wall */}
            <polygon points="48,236 312,380 312,412 48,266" fill={C.stone} stroke={C.warmGrey} strokeWidth="0.7" />
            <polygon points="48,236 312,380 312,412 48,266" fill="url(#soilHatch)" />
            {/* Frost-line soil stratum marker line */}
            <path d="M48,248 L312,392" stroke={C.warmGrey} strokeWidth="0.9" strokeDasharray="4 4" opacity="0.8" />

            {/* Right subterranean cutaway wall */}
            <polygon points="312,380 642,268 642,298 312,412" fill={C.stoneDeep} stroke={C.warmGrey} strokeWidth="0.7" />
            <path d="M312,392 L642,280" stroke={C.ink} strokeWidth="0.75" strokeDasharray="4 4" opacity="0.4" />

            {/* Top terrain surface: warm ivory */}
            <polygon points="48,236 364,148 642,268 312,380" fill="url(#terrainTop)" stroke={C.warmGrey} strokeWidth="0.9" />

            {/* Topographic contour bands across the isometric slope */}
            <g fill="none" stroke={C.stone} strokeWidth="0.85" opacity="0.95">
              <path d="M98,218 Q 210,192 315,212 T 535,216" />
              <path d="M138,248 Q 260,224 375,244 T 580,248" />
              <path d="M180,282 Q 305,256 410,276 T 598,282" />
              <path d="M225,316 Q 345,292 440,312 T 560,310" />
              <path d="M265,346 Q 350,330 435,342" />
            </g>

            {/* Village path trace */}
            <path
              d="M126,204 C210,232 290,260 398,280 C475,294 522,276 570,256"
              fill="none"
              stroke={C.line}
              strokeWidth="12"
              strokeLinecap="round"
              opacity="0.75"
            />
            <path
              d="M126,204 C210,232 290,260 398,280 C475,294 522,276 570,256"
              fill="none"
              stroke={C.white}
              strokeWidth="1.2"
              strokeDasharray="5 5"
              opacity="0.8"
            />

            {/* Winter conifers anchoring scale */}
            <WinterConifer x={88} y={226} s={0.95} />
            <WinterConifer x={101} y={232} s={0.78} />
            <WinterConifer x={152} y={196} s={0.72} />
            <WinterConifer x={368} y={182} s={0.7} />
            <WinterConifer x={596} y={248} s={0.82} />
            <WinterConifer x={610} y={254} s={0.68} />
            <WinterConifer x={162} y={298} s={0.78} />
          </g>

          {/* Subsurface cutaway: buried frost-cover pipe inside cross-section */}
          <g aria-hidden="true">
            <path d="M108,286 L236,356" stroke={C.ink} strokeWidth="7" strokeLinecap="round" opacity="0.14" />
            <path d="M108,286 L236,356" stroke={C.ink} strokeWidth="2.4" strokeDasharray="6 4" strokeLinecap="round" opacity="0.8" />
            <circle cx="108" cy="286" r="2.8" fill={C.ink} opacity="0.8" />
            <circle cx="236" cy="356" r="2.8" fill={C.ink} opacity="0.8" />
            {/* Frost-cover depth dimension tick */}
            <line x1="172" y1="304" x2="172" y2="320" stroke={C.ink} strokeWidth="0.75" opacity="0.7" />
            <line x1="168" y1="304" x2="176" y2="304" stroke={C.ink} strokeWidth="0.7" opacity="0.7" />
            <line x1="168" y1="320" x2="176" y2="320" stroke={C.ink} strokeWidth="0.7" opacity="0.7" />
            <line x1="128" y1="312" x2="108" y2="346" stroke={C.warmGrey} strokeWidth="0.75" />
            <text x="50" y="362" fontSize="8" fontWeight="600" fill={C.ink} fontFamily={MONO} opacity="0.9">
              BURIED COVER · 85 CM
            </text>
            <text x="50" y="373" fontSize="7.2" fill={C.muted} fontFamily={MONO}>
              Sub-surface frost line
            </text>
          </g>

          {/* PIPELINE NETWORK */}
          {/* 1. Buried Trunk Main P-T1: SRC-01 → RES-01 */}
          <g {...interactive("trunk", "Inspect buried trunk main P-T1")}>
            <path d="M118,184 L204,218" stroke="transparent" strokeWidth="14" fill="none" />
            <path
              d="M118,184 L204,218"
              stroke={C.stone}
              strokeWidth={isActive("trunk") ? "10" : "8"}
              strokeLinecap="round"
              opacity="0.7"
            />
            <path
              d="M118,184 L204,218"
              stroke={C.ink}
              strokeWidth={isActive("trunk") ? "3.8" : "2.8"}
              strokeDasharray="6 3"
              strokeLinecap="round"
            />
          </g>

          {/* 2. Primary Outlet Trunk P-T2: RES-01 → J-00 */}
          <g {...interactive("trunk", "Inspect primary reservoir outlet main P-T2")}>
            <path d="M226,226 L316,254" stroke="transparent" strokeWidth="14" fill="none" />
            <path d="M226,226 L316,254" stroke={C.white} strokeWidth="7" strokeLinecap="round" opacity="0.8" />
            <path d="M226,226 L316,254" stroke={C.ink} strokeWidth={isActive("trunk") ? "4.6" : "3.6"} strokeLinecap="round" />
            {/* Isolation valve V-01 on trunk */}
            <rect
              x="266"
              y="235"
              width="10"
              height="10"
              rx="2"
              transform="rotate(45 271 240)"
              fill={C.white}
              stroke={C.ink}
              strokeWidth="1.6"
            />
          </g>

          {/* 3. Distribution Branch A (Upper Terrace): neutral grey */}
          <g {...interactive("branchA", "Inspect Distribution Branch A")}>
            <path d="M316,254 L414,214 L498,194 L558,188" stroke="transparent" strokeWidth="16" fill="none" />
            <path
              d="M316,254 L414,214 L498,194 L558,188"
              stroke={C.stone}
              strokeWidth={isActive("branchA") ? "8.5" : "6.5"}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d="M316,254 L414,214 L498,194 L558,188"
              stroke={isActive("branchA") ? C.ink : C.warmGrey}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {/* Service stubs to Branch A houses */}
            <g stroke={C.warmGrey} strokeWidth="1.1" strokeDasharray="2.5 2.5">
              <line x1="414" y1="214" x2="404" y2="196" />
              <line x1="498" y1="194" x2="492" y2="174" />
              <line x1="558" y1="188" x2="554" y2="168" />
            </g>
          </g>

          {/* 4. Distribution Branch B (Eastern Slope): neutral grey */}
          <g {...interactive("branchB", "Inspect Distribution Branch B")}>
            <path d="M316,254 L412,268 L494,258 L566,266" stroke="transparent" strokeWidth="16" fill="none" />
            <path
              d="M316,254 L412,268 L494,258 L566,266"
              stroke={C.stone}
              strokeWidth={isActive("branchB") ? "8.5" : "6.5"}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d="M316,254 L412,268 L494,258 L566,266"
              stroke={isActive("branchB") ? C.ink : C.warmGrey}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <g stroke={C.warmGrey} strokeWidth="1.1" strokeDasharray="2.5 2.5">
              <line x1="412" y1="268" x2="416" y2="246" />
              <line x1="494" y1="258" x2="498" y2="236" />
              <line x1="566" y1="266" x2="572" y2="244" />
            </g>
          </g>

          {/* 5. Branch C feeder to C-04 + downstream C tail */}
          <g>
            {/* Feeder J-00 to J-C1 (buried slope) */}
            <path d="M316,254 L276,294" stroke={C.stone} strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M316,254 L276,294" stroke={C.warmGrey} strokeWidth="2.2" strokeLinecap="round" fill="none" />
            {/* Downstream tail from J-C2 to houses */}
            <path d="M388,314 L468,322" stroke={C.terracotta} strokeWidth="4" opacity="0.3" strokeLinecap="round" fill="none" />
            <path d="M388,314 L468,322" stroke={C.warmGrey} strokeWidth="2" strokeDasharray="4 2" strokeLinecap="round" fill="none" />
            <g stroke={C.terracotta} strokeWidth="1.1" strokeDasharray="2.5 2.5">
              <line x1="388" y1="314" x2="394" y2="294" />
              <line x1="468" y1="322" x2="478" y2="302" />
              <line x1="334" y1="306" x2="334" y2="338" opacity="0.55" />
            </g>
          </g>

          {/* 6. Branch D (Lower-left slope) */}
          <g>
            <path d="M316,254 L234,274 L178,286" stroke={C.stone} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M316,254 L234,274 L178,286" stroke={C.warmGrey} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <line x1="234" y1="274" x2="218" y2="254" stroke={C.warmGrey} strokeWidth="1" strokeDasharray="2.5 2.5" />
          </g>

          {/* 7. EXPOSED VULNERABLE SEGMENT: PIPELINE C-04 (muted terracotta) */}
          <g {...interactive("pipelineC04", "Inspect vulnerable Pipeline C-04")}>
            <path d="M276,294 L388,314" stroke="transparent" strokeWidth="24" fill="none" />
            {/* Shadow cast beneath the raised above-ground pipe */}
            <path d="M276,304 L388,324" stroke={C.ink} strokeWidth="4" strokeLinecap="round" opacity="0.14" />
            {/* Steel support stanchions indicating exposed above-ground pipe */}
            <g stroke={C.ink} strokeWidth="1.5">
              <line x1="305" y1="299" x2="305" y2="310" />
              <line x1="301" y1="310" x2="309" y2="310" />
              <line x1="359" y1="309" x2="359" y2="320" />
              <line x1="355" y1="320" x2="363" y2="320" />
            </g>
            {/* Dashed inspection bracket */}
            <rect
              x="278"
              y="283"
              width="108"
              height="29"
              rx="4"
              fill={C.terracotta}
              fillOpacity={isActive("pipelineC04") ? "0.14" : "0.08"}
              stroke={C.terracotta}
              strokeWidth={isActive("pipelineC04") ? "1.3" : "0.9"}
              strokeDasharray="4 3"
              transform="rotate(10.1 332 304)"
            />
            {/* Pipe outer casing */}
            <path d="M276,294 L388,314" stroke={C.surface} strokeWidth={isActive("pipelineC04") ? "10" : "8"} strokeLinecap="round" />
            {/* Core terracotta highlight */}
            <path d="M276,294 L388,314" stroke={C.terracotta} strokeWidth={isActive("pipelineC04") ? "6" : "4.8"} strokeLinecap="round" />
            {/* Inner highlight axis */}
            <path d="M276,294 L388,314" stroke={C.canvas} strokeWidth="1.1" strokeDasharray="10 6" opacity="0.75" strokeLinecap="round" />
            {/* Condition diamond marker */}
            <g transform="translate(332 304)">
              <polygon points="0,-7 7,0 0,7 -7,0" fill={C.ink} stroke={C.white} strokeWidth="1.2" />
              <text x="0" y="3" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={C.terracotta} fontFamily={MONO}>
                !
              </text>
            </g>
          </g>

          {/* JUNCTION & VALVE NODES */}
          {[
            { cx: 316, cy: 254, r: 5.5, primary: true, id: "J-00" },
            { cx: 414, cy: 214, r: 4, primary: false, id: "J-A1" },
            { cx: 498, cy: 194, r: 4, primary: false, id: "J-A2" },
            { cx: 558, cy: 188, r: 3.6, primary: false, id: "J-A3" },
            { cx: 412, cy: 268, r: 4, primary: false, id: "J-B1" },
            { cx: 494, cy: 258, r: 4, primary: false, id: "J-B2" },
            { cx: 566, cy: 266, r: 3.6, primary: false, id: "J-B3" },
            { cx: 276, cy: 294, r: 4.5, primary: false, id: "J-C1" },
            { cx: 388, cy: 314, r: 4.5, primary: false, id: "J-C2" },
            { cx: 468, cy: 322, r: 3.6, primary: false, id: "J-C3" },
            { cx: 234, cy: 274, r: 3.6, primary: false, id: "J-D1" },
          ].map((node) => (
            <g key={node.id}>
              <circle
                cx={node.cx}
                cy={node.cy}
                r={node.r + (node.primary ? 2.5 : 0)}
                fill={node.primary ? C.stone : "none"}
                opacity={node.primary ? "0.55" : "0"}
              />
              <circle
                cx={node.cx}
                cy={node.cy}
                r={node.r}
                fill={C.white}
                stroke={node.id === "J-C1" || node.id === "J-C2" ? C.terracotta : C.ink}
                strokeWidth={node.primary ? "2.4" : "1.8"}
              />
            </g>
          ))}

          {/* Water Source (spring intake chamber SRC-01) */}
          <g {...interactive("source", "Inspect Water Source SRC-01")}>
            <polygon points="94,184 114,194 134,184 114,174" fill={C.ink} opacity="0.12" transform="translate(0, 6)" />
            {/* Masonry intake walls */}
            <polygon points="98,184 114,192 114,170 98,162" fill={C.line} stroke={C.ink} strokeWidth="1" />
            <polygon points="114,192 132,183 132,161 114,170" fill={C.stone} stroke={C.ink} strokeWidth="1" />
            {/* Charcoal capstone */}
            <polygon points="96,161 114,170 134,160 116,151" fill={C.ink} />
            {/* Spring basin pool (small technical water detail) */}
            <ellipse cx="122" cy="186" rx="9" ry="4.5" fill={C.water} stroke={C.ink} strokeWidth="0.9" />
            <ellipse cx="122" cy="185.5" rx="5.5" ry="2.5" fill={C.white} opacity="0.6" />
            {isActive("source") && <circle cx="115" cy="172" r="24" fill="none" stroke={C.ink} strokeWidth="1.2" strokeDasharray="3 3" />}
          </g>

          {/* Storage Reservoir (isometric 45 kL tank RES-01) */}
          <g {...interactive("reservoir", "Inspect Storage Reservoir RES-01")}>
            <ellipse cx="212" cy="224" rx="26" ry="12" fill={C.ink} opacity="0.12" />
            {/* Cylinder body */}
            <path d="M188,196 L188,218 A24,11 0 0,0 236,218 L236,196 Z" fill={C.surface} stroke={C.ink} strokeWidth="1.1" />
            {/* Water level band cutaway (small technical water detail) */}
            <path d="M189,204 A23,10 0 0,0 235,204 L235,213 A23,10 0 0,1 189,213 Z" fill={C.water} opacity="0.85" />
            <path d="M189,209 A23,10 0 0,0 235,209" fill="none" stroke={C.ink} strokeWidth="0.8" strokeDasharray="2 2" />
            {/* Shaded right cylinder wall */}
            <path d="M212,206 L212,229 A24,11 0 0,0 236,218 L236,196 A24,11 0 0,1 212,206 Z" fill={C.ink} opacity="0.12" />
            {/* Reservoir concrete cap ellipse */}
            <ellipse cx="212" cy="196" rx="24" ry="10.5" fill={C.sand} stroke={C.ink} strokeWidth="1.2" />
            {/* Access hatch */}
            <ellipse cx="212" cy="196" rx="9" ry="4" fill={C.ink} />
            <ellipse cx="212" cy="195" rx="6" ry="2.2" fill={C.warmGrey} />
            {isActive("reservoir") && <ellipse cx="212" cy="208" rx="31" ry="23" fill="none" stroke={C.ink} strokeWidth="1.2" strokeDasharray="3 3" />}
          </g>

          {/* CONNECTED RESIDENTIAL BUILDINGS */}
          {/* Branch A cluster (normal flow) */}
          <IsoHouse x={402} y={192} scale={0.9} />
          <IsoHouse x={492} y={170} scale={0.92} />
          <IsoHouse x={552} y={162} scale={0.86} />

          {/* Branch B cluster */}
          <IsoHouse x={418} y={240} scale={0.95} />
          <IsoHouse x={498} y={230} scale={0.95} />
          <IsoHouse x={572} y={238} scale={0.88} />

          {/* Branch C downstream houses (terracotta indicator: affected sector) */}
          <IsoHouse x={396} y={292} scale={0.94} affected selected={isActive("pipelineC04")} />
          <IsoHouse x={478} y={298} scale={0.96} affected selected={isActive("pipelineC04")} />

          {/* Branch D cluster */}
          <IsoHouse x={214} y={252} scale={0.88} />

          {/* J-00 central junction micro-label */}
          <g>
            <rect x="303" y="230" width="26" height="13" rx="2.5" fill={C.ink} />
            <text x="316" y="239.5" textAnchor="middle" fontSize="7.8" fontWeight="600" fill={C.canvas} fontFamily={MONO}>
              J-00
            </text>
          </g>

          {/* RESTRAINED TECHNICAL ANNOTATIONS & LEADER LINES (collision-free coordinates) */}
          {/* Water Source */}
          <g stroke={C.ink} strokeWidth="0.9" fill="none" opacity="0.8">
            <line x1="114" y1="151" x2="114" y2="66" />
            <circle cx="114" cy="151" r="2.2" fill={C.ink} />
          </g>
          <CalloutTag x={28} y={34} title="Water Source" sub="SRC-01 · 2,862 m" accent="ink" active={isActive("source")} />

          {/* Storage Reservoir */}
          <g stroke={C.ink} strokeWidth="0.9" fill="none" opacity="0.8">
            <line x1="212" y1="185" x2="212" y2="128" />
            <circle cx="212" cy="185" r="2.2" fill={C.ink} />
          </g>
          <CalloutTag x={156} y={96} title="Storage Reservoir" sub="RES-01 · 45 kL" accent="ink" active={isActive("reservoir")} />

          {/* Distribution Branch A */}
          <g stroke={C.warmGrey} strokeWidth="0.9" fill="none" opacity="0.9">
            <polyline points="558,188 594,188 594,90" />
            <circle cx="558" cy="188" r="2.2" fill={C.warmGrey} />
          </g>
          <CalloutTag x={656} y={58} align="right" title="Distribution Branch" sub="BR-A · Upper Terrace" accent="stone" active={isActive("branchA")} />

          {/* Pipeline C-04 primary terracotta annotation */}
          <g stroke={C.terracotta} strokeWidth="1.2" fill="none">
            <line x1="332" y1="312" x2="332" y2="366" />
            <circle cx="332" cy="312" r="2.6" fill={C.terracotta} stroke={C.white} strokeWidth="1" />
          </g>
          <CalloutTag x={306} y={366} title="Pipeline C-04" sub="Exposed · uninsulated" accent="terracotta" active={isActive("pipelineC04")} />

          {/* Vulnerability Assessment panel inside right lower frame */}
          <g transform="translate(488 358)">
            <rect width="170" height="58" rx="5" fill={C.white} fillOpacity="0.97" stroke={C.line} strokeWidth="1" />
            <rect x="0" y="0" width="170" height="2.5" rx="1.25" fill={C.terracotta} />
            <text x="12" y="17" fontSize="7.6" fontWeight="600" letterSpacing="0.05em" fill={C.muted} fontFamily={MONO}>
              VULNERABILITY ASSESSMENT
            </text>
            <text x="12" y="34" fontSize="14.5" fontWeight="600" fill={C.ink} fontFamily={SANS}>
              74{" "}
              <tspan fontSize="9.5" fill={C.muted} fontWeight="400">
                / 100 relative
              </tspan>
            </text>
            <rect x="12" y="43" width="146" height="4" rx="2" fill={C.sand} />
            <rect x="12" y="43" width="108" height="4" rx="2" fill={C.terracotta} />
          </g>
        </svg>
      </div>

      {/* Interactive inspector bar & compact pipeline legend */}
      <div className="border-t border-line bg-surface px-4 py-3.5 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  info.tone === "terracotta" ? "bg-terracotta" : info.tone === "ink" ? "bg-ink" : "bg-warm-grey"
                }`}
                aria-hidden="true"
              />
              <span className="font-mono text-xs font-semibold text-ink">{info.id}</span>
              <span className="text-xs text-muted">· {info.meta}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted">{info.detail}</p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center rounded border px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.04em] ${
              info.tone === "terracotta"
                ? "border-terracotta/45 bg-terracotta/[0.12] text-terracotta-ink"
                : "border-line bg-sand text-ink"
            }`}
          >
            {info.status}
          </span>
        </div>

        {/* Tasteful legend */}
        <ul
          className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-line pt-3 text-[11px] text-muted"
          aria-label="Digital twin legend"
        >
          <li className="inline-flex items-center gap-2">
            <span className="h-[3px] w-5 rounded-full bg-ink" aria-hidden="true" />
            Primary trunk
          </li>
          <li className="inline-flex items-center gap-2">
            <span className="h-[3px] w-5 rounded-full bg-warm-grey" aria-hidden="true" />
            Distribution pipeline
          </li>
          <li className="inline-flex items-center gap-2">
            <span className="h-0 w-5 border-t-2 border-dashed border-warm-grey" aria-hidden="true" />
            Buried section
          </li>
          <li className="inline-flex items-center gap-2">
            <span className="h-[3.5px] w-5 rounded-full bg-terracotta" aria-hidden="true" />
            Vulnerable segment
          </li>
          <li className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-ink bg-white" aria-hidden="true" />
            Junction / valve
          </li>
          <li className="ml-auto hidden font-mono text-[10px] text-warm-grey sm:inline">Click nodes to inspect</li>
        </ul>
      </div>
    </figure>
  );
}

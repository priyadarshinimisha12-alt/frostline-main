import type {
  Asset,
  AssetType,
  Bulletin,
  Incident,
  Insulation,
  InstallationType,
  Report,
  Symptom,
  WorkOrder,
} from "@/types";

/**
 * Synthetic demonstration dataset for the fictional village Himadri-01.
 * Every value here is deterministic. Nothing in this file is a live
 * measurement from real infrastructure.
 */

export const VILLAGE = {
  id: "himadri-01",
  name: "Himadri-01",
  region: "Fictional Himalayan valley (demonstration)",
  households: 40,
  branches: 5,
  centre: [30.7372, 79.079] as [number, number],
};

/** Fixed demonstration clock so every analysis is reproducible. */
export const DEMO_NOW = "2026-01-18T09:00:00+05:30";
export const ANALYSIS_WINDOW_HOURS = 72;

export const BRANCH_NAMES: Record<string, string> = {
  A: "Upper Terrace",
  B: "Eastern Slope",
  C: "River Bend",
  D: "Mill Lane",
  E: "Northern Ridge",
};

export const BRANCH_IDS = Object.keys(BRANCH_NAMES);

interface BranchSpec {
  id: string;
  points: [number, number][];
  elev: number[];
  material: string;
  year: number;
  insulation: Insulation[];
  exposure: InstallationType[];
  burial: number[];
}

const BRANCH_SPECS: BranchSpec[] = [
  {
    id: "A",
    points: [
      [30.7412, 79.0842],
      [30.7428, 79.0868],
      [30.7442, 79.0893],
      [30.7455, 79.092],
    ],
    elev: [2812, 2798, 2786, 2771],
    material: "Galvanised iron",
    year: 2009,
    insulation: ["Insulated", "Insulated", "Partial", "Partial"],
    exposure: ["Buried", "Buried", "Buried", "Partially exposed"],
    burial: [85, 70, 60, 40],
  },
  {
    id: "B",
    points: [
      [30.7352, 79.0858],
      [30.734, 79.0888],
      [30.7328, 79.0915],
      [30.7315, 79.0942],
    ],
    elev: [2806, 2792, 2779, 2765],
    material: "HDPE",
    year: 2018,
    insulation: ["Partial", "None", "None", "None"],
    exposure: ["Buried", "Buried", "Partially exposed", "Buried"],
    burial: [75, 65, 50, 70],
  },
  {
    id: "C",
    points: [
      [30.7305, 79.0808],
      [30.729, 79.0822],
      [30.7275, 79.0838],
      [30.7262, 79.0855],
    ],
    elev: [2790, 2776, 2760, 2748],
    material: "HDPE",
    year: 2016,
    insulation: ["Insulated", "Partial", "None", "None"],
    exposure: ["Buried", "Buried", "Partially exposed", "Partially exposed"],
    burial: [80, 60, 40, 35],
  },
  {
    id: "D",
    points: [
      [30.7335, 79.0752],
      [30.7322, 79.0728],
      [30.7308, 79.0705],
      [30.7296, 79.0682],
    ],
    elev: [2822, 2808, 2796, 2780],
    material: "PVC",
    year: 2012,
    insulation: ["Partial", "None", "None", "None"],
    exposure: ["Buried", "Buried", "Buried", "Partially exposed"],
    burial: [60, 55, 50, 30],
  },
  {
    id: "E",
    points: [
      [30.742, 79.0775],
      [30.7442, 79.0762],
      [30.746, 79.0745],
      [30.7476, 79.0728],
    ],
    elev: [2834, 2820, 2805, 2791],
    material: "Galvanised iron",
    year: 2006,
    insulation: ["Partial", "Partial", "None", "Insulated"],
    exposure: ["Buried", "Buried", "Buried", "Buried"],
    burial: [65, 60, 45, 80],
  },
];

const SOURCE = { lat: 30.7428, lng: 79.0705 };
const RESERVOIR = { lat: 30.7398, lng: 79.0748 };
const CENTRAL = { lat: 30.7368, lng: 79.079 };

function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

function blank(partial: Partial<Asset> & Pick<Asset, "id" | "type" | "name" | "lat" | "lng">): Asset {
  return {
    branch: null,
    elevationM: 2800,
    material: null,
    installYear: null,
    insulation: null,
    burialDepthCm: null,
    exposure: null,
    from: null,
    to: null,
    connections: [],
    notes: "",
    lengthM: null,
    ...partial,
  };
}

function midpoint(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  return { lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 };
}

function buildAssets(): Asset[] {
  const assets: Asset[] = [];

  // Source, reservoir and trunk distribution
  assets.push(
    blank({ id: "SRC-01", type: "source", name: "Spring intake", ...SOURCE, elevationM: 2862, material: "Masonry intake chamber", installYear: 2011, notes: "Gravity-fed spring intake." }),
    blank({ id: "RES-01", type: "reservoir", name: "Storage reservoir (45 kL)", ...RESERVOIR, elevationM: 2841, material: "Reinforced concrete", installYear: 2014, notes: "Primary storage for all five branches." }),
    blank({ id: "J-00", type: "junction", name: "Central junction", ...CENTRAL, elevationM: 2818, notes: "Splits supply into five branch mains." }),
  );

  const trunk1Len = haversine(SOURCE, RESERVOIR);
  const trunk2Len = haversine(RESERVOIR, CENTRAL);
  assets.push(
    blank({ id: "P-T1", type: "pipeline", name: "Trunk supply main (intake to reservoir)", ...midpoint(SOURCE, RESERVOIR), elevationM: 2852, material: "HDPE", installYear: 2019, insulation: "Insulated", burialDepthCm: 90, exposure: "Buried", from: "SRC-01", to: "RES-01", connections: ["SRC-01", "RES-01"], lengthM: trunk1Len, notes: "DN90 trunk main." }),
    blank({ id: "P-T2", type: "pipeline", name: "Reservoir outlet main", ...midpoint(RESERVOIR, CENTRAL), elevationM: 2830, material: "Galvanised iron", installYear: 2008, insulation: "Partial", burialDepthCm: 60, exposure: "Buried", from: "RES-01", to: "J-00", connections: ["RES-01", "J-00"], lengthM: trunk2Len, notes: "DN75 outlet main. Valve V-01 fitted at midpoint." }),
    blank({ id: "V-01", type: "valve", name: "Reservoir outlet valve", ...midpoint(RESERVOIR, CENTRAL), elevationM: 2830, connections: ["P-T2"], notes: "Isolation valve on the reservoir outlet." }),
  );

  // Branch networks
  for (const spec of BRANCH_SPECS) {
    const junctionIds = [1, 2, 3, 4].map((n) => `J-${spec.id}${n}`);
    const mainStart = CENTRAL;
    const nodeCoords = [mainStart, ...spec.points.map(([lat, lng]) => ({ lat, lng }))];
    const nodeIds = ["J-00", ...junctionIds];

    spec.points.forEach(([lat, lng], i) => {
      assets.push(
        blank({
          id: junctionIds[i],
          type: "junction",
          name: `Branch ${spec.id} junction ${i + 1}`,
          lat,
          lng,
          branch: spec.id,
          elevationM: spec.elev[i],
          material: "Brass fittings",
          installYear: spec.year,
          connections: [],
          notes: "",
        }),
      );
    });

    for (let i = 0; i < 4; i++) {
      const from = nodeCoords[i];
      const to = nodeCoords[i + 1];
      const pid = `P-${spec.id}${i}`;
      const pipeFrom = nodeIds[i];
      const pipeTo = nodeIds[i + 1];
      assets.push(
        blank({
          id: pid,
          type: "pipeline",
          name: `Branch ${spec.id} main ${i + 1}`,
          ...midpoint(from, to),
          branch: spec.id,
          elevationM: Math.round((spec.elev[Math.max(i - 1, 0)] + spec.elev[i]) / 2),
          material: spec.material,
          installYear: spec.year,
          insulation: spec.insulation[i],
          burialDepthCm: spec.exposure[i] === "Partially exposed" ? null : spec.burial[i],
          exposure: spec.exposure[i],
          from: pipeFrom,
          to: pipeTo,
          connections: [pipeFrom, pipeTo],
          lengthM: haversine(from, to),
          notes: `DN50 distribution main ${i + 1} of 4.`,
        }),
      );
    }

    assets.push(
      blank({
        id: `V-${spec.id}0`,
        type: "valve",
        name: `Branch ${spec.id} isolation valve`,
        ...midpoint(mainStart, nodeCoords[1]),
        branch: spec.id,
        elevationM: spec.elev[0],
        connections: [`P-${spec.id}0`],
        notes: "Branch isolation valve on the main.",
      }),
    );

    // Households: two per junction
    const offsets: [number, number][] = [
      [0.00045, -0.00035],
      [-0.00035, 0.00045],
    ];
    for (let k = 0; k < 4; k++) {
      for (let h = 0; h < 2; h++) {
        const idx = k * 2 + h + 1;
        const id = `HH-${spec.id}${String(idx).padStart(2, "0")}`;
        const base = nodeCoords[k + 1];
        assets.push(
          blank({
            id,
            type: "household",
            name: `Household ${spec.id}${String(idx).padStart(2, "0")}`,
            lat: base.lat + offsets[h][0],
            lng: base.lng + offsets[h][1],
            branch: spec.id,
            elevationM: spec.elev[k],
            connections: [junctionIds[k]],
            notes: "Service line connection.",
          }),
        );
      }
    }
  }

  return assets;
}

export const SEED_ASSETS: Asset[] = buildAssets();

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  source: "Water source",
  reservoir: "Reservoir",
  junction: "Junction",
  valve: "Valve",
  household: "Household",
  pipeline: "Pipeline",
};

export const RESIDENT_HOUSEHOLD_ID = "HH-C03";

/** Verified and pending village reports (demonstration seed records). */
const r = (
  id: string,
  householdId: string,
  symptom: Symptom,
  status: Report["status"],
  submittedAt: string,
  origin: Report["origin"] = "village",
  description = "",
): Report => ({
  id,
  householdId,
  branch: householdId.split("-")[1].charAt(0),
  symptom,
  status,
  submittedAt,
  origin,
  description,
  hasPhoto: false,
  scenarioId: null,
});

export const SEED_REPORTS: Report[] = [
  r("R-2601", "HH-D05", "low_pressure", "verified", "2026-01-15T07:40:00+05:30", "village", "Taps weak since early morning."),
  r("R-2602", "HH-D06", "low_pressure", "verified", "2026-01-15T08:15:00+05:30"),
  r("R-2603", "HH-D07", "low_pressure", "verified", "2026-01-15T19:05:00+05:30"),
  r("R-2604", "HH-D08", "no_water", "verified", "2026-01-16T06:30:00+05:30", "village", "No water at the tap this morning."),
  r("R-2605", "HH-D03", "normal_flow", "verified", "2026-01-16T11:00:00+05:30"),
  r("R-2606", "HH-D01", "normal_flow", "verified", "2026-01-16T12:00:00+05:30"),
  r("R-2607", "HH-B04", "visible_leak", "pending", "2026-01-17T07:20:00+05:30", "village", "Wet patch near the service line."),
  r("R-2608", "HH-E05", "no_water", "pending", "2026-01-17T08:05:00+05:30"),
  r("R-2609", "HH-A03", "normal_flow", "verified", "2026-01-16T09:30:00+05:30"),
  r("R-2610", "HH-A05", "normal_flow", "verified", "2026-01-16T09:40:00+05:30"),
  r("R-2611", "HH-C03", "low_pressure", "verified", "2026-01-15T16:10:00+05:30", "resident", "Water is weak in the kitchen tap."),
  r("R-2612", "HH-E01", "normal_flow", "verified", "2026-01-17T06:00:00+05:30"),
  r("R-2613", "HH-D02", "normal_flow", "pending", "2026-01-17T06:45:00+05:30"),
  r("R-2614", "HH-E03", "no_water", "rejected", "2026-01-17T07:10:00+05:30", "village", "Duplicate of an earlier outage."),
];

export const SEED_WORK_ORDERS: WorkOrder[] = [
  {
    id: "WO-2601",
    pipelineId: "P-D2",
    incidentId: "INC-0142",
    assignee: "Ravi Negi",
    priority: "high",
    status: "assigned",
    createdAt: "2026-01-16T10:00:00+05:30",
    description: "Inspect branch D main between junctions 2 and 3 for restricted flow. Check insulation and burial cover.",
    findings: null,
    faultConfirmed: false,
    inspectedAt: null,
    repairNotes: null,
    resolvedAt: null,
    activity: [
      { at: "2026-01-16T10:00:00+05:30", text: "Work order created from incident INC-0142." },
      { at: "2026-01-16T10:20:00+05:30", text: "Assigned to Ravi Negi." },
    ],
  },
  {
    id: "WO-2602",
    pipelineId: "P-B1",
    incidentId: "INC-0139",
    assignee: "Meena Bisht",
    priority: "medium",
    status: "inspected",
    createdAt: "2026-01-12T08:30:00+05:30",
    description: "Low pressure reported on branch B upper households.",
    findings: "No visible damage on the main. Strainer at the service-line take-off partly blocked with sediment. Strainer cleaned and flushed.",
    faultConfirmed: false,
    inspectedAt: "2026-01-13T11:15:00+05:30",
    repairNotes: null,
    resolvedAt: null,
    activity: [
      { at: "2026-01-12T08:30:00+05:30", text: "Work order created." },
      { at: "2026-01-12T09:00:00+05:30", text: "Assigned to Meena Bisht." },
      { at: "2026-01-13T11:15:00+05:30", text: "Inspection findings submitted." },
    ],
  },
  {
    id: "WO-2603",
    pipelineId: "P-E0",
    incidentId: "INC-0137",
    assignee: "Ravi Negi",
    priority: "high",
    status: "resolved",
    createdAt: "2026-01-06T07:50:00+05:30",
    description: "Visible leakage near the branch E take-off.",
    findings: "Leaking compression fitting at the valve outlet. Weeping around the joint.",
    faultConfirmed: true,
    inspectedAt: "2026-01-07T09:30:00+05:30",
    repairNotes: "Compression fitting replaced. Pressure test passed at 4 bar.",
    resolvedAt: "2026-01-08T16:00:00+05:30",
    activity: [
      { at: "2026-01-06T07:50:00+05:30", text: "Work order created." },
      { at: "2026-01-07T09:30:00+05:30", text: "Inspection: fault confirmed." },
      { at: "2026-01-08T16:00:00+05:30", text: "Repair completed and resolved." },
    ],
  },
];

export const SEED_INCIDENTS: Incident[] = [
  {
    id: "INC-0142",
    title: "Branch D low pressure",
    branch: "D",
    status: "open",
    createdAt: "2026-01-15T07:40:00+05:30",
    origin: "village",
    summary: "Households on the lower half of Branch D report weak or no supply.",
    scenarioId: null,
  },
  {
    id: "INC-0139",
    title: "Branch B upper taps weak",
    branch: "B",
    status: "open",
    createdAt: "2026-01-12T08:30:00+05:30",
    origin: "village",
    summary: "Intermittent low pressure at upper-branch taps. Strainer cleaned, monitoring.",
    scenarioId: null,
  },
  {
    id: "INC-0137",
    title: "Branch E leakage",
    branch: "E",
    status: "resolved",
    createdAt: "2026-01-06T07:50:00+05:30",
    origin: "village",
    summary: "Visible leakage near the branch E take-off. Repaired.",
    scenarioId: null,
  },
];

export const SEED_BULLETINS: Bulletin[] = [
  {
    id: "B-1",
    date: "2026-01-17",
    title: "Branch D inspection tomorrow morning",
    body: "A field team will inspect the Mill Lane pipe on Sunday 18 January. Water may be reduced between 8 and 10 AM.",
  },
  {
    id: "B-2",
    date: "2026-01-14",
    title: "Protect exposed pipes at night",
    body: "Please wrap any exposed pipe near your home with cloth or straw each evening. Report any tap that runs weak.",
  },
  {
    id: "B-3",
    date: "2026-01-09",
    title: "Branch E leak repaired",
    body: "The leak near the Northern Ridge take-off has been repaired and the supply is back to normal.",
  },
];

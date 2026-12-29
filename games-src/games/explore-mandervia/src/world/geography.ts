import { THREE, createMatteMaterial, placeLandmark, type BoxCollider2D } from '@mandervia/engine';
import {
  MAP_PALETTE,
  createAirportTerminal,
  createGabledBuilding,
  createSailboat,
  createSeaSerpent,
  createStralsundCathedral,
  createTallShip,
  createTree,
  createVillageCluster,
  createWatermill,
} from './primitives.ts';
import { createMapLabel, type MapLabel } from './labels.ts';
import { addSplineRoad } from './roads.ts';

export type Point2D = readonly [number, number];

/** Horizontal stretch factor (X and Z only; Y / building heights stay at street scale) */
export const WORLD_SCALE = 3;

const scalePts = (pts: readonly Point2D[]): readonly Point2D[] =>
  pts.map(([x, z]) => [x * WORLD_SCALE, z * WORLD_SCALE] as const);

const RAW_MAINLAND_POLY: readonly Point2D[] = [
  [-165, 88],
  [-162, 48],
  [-152, 8],
  [-142, -25],
  [-124, -62], // Prerow NW Darß tip
  [-92, -68],
  [-62, -62],
  [-48, -66], // Zingst northern peninsula
  [-14, -62],
  [14, -58],
  [26, -53], // Framort tip
  [28, -45],
  [20, -40],
  [30, -34],
  [34, -52], // Mander City peninsula NW coast
  [48, -66],
  [76, -70], // Port of Mander / Marina Bay
  [106, -66],
  [122, -50], // Mander City NE coast overlooking Rügen
  [124, -22],
  [118, 2],
  [134, 24],
  [150, 52],
  [150, 88],
];

const RAW_BESTER_BODDEN_HOLE: readonly Point2D[] = [
  [-134, 56],
  [-130, 18],
  [-122, -8],
  [-104, -10],
  [-96, 4],
  [-104, 34],
  [-118, 58],
];

const RAW_BARTHER_BODDEN_HOLE: readonly Point2D[] = [
  [-78, -32],
  [-58, -46],
  [-24, -46],
  [8, -42],
  [14, -30],
  [6, -15],
  [-26, -12],
  [-64, -18],
];

const RAW_LEIDEN_ISLAND_POLY: readonly Point2D[] = [
  [44, -84],
  [48, -90],
  [58, -91],
  [65, -86],
  [63, -79],
  [52, -78],
];

/** Outer coastline of Mandervia + bordering German mainland (3x stretched) */
export const MAINLAND_POLY = scalePts(RAW_MAINLAND_POLY);

/** Bester Bodden lagoon */
export const BESTER_BODDEN_HOLE = scalePts(RAW_BESTER_BODDEN_HOLE);

/** Barther Bodden lagoon */
export const BARTHER_BODDEN_HOLE = scalePts(RAW_BARTHER_BODDEN_HOLE);

/** Leiden Island offshore north-northwest of Mander City */
export const LEIDEN_ISLAND_POLY = scalePts(RAW_LEIDEN_ISLAND_POLY);

/** Bounding box of the Mander City urban area (3x stretched) */
export const MANDER_CITY_BOUNDS = {
  centerX: 78 * WORLD_SCALE,
  centerZ: -34 * WORLD_SCALE,
  minX: 36 * WORLD_SCALE,
  maxX: 120 * WORLD_SCALE,
  minZ: -68 * WORLD_SCALE,
  maxZ: 2 * WORLD_SCALE,
} as const;

export const WORLD_BOUNDS = {
  minX: -180 * WORLD_SCALE,
  maxX: 165 * WORLD_SCALE,
  minZ: -105 * WORLD_SCALE,
  maxZ: 95 * WORLD_SCALE,
} as const;

function pointInPolygon(x: number, z: number, poly: readonly Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const zi = poly[i][1];
    const xj = poly[j][0];
    const zj = poly[j][1];

    const intersect =
      zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isOnLand(x: number, z: number): boolean {
  if (pointInPolygon(x, z, LEIDEN_ISLAND_POLY)) return true;
  if (!pointInPolygon(x, z, MAINLAND_POLY)) return false;
  if (pointInPolygon(x, z, BESTER_BODDEN_HOLE)) return false;
  if (pointInPolygon(x, z, BARTHER_BODDEN_HOLE)) return false;
  return true;
}

export function isInManderCity(x: number, z: number): boolean {
  return (
    x >= MANDER_CITY_BOUNDS.minX &&
    x <= MANDER_CITY_BOUNDS.maxX &&
    z >= MANDER_CITY_BOUNDS.minZ &&
    z <= MANDER_CITY_BOUNDS.maxZ &&
    isOnLand(x, z)
  );
}

export function getRegionName(x: number, z: number): string {
  if (pointInPolygon(x, z, LEIDEN_ISLAND_POLY)) return 'Leiden Island';
  if (pointInPolygon(x, z, BARTHER_BODDEN_HOLE)) return 'Barther Bodden';
  if (pointInPolygon(x, z, BESTER_BODDEN_HOLE)) return 'Bester Bodden';
  if (!isOnLand(x, z)) return 'Baltic Sea';
  if (isInManderCity(x, z)) return 'Mander City';

  const sx = x / WORLD_SCALE;
  const sz = z / WORLD_SCALE;
  const dist = (tx: number, tz: number) => Math.hypot(sx - tx, sz - tz);
  if (dist(-32, 6) < 22) return 'Barth & Barth Airport';
  if (dist(116, 44) < 25) return 'Stralsund (Germany)';
  if (dist(52, 28) < 18) return 'Pantelitz';
  if (dist(-84, 46) < 18) return 'Biel';
  if (dist(-104, -54) < 26) return 'Prerow & Darß Forest';
  if (dist(-22, -56) < 28) return 'Zingst Peninsula';
  if (sx < -128) return 'Wustrow Coast';
  return 'Mandervia Countryside';
}

function makeLandShape(
  outer: readonly Point2D[],
  holes: readonly (readonly Point2D[])[] = []
): THREE.Shape {
  const shape = new THREE.Shape();
  outer.forEach(([x, z], idx) => {
    if (idx === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  });
  shape.closePath();

  for (const holePts of holes) {
    const hole = new THREE.Path();
    holePts.forEach(([x, z], idx) => {
      if (idx === 0) hole.moveTo(x, z);
      else hole.lineTo(x, z);
    });
    hole.closePath();
    shape.holes.push(hole);
  }
  return shape;
}

/** Add a sage-green forest floor patch + low-poly canopy trees */
function addForestPatch(
  parent: THREE.Object3D,
  rawCx: number,
  rawCz: number,
  rawRx: number,
  rawRz: number,
  treeCount: number,
  seed: number
): void {
  const cx = rawCx * WORLD_SCALE;
  const cz = rawCz * WORLD_SCALE;
  const rx = rawRx * WORLD_SCALE;
  const rz = rawRz * WORLD_SCALE;

  const patch = new THREE.Mesh(
    new THREE.CircleGeometry(1, 20),
    createMatteMaterial(MAP_PALETTE.forestFloor, { roughness: 0.95 })
  );
  patch.rotation.x = -Math.PI / 2;
  patch.scale.set(rx, rz, 1);
  patch.position.set(cx, 0.08, cz);
  patch.receiveShadow = true;
  parent.add(patch);

  for (let i = 0; i < treeCount; i++) {
    const a = ((i * 137.5 + seed * 31) % 360) * (Math.PI / 180);
    const r = Math.sqrt((i + 0.5) / treeCount) * 0.88;
    const tx = cx + Math.cos(a) * rx * r;
    const tz = cz + Math.sin(a) * rz * r;
    if (!isOnLand(tx, tz)) continue;
    const tree = createTree(1.65 + ((i + seed) % 3) * 0.38, i + seed);
    tree.position.set(tx, 0.03, tz);
    parent.add(tree);
  }
}

/** Smooth curved cartographic road ribbon using Catmull-Rom splines */
let countryRoadOrder = 0;
function addRoadRibbon(
  parent: THREE.Object3D,
  rawPoints: readonly Point2D[],
  width: number,
  color: number,
  y = 0.21
): void {
  const stagger = (countryRoadOrder++ % 12) * 0.002;
  addSplineRoad(parent, {
    points: scalePts(rawPoints),
    width,
    samplesPerSegment: 10,
    surfaceMat: createMatteMaterial(color, { roughness: 0.9, metalness: 0.02 }),
    curbMat: createMatteMaterial(MAP_PALETTE.roadCurb, { roughness: 0.95 }),
    curbExtraWidth: 0.75,
    surfaceY: y + stagger,
    curbY: y - 0.04 + stagger * 0.5,
  });
}

export interface GeographyResult {
  colliders: BoxCollider2D[];
  ferry: THREE.Group;
  labels: MapLabel[];
}

export function buildManderviaGeography(scene: THREE.Scene): GeographyResult {
  const world = new THREE.Group();
  world.name = 'mandervia-geography';
  scene.add(world);

  // 1. Soft Baltic Sea water plane (cartographic misty blue)
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(4200, 4200),
    createMatteMaterial(MAP_PALETTE.sea, { roughness: 0.35, metalness: 0.08 })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.45;
  sea.receiveShadow = true;
  world.add(sea);

  // 2. Warm parchment landmass & coastal ink-sand cliffs
  const landMat = createMatteMaterial(MAP_PALETTE.parchment, { roughness: 0.94, metalness: 0.02 });
  const shoreMat = createMatteMaterial(MAP_PALETTE.roadCurb, { roughness: 0.95, metalness: 0.02 });

  const mainlandGeo = new THREE.ExtrudeGeometry(
    makeLandShape(MAINLAND_POLY, [BESTER_BODDEN_HOLE, BARTHER_BODDEN_HOLE]),
    { depth: 2.2, bevelEnabled: false }
  );
  mainlandGeo.rotateX(Math.PI / 2);
  const mainland = new THREE.Mesh(mainlandGeo, [landMat, shoreMat]);
  mainland.receiveShadow = true;
  world.add(mainland);

  // Soft meadow watercolor washes across countryside
  const meadowMat = createMatteMaterial(MAP_PALETTE.meadow, { roughness: 0.96 });
  const meadowPatches: [number, number, number, number][] = [
    [-112, -36, 28, 22],
    [-64, 16, 26, 20],
    [-22, -55, 25, 8],
    [10, -52, 19, 7],
    [22, 6, 22, 15],
    [82, 58, 24, 18],
    [-146, 22, 11, 28],
    [-10, 56, 26, 16],
  ];
  for (const [mx, mz, rx, rz] of meadowPatches) {
    const wash = new THREE.Mesh(new THREE.CircleGeometry(1, 20), meadowMat);
    wash.rotation.x = -Math.PI / 2;
    wash.scale.set(rx * WORLD_SCALE, rz * WORLD_SCALE, 1);
    wash.position.set(mx * WORLD_SCALE, 0.04, mz * WORLD_SCALE);
    wash.receiveShadow = true;
    world.add(wash);
  }

  // 3. Leiden Island (3x larger with a charming lane, cottages, woods & jetty)
  const leidenGeo = new THREE.ExtrudeGeometry(makeLandShape(LEIDEN_ISLAND_POLY), {
    depth: 2.0,
    bevelEnabled: false,
  });
  leidenGeo.rotateX(Math.PI / 2);
  const leiden = new THREE.Mesh(leidenGeo, [landMat, shoreMat]);
  leiden.receiveShadow = true;
  world.add(leiden);

  // Winding country lane across Leiden Island from the jetty
  addRoadRibbon(
    world,
    [
      [57, -79],
      [55, -83],
      [50, -85],
      [47, -84],
    ],
    2.6,
    MAP_PALETTE.road
  );
  addRoadRibbon(
    world,
    [
      [55, -83],
      [60, -85],
      [62, -83],
    ],
    2.2,
    MAP_PALETTE.road
  );

  addForestPatch(world, 58, -86, 4.5, 3.2, 14, 7);
  addForestPatch(world, 49, -87, 3.5, 2.5, 10, 11);

  const jetty = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.3, 6.5),
    createMatteMaterial(MAP_PALETTE.trunk)
  );
  jetty.position.set(57 * WORLD_SCALE, -0.05, -77.6 * WORLD_SCALE);
  jetty.castShadow = true;
  world.add(jetty);

  // Cozy residential cottages scattered around Leiden Island
  const leidenCottages: [number, number, number][] = [
    [52.5, -81.0, 0.2],
    [48.5, -82.2, -0.3],
    [46.8, -85.0, 0.5],
    [52.0, -86.2, -0.2],
    [56.2, -84.6, 0.4],
    [60.5, -82.4, -0.4],
    [62.0, -84.8, 0.1],
    [53.8, -88.2, -0.25],
    [58.5, -88.5, 0.3],
    [49.5, -80.4, 0.15],
  ];
  const colliders: BoxCollider2D[] = [];
  leidenCottages.forEach(([lx, lz, rot], i) => {
    const wx = lx * WORLD_SCALE;
    const wz = lz * WORLD_SCALE;
    const c = createGabledBuilding(
      2.4 + (i % 2) * 0.5,
      1.5 + (i % 3) * 0.25,
      2.0,
      i % 2 === 0 ? MAP_PALETTE.creamWall : MAP_PALETTE.tanWall,
      i % 3 === 0 ? MAP_PALETTE.roofRust : MAP_PALETTE.roofBrown,
      1
    );
    c.position.set(wx, 0, wz);
    c.rotation.y = rot;
    world.add(c);
    colliders.push({
      id: `leiden-cottage-${i}`,
      minX: wx - 1.5,
      maxX: wx + 1.5,
      minZ: wz - 1.3,
      maxZ: wz + 1.3,
    });
  });

  // Dotted buoy line mimicking the dashed ferry track on mander_city.jpg
  const buoyMat = createMatteMaterial(MAP_PALETTE.ink);
  for (let i = 1; i <= 11; i++) {
    const t = i / 12;
    const bx = (57 + (74 - 57) * t) * WORLD_SCALE;
    const bz = (-77.5 + (-70.5 - -77.5) * t - Math.sin(t * Math.PI) * 3.0) * WORLD_SCALE;
    const buoy = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.35, 8), buoyMat);
    buoy.position.set(bx, -0.32, bz);
    world.add(buoy);
  }

  // 4. Prolonged Country Roads: Ochre Highway 105 + ivory regional lanes
  addRoadRibbon(
    world,
    [
      [-154, 78],
      [-92, 54],
      [-34, 44],
      [48, 38],
      [112, 46],
      [148, 56],
    ],
    4.6,
    MAP_PALETTE.highway
  );

  // Road from Biel through Barth to Mander City west gate
  addRoadRibbon(
    world,
    [
      [-84, 46],
      [-52, 16],
      [-36, 4],
      [8, -6],
      [46, -14],
    ],
    3.6,
    MAP_PALETTE.road
  );

  // Coastal Darß–Zingst road along the northern barrier strip
  addRoadRibbon(
    world,
    [
      [-150, 40],
      [-142, 6],
      [-132, -26],
      [-102, -58],
      [-42, -56],
      [10, -52],
    ],
    3.0,
    MAP_PALETTE.road
  );

  // Road from Pantelitz north to Mander City south ring
  addRoadRibbon(
    world,
    [
      [52, 36],
      [56, 18],
      [68, -2],
    ],
    3.6,
    MAP_PALETTE.road
  );

  // Road linking Barth south to Highway 105
  addRoadRibbon(
    world,
    [
      [-36, 4],
      [-34, 44],
    ],
    3.2,
    MAP_PALETTE.road
  );

  // 5. Barth Airport Runway (scaled 3x in length, crisp realistic width)
  const runway = new THREE.Mesh(
    new THREE.BoxGeometry(54, 0.12, 6.4),
    createMatteMaterial(MAP_PALETTE.roofSlate, { roughness: 0.9 })
  );
  runway.position.set(-22 * WORLD_SCALE, 0.12, 11 * WORLD_SCALE);
  runway.rotation.y = 0.62;
  runway.receiveShadow = true;
  world.add(runway);

  const stripeMat = createMatteMaterial(MAP_PALETTE.road, { roughness: 0.7 });
  for (let i = -7; i <= 7; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 0.42), stripeMat);
    const offset = i * 3.4;
    stripe.position.set(
      -22 * WORLD_SCALE + Math.cos(-0.62) * offset,
      0.21,
      11 * WORLD_SCALE + Math.sin(-0.62) * offset
    );
    stripe.rotation.y = 0.62;
    world.add(stripe);
  }

  // 6. Diagonal German border line between Mandervia and Stralsund
  const borderMat = createMatteMaterial(MAP_PALETTE.ink, { roughness: 0.9 });
  const bStart: Point2D = [62 * WORLD_SCALE, 56 * WORLD_SCALE];
  const bEnd: Point2D = [132 * WORLD_SCALE, 4 * WORLD_SCALE];
  const bLen = Math.hypot(bEnd[0] - bStart[0], bEnd[1] - bStart[1]);
  const borderLine = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, bLen), borderMat);
  borderLine.position.set((bStart[0] + bEnd[0]) / 2, 0.13, (bStart[1] + bEnd[1]) / 2);
  borderLine.rotation.y = Math.atan2(bEnd[0] - bStart[0], bEnd[1] - bStart[1]);
  world.add(borderLine);

  // 7. Two signature blue lakes beside Stralsund
  const pondMat = createMatteMaterial(MAP_PALETTE.sea, { roughness: 0.3 });
  for (const [lx, lz, rx, rz] of [
    [102, 52, 5.5, 3.8],
    [106, 66, 6.0, 8.0],
  ]) {
    const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 20), pondMat);
    lake.rotation.x = -Math.PI / 2;
    lake.scale.set(rx * WORLD_SCALE, rz * WORLD_SCALE, 1);
    lake.position.set(lx * WORLD_SCALE, 0.11, lz * WORLD_SCALE);
    world.add(lake);
  }

  // 8. Regional Towns & Landmarks (scaled positions + richer surrounding village clusters)
  const regionalItems = [
    {
      id: 'barth',
      name: 'Barth',
      position: [-36 * WORLD_SCALE, 0, 2 * WORLD_SCALE] as [number, number, number],
      footprint: [20, 16] as [number, number],
      fallback: () => {
        const g = new THREE.Group();
        g.add(createVillageCluster(10, 8.5));
        const sub = createVillageCluster(7, 13.5);
        sub.rotation.y = 0.6;
        g.add(sub);
        return g;
      },
    },
    {
      id: 'barth-airport-terminal',
      name: 'Barth Airport',
      position: [-36 * WORLD_SCALE, 0, 10 * WORLD_SCALE] as [number, number, number],
      footprint: [8, 5] as [number, number],
      fallback: createAirportTerminal,
    },
    {
      id: 'biel',
      name: 'Biel',
      position: [-84 * WORLD_SCALE, 0, 44 * WORLD_SCALE] as [number, number, number],
      footprint: [14, 11] as [number, number],
      fallback: () => {
        const g = new THREE.Group();
        g.add(createWatermill());
        const homes = createVillageCluster(6, 10.5);
        homes.position.set(9, 0, -4);
        g.add(homes);
        return g;
      },
    },
    {
      id: 'pantelitz',
      name: 'Pantelitz',
      position: [52 * WORLD_SCALE, 0, 28 * WORLD_SCALE] as [number, number, number],
      footprint: [16, 12] as [number, number],
      fallback: () => {
        const g = new THREE.Group();
        g.add(createVillageCluster(8, 7.5));
        const sub = createVillageCluster(6, 13.0);
        sub.rotation.y = 1.1;
        g.add(sub);
        return g;
      },
    },
    {
      id: 'prerow',
      name: 'Prerow',
      position: [-102 * WORLD_SCALE, 0, -58 * WORLD_SCALE] as [number, number, number],
      footprint: [14, 10] as [number, number],
      fallback: () => createVillageCluster(9, 8.5),
    },
    {
      id: 'zingst',
      name: 'Zingst',
      position: [-42 * WORLD_SCALE, 0, -56 * WORLD_SCALE] as [number, number, number],
      footprint: [14, 10] as [number, number],
      fallback: () => createVillageCluster(10, 9.0),
    },
    {
      id: 'stralsund',
      name: 'Stralsund',
      position: [118 * WORLD_SCALE, 0, 42 * WORLD_SCALE] as [number, number, number],
      footprint: [28, 24] as [number, number],
      fallback: () => {
        const g = new THREE.Group();
        g.add(createVillageCluster(12, 11.5));
        const outer = createVillageCluster(12, 19.0);
        outer.rotation.y = 0.5;
        g.add(outer);
        const cathedral = createStralsundCathedral();
        cathedral.scale.setScalar(1.35);
        cathedral.position.set(0, 0, -2.5);
        g.add(cathedral);
        return g;
      },
    },
  ];

  for (const item of regionalItems) {
    const placed = placeLandmark(world, item);
    if (placed.collider) colliders.push(placed.collider);
  }

  // 9. Lush Expanded Forest Groves filling the open Mandervia countryside
  addForestPatch(world, -112, -38, 18, 17, 52, 1); // Dense Darß Forest (NW)
  addForestPatch(world, -18, -56, 13, 5.5, 22, 2); // Zingst central woods
  addForestPatch(world, 12, -52, 14, 5.5, 24, 3); // Framort woods
  addForestPatch(world, 28, -2, 15, 10, 32, 4); // Woods southwest of Mander City
  addForestPatch(world, 28, 52, 14, 10, 26, 5); // Walgast woods south of Highway 105
  addForestPatch(world, 88, 64, 13, 15, 32, 6); // Woods west of Stralsund lakes
  addForestPatch(world, -144, 24, 6, 16, 22, 8); // Wustrow coastal pine strip
  addForestPatch(world, -60, 20, 11, 8, 18, 9); // Inland grove west of Barth
  addForestPatch(world, -12, 64, 14, 9, 20, 10); // Southern meadow woods

  // 10. Historic Tall Ships, Sailboats & Whimsical Baltic Sea Serpents
  const tallShips: [number, number, number, number][] = [
    [22, -24, 1.8, 0.8],
    [24, -32, 1.5, 0.5],
    [-58, -28, 1.4, -0.6],
    [-148, -44, 1.7, 0.4],
    [70, -82, 1.4, 1.1],
    [-16, -24, 1.3, 0.2],
  ];
  for (const [sx, sz, sc, rot] of tallShips) {
    const ship = createTallShip(sc);
    ship.position.set(sx * WORLD_SCALE, -0.4, sz * WORLD_SCALE);
    ship.rotation.y = rot;
    world.add(ship);
  }

  for (const [bx, bz, rot] of [
    [94, -75, 0.4],
    [102, -73, 1.2],
    [108, -68, 2.0],
    [140, 6, -0.3],
    [88, -78, 0.8],
    [98, -79, 1.8],
  ]) {
    const boat = createSailboat();
    boat.position.set(bx * WORLD_SCALE, -0.38, bz * WORLD_SCALE);
    boat.rotation.y = rot;
    world.add(boat);
  }

  const serpent1 = createSeaSerpent();
  serpent1.position.set(-116 * WORLD_SCALE, -0.42, 16 * WORLD_SCALE);
  serpent1.scale.setScalar(2.4);
  world.add(serpent1);

  const serpent2 = createSeaSerpent();
  serpent2.position.set(-6 * WORLD_SCALE, -0.42, -76 * WORLD_SCALE);
  serpent2.scale.setScalar(2.6);
  world.add(serpent2);

  // 11. Animated Leiden Island Ferry
  const ferry = new THREE.Group();
  const ferryHull = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.45, 3.4),
    createMatteMaterial(0x3a5870, { roughness: 0.65 })
  );
  ferryHull.position.y = 0.2;
  ferryHull.castShadow = true;
  ferry.add(ferryHull);
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.55, 1.7),
    createMatteMaterial(MAP_PALETTE.road, { roughness: 0.5 })
  );
  cabin.position.set(0, 0.65, -0.15);
  cabin.castShadow = true;
  ferry.add(cabin);
  ferry.position.set(66 * WORLD_SCALE, -0.34, -74 * WORLD_SCALE);
  world.add(ferry);

  // 12. Cartographic Regional Floating Labels (scaled for 3x panorama)
  const labels: MapLabel[] = [
    createMapLabel(world, {
      text: 'MANDER CITY',
      position: [78 * WORLD_SCALE, 34, -34 * WORLD_SCALE],
      variant: 'banner',
      scale: 2.2,
    }),
    createMapLabel(world, {
      text: 'Barth',
      position: [-36 * WORLD_SCALE, 16, 0],
      variant: 'region',
      scale: 1.9,
    }),
    createMapLabel(world, {
      text: 'Barth Airport',
      position: [-24 * WORLD_SCALE, 13, 14 * WORLD_SCALE],
      variant: 'region',
      scale: 1.6,
    }),
    createMapLabel(world, {
      text: 'Barther Bodden',
      position: [-26 * WORLD_SCALE, 10, -30 * WORLD_SCALE],
      variant: 'water',
      scale: 2.1,
    }),
    createMapLabel(world, {
      text: 'Bester Bodden',
      position: [-116 * WORLD_SCALE, 10, 24 * WORLD_SCALE],
      variant: 'water',
      scale: 2.1,
    }),
    createMapLabel(world, {
      text: 'Zingst',
      position: [-42 * WORLD_SCALE, 15, -58 * WORLD_SCALE],
      variant: 'region',
      scale: 1.7,
    }),
    createMapLabel(world, {
      text: 'Prerow',
      position: [-102 * WORLD_SCALE, 15, -60 * WORLD_SCALE],
      variant: 'region',
      scale: 1.7,
    }),
    createMapLabel(world, {
      text: 'Biel',
      position: [-84 * WORLD_SCALE, 15, 44 * WORLD_SCALE],
      variant: 'region',
      scale: 1.7,
    }),
    createMapLabel(world, {
      text: 'Pantelitz',
      position: [52 * WORLD_SCALE, 15, 28 * WORLD_SCALE],
      variant: 'region',
      scale: 1.7,
    }),
    createMapLabel(world, {
      text: 'Stralsund',
      position: [118 * WORLD_SCALE, 20, 42 * WORLD_SCALE],
      variant: 'region',
      scale: 2.0,
    }),
    createMapLabel(world, {
      text: 'Leiden Island',
      position: [54 * WORLD_SCALE, 13, -84 * WORLD_SCALE],
      variant: 'region',
      scale: 1.5,
    }),
  ];

  return { colliders, ferry, labels };
}

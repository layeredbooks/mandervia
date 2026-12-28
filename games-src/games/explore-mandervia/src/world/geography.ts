import { THREE, createMatteMaterial, placeLandmark, type BoxCollider2D } from '@mandervia/engine';
import {
  MAP_PALETTE,
  createAirportTerminal,
  createSailboat,
  createSeaSerpent,
  createStralsundCathedral,
  createTallShip,
  createTree,
  createVillageCluster,
  createWatermill,
} from './primitives.ts';
import { createMapLabel, type MapLabel } from './labels.ts';

export type Point2D = readonly [number, number];

/**
 * Outer coastline of Mandervia + bordering German mainland (X: West->East, Z: North->South).
 * Coordinates map directly onto XZ in 3D and onto the 2D minimap.
 */
export const MAINLAND_POLY: readonly Point2D[] = [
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

/** Bester Bodden lagoon (western interior water body) */
export const BESTER_BODDEN_HOLE: readonly Point2D[] = [
  [-134, 56],
  [-130, 18],
  [-122, -8],
  [-104, -10],
  [-96, 4],
  [-104, 34],
  [-118, 58],
];

/** Barther Bodden lagoon (central lagoon between Zingst and Barth) */
export const BARTHER_BODDEN_HOLE: readonly Point2D[] = [
  [-78, -32],
  [-58, -46],
  [-24, -46],
  [8, -42],
  [14, -30],
  [6, -15],
  [-26, -12],
  [-64, -18],
];

/** Leiden Island offshore north-northwest of Mander City */
export const LEIDEN_ISLAND_POLY: readonly Point2D[] = [
  [44, -84],
  [48, -90],
  [58, -91],
  [65, -86],
  [63, -79],
  [52, -78],
];

/** Rough bounding box of the Mander City urban area */
export const MANDER_CITY_BOUNDS = {
  centerX: 78,
  centerZ: -34,
  minX: 38,
  maxX: 118,
  minZ: -66,
  maxZ: 0,
} as const;

export const WORLD_BOUNDS = {
  minX: -180,
  maxX: 165,
  minZ: -105,
  maxZ: 95,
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

  const dist = (tx: number, tz: number) => Math.hypot(x - tx, z - tz);
  if (dist(-32, 6) < 22) return 'Barth & Barth Airport';
  if (dist(116, 44) < 25) return 'Stralsund (Germany)';
  if (dist(52, 28) < 18) return 'Pantelitz';
  if (dist(-84, 46) < 18) return 'Biel';
  if (dist(-104, -54) < 26) return 'Prerow & Darß Forest';
  if (dist(-22, -56) < 28) return 'Zingst Peninsula';
  if (x < -128) return 'Wustrow Coast';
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

/** Add a sage-green forest floor patch + dense low-poly canopy trees (like the maps' green groves) */
function addForestPatch(
  parent: THREE.Object3D,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  treeCount: number,
  seed: number
): void {
  const patch = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 0.04, 14),
    createMatteMaterial(MAP_PALETTE.forestFloor, { roughness: 0.95 })
  );
  patch.scale.set(rx, 1, rz);
  patch.position.set(cx, 0.02, cz);
  patch.receiveShadow = true;
  parent.add(patch);

  for (let i = 0; i < treeCount; i++) {
    // Deterministic pseudo-random distribution inside ellipse
    const a = ((i * 137.5 + seed * 31) % 360) * (Math.PI / 180);
    const r = Math.sqrt(((i + 0.5) / treeCount)) * 0.85;
    const tx = cx + Math.cos(a) * rx * r;
    const tz = cz + Math.sin(a) * rz * r;
    if (!isOnLand(tx, tz)) continue;
    const tree = createTree(1.25 + ((i + seed) % 3) * 0.25, i + seed);
    tree.position.set(tx, 0.03, tz);
    parent.add(tree);
  }
}

/** Cartographic road ribbon with crisp dark ink-stone border lines */
function addRoadRibbon(
  parent: THREE.Object3D,
  points: readonly Point2D[],
  width: number,
  color: number,
  y = 0.05
): void {
  const borderMat = createMatteMaterial(MAP_PALETTE.roadCurb, { roughness: 0.95 });
  const roadMat = createMatteMaterial(color, { roughness: 0.9, metalness: 0.02 });
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, z1] = points[i];
    const [x2, z2] = points[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) continue;

    const midX = (x1 + x2) / 2;
    const midZ = (z1 + z2) / 2;
    const rotY = Math.atan2(dx, dz);

    const border = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.45, 0.05, len + width * 0.55),
      borderMat
    );
    border.position.set(midX, y - 0.01, midZ);
    border.rotation.y = rotY;
    border.receiveShadow = true;
    parent.add(border);

    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.06, len + width * 0.45),
      roadMat
    );
    seg.position.set(midX, y, midZ);
    seg.rotation.y = rotY;
    seg.receiveShadow = true;
    parent.add(seg);
  }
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

  // 1. Soft Baltic Sea water plane (cartographic misty blue from Mandervia.jpg)
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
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
    { depth: 2.0, bevelEnabled: false }
  );
  mainlandGeo.rotateX(Math.PI / 2);
  const mainland = new THREE.Mesh(mainlandGeo, [landMat, shoreMat]);
  mainland.receiveShadow = true;
  world.add(mainland);

  // Soft meadow watercolor washes across countryside (echoing the map's soft green tints)
  const meadowMat = createMatteMaterial(MAP_PALETTE.meadow, { roughness: 0.96 });
  const meadowPatches: [number, number, number, number][] = [
    [-112, -36, 26, 20],
    [-64, 16, 24, 18],
    [-22, -55, 24, 8],
    [10, -52, 18, 7],
    [22, 6, 20, 14],
    [82, 58, 22, 16],
    [-146, 22, 10, 26],
  ];
  for (const [mx, mz, rx, rz] of meadowPatches) {
    const wash = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.02, 16), meadowMat);
    wash.scale.set(rx, 1, rz);
    wash.position.set(mx, 0.01, mz);
    wash.receiveShadow = true;
    world.add(wash);
  }

  // 3. Leiden Island + jetty + dotted ferry channel markers
  const leidenGeo = new THREE.ExtrudeGeometry(makeLandShape(LEIDEN_ISLAND_POLY), {
    depth: 1.9,
    bevelEnabled: false,
  });
  leidenGeo.rotateX(Math.PI / 2);
  const leiden = new THREE.Mesh(leidenGeo, [landMat, shoreMat]);
  leiden.receiveShadow = true;
  world.add(leiden);

  addForestPatch(world, 56, -84, 5.5, 4.0, 6, 7);

  const jetty = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.25, 3.6),
    createMatteMaterial(MAP_PALETTE.trunk)
  );
  jetty.position.set(57, -0.05, -78.2);
  jetty.castShadow = true;
  world.add(jetty);

  const leidenHomes = createVillageCluster(3, 2.8);
  leidenHomes.position.set(50, 0, -84);
  world.add(leidenHomes);

  // Dotted buoy line mimicking the dashed ferry track on mander_city.jpg
  const buoyMat = createMatteMaterial(MAP_PALETTE.ink);
  for (let i = 1; i <= 7; i++) {
    const t = i / 8;
    const bx = 57 + (74 - 57) * t;
    const bz = -78 + (-71 - -78) * t - Math.sin(t * Math.PI) * 3.0;
    const buoy = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.22, 8), buoyMat);
    buoy.position.set(bx, -0.34, bz);
    world.add(buoy);
  }

  // 4. Country Roads: Ochre Highway 105 + ivory regional lanes
  addRoadRibbon(
    world,
    [
      [-145, 76],
      [-92, 54],
      [-34, 44],
      [48, 38],
      [112, 46],
      [146, 56],
    ],
    2.4,
    MAP_PALETTE.highway,
    0.05
  );

  // Road from Biel through Barth to Mander City
  addRoadRibbon(
    world,
    [
      [-84, 46],
      [-52, 16],
      [-36, 4],
      [8, -6],
      [44, -14],
    ],
    1.9,
    MAP_PALETTE.road,
    0.05
  );

  // Road from Pantelitz north to Mander City south ring
  addRoadRibbon(
    world,
    [
      [52, 36],
      [56, 18],
      [68, -2],
    ],
    1.9,
    MAP_PALETTE.road,
    0.05
  );

  // 5. Barth Airport Runway + Terminal Building (matching mandervia-map.jpg)
  const runway = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.08, 3.0),
    createMatteMaterial(MAP_PALETTE.roofSlate, { roughness: 0.9 })
  );
  runway.position.set(-22, 0.05, 11);
  runway.rotation.y = 0.62;
  runway.receiveShadow = true;
  world.add(runway);

  const stripeMat = createMatteMaterial(MAP_PALETTE.road, { roughness: 0.7 });
  for (let i = -3; i <= 3; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.28), stripeMat);
    const offset = i * 2.4;
    stripe.position.set(
      -22 + Math.cos(-0.62) * offset,
      0.1,
      11 + Math.sin(-0.62) * offset
    );
    stripe.rotation.y = 0.62;
    world.add(stripe);
  }

  // 6. Diagonal German border line between Mandervia and Stralsund (matching mandervia-map.jpg)
  const borderMat = createMatteMaterial(MAP_PALETTE.ink, { roughness: 0.9 });
  const bStart: Point2D = [62, 56];
  const bEnd: Point2D = [132, 4];
  const bLen = Math.hypot(bEnd[0] - bStart[0], bEnd[1] - bStart[1]);
  const borderLine = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, bLen), borderMat);
  borderLine.position.set((bStart[0] + bEnd[0]) / 2, 0.06, (bStart[1] + bEnd[1]) / 2);
  borderLine.rotation.y = Math.atan2(bEnd[0] - bStart[0], bEnd[1] - bStart[1]);
  world.add(borderLine);

  // 7. Two signature blue lakes beside Stralsund (matching mandervia-map.jpg)
  const pondMat = createMatteMaterial(MAP_PALETTE.sea, { roughness: 0.3 });
  for (const [lx, lz, rx, rz] of [
    [102, 52, 5.5, 3.8],
    [106, 66, 6.0, 8.0],
  ]) {
    const lake = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.06, 14), pondMat);
    lake.scale.set(rx, 1, rz);
    lake.position.set(lx, 0.03, lz);
    world.add(lake);
  }

  // 8. Regional Towns & Landmarks (all matching mandervia-map.jpg)
  const colliders: BoxCollider2D[] = [];
  const regionalItems = [
    {
      id: 'barth',
      name: 'Barth',
      position: [-36, 0, 2] as [number, number, number],
      footprint: [11, 9] as [number, number],
      fallback: () => createVillageCluster(8, 5.4),
    },
    {
      id: 'barth-airport-terminal',
      name: 'Barth Airport',
      position: [-36, 0, 10] as [number, number, number],
      footprint: [6.4, 3.8] as [number, number],
      fallback: createAirportTerminal,
    },
    {
      id: 'biel',
      name: 'Biel',
      position: [-84, 0, 44] as [number, number, number],
      footprint: [9, 7] as [number, number],
      fallback: createWatermill,
    },
    {
      id: 'pantelitz',
      name: 'Pantelitz',
      position: [52, 0, 28] as [number, number, number],
      footprint: [9, 7] as [number, number],
      fallback: () => createVillageCluster(6, 4.4),
    },
    {
      id: 'prerow',
      name: 'Prerow',
      position: [-102, 0, -58] as [number, number, number],
      footprint: [8, 6] as [number, number],
      fallback: () => createVillageCluster(4, 3.4),
    },
    {
      id: 'zingst',
      name: 'Zingst',
      position: [-42, 0, -56] as [number, number, number],
      footprint: [8, 6] as [number, number],
      fallback: () => createVillageCluster(5, 3.4),
    },
    {
      id: 'stralsund',
      name: 'Stralsund',
      position: [118, 0, 42] as [number, number, number],
      footprint: [16, 14] as [number, number],
      fallback: () => {
        const g = new THREE.Group();
        g.add(createVillageCluster(9, 7.6));
        const cathedral = createStralsundCathedral();
        cathedral.position.set(0, 0, -1.5);
        g.add(cathedral);
        return g;
      },
    },
  ];

  for (const item of regionalItems) {
    const placed = placeLandmark(world, item);
    if (placed.collider) colliders.push(placed.collider);
  }

  // 9. Recognizable Sage-Green Forest Groves from mandervia-map.jpg
  addForestPatch(world, -112, -38, 17, 16, 24, 1); // Dense Darß Forest (NW)
  addForestPatch(world, -18, -56, 12, 5.5, 10, 2); // Zingst central woods
  addForestPatch(world, 12, -52, 13, 5.5, 11, 3); // Framort woods (north of Barther Bodden)
  addForestPatch(world, 28, -2, 14, 9, 14, 4); // Woods southwest of Mander City
  addForestPatch(world, 28, 52, 12, 9, 10, 5); // Woods south of Highway 105 (Walgast)
  addForestPatch(world, 88, 64, 12, 14, 14, 6); // Woods west of Stralsund lakes
  addForestPatch(world, -144, 24, 6, 14, 9, 8); // Wustrow coastal pine strip

  // 10. Historic Tall Ships, Sailboats & Whimsical Baltic Sea Serpents!
  const tallShips: [number, number, number, number][] = [
    [22, -24, 1.35, 0.8], // Anchored off Mander City's Barther Bodden harbor
    [24, -32, 1.15, 0.5], // Second tall ship in Barther Bodden
    [-58, -28, 1.0, -0.6], // Sailing across Barther Bodden
    [-148, -44, 1.25, 0.4], // Open Baltic Sea NW
    [70, -82, 1.0, 1.1], // Sailing near Leiden Island
  ];
  for (const [sx, sz, sc, rot] of tallShips) {
    const ship = createTallShip(sc);
    ship.position.set(sx, -0.4, sz);
    ship.rotation.y = rot;
    world.add(ship);
  }

  for (const [bx, bz, rot] of [
    [94, -75, 0.4],
    [102, -73, 1.2],
    [108, -68, 2.0],
    [140, 6, -0.3],
  ]) {
    const boat = createSailboat();
    boat.position.set(bx, -0.38, bz);
    boat.rotation.y = rot;
    world.add(boat);
  }

  // Sea serpents (matching the playful illustrations on mandervia-map.jpg!)
  const serpent1 = createSeaSerpent();
  serpent1.position.set(-116, -0.42, 16); // In Bester Bodden
  serpent1.scale.setScalar(1.3);
  world.add(serpent1);

  const serpent2 = createSeaSerpent();
  serpent2.position.set(-6, -0.42, -76); // In northern Baltic Sea
  serpent2.scale.setScalar(1.5);
  world.add(serpent2);

  // 11. Animated Leiden Island Ferry
  const ferry = new THREE.Group();
  const ferryHull = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.35, 2.6),
    createMatteMaterial(0x3a5870, { roughness: 0.65 })
  );
  ferryHull.position.y = 0.15;
  ferryHull.castShadow = true;
  ferry.add(ferryHull);
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.45, 1.3),
    createMatteMaterial(MAP_PALETTE.road, { roughness: 0.5 })
  );
  cabin.position.set(0, 0.52, -0.1);
  cabin.castShadow = true;
  ferry.add(cabin);
  ferry.position.set(66, -0.34, -74);
  world.add(ferry);

  // 12. Cartographic Regional Floating Labels
  const labels: MapLabel[] = [
    createMapLabel(world, {
      text: 'MANDER CITY',
      position: [78, 16, -34],
      variant: 'banner',
    }),
    createMapLabel(world, {
      text: 'Barth',
      position: [-36, 9, 0],
      variant: 'region',
    }),
    createMapLabel(world, {
      text: 'Barth Airport',
      position: [-24, 7, 14],
      variant: 'region',
      scale: 0.85,
    }),
    createMapLabel(world, {
      text: 'Barther Bodden',
      position: [-26, 4, -30],
      variant: 'water',
    }),
    createMapLabel(world, {
      text: 'Bester Bodden',
      position: [-116, 4, 24],
      variant: 'water',
    }),
    createMapLabel(world, {
      text: 'Zingst',
      position: [-42, 8, -58],
      variant: 'region',
      scale: 0.9,
    }),
    createMapLabel(world, {
      text: 'Prerow',
      position: [-102, 8, -60],
      variant: 'region',
      scale: 0.9,
    }),
    createMapLabel(world, {
      text: 'Biel',
      position: [-84, 8, 44],
      variant: 'region',
      scale: 0.9,
    }),
    createMapLabel(world, {
      text: 'Pantelitz',
      position: [52, 8, 28],
      variant: 'region',
      scale: 0.9,
    }),
    createMapLabel(world, {
      text: 'Stralsund',
      position: [118, 12, 42],
      variant: 'region',
    }),
    createMapLabel(world, {
      text: 'Leiden Island',
      position: [54, 7, -84],
      variant: 'region',
      scale: 0.85,
    }),
  ];

  return { colliders, ferry, labels };
}

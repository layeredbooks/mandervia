import { THREE, createMatteMaterial, placeLandmark, type BoxCollider2D } from '@mandervia/engine';
import { createChurch, createSailboat, createTree, createVillageCluster } from './primitives.ts';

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
  if (dist(-32, 6) < 20) return 'Barth & Barth Airport';
  if (dist(116, 46) < 24) return 'Stralsund (Germany)';
  if (dist(52, 28) < 18) return 'Pantelitz';
  if (dist(-84, 46) < 18) return 'Biel';
  if (dist(-102, -56) < 24) return 'Prerow & Darß Forest';
  if (dist(-20, -56) < 28) return 'Zingst Peninsula';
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

function addRoadRibbon(
  parent: THREE.Object3D,
  points: readonly Point2D[],
  width: number,
  color: number,
  y = 0.04
): void {
  const roadMat = createMatteMaterial(color, { roughness: 0.92, metalness: 0.02 });
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, z1] = points[i];
    const [x2, z2] = points[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) continue;

    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.06, len + width * 0.45),
      roadMat
    );
    seg.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    seg.rotation.y = Math.atan2(dx, dz);
    seg.receiveShadow = true;
    parent.add(seg);
  }
}

export interface GeographyResult {
  colliders: BoxCollider2D[];
  ferry: THREE.Group;
}

export function buildManderviaGeography(scene: THREE.Scene): GeographyResult {
  const world = new THREE.Group();
  world.name = 'mandervia-geography';
  scene.add(world);

  // 1. Baltic Sea water plane
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    createMatteMaterial(0x3a8fb7, { roughness: 0.28, metalness: 0.12 })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.45;
  sea.receiveShadow = true;
  world.add(sea);

  // 2. Mainland & lagoon coastline
  const landMat = createMatteMaterial(0x76b859, { roughness: 0.9, metalness: 0.02 });
  const shoreMat = createMatteMaterial(0xcab68f, { roughness: 0.92, metalness: 0.02 });

  const mainlandGeo = new THREE.ExtrudeGeometry(
    makeLandShape(MAINLAND_POLY, [BESTER_BODDEN_HOLE, BARTHER_BODDEN_HOLE]),
    { depth: 2.2, bevelEnabled: false }
  );
  mainlandGeo.rotateX(Math.PI / 2);
  const mainland = new THREE.Mesh(mainlandGeo, [landMat, shoreMat]);
  mainland.receiveShadow = true;
  world.add(mainland);

  // 3. Leiden Island
  const leidenGeo = new THREE.ExtrudeGeometry(makeLandShape(LEIDEN_ISLAND_POLY), {
    depth: 2.0,
    bevelEnabled: false,
  });
  leidenGeo.rotateX(Math.PI / 2);
  const leiden = new THREE.Mesh(leidenGeo, [landMat, shoreMat]);
  leiden.receiveShadow = true;
  world.add(leiden);

  // Leiden Island jetty + small cottages + trees
  const jetty = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.25, 3.6),
    createMatteMaterial(0x8a6443)
  );
  jetty.position.set(57, -0.05, -78.2);
  jetty.castShadow = true;
  world.add(jetty);

  const leidenHomes = createVillageCluster(3, 3.0);
  leidenHomes.position.set(53, 0, -84);
  world.add(leidenHomes);

  [
    [48, -83],
    [51, -88],
    [60, -86],
    [59, -82],
  ].forEach(([tx, tz]) => {
    const t = createTree(0.95);
    t.position.set(tx, 0, tz);
    world.add(t);
  });

  // 4. Country Roads (Highway 105 + road to Mander City & Barth)
  addRoadRibbon(
    world,
    [
      [-145, 76],
      [-92, 54],
      [-34, 46],
      [48, 38],
      [112, 46],
      [146, 56],
    ],
    2.4,
    0xc9be9e,
    0.04
  );

  // Road from Highway 105 through Barth up to Mander City
  addRoadRibbon(
    world,
    [
      [-84, 46],
      [-50, 14],
      [-34, 4],
      [8, -6],
      [44, -14],
    ],
    2.0,
    0xd3c9ad,
    0.04
  );

  // Road from Pantelitz north to Mander City south ring
  addRoadRibbon(
    world,
    [
      [52, 36],
      [56, 18],
      [68, -2],
    ],
    2.0,
    0xd3c9ad,
    0.04
  );

  // 5. Barth Airport Runway (angled NE-SW near Barth, matching map)
  const runway = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.08, 2.8),
    createMatteMaterial(0x4b5159, { roughness: 0.9 })
  );
  runway.position.set(-22, 0.05, 11);
  runway.rotation.y = 0.62;
  runway.receiveShadow = true;
  world.add(runway);

  // Dashed runway centerline
  const stripeMat = createMatteMaterial(0xf5f5f5, { roughness: 0.7 });
  for (let i = -3; i <= 3; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.02, 0.25), stripeMat);
    const offset = i * 2.4;
    stripe.position.set(
      -22 + Math.cos(-0.62) * offset,
      0.1,
      11 + Math.sin(-0.62) * offset
    );
    stripe.rotation.y = 0.62;
    world.add(stripe);
  }

  // 6. Subtle German border marker line between Mandervia and Stralsund
  const borderMat = createMatteMaterial(0xe2c060, { roughness: 0.8 });
  const borderStart: Point2D = [64, 58];
  const borderEnd: Point2D = [132, 6];
  const steps = 16;
  for (let i = 0; i < steps; i++) {
    const f = i / steps;
    const dot = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.5), borderMat);
    dot.position.set(
      borderStart[0] + (borderEnd[0] - borderStart[0]) * f,
      0.06,
      borderStart[1] + (borderEnd[1] - borderStart[1]) * f
    );
    dot.rotation.y = Math.atan2(
      borderEnd[0] - borderStart[0],
      borderEnd[1] - borderStart[1]
    ) + Math.PI / 2;
    world.add(dot);
  }

  // 7. Regional Towns & Landmarks
  const colliders: BoxCollider2D[] = [];
  const regionalTowns = [
    {
      id: 'barth',
      name: 'Barth',
      position: [-36, 0, 2] as const,
      footprint: [10, 8] as [number, number],
      fallback: () => createVillageCluster(6, 5.0),
    },
    {
      id: 'pantelitz',
      name: 'Pantelitz',
      position: [52, 0, 28] as const,
      footprint: [8, 7] as [number, number],
      fallback: () => createVillageCluster(4, 3.8),
    },
    {
      id: 'biel',
      name: 'Biel',
      position: [-84, 0, 46] as const,
      footprint: [8, 7] as [number, number],
      fallback: () => createVillageCluster(4, 3.6),
    },
    {
      id: 'prerow',
      name: 'Prerow',
      position: [-102, 0, -58] as const,
      footprint: [7, 6] as [number, number],
      fallback: () => createVillageCluster(3, 3.0),
    },
    {
      id: 'zingst',
      name: 'Zingst',
      position: [-42, 0, -56] as const,
      footprint: [7, 6] as [number, number],
      fallback: () => createVillageCluster(4, 3.2),
    },
    {
      id: 'stralsund',
      name: 'Stralsund',
      position: [116, 0, 46] as const,
      footprint: [16, 14] as [number, number],
      fallback: () => {
        const g = new THREE.Group();
        g.add(createVillageCluster(8, 7.0));
        const church = createChurch(0xa84332, 0x3b6966);
        church.scale.setScalar(1.35);
        g.add(church);
        return g;
      },
    },
  ];

  for (const town of regionalTowns) {
    const placed = placeLandmark(world, {
      id: town.id,
      name: town.name,
      position: [town.position[0], town.position[1], town.position[2]],
      footprint: town.footprint,
      fallback: town.fallback,
    });
    if (placed.collider) colliders.push(placed.collider);
  }

  // 8. Forests across Darß, Zingst & countryside
  const forestSpots: Point2D[] = [
    [-116, -44], [-110, -40], [-120, -34], [-104, -36], [-112, -50],
    [-92, -48], [-86, -42], [-28, -56], [-12, -54], [6, -50],
    [16, -48], [-70, 12], [-64, 18], [-12, 34], [24, 24],
    [34, 48], [84, 56], [92, 62], [-146, 32], [-142, 12],
  ];
  forestSpots.forEach(([fx, fz], idx) => {
    if (!isOnLand(fx, fz)) return;
    const tree = createTree(1.25 + (idx % 3) * 0.25);
    tree.position.set(fx, 0, fz);
    world.add(tree);
  });

  // 9. Sailboats on Barther Bodden & Marina Bay + Leiden Island Ferry
  const boatCoords: Point2D[] = [
    [-46, -28],
    [10, -34],
    [94, -74],
    [104, -70],
    [-116, 22],
  ];
  boatCoords.forEach(([bx, bz], i) => {
    const boat = createSailboat();
    boat.position.set(bx, -0.35, bz);
    boat.rotation.y = i * 1.1;
    world.add(boat);
  });

  // Ferry running between Port of Mander (74, -71) and Leiden Island (57, -77)
  const ferry = new THREE.Group();
  const ferryHull = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.35, 2.6),
    createMatteMaterial(0x284c6b, { roughness: 0.6 })
  );
  ferryHull.position.y = 0.15;
  ferryHull.castShadow = true;
  ferry.add(ferryHull);
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.45, 1.3),
    createMatteMaterial(0xf5f2eb, { roughness: 0.5 })
  );
  cabin.position.set(0, 0.52, -0.1);
  cabin.castShadow = true;
  ferry.add(cabin);
  ferry.position.set(66, -0.32, -74);
  world.add(ferry);

  return { colliders, ferry };
}

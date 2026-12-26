import {
  THREE,
  createMatteMaterial,
  placeLandmark,
  type BoxCollider2D,
  type LandmarkDefinition,
  type PlacedLandmark,
} from '@mandervia/engine';
import {
  createChurch,
  createClassicalHall,
  createCorrectionalFacility,
  createDomedInstitute,
  createGabledBuilding,
  createHansaTowerFallback,
  createMedicalBuilding,
  createTree,
} from './primitives.ts';

/**
 * Mander City sits on the northeastern peninsula around (78, -34).
 * Street grid uses consistent spacing so the player can cleanly drive every avenue.
 */
const CX = 78;
const CZ = -34;

// Helper: convert city-local offsets (lx, lz) into world coordinates
const cityPos = (lx: number, lz: number): [number, number, number] => [
  CX + lx,
  0,
  CZ + lz,
];

function addStreet(
  parent: THREE.Object3D,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  width = 3.2
): void {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const road = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.08, len + width * 0.5),
    createMatteMaterial(0xdfd5c1, { roughness: 0.92, metalness: 0.02 })
  );
  road.position.set(CX + (x1 + x2) / 2, 0.05, CZ + (z1 + z2) / 2);
  road.rotation.y = Math.atan2(dx, dz);
  road.receiveShadow = true;
  parent.add(road);
}

export interface ManderCityResult {
  landmarks: PlacedLandmark[];
  colliders: BoxCollider2D[];
  findNearestLandmark(x: number, z: number, maxDist?: number): LandmarkDefinition | null;
}

export function buildManderCity(scene: THREE.Scene): ManderCityResult {
  const cityGroup = new THREE.Group();
  cityGroup.name = 'mander-city';
  scene.add(cityGroup);

  // 1. Urban paved ground pad (subtle warm stone tint over the grass peninsula)
  const cityPad = new THREE.Mesh(
    new THREE.CylinderGeometry(35, 36, 0.04, 24),
    createMatteMaterial(0x95bd75, { roughness: 0.94 })
  );
  cityPad.position.set(CX, 0.01, CZ);
  cityPad.scale.set(1.12, 1, 0.92);
  cityPad.receiveShadow = true;
  cityGroup.add(cityPad);

  // 2. Street Grid (matching mander_city.jpg)
  // East-West streets:
  addStreet(cityGroup, -30, -24, 30, -24, 3.2); // Sastrow Street (North waterfront)
  addStreet(cityGroup, -30, -10, 32, -10, 3.2); // Merchant Lane / Central Ave
  addStreet(cityGroup, -32, 4, 32, 4, 3.2); // Walbrook Street (Hansa Tower / Museum)
  addStreet(cityGroup, -28, 18, 28, 18, 3.2); // Reiner Street (South of Rehmer Park)

  // North-South streets:
  addStreet(cityGroup, -26, -24, -26, 20, 3.4); // West Ring Road / Mecklern Lane
  addStreet(cityGroup, -12, -24, -12, 20, 3.0); // Badger Street
  addStreet(cityGroup, 4, -26, 4, 22, 3.2); // Rostock Street / Steelyard Road
  addStreet(cityGroup, 20, -24, 20, 20, 3.0); // East Avenue (Hansa Museum / Bergmeister)
  addStreet(cityGroup, 32, -18, 32, 16, 3.2); // East Ring Road

  // South Ring Road closing the loop
  addStreet(cityGroup, -26, 20, -10, 28, 3.2);
  addStreet(cityGroup, -10, 28, 16, 28, 3.2);
  addStreet(cityGroup, 16, 28, 32, 16, 3.2);

  // Port of Mander piers along the northern waterfront
  const pierMat = createMatteMaterial(0x8c6d51, { roughness: 0.85 });
  for (const px of [-2, 6, 16, 22]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.3, 6.0), pierMat);
    pier.position.set(CX + px, 0.0, CZ - 34);
    pier.castShadow = true;
    pier.receiveShadow = true;
    cityGroup.add(pier);
  }

  // 3. Landmark Manifest (procedural placeholders now; swap any to Blender .glb via modelUrl!)
  const definitions: LandmarkDefinition[] = [
    // --- Central Core & Hansa Heritage ---
    {
      id: 'hansa-tower',
      name: 'Hansa Tower',
      district: 'Walbrook Street',
      position: cityPos(0, 8),
      footprint: [3.2, 3.2],
      modelUrl: '/models/mandervia/hansa-tower.glb',
      modelScale: 0.65,
      modelOffsetY: 0.05,
      fallback: createHansaTowerFallback,
    },
    {
      id: 'rehmer-park',
      name: 'Rehmer Park',
      district: 'Rehmer Park',
      position: cityPos(0, 14),
      collidable: false,
      fallback: () => {
        const park = new THREE.Group();
        const lawn = new THREE.Mesh(
          new THREE.BoxGeometry(10.5, 0.1, 7.5),
          createMatteMaterial(0x63ad47)
        );
        lawn.position.y = 0.05;
        lawn.receiveShadow = true;
        park.add(lawn);

        const pond = new THREE.Mesh(
          new THREE.CylinderGeometry(1.6, 1.6, 0.08, 18),
          createMatteMaterial(0x3ea6d6, { roughness: 0.2, metalness: 0.1 })
        );
        pond.position.set(2.4, 0.11, 1.2);
        park.add(pond);

        [
          [-3.8, -2.0],
          [-3.2, 2.2],
          [-0.6, 2.4],
          [3.6, -2.0],
          [4.0, 2.2],
        ].forEach(([tx, tz], i) => {
          const t = createTree(0.75 + (i % 2) * 0.2);
          t.position.set(tx, 0.1, tz);
          park.add(t);
        });
        return park;
      },
    },
    {
      id: 'city-centre',
      name: 'City Centre',
      district: 'City Centre',
      position: cityPos(-2, -16),
      collidable: false,
      fallback: () => {
        const plaza = new THREE.Group();
        const stone = new THREE.Mesh(
          new THREE.BoxGeometry(9.0, 0.08, 7.5),
          createMatteMaterial(0xd5cbb8)
        );
        stone.position.y = 0.04;
        stone.receiveShadow = true;
        plaza.add(stone);

        const basin = new THREE.Mesh(
          new THREE.CylinderGeometry(1.3, 1.5, 0.45, 16),
          createMatteMaterial(0xbeb4a1)
        );
        basin.position.y = 0.26;
        basin.castShadow = true;
        plaza.add(basin);

        const water = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 1.1, 0.1, 16),
          createMatteMaterial(0x4cb5e0, { roughness: 0.2 })
        );
        water.position.y = 0.48;
        plaza.add(water);
        return plaza;
      },
    },
    {
      id: 'magdalen-church',
      name: 'Magdalen Church',
      district: 'Sastrow Street',
      position: cityPos(-12, -18),
      footprint: [6.4, 3.6],
      fallback: () => createChurch(0xba533d, 0x326f6c),
    },
    {
      id: 'hansa-museum',
      name: 'Hansa Museum',
      district: 'Steelyard Road',
      position: cityPos(13, -3),
      footprint: [6.4, 4.6],
      fallback: () => createClassicalHall(5.6, 2.6, 3.8, 0xede3d2),
    },
    {
      id: 'bertalan-cafe',
      name: 'Bertalan Café',
      district: 'Rostock Street',
      position: cityPos(9, -15),
      footprint: [4.2, 3.4],
      fallback: () => createGabledBuilding(3.6, 2.0, 2.8, 0xeedcc0, 0xb8523d),
    },
    {
      id: 'mander-tribune',
      name: 'Mander Tribune',
      district: 'The Shipping Quarters',
      position: cityPos(10, -20),
      footprint: [4.6, 3.4],
      fallback: () => createGabledBuilding(4.2, 2.8, 3.0, 0xd8c6ae, 0x5c4b42),
    },
    {
      id: 'herford-station',
      name: 'Herford Station',
      district: 'North Quarter',
      position: cityPos(22, -19),
      footprint: [6.2, 3.4],
      fallback: () => createGabledBuilding(5.8, 2.2, 3.0, 0xc96a51, 0x455a64),
    },
    {
      id: 'police-station',
      name: 'Mander City Police Station',
      district: 'Merchant Lane',
      position: cityPos(26, -13),
      footprint: [5.0, 3.8],
      fallback: () => createGabledBuilding(4.6, 2.6, 3.4, 0xc7ccd1, 0x3b4d5e),
    },
    {
      id: 'shelter-of-opportunity',
      name: 'The Shelter of Opportunity',
      district: 'East Quarter',
      position: cityPos(26, -3),
      footprint: [5.8, 4.2],
      fallback: () => createClassicalHall(5.0, 2.3, 3.4, 0xe8dfd1),
    },
    {
      id: 'bergmeister-school',
      name: 'Bergmeister School of Art and Drama',
      district: 'East Quarter',
      position: cityPos(26, 8),
      footprint: [5.8, 4.4],
      fallback: () => createGabledBuilding(5.2, 2.6, 3.8, 0xe2c7a8, 0x994238),
    },

    // --- Western Academic, Civic & Medical Landmarks ---
    {
      id: 'institute-science-tech',
      name: 'Institute for Science and Technology',
      district: 'Northwest Coast',
      position: cityPos(-26, -29),
      footprint: [6.2, 4.6],
      fallback: createDomedInstitute,
    },
    {
      id: 'colebrooke-clinic',
      name: 'Colebrooke Clinic',
      district: 'Sastrow Street',
      position: cityPos(-17, -29),
      footprint: [5.4, 3.8],
      fallback: () => createMedicalBuilding(5.0, 2.4, 3.4),
    },
    {
      id: 'bernehof-inn',
      name: 'Bernehof Inn',
      district: 'Sastrow Street',
      position: cityPos(-20, -17),
      footprint: [4.6, 3.6],
      fallback: () => createGabledBuilding(4.2, 2.3, 3.2, 0xe9d8bc, 0x9c4a35),
    },
    {
      id: 'serber-bank',
      name: 'Serber Bank',
      district: 'Badger Street',
      position: cityPos(-18, -5),
      footprint: [5.0, 3.8],
      fallback: () => createClassicalHall(4.4, 2.5, 3.2, 0xddd6c8),
    },
    {
      id: 'bernemunde-gymnasium',
      name: 'Bernemunde Gymnasium',
      district: 'Badger Street',
      position: cityPos(-5, -5),
      footprint: [5.8, 4.2],
      fallback: () => createGabledBuilding(5.4, 2.6, 3.6, 0xd4825e, 0x4f5d66),
    },
    {
      id: 'hagenbach-courthouse',
      name: 'Hagenbach Court House',
      district: 'Walbrook Street',
      position: cityPos(-7, 8),
      footprint: [5.8, 4.2],
      fallback: () => createClassicalHall(5.2, 2.8, 3.6, 0xeee6d8),
    },
    {
      id: 'the-albertine',
      name: 'The Albertine & Kantzow Library',
      district: 'Wandern Fields',
      position: cityPos(-20, 4),
      footprint: [5.6, 4.2],
      fallback: () => createGabledBuilding(5.0, 2.9, 3.6, 0xc97b58, 0x3b6e68),
    },
    {
      id: 'university-liberal-arts',
      name: 'University of Liberal Arts',
      district: 'Mecklern Lane',
      position: cityPos(-20, 13),
      footprint: [6.0, 4.2],
      fallback: () => createGabledBuilding(5.4, 2.8, 3.6, 0xb85e43, 0x5c463c),
    },
    {
      id: 'mander-city-general',
      name: 'Mander City General Hospital',
      district: 'Reiner Street',
      position: cityPos(-14, 22),
      footprint: [6.4, 4.2],
      fallback: () => createMedicalBuilding(6.0, 2.8, 3.8),
    },
    {
      id: 'brewer-district',
      name: 'Brewer District',
      district: 'Brewer District',
      position: cityPos(-8, 14),
      footprint: [4.8, 4.2],
      fallback: () => createGabledBuilding(4.4, 2.2, 3.6, 0xb86d4b, 0x6b4534),
    },
    {
      id: 'garment-quarters',
      name: 'Garment Quarters',
      district: 'Garment Quarters',
      position: cityPos(12, 12),
      footprint: [6.2, 4.6],
      fallback: () => createGabledBuilding(5.6, 2.5, 4.0, 0xc88a6b, 0x5d4c46),
    },
    {
      id: 'greenfields',
      name: 'Greenfields',
      district: 'Greenfields',
      position: cityPos(22, 18),
      footprint: [7.5, 6.0],
      fallback: () => {
        const g = new THREE.Group();
        const cottages: [number, number][] = [
          [-2.0, -1.2],
          [1.8, -1.0],
          [-1.5, 1.6],
          [2.0, 1.5],
        ];
        cottages.forEach(([x, z], i) => {
          const c = createGabledBuilding(
            2.1,
            1.3,
            1.7,
            i % 2 === 0 ? 0xf0e4cf : 0xe4cbb0,
            i % 2 === 0 ? 0xb8523d : 0x5d7a52
          );
          c.position.set(x, 0, z);
          g.add(c);
        });
        const tree = createTree(0.8);
        tree.position.set(0, 0, 0);
        g.add(tree);
        return g;
      },
    },
    {
      id: 'correctional-facility',
      name: 'Mandervia Correctional Facility',
      district: 'South Ring Road',
      position: cityPos(-2, 24),
      footprint: [7.8, 5.8],
      fallback: createCorrectionalFacility,
    },
  ];

  const landmarks: PlacedLandmark[] = [];
  const colliders: BoxCollider2D[] = [];

  for (const def of definitions) {
    const placed = placeLandmark(cityGroup, def);
    landmarks.push(placed);
    if (placed.collider) {
      colliders.push(placed.collider);
    }
  }

  return {
    landmarks,
    colliders,
    findNearestLandmark(x: number, z: number, maxDist = 14) {
      let best: LandmarkDefinition | null = null;
      let bestDistSq = maxDist * maxDist;
      for (const item of landmarks) {
        const dx = x - item.def.position[0];
        const dz = z - item.def.position[2];
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          best = item.def;
        }
      }
      return best;
    },
  };
}

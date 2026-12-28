import {
  THREE,
  createMatteMaterial,
  placeLandmark,
  type BoxCollider2D,
  type LandmarkDefinition,
  type PlacedLandmark,
} from '@mandervia/engine';
import {
  MAP_PALETTE,
  createBertalanCafe,
  createBrewerDistrict,
  createClassicalTemple,
  createCorrectionalFacility,
  createDomedInstitute,
  createGabledBuilding,
  createHansaTowerFallback,
  createHerfordStation,
  createLencombeSchool,
  createLiberalArtsCampus,
  createMagdalenChurch,
  createMedicalBuilding,
  createTheAlbertine,
  createTownhouseRow,
  createTree,
} from './primitives.ts';
import { createMapLabel, type MapLabel } from './labels.ts';

/**
 * Mander City sits on the northeastern peninsula around (78, -34).
 * Street grid and landmarks mirror mander_city.jpg while keeping wide drivable avenues.
 */
const CX = 78;
const CZ = -34;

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
  width = 3.3
): void {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const midX = CX + (x1 + x2) / 2;
  const midZ = CZ + (z1 + z2) / 2;
  const rotY = Math.atan2(dx, dz);

  // Dark stone curb outline matching hand-drawn street edges on mander_city.jpg
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.48, 0.06, len + width * 0.58),
    createMatteMaterial(MAP_PALETTE.roadCurb, { roughness: 0.95 })
  );
  curb.position.set(midX, 0.04, midZ);
  curb.rotation.y = rotY;
  curb.receiveShadow = true;
  parent.add(curb);

  const road = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.08, len + width * 0.48),
    createMatteMaterial(MAP_PALETTE.road, { roughness: 0.9, metalness: 0.02 })
  );
  road.position.set(midX, 0.055, midZ);
  road.rotation.y = rotY;
  road.receiveShadow = true;
  parent.add(road);
}

export interface ManderCityResult {
  landmarks: PlacedLandmark[];
  colliders: BoxCollider2D[];
  labels: MapLabel[];
  findNearestLandmark(x: number, z: number, maxDist?: number): LandmarkDefinition | null;
}

export function buildManderCity(scene: THREE.Scene): ManderCityResult {
  const cityGroup = new THREE.Group();
  cityGroup.name = 'mander-city';
  scene.add(cityGroup);

  // 1. Warm parchment city ground pad matching mander_city.jpg
  const cityPad = new THREE.Mesh(
    new THREE.CylinderGeometry(36, 37, 0.04, 28),
    createMatteMaterial(0xede0c4, { roughness: 0.95 })
  );
  cityPad.position.set(CX, 0.015, CZ);
  cityPad.scale.set(1.14, 1, 0.94);
  cityPad.receiveShadow = true;
  cityGroup.add(cityPad);

  // 2. Street Grid (matching mander_city.jpg)
  // East-West streets
  addStreet(cityGroup, -30, -24, 30, -24, 3.3); // Sastrow Street (North waterfront)
  addStreet(cityGroup, -30, -10, 32, -10, 3.3); // Merchant Lane / Central Ave
  addStreet(cityGroup, -32, 4, 32, 4, 3.3); // Walbrook Street
  addStreet(cityGroup, -28, 18, 28, 18, 3.3); // Reiner Street

  // North-South streets
  addStreet(cityGroup, -26, -24, -26, 20, 3.4); // West Ring Road / Mecklern Lane
  addStreet(cityGroup, -12, -24, -12, 20, 3.2); // Badger Street
  addStreet(cityGroup, 4, -26, 4, 22, 3.3); // Rostock Street / Steelyard Road
  addStreet(cityGroup, 20, -24, 20, 20, 3.2); // East Avenue
  addStreet(cityGroup, 32, -18, 32, 16, 3.3); // East Ring Road

  // South Ring Road
  addStreet(cityGroup, -26, 20, -10, 29, 3.2);
  addStreet(cityGroup, -10, 29, 16, 29, 3.2);
  addStreet(cityGroup, 16, 29, 32, 16, 3.2);

  // Port of Mander piers & Marina Bay angled finger-slip dock (matching mander_city.jpg!)
  const pierMat = createMatteMaterial(MAP_PALETTE.trunk, { roughness: 0.85 });
  for (const px of [-2, 6]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 6.2), pierMat);
    pier.position.set(CX + px, 0.0, CZ - 34);
    pier.castShadow = true;
    pier.receiveShadow = true;
    cityGroup.add(pier);
  }

  // Angled Marina Bay jetty with boat slips on NE coast
  const marinaDock = new THREE.Group();
  const mainSpine = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 10.5), pierMat);
  marinaDock.add(mainSpine);
  for (const sz of [-3.5, -0.5, 2.5]) {
    const slip = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 0.7), pierMat);
    slip.position.set(-2.2, 0, sz);
    marinaDock.add(slip);
  }
  marinaDock.position.set(CX + 21, 0.0, CZ - 34);
  marinaDock.rotation.y = 0.55;
  cityGroup.add(marinaDock);

  // 3. Signature Landmarks + Dense Hanseatic Blocks (all swappable to Blender .glb via modelUrl)
  const definitions: LandmarkDefinition[] = [
    // --- Central Core, Hansa Tower & Rehmer Park ---
    {
      id: 'hansa-tower',
      name: 'Hansa Tower',
      district: 'Walbrook Street',
      position: cityPos(-1, 8.2),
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
      position: cityPos(-1, 13.5),
      collidable: false,
      fallback: () => {
        const park = new THREE.Group();
        const lawn = new THREE.Mesh(
          new THREE.BoxGeometry(10.8, 0.1, 7.6),
          createMatteMaterial(MAP_PALETTE.forestFloor)
        );
        lawn.position.y = 0.05;
        lawn.receiveShadow = true;
        park.add(lawn);

        // Cross-park pale gravel footpaths
        const pathMat = createMatteMaterial(MAP_PALETTE.road);
        const pathEW = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.04, 0.85), pathMat);
        pathEW.position.y = 0.11;
        const pathNS = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.04, 7.4), pathMat);
        pathNS.position.y = 0.11;
        park.add(pathEW, pathNS);

        const pond = new THREE.Mesh(
          new THREE.CylinderGeometry(1.7, 1.7, 0.08, 18),
          createMatteMaterial(MAP_PALETTE.sea, { roughness: 0.25, metalness: 0.1 })
        );
        pond.position.set(2.8, 0.11, 1.5);
        park.add(pond);

        [
          [-4.0, -2.3],
          [-3.4, 2.2],
          [-1.5, 2.4],
          [3.8, -2.2],
          [4.2, 2.4],
          [-2.0, -2.4],
          [1.6, -2.1],
        ].forEach(([tx, tz], i) => {
          const t = createTree(0.72 + (i % 3) * 0.14, i);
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
      position: cityPos(-2, -17),
      collidable: false,
      fallback: () => {
        const plaza = new THREE.Group();
        const stone = new THREE.Mesh(
          new THREE.BoxGeometry(9.6, 0.09, 9.2),
          createMatteMaterial(MAP_PALETTE.plaza)
        );
        stone.position.y = 0.045;
        stone.receiveShadow = true;
        plaza.add(stone);

        // Tiered fountain at south side of City Centre (matching mander_city.jpg)
        const basin = new THREE.Mesh(
          new THREE.CylinderGeometry(1.5, 1.7, 0.45, 16),
          createMatteMaterial(MAP_PALETTE.stoneMid)
        );
        basin.position.set(0, 0.28, 2.0);
        basin.castShadow = true;
        plaza.add(basin);

        const water = new THREE.Mesh(
          new THREE.CylinderGeometry(1.3, 1.3, 0.1, 16),
          createMatteMaterial(MAP_PALETTE.seaShallow, { roughness: 0.2 })
        );
        water.position.set(0, 0.5, 2.0);
        plaza.add(water);

        const spire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.35, 1.15, 10),
          createMatteMaterial(MAP_PALETTE.stoneLight)
        );
        spire.position.set(0, 0.9, 2.0);
        plaza.add(spire);

        for (const [tx, tz] of [
          [-3.8, -3.4],
          [3.8, -3.4],
          [-3.8, 3.4],
          [3.8, 3.4],
        ]) {
          const t = createTree(0.55, 1);
          t.position.set(tx, 0.09, tz);
          plaza.add(t);
        }
        return plaza;
      },
    },
    {
      id: 'magdalen-church',
      name: 'Magdalen Church',
      district: 'Sastrow Street',
      position: cityPos(-7.8, -20.0),
      footprint: [6.4, 3.6],
      fallback: createMagdalenChurch,
    },
    {
      id: 'shipping-quarters',
      name: 'The Shipping Quarters',
      district: 'Port of Mander',
      position: cityPos(-1, -28.2),
      footprint: [11.0, 4.2],
      fallback: () => {
        const g = new THREE.Group();
        const row = createTownhouseRow(5, 'ew', 1);
        g.add(row);
        return g;
      },
    },
    {
      id: 'hansa-museum',
      name: 'Hansa Museum',
      district: 'Steelyard Road',
      position: cityPos(13.5, -3.0),
      footprint: [6.4, 4.8],
      fallback: () => createClassicalTemple(5.6, 2.7, 3.8, MAP_PALETTE.creamWall),
    },
    {
      id: 'bertalan-cafe',
      name: 'Bertalan Café',
      district: 'Rostock Street',
      position: cityPos(8.2, -5.0),
      footprint: [4.2, 3.8],
      fallback: createBertalanCafe,
    },
    {
      id: 'rostock-row',
      name: 'Rostock Street Shops',
      district: 'Rostock Street',
      position: cityPos(11.5, -14.5),
      footprint: [8.6, 3.4],
      fallback: () => createTownhouseRow(4, 'ew', 3),
    },
    {
      id: 'mander-tribune',
      name: 'Mander Tribune',
      district: 'Port of Mander',
      position: cityPos(11.5, -20.0),
      footprint: [8.4, 3.6],
      fallback: () => {
        const g = new THREE.Group();
        const press = createGabledBuilding(4.4, 3.0, 3.2, MAP_PALETTE.tanWall, MAP_PALETTE.roofSlate, 3);
        press.position.x = -1.8;
        g.add(press);
        const annex = createGabledBuilding(3.6, 2.3, 3.0, MAP_PALETTE.creamWall, MAP_PALETTE.roofRust, 2);
        annex.position.x = 2.3;
        g.add(annex);
        return g;
      },
    },
    {
      id: 'herford-station',
      name: 'Herford Station',
      district: 'North Quarter',
      position: cityPos(25.5, -20.0),
      footprint: [6.8, 3.8],
      fallback: createHerfordStation,
    },
    {
      id: 'police-station',
      name: 'Mander City Police Station',
      district: 'Merchant Lane',
      position: cityPos(26.0, -13.5),
      footprint: [6.4, 3.8],
      fallback: () => createGabledBuilding(6.0, 2.8, 3.4, MAP_PALETTE.stoneLight, MAP_PALETTE.roofSlate, 3),
    },
    {
      id: 'shelter-of-opportunity',
      name: 'The Shelter of Opportunity',
      district: 'East Quarter',
      position: cityPos(26.0, -3.0),
      footprint: [6.6, 4.4],
      fallback: () => createClassicalTemple(6.0, 2.5, 3.6, MAP_PALETTE.creamWall),
    },
    {
      id: 'bergmeister-school',
      name: 'Bergmeister School of Art and Drama',
      district: 'East Quarter',
      position: cityPos(26.0, 8.2),
      footprint: [6.6, 4.6],
      fallback: () => {
        const g = new THREE.Group();
        g.add(createGabledBuilding(6.0, 2.9, 4.0, MAP_PALETTE.tanWall, MAP_PALETTE.roofRust, 3));
        return g;
      },
    },
    {
      id: 'walbrook-row',
      name: 'Walbrook Street',
      district: 'Walbrook Street',
      position: cityPos(12.0, 0.8),
      footprint: [8.6, 3.2],
      fallback: () => createTownhouseRow(4, 'ew', 5),
    },

    // --- Western Academic, Civic & Medical Landmarks ---
    {
      id: 'institute-science-tech',
      name: 'Institute for Science and Technology',
      district: 'Northwest Coast',
      position: cityPos(-25.5, -29.0),
      footprint: [6.8, 4.4],
      fallback: createDomedInstitute,
    },
    {
      id: 'colebrooke-clinic',
      name: 'Colebrooke Clinic',
      district: 'Sastrow Street',
      position: cityPos(-16.0, -29.0),
      footprint: [6.0, 3.8],
      fallback: () => createMedicalBuilding(5.6, 2.5, 3.4),
    },
    {
      id: 'tobacco-sweets',
      name: 'The Tobacco & Sweets Shop',
      district: 'Sastrow Street',
      position: cityPos(-18.5, -19.8),
      footprint: [8.6, 3.4],
      fallback: () => createTownhouseRow(4, 'ew', 2),
    },
    {
      id: 'bernehof-inn',
      name: 'Bernehof Inn & Meyer High School',
      district: 'Badger Street',
      position: cityPos(-19.0, -14.5),
      footprint: [8.8, 3.8],
      fallback: () => {
        const g = new THREE.Group();
        const inn = createGabledBuilding(4.2, 2.5, 3.2, MAP_PALETTE.creamWall, MAP_PALETTE.roofBrown, 2);
        inn.position.x = -2.2;
        const school = createGabledBuilding(4.0, 2.7, 3.4, MAP_PALETTE.brick, MAP_PALETTE.roofSlate, 3);
        school.position.x = 2.2;
        g.add(inn, school);
        return g;
      },
    },
    {
      id: 'wandern-fields',
      name: 'Wandern Fields',
      district: 'West Quarter',
      position: cityPos(-29.5, -4.0),
      collidable: false,
      fallback: () => {
        const g = new THREE.Group();
        const field = new THREE.Mesh(
          new THREE.CylinderGeometry(5.2, 5.2, 0.06, 16),
          createMatteMaterial(MAP_PALETTE.meadow)
        );
        field.position.y = 0.03;
        g.add(field);
        for (const [tx, tz, i] of [
          [-2.2, -1.8, 0],
          [1.8, -2.2, 1],
          [-1.6, 2.0, 2],
        ]) {
          const t = createTree(0.75, i);
          t.position.set(tx, 0.05, tz);
          g.add(t);
        }
        return g;
      },
    },
    {
      id: 'serber-bank',
      name: 'Serber Bank & Affordable Housing',
      district: 'Badger Street',
      position: cityPos(-18.5, -4.5),
      footprint: [8.6, 4.4],
      fallback: () => {
        const g = new THREE.Group();
        const bank = createClassicalTemple(4.2, 2.6, 3.4, MAP_PALETTE.stoneLight);
        bank.position.x = 2.0;
        const housing = createGabledBuilding(4.0, 2.8, 3.6, MAP_PALETTE.tanWall, MAP_PALETTE.roofRust, 3);
        housing.position.x = -2.2;
        g.add(bank, housing);
        return g;
      },
    },
    {
      id: 'bernemunde-gymnasium',
      name: 'Bernemunde Gymnasium & Wanderberg School',
      district: 'Badger Street',
      position: cityPos(-4.5, -3.5),
      footprint: [10.4, 5.4],
      fallback: () => {
        const g = new THREE.Group();
        const gym = createGabledBuilding(5.0, 2.7, 3.8, MAP_PALETTE.brick, MAP_PALETTE.roofSlate, 3);
        gym.position.set(-2.5, 0, -0.6);
        const biz = createGabledBuilding(4.8, 2.6, 3.6, MAP_PALETTE.creamWall, MAP_PALETTE.roofBrown, 3);
        biz.position.set(2.5, 0, 0.6);
        g.add(gym, biz);
        return g;
      },
    },
    {
      id: 'hagenbach-courthouse',
      name: 'Hagenbach Court House',
      district: 'Walbrook Street',
      position: cityPos(-7.0, 8.2),
      footprint: [6.2, 4.2],
      fallback: () => createClassicalTemple(5.6, 2.9, 3.6, MAP_PALETTE.creamWall),
    },
    {
      id: 'the-albertine',
      name: 'The Albertine & Kantzow Library',
      district: 'Wandern Fields',
      position: cityPos(-19.5, 0.2),
      footprint: [7.0, 4.2],
      fallback: createTheAlbertine,
    },
    {
      id: 'university-liberal-arts',
      name: 'University of Liberal Arts',
      district: 'Mecklern Lane',
      position: cityPos(-19.5, 11.2),
      footprint: [6.8, 6.4],
      fallback: createLiberalArtsCampus,
    },
    {
      id: 'mander-city-general',
      name: 'Mander City General Hospital',
      district: 'Reiner Street',
      position: cityPos(-16.0, 22.8),
      footprint: [7.2, 4.2],
      fallback: () => createMedicalBuilding(6.8, 2.9, 3.8),
    },
    {
      id: 'brewer-district',
      name: 'Brewer District',
      district: 'Brewer District',
      position: cityPos(-8.5, 13.5),
      footprint: [5.4, 4.4],
      fallback: createBrewerDistrict,
    },
    {
      id: 'garment-quarters',
      name: 'Garment Quarters',
      district: 'Garment Quarters',
      position: cityPos(12.2, 11.5),
      footprint: [8.8, 6.2],
      fallback: () => {
        const g = new THREE.Group();
        const r1 = createTownhouseRow(4, 'ew', 6);
        r1.position.z = -1.6;
        const r2 = createTownhouseRow(4, 'ew', 9);
        r2.position.z = 1.6;
        g.add(r1, r2);
        return g;
      },
    },
    {
      id: 'lencombe-school',
      name: 'Lencombe Primary & Secondary School',
      district: 'Greenfields',
      position: cityPos(25.5, 14.2),
      footprint: [6.4, 4.2],
      fallback: createLencombeSchool,
    },
    {
      id: 'greenfields',
      name: 'Greenfields',
      district: 'Greenfields',
      position: cityPos(21.5, 22.8),
      footprint: [11.0, 7.6],
      fallback: () => {
        const g = new THREE.Group();
        const lawn = new THREE.Mesh(
          new THREE.CylinderGeometry(6.8, 7.0, 0.06, 18),
          createMatteMaterial(MAP_PALETTE.meadow)
        );
        lawn.scale.set(1.2, 1, 0.85);
        lawn.position.y = 0.03;
        g.add(lawn);

        const cottages: [number, number, number][] = [
          [-4.2, -2.0, 0.2],
          [-1.5, -2.2, -0.15],
          [1.6, -2.0, 0.1],
          [4.3, -1.6, -0.3],
          [-3.8, 0.8, -0.2],
          [-0.8, 0.6, 0.25],
          [2.2, 0.9, -0.1],
          [4.5, 1.4, 0.2],
          [-2.2, 3.0, 0.1],
          [1.0, 2.9, -0.2],
        ];
        cottages.forEach(([x, z, rot], i) => {
          const c = createGabledBuilding(
            1.8,
            1.25,
            1.5,
            i % 2 === 0 ? MAP_PALETTE.creamWall : MAP_PALETTE.tanWall,
            i % 3 === 0 ? MAP_PALETTE.roofRust : MAP_PALETTE.roofBrown,
            1
          );
          c.position.set(x, 0.04, z);
          c.rotation.y = rot;
          g.add(c);
        });

        for (const [tx, tz, i] of [
          [-5.2, 0.0, 0],
          [0.4, -0.8, 1],
          [3.5, 2.8, 2],
          [-0.4, 2.4, 0],
          [5.4, -0.4, 1],
        ]) {
          const tree = createTree(0.68, i);
          tree.position.set(tx, 0.05, tz);
          g.add(tree);
        }
        return g;
      },
    },
    {
      id: 'correctional-facility',
      name: 'Mandervia Correctional Facility',
      district: 'South Ring Road',
      position: cityPos(-1.5, 23.5),
      footprint: [8.8, 6.6],
      fallback: createCorrectionalFacility,
    },
  ];

  const landmarks: PlacedLandmark[] = [];
  const colliders: BoxCollider2D[] = [];
  const labels: MapLabel[] = [];

  // Key recognizable landmarks that get crisp floating cartographic labels when flying low / driving
  const labeledIds = new Map<string, [string, number]>([
    ['magdalen-church', ['Magdalen Church', 11.5]],
    ['hansa-tower', ['Hansa Tower', 10.0]],
    ['rehmer-park', ['Rehmer Park', 4.5]],
    ['city-centre', ['City Centre', 5.2]],
    ['hansa-museum', ['Hansa Museum', 6.2]],
    ['bertalan-cafe', ['Bertalan Café', 5.0]],
    ['the-albertine', ['The Albertine', 6.8]],
    ['institute-science-tech', ['Institute of Science & Tech', 7.2]],
    ['colebrooke-clinic', ['Colebrooke Clinic', 6.2]],
    ['university-liberal-arts', ['University of Liberal Arts', 6.2]],
    ['mander-city-general', ['Mander City General', 6.5]],
    ['correctional-facility', ['Correctional Facility', 6.8]],
    ['greenfields', ['Greenfields', 4.5]],
    ['lencombe-school', ['Lencombe School', 7.5]],
    ['shelter-of-opportunity', ['Shelter of Opportunity', 6.2]],
    ['herford-station', ['Herford Station', 5.4]],
  ]);

  for (const def of definitions) {
    const placed = placeLandmark(cityGroup, def);
    landmarks.push(placed);
    if (placed.collider) {
      colliders.push(placed.collider);
    }
    const labelMeta = labeledIds.get(def.id);
    if (labelMeta) {
      labels.push(
        createMapLabel(cityGroup, {
          text: labelMeta[0],
          position: [def.position[0], labelMeta[1], def.position[2]],
          variant: 'landmark',
        })
      );
    }
  }

  // Waterfront labels
  labels.push(
    createMapLabel(cityGroup, {
      text: 'Port of Mander',
      position: [CX + 2, 5.2, CZ - 34],
      variant: 'landmark',
    }),
    createMapLabel(cityGroup, {
      text: 'Marina Bay',
      position: [CX + 21, 5.0, CZ - 35],
      variant: 'landmark',
    })
  );

  return {
    landmarks,
    colliders,
    labels,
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

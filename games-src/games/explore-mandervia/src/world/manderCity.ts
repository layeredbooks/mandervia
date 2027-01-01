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
  createCornerShop,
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
import { WORLD_SCALE, isOnLand } from './geography.ts';
import {
  addSplineRoad,
  queryNearestRoad,
  type Point2D,
  type RoadSegment,
} from './roads.ts';

/**
 * Mander City sits on the northeastern peninsula around (78 * 3, -34 * 3).
 * Streets follow organic European Catmull-Rom splines matching mander_city.jpg,
 * and residential houses align naturally along the curve of the nearest street.
 */
const CX = 78 * WORLD_SCALE;
const CZ = -34 * WORLD_SCALE;

/** Convert original map-local (lx, lz) into 3x-stretched world coordinates */
const cityPos = (lx: number, lz: number): [number, number, number] => [
  CX + lx * WORLD_SCALE,
  0,
  CZ + lz * WORLD_SCALE,
];

const toWorldPts = (pts: readonly Point2D[]): Point2D[] =>
  pts.map(([lx, lz]) => [CX + lx * WORLD_SCALE, CZ + lz * WORLD_SCALE] as const);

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

  const curbMat = createMatteMaterial(MAP_PALETTE.roadCurb, { roughness: 0.95 });
  const roadMat = createMatteMaterial(MAP_PALETTE.road, { roughness: 0.9, metalness: 0.02 });
  const roadSegments: RoadSegment[] = [];
  let streetOrder = 0;

  const addCurvedStreet = (
    localPts: readonly Point2D[],
    width: number,
    closed = false,
    samplesPerSegment = 9
  ) => {
    // Tiny per-street vertical stagger prevents Z-fighting at curved street intersections
    const stagger = (streetOrder++ % 24) * 0.0025;
    const segs = addSplineRoad(cityGroup, {
      points: toWorldPts(localPts),
      width,
      closed,
      samplesPerSegment,
      surfaceMat: roadMat,
      curbMat,
      curbY: 0.175 + stagger * 0.5,
      surfaceY: 0.22 + stagger,
    });
    roadSegments.push(...segs);
  };

  // 1. Warm parchment city ground pad (cleanly separated from terrain at y=0 and parks at y=0.12)
  const cityPad = new THREE.Mesh(
    new THREE.CircleGeometry(36 * WORLD_SCALE, 36),
    createMatteMaterial(0xede0c4, { roughness: 0.95 })
  );
  cityPad.rotation.x = -Math.PI / 2;
  cityPad.position.set(CX, 0.07, CZ);
  cityPad.scale.set(1.14, 0.94, 1);
  cityPad.receiveShadow = true;
  cityGroup.add(cityPad);

  // 2. Sweeping Organic Ring Road (closed European loop wrapping the old town!)
  addCurvedStreet(
    [
      [-28, -23], // NW below Institute for Science & Tech
      [-15, -25.5], // North past Colebrooke Clinic
      [2, -26.2], // Port of Mander waterfront
      [20, -24.5], // Herford Station & Marina Bay
      [31, -15], // NE curve east of Police Station
      [33.5, -2], // East flank past Shelter of Opportunity
      [32, 12], // East flank past Bergmeister & Lencombe
      [24, 24], // SE sweeping around Greenfields
      [8, 29.5], // South loop east of Correctional Facility
      [-10, 29], // South loop west of Correctional Facility
      [-24, 22], // SW curve past Mecklern Lane & Hospital
      [-31, 9], // West curve past University of Liberal Arts
      [-32, -6], // West curve around Wandern Fields & Albertine
    ],
    4.6,
    true,
    8
  );

  // 3. Curvy Named Avenues (matching the gentle bends of mander_city.jpg)
  // Sastrow Street (curves along northern quarter past Tobacco Shop, Magdalen Church, City Centre, Herford)
  addCurvedStreet(
    [
      [-28, -22],
      [-19, -24.2],
      [-10, -23.5],
      [-1, -24.6],
      [10, -23.8],
      [21, -23.6],
    ],
    4.4
  );

  // Merchant Lane & Central Avenue (gently winds west-to-east through City Centre & Rostock)
  addCurvedStreet(
    [
      [-31, -11.5],
      [-20, -9.8],
      [-10, -10.8],
      [0, -9.6],
      [11, -10.5],
      [22, -9.8],
      [33, -11.2],
    ],
    4.4
  );

  // Walbrook Street (arches softly from The Albertine past Hagenbach, Hansa Tower & Hansa Museum)
  addCurvedStreet(
    [
      [-31, 3.2],
      [-19, 4.8],
      [-9, 3.6],
      [1, 4.6],
      [12, 3.5],
      [23, 4.4],
      [32.5, 2.8],
    ],
    4.4
  );

  // Reiner Street (curves below Mander City General, Brewer District & Rehmer Park into Greenfields)
  addCurvedStreet(
    [
      [-25, 19.5],
      [-15, 17.6],
      [-5, 18.8],
      [6, 17.8],
      [17, 18.6],
      [28, 17.2],
    ],
    4.3
  );

  // Badger Street (meanders north-south through the west-central old town)
  addCurvedStreet(
    [
      [-13.5, -25.2],
      [-11.8, -15.5],
      [-13.0, -5.5],
      [-11.4, 5.2],
      [-12.8, 14.5],
      [-11.5, 28.5],
    ],
    4.2
  );

  // Rostock Street / Steelyard Road (historic spine winding from Port of Mander past Hansa Tower to South Ring)
  addCurvedStreet(
    [
      [3.5, -26.2],
      [4.8, -16.5],
      [3.2, -6.5],
      [4.6, 4.8],
      [5.4, 14.2],
      [4.2, 23.0],
      [5.5, 29.2],
    ],
    4.5
  );

  // East Avenue (winds from Herford Station past Hansa Museum & Bergmeister into Greenfields)
  addCurvedStreet(
    [
      [19.5, -24.4],
      [20.8, -15.0],
      [19.2, -4.5],
      [20.6, 6.2],
      [19.4, 15.8],
      [21.5, 24.5],
    ],
    4.2
  );

  // 4. Unnamed Curvy Old-Town Lanes & Alleys (organic medieval character!)
  // NW curving lane between Sastrow & Wandern Fields
  addCurvedStreet(
    [
      [-28, -16.2],
      [-21, -17.8],
      [-13, -16.2],
      [-5, -17.6],
      [4.8, -16.5],
    ],
    3.2
  );

  // NE curving lane past Mander Tribune & Police Station
  addCurvedStreet(
    [
      [4.8, -16.5],
      [12.5, -18.0],
      [20.5, -16.2],
      [29.5, -16.8],
    ],
    3.2
  );

  // Mid-town winding backstreet (between Merchant Lane & Walbrook)
  addCurvedStreet(
    [
      [-29.5, -3.5],
      [-19.5, -2.2],
      [-12.5, -4.0],
      [-3.5, -2.0],
      [3.6, -3.8],
      [12.0, -2.0],
      [19.6, -3.4],
      [31.5, -2.4],
    ],
    3.2
  );

  // West neighborhood meandering street (connecting NW through Albertine to Hospital)
  addCurvedStreet(
    [
      [-20.5, -24.4],
      [-18.6, -15.0],
      [-20.2, -4.8],
      [-18.2, 5.4],
      [-20.0, 14.5],
      [-19.0, 21.5],
    ],
    3.2
  );

  // Central-west old alley north of Rehmer Park
  addCurvedStreet(
    [
      [-4.2, -24.2],
      [-5.6, -15.0],
      [-3.6, -4.2],
      [-4.8, 4.0],
    ],
    3.1
  );

  // Central-east winding lane through Rostock, Hansa Museum & Garment Quarters
  addCurvedStreet(
    [
      [12.2, -23.8],
      [10.8, -14.5],
      [12.6, -3.8],
      [11.4, 5.5],
      [13.2, 13.5],
      [11.6, 23.0],
      [10.5, 29.0],
    ],
    3.2
  );

  // Outer east curving lane
  addCurvedStreet(
    [
      [26.5, -20.0],
      [27.8, -9.8],
      [25.8, 1.0],
      [27.4, 11.2],
      [25.2, 20.5],
    ],
    3.1
  );

  // Southwest curved lane between University of Liberal Arts & Brewer District
  addCurvedStreet(
    [
      [-30.5, 11.2],
      [-22.0, 9.8],
      [-12.2, 11.6],
      [-6.5, 10.6],
    ],
    3.2
  );

  // Garment Quarters & Greenfields meandering lanes
  addCurvedStreet(
    [
      [5.4, 11.8],
      [13.5, 10.2],
      [21.5, 11.8],
      [31.5, 10.8],
    ],
    3.2
  );
  addCurvedStreet(
    [
      [8.5, 23.2],
      [15.5, 24.6],
      [21.5, 22.0],
      [27.0, 21.5],
    ],
    3.1
  );

  // 5. Port of Mander piers & Marina Bay angled dock
  const pierMat = createMatteMaterial(MAP_PALETTE.trunk, { roughness: 0.85 });
  for (const px of [-3, 6]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.4, 14), pierMat);
    pier.position.set(CX + px * WORLD_SCALE, 0.0, CZ - 34 * WORLD_SCALE);
    pier.castShadow = true;
    pier.receiveShadow = true;
    cityGroup.add(pier);
  }

  const marinaDock = new THREE.Group();
  const mainSpine = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.32, 22), pierMat);
  marinaDock.add(mainSpine);
  for (const sz of [-7.5, -2.5, 2.5, 7.5]) {
    const slip = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 1.1), pierMat);
    slip.position.set(-4.0, 0, sz);
    marinaDock.add(slip);
  }
  marinaDock.position.set(CX + 21 * WORLD_SCALE, 0.0, CZ - 34 * WORLD_SCALE);
  marinaDock.rotation.y = 0.55;
  cityGroup.add(marinaDock);

  // 6. Named Landmarks (same relative map coordinates, gently aligned to curving streets)
  const definitions: LandmarkDefinition[] = [
    // --- Central Core, Hansa Tower & Rehmer Park ---
    {
      id: 'hansa-tower',
      name: 'Hansa Tower',
      district: 'Walbrook Street',
      position: cityPos(-1, 7.8),
      footprint: [4.2, 4.2],
      modelUrl: '/models/mandervia/hansa-tower.glb',
      modelScale: 0.85,
      modelOffsetY: 0.05,
      fallback: createHansaTowerFallback,
    },
    {
      id: 'rehmer-park',
      name: 'Rehmer Park',
      district: 'Rehmer Park',
      position: cityPos(-1, 13.0),
      collidable: false,
      fallback: () => {
        const park = new THREE.Group();
        const pw = 24;
        const pd = 18;
        const lawn = new THREE.Mesh(
          new THREE.PlaneGeometry(pw, pd),
          createMatteMaterial(MAP_PALETTE.forestFloor)
        );
        lawn.rotation.x = -Math.PI / 2;
        lawn.position.y = 0.12;
        lawn.receiveShadow = true;
        park.add(lawn);

        const pathMat = createMatteMaterial(MAP_PALETTE.road);
        const pathEW = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.6, 1.6), pathMat);
        pathEW.rotation.x = -Math.PI / 2;
        pathEW.position.y = 0.15;
        const pathNS = new THREE.Mesh(new THREE.PlaneGeometry(1.6, pd - 0.6), pathMat);
        pathNS.rotation.x = -Math.PI / 2;
        pathNS.position.y = 0.155;
        park.add(pathEW, pathNS);

        const pond = new THREE.Mesh(
          new THREE.CircleGeometry(3.6, 22),
          createMatteMaterial(MAP_PALETTE.sea, { roughness: 0.25, metalness: 0.1 })
        );
        pond.rotation.x = -Math.PI / 2;
        pond.position.set(5.5, 0.17, 3.4);
        park.add(pond);

        [
          [-9.5, -6.2], [-6.8, -5.8], [-9.2, 5.4], [-4.5, 6.2],
          [-2.0, -6.0], [3.5, -6.2], [8.8, -5.5], [9.6, 0.8],
          [8.6, 6.2], [1.8, 6.6], [-7.6, -1.8], [4.0, -2.5],
        ].forEach(([tx, tz], i) => {
          const t = createTree(0.95 + (i % 3) * 0.2, i);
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
      position: cityPos(-1.2, -13.5),
      collidable: false,
      fallback: () => {
        const plaza = new THREE.Group();
        const stone = new THREE.Mesh(
          new THREE.PlaneGeometry(16, 14),
          createMatteMaterial(MAP_PALETTE.plaza)
        );
        stone.rotation.x = -Math.PI / 2;
        stone.position.y = 0.12;
        stone.receiveShadow = true;
        plaza.add(stone);

        const basin = new THREE.Mesh(
          new THREE.CylinderGeometry(2.1, 2.4, 0.5, 18),
          createMatteMaterial(MAP_PALETTE.stoneMid)
        );
        basin.position.set(0, 0.3, 1.5);
        basin.castShadow = true;
        plaza.add(basin);

        const water = new THREE.Mesh(
          new THREE.CylinderGeometry(1.85, 1.85, 0.1, 18),
          createMatteMaterial(MAP_PALETTE.seaShallow, { roughness: 0.2 })
        );
        water.position.set(0, 0.54, 1.5);
        plaza.add(water);

        const spire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.42, 1.4, 10),
          createMatteMaterial(MAP_PALETTE.stoneLight)
        );
        spire.position.set(0, 1.0, 1.5);
        plaza.add(spire);

        for (const [tx, tz] of [
          [-6.2, -5.2], [6.2, -5.2], [-6.2, 5.2], [6.2, 5.2],
        ]) {
          const t = createTree(0.75, 1);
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
      position: cityPos(-8.0, -20.5),
      rotationY: 0.08,
      footprint: [7.4, 4.4],
      fallback: () => {
        const c = createMagdalenChurch();
        c.scale.setScalar(1.18);
        return c;
      },
    },
    {
      id: 'shipping-quarters',
      name: 'The Shipping Quarters',
      district: 'Port of Mander',
      position: cityPos(-1, -28.6),
      footprint: [15.0, 5.2],
      fallback: () => {
        const g = new THREE.Group();
        const row = createTownhouseRow(6, 'ew', 1);
        row.scale.setScalar(1.1);
        g.add(row);
        return g;
      },
    },
    {
      id: 'hansa-museum',
      name: 'Hansa Museum',
      district: 'Steelyard Road',
      position: cityPos(15.5, -6.4),
      rotationY: -0.06,
      footprint: [7.6, 5.6],
      fallback: () => createClassicalTemple(6.6, 3.0, 4.4, MAP_PALETTE.creamWall),
    },
    {
      id: 'bertalan-cafe',
      name: 'Bertalan Café',
      district: 'Rostock Street',
      position: cityPos(7.8, -6.4),
      rotationY: 0.08,
      footprint: [4.8, 4.2],
      fallback: createBertalanCafe,
    },
    {
      id: 'mander-tribune',
      name: 'Mander Tribune',
      district: 'Port of Mander',
      position: cityPos(8.2, -20.8),
      footprint: [9.0, 4.2],
      fallback: () => {
        const g = new THREE.Group();
        const press = createGabledBuilding(4.8, 3.2, 3.4, MAP_PALETTE.tanWall, MAP_PALETTE.roofSlate, 3);
        press.position.x = -2.0;
        g.add(press);
        const annex = createGabledBuilding(3.8, 2.5, 3.2, MAP_PALETTE.creamWall, MAP_PALETTE.roofRust, 2);
        annex.position.x = 2.4;
        g.add(annex);
        return g;
      },
    },
    {
      id: 'herford-station',
      name: 'Herford Station',
      district: 'North Quarter',
      position: cityPos(23.0, -20.8),
      footprint: [8.0, 4.2],
      fallback: createHerfordStation,
    },
    {
      id: 'police-station',
      name: 'Mander City Police Station',
      district: 'Merchant Lane',
      position: cityPos(23.6, -13.5),
      rotationY: -0.08,
      footprint: [7.0, 4.4],
      fallback: () => createGabledBuilding(6.4, 3.0, 3.8, MAP_PALETTE.stoneLight, MAP_PALETTE.roofSlate, 3),
    },
    {
      id: 'shelter-of-opportunity',
      name: 'The Shelter of Opportunity',
      district: 'East Quarter',
      position: cityPos(23.4, -6.2),
      footprint: [7.2, 4.8],
      fallback: () => createClassicalTemple(6.4, 2.7, 3.8, MAP_PALETTE.creamWall),
    },
    {
      id: 'bergmeister-school',
      name: 'Bergmeister School of Art and Drama',
      district: 'East Quarter',
      position: cityPos(23.4, 7.6),
      rotationY: 0.06,
      footprint: [7.2, 5.0],
      fallback: () => createGabledBuilding(6.6, 3.1, 4.4, MAP_PALETTE.tanWall, MAP_PALETTE.roofRust, 3),
    },

    // --- Western Academic, Civic & Medical Landmarks ---
    {
      id: 'institute-science-tech',
      name: 'Institute for Science and Technology',
      district: 'Northwest Coast',
      position: cityPos(-24.5, -28.5),
      rotationY: 0.14,
      footprint: [8.0, 5.2],
      fallback: () => {
        const d = createDomedInstitute();
        d.scale.setScalar(1.15);
        return d;
      },
    },
    {
      id: 'colebrooke-clinic',
      name: 'Colebrooke Clinic',
      district: 'Sastrow Street',
      position: cityPos(-15.5, -28.8),
      footprint: [6.8, 4.4],
      fallback: () => createMedicalBuilding(6.2, 2.7, 3.8),
    },
    {
      id: 'tobacco-sweets',
      name: 'The Tobacco & Sweets Shop',
      district: 'Sastrow Street',
      position: cityPos(-15.6, -20.6),
      footprint: [5.0, 4.0],
      fallback: () => createCornerShop(0),
    },
    {
      id: 'bernehof-inn',
      name: 'Bernehof Inn & Meyer High School',
      district: 'Badger Street',
      position: cityPos(-23.2, -13.8),
      rotationY: 0.1,
      footprint: [9.4, 4.4],
      fallback: () => {
        const g = new THREE.Group();
        const inn = createGabledBuilding(4.4, 2.6, 3.4, MAP_PALETTE.creamWall, MAP_PALETTE.roofBrown, 2);
        inn.position.x = -2.3;
        const school = createGabledBuilding(4.2, 2.8, 3.6, MAP_PALETTE.brick, MAP_PALETTE.roofSlate, 3);
        school.position.x = 2.3;
        g.add(inn, school);
        return g;
      },
    },
    {
      id: 'wandern-fields',
      name: 'Wandern Fields',
      district: 'West Quarter',
      position: cityPos(-25.5, -6.5),
      collidable: false,
      fallback: () => {
        const g = new THREE.Group();
        const field = new THREE.Mesh(
          new THREE.CircleGeometry(10.5, 22),
          createMatteMaterial(MAP_PALETTE.meadow)
        );
        field.rotation.x = -Math.PI / 2;
        field.position.y = 0.12;
        field.receiveShadow = true;
        g.add(field);
        for (const [tx, tz, i] of [
          [-4.8, -3.8, 0], [3.6, -4.4, 1], [-3.5, 4.2, 2], [4.5, 3.2, 0], [0.5, -1.0, 1],
        ]) {
          const t = createTree(0.95, i);
          t.position.set(tx, 0.12, tz);
          g.add(t);
        }
        return g;
      },
    },
    {
      id: 'serber-bank',
      name: 'Serber Bank & Affordable Housing',
      district: 'Badger Street',
      position: cityPos(-15.8, -6.5),
      footprint: [9.0, 4.8],
      fallback: () => {
        const g = new THREE.Group();
        const bank = createClassicalTemple(4.4, 2.7, 3.6, MAP_PALETTE.stoneLight);
        bank.position.x = 2.2;
        const housing = createGabledBuilding(4.2, 2.9, 3.8, MAP_PALETTE.tanWall, MAP_PALETTE.roofRust, 3);
        housing.position.x = -2.3;
        g.add(bank, housing);
        return g;
      },
    },
    {
      id: 'bernemunde-gymnasium',
      name: 'Bernemunde Gymnasium & Wanderberg School',
      district: 'Badger Street',
      position: cityPos(-8.2, -6.5),
      footprint: [10.6, 5.4],
      fallback: () => {
        const g = new THREE.Group();
        const gym = createGabledBuilding(5.0, 2.8, 3.8, MAP_PALETTE.brick, MAP_PALETTE.roofSlate, 3);
        gym.position.set(-2.6, 0, -0.4);
        const biz = createGabledBuilding(4.8, 2.7, 3.6, MAP_PALETTE.creamWall, MAP_PALETTE.roofBrown, 3);
        biz.position.set(2.6, 0, 0.4);
        g.add(gym, biz);
        return g;
      },
    },
    {
      id: 'hagenbach-courthouse',
      name: 'Hagenbach Court House',
      district: 'Walbrook Street',
      position: cityPos(-8.0, 7.5),
      footprint: [6.8, 4.6],
      fallback: () => createClassicalTemple(6.0, 3.0, 3.8, MAP_PALETTE.creamWall),
    },
    {
      id: 'the-albertine',
      name: 'The Albertine & Kantzow Library',
      district: 'Wandern Fields',
      position: cityPos(-23.2, 0.6),
      rotationY: 0.12,
      footprint: [7.6, 4.8],
      fallback: createTheAlbertine,
    },
    {
      id: 'university-liberal-arts',
      name: 'University of Liberal Arts',
      district: 'Mecklern Lane',
      position: cityPos(-23.4, 14.5),
      rotationY: -0.22,
      footprint: [7.4, 6.8],
      fallback: createLiberalArtsCampus,
    },
    {
      id: 'mander-city-general',
      name: 'Mander City General Hospital',
      district: 'Reiner Street',
      position: cityPos(-15.8, 22.8),
      footprint: [7.8, 4.8],
      fallback: () => createMedicalBuilding(7.2, 3.0, 4.0),
    },
    {
      id: 'brewer-district',
      name: 'Brewer District',
      district: 'Brewer District',
      position: cityPos(-8.5, 14.5),
      footprint: [6.0, 4.8],
      fallback: createBrewerDistrict,
    },
    {
      id: 'garment-quarters',
      name: 'Garment Quarters',
      district: 'Garment Quarters',
      position: cityPos(8.6, 14.8),
      rotationY: -0.06,
      footprint: [9.4, 6.6],
      fallback: () => {
        const g = new THREE.Group();
        const r1 = createTownhouseRow(4, 'ew', 6);
        r1.position.z = -1.7;
        const r2 = createTownhouseRow(4, 'ew', 9);
        r2.position.z = 1.7;
        g.add(r1, r2);
        return g;
      },
    },
    {
      id: 'lencombe-school',
      name: 'Lencombe Primary & Secondary School',
      district: 'Greenfields',
      position: cityPos(23.5, 14.8),
      rotationY: -0.1,
      footprint: [7.0, 4.6],
      fallback: createLencombeSchool,
    },
    {
      id: 'greenfields',
      name: 'Greenfields',
      district: 'Greenfields',
      position: cityPos(19.5, 20.5),
      collidable: false,
      fallback: () => {
        const g = new THREE.Group();
        const lawn = new THREE.Mesh(
          new THREE.CircleGeometry(18.5, 24),
          createMatteMaterial(MAP_PALETTE.meadow)
        );
        lawn.rotation.x = -Math.PI / 2;
        lawn.scale.set(1.25, 0.85, 1);
        lawn.position.y = 0.12;
        lawn.receiveShadow = true;
        g.add(lawn);
        return g;
      },
    },
    {
      id: 'correctional-facility',
      name: 'Mandervia Correctional Facility',
      district: 'South Ring Road',
      position: cityPos(-1.5, 23.8),
      rotationY: 0.08,
      footprint: [9.6, 7.2],
      fallback: () => {
        const f = createCorrectionalFacility();
        f.scale.setScalar(1.1);
        return f;
      },
    },
  ];

  const landmarks: PlacedLandmark[] = [];
  const colliders: BoxCollider2D[] = [];
  const labels: MapLabel[] = [];
  const keepOutBoxes: BoxCollider2D[] = [];

  const labeledIds = new Map<string, [string, number]>([
    ['magdalen-church', ['Magdalen Church', 12.8]],
    ['hansa-tower', ['Hansa Tower', 11.2]],
    ['rehmer-park', ['Rehmer Park', 5.0]],
    ['city-centre', ['City Centre', 5.6]],
    ['hansa-museum', ['Hansa Museum', 6.8]],
    ['bertalan-cafe', ['Bertalan Café', 5.4]],
    ['the-albertine', ['The Albertine', 7.2]],
    ['institute-science-tech', ['Institute of Science & Tech', 8.2]],
    ['colebrooke-clinic', ['Colebrooke Clinic', 6.6]],
    ['university-liberal-arts', ['University of Liberal Arts', 6.6]],
    ['mander-city-general', ['Mander City General', 7.0]],
    ['correctional-facility', ['Correctional Facility', 7.4]],
    ['greenfields', ['Greenfields', 5.0]],
    ['lencombe-school', ['Lencombe School', 7.8]],
    ['shelter-of-opportunity', ['Shelter of Opportunity', 6.6]],
    ['herford-station', ['Herford Station', 5.8]],
    ['brewer-district', ['Brewer District', 5.8]],
    ['garment-quarters', ['Garment Quarters', 5.8]],
  ]);

  for (const def of definitions) {
    const placed = placeLandmark(cityGroup, def);
    landmarks.push(placed);
    if (placed.collider) {
      colliders.push(placed.collider);
    }

    const padX =
      def.id === 'rehmer-park'
        ? 15
        : def.id === 'city-centre'
          ? 11
          : def.id === 'wandern-fields'
            ? 14
            : def.id === 'greenfields'
              ? 0
              : (def.footprint?.[0] ?? 8) / 2 + 4.2;
    const padZ =
      def.id === 'rehmer-park'
        ? 12
        : def.id === 'city-centre'
          ? 10
          : def.id === 'wandern-fields'
            ? 14
            : def.id === 'greenfields'
              ? 0
              : (def.footprint?.[1] ?? 8) / 2 + 4.2;

    if (padX > 0 && padZ > 0) {
      keepOutBoxes.push({
        id: def.id,
        minX: def.position[0] - padX,
        maxX: def.position[0] + padX,
        minZ: def.position[2] - padZ,
        maxZ: def.position[2] + padZ,
      });
    }

    const labelMeta = labeledIds.get(def.id);
    if (labelMeta) {
      const footprintRadius = def.footprint
        ? Math.max(def.footprint[0], def.footprint[1]) * 0.5 + 1.1
        : 2.0;
      labels.push(
        createMapLabel(cityGroup, {
          text: labelMeta[0],
          position: [def.position[0], labelMeta[1], def.position[2]],
          variant: 'landmark',
          groundY: 2.35,
          groundOffset: footprintRadius,
        })
      );
    }
  }

  // 7. Organic European Neighborhood Infill (staggered lattice + aligned to nearest curved street!)
  const walls = [
    MAP_PALETTE.creamWall,
    MAP_PALETTE.tanWall,
    MAP_PALETTE.stoneLight,
    MAP_PALETTE.brick,
  ];
  const roofs = [
    MAP_PALETTE.roofRust,
    MAP_PALETTE.roofBrown,
    MAP_PALETTE.roofSlate,
    MAP_PALETTE.brickDeep,
  ];

  const isClearLandAndLandmarks = (
    wx: number,
    wz: number,
    halfW: number,
    halfD: number
  ): boolean => {
    if (
      !isOnLand(wx - halfW - 1.2, wz - halfD - 1.2) ||
      !isOnLand(wx + halfW + 1.2, wz - halfD - 1.2) ||
      !isOnLand(wx - halfW - 1.2, wz + halfD + 1.2) ||
      !isOnLand(wx + halfW + 1.2, wz + halfD + 1.2)
    ) {
      return false;
    }

    for (const box of keepOutBoxes) {
      if (
        wx + halfW > box.minX &&
        wx - halfW < box.maxX &&
        wz + halfD > box.minZ &&
        wz - halfD < box.maxZ
      ) {
        return false;
      }
    }

    return true;
  };

  let lotIndex = 0;
  let rowIdx = 0;
  const stepX = 6.2;
  const stepZ = 5.4;

  for (let gz = CZ - 84; gz <= CZ + 84; gz += stepZ) {
    rowIdx++;
    // Stagger odd rows like a hexagonal lattice to break up any rectangular grid feel
    const rowShift = (rowIdx % 2) * (stepX * 0.5);

    for (let gx = CX - 92 + rowShift; gx <= CX + 96; gx += stepX) {
      lotIndex++;
      const hash = (lotIndex * 73 + Math.round(gx) * 19 + Math.round(gz) * 37) & 255;
      const ox = ((hash % 9) - 4) * 0.34;
      const oz = (((hash >> 3) % 9) - 4) * 0.34;
      const wx = gx + ox;
      const wz = gz + oz;

      const normDist = Math.hypot((wx - CX) / 108, (wz - CZ) / 92);
      if (normDist > 0.96) continue;

      const nearest = queryNearestRoad(wx, wz, roadSegments);
      const inGreenfields = wx > CX + 30 && wz > CZ + 40;
      const nearStreet = nearest.clearanceDist < 6.0;

      // Occasional courtyard tree pocket
      if (hash % 10 === 0) {
        if (nearest.clearanceDist > 2.0 && isClearLandAndLandmarks(wx, wz, 1.3, 1.3)) {
          const tree = createTree(0.9 + (hash % 3) * 0.18, hash);
          tree.position.set(wx, 0.03, wz);
          cityGroup.add(tree);
        }
        continue;
      }

      // Align building organically along the tangent of the nearest curved street!
      const organicJitter = ((hash % 5) - 2) * 0.04;
      const streetRot = nearest.angle + organicJitter;

      if (inGreenfields) {
        if (nearest.clearanceDist < 2.5 || !isClearLandAndLandmarks(wx, wz, 2.0, 1.8)) continue;
        const cottage = createGabledBuilding(
          2.8 + (hash % 2) * 0.5,
          1.55 + (hash % 3) * 0.25,
          2.3,
          hash % 2 === 0 ? MAP_PALETTE.creamWall : MAP_PALETTE.tanWall,
          hash % 3 === 0 ? MAP_PALETTE.roofRust : MAP_PALETTE.roofBrown,
          1
        );
        cottage.position.set(wx, 0.02, wz);
        cottage.rotation.y = streetRot;
        cityGroup.add(cottage);
        colliders.push({
          id: `gf-house-${lotIndex}`,
          minX: wx - 1.65,
          maxX: wx + 1.65,
          minZ: wz - 1.65,
          maxZ: wz + 1.65,
        });
        if (hash % 3 === 0) {
          const tx = wx + Math.cos(streetRot) * 2.2;
          const tz = wz + Math.sin(streetRot) * 2.2;
          const tNear = queryNearestRoad(tx, tz, roadSegments);
          if (tNear.clearanceDist > 1.4 && isClearLandAndLandmarks(tx, tz, 0.9, 0.9)) {
            const gardenTree = createTree(0.75, hash);
            gardenTree.position.set(tx, 0.03, tz);
            cityGroup.add(gardenTree);
          }
        }
      } else if (nearStreet && hash % 7 === 1) {
        if (nearest.clearanceDist < 2.8 || !isClearLandAndLandmarks(wx, wz, 2.2, 2.0)) continue;
        const shop = createCornerShop(hash);
        shop.position.set(wx, 0.02, wz);
        // Orient shop awning facing toward or parallel to the street
        shop.rotation.y = streetRot + (hash % 2 === 0 ? Math.PI / 2 : -Math.PI / 2);
        cityGroup.add(shop);
        colliders.push({
          id: `shop-${lotIndex}`,
          minX: wx - 2.0,
          maxX: wx + 2.0,
          minZ: wz - 2.0,
          maxZ: wz + 2.0,
        });
      } else if (nearest.clearanceDist >= 2.55 && isClearLandAndLandmarks(wx, wz, 2.0, 1.8)) {
        const bw = 3.2 + (hash % 3) * 0.4;
        const bh = 2.0 + ((hash >> 2) % 3) * 0.5;
        const bd = 2.6 + ((hash >> 4) % 2) * 0.45;
        const house = createGabledBuilding(
          bw,
          bh,
          bd,
          walls[hash % walls.length],
          roofs[(hash + 1) % roofs.length],
          bh > 2.4 ? 3 : 2
        );
        house.position.set(wx, 0.02, wz);
        house.rotation.y = streetRot + (hash % 2 === 0 ? 0 : Math.PI / 2);
        cityGroup.add(house);
        const rad = Math.max(bw, bd) * 0.46;
        colliders.push({
          id: `house-${lotIndex}`,
          minX: wx - rad,
          maxX: wx + rad,
          minZ: wz - rad,
          maxZ: wz + rad,
        });
      }
    }
  }

  // Waterfront labels
  labels.push(
    createMapLabel(cityGroup, {
      text: 'Port of Mander',
      position: [CX + 2 * WORLD_SCALE, 5.8, CZ - 34 * WORLD_SCALE],
      variant: 'landmark',
    }),
    createMapLabel(cityGroup, {
      text: 'Marina Bay',
      position: [CX + 21 * WORLD_SCALE, 5.6, CZ - 35 * WORLD_SCALE],
      variant: 'landmark',
    })
  );

  return {
    landmarks,
    colliders,
    labels,
    findNearestLandmark(x: number, z: number, maxDist = 28) {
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

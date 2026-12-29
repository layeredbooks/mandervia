import { THREE, createMatteMaterial } from '@mandervia/engine';

/**
 * Shared cartographic palette sampled from Mandervia.jpg and mander_city.jpg
 */
export const MAP_PALETTE = {
  sea: 0x99bbc4,
  seaShallow: 0xb7d1d6,
  parchment: 0xe7d8b9,
  meadow: 0xc2ce97,
  forestFloor: 0x9eb474,
  treeDark: 0x5c7f47,
  treeMid: 0x739856,
  treeLight: 0x8bab68,
  trunk: 0x6b4c35,
  road: 0xf1e7d1,
  roadCurb: 0x786855,
  highway: 0xe6ca78,
  plaza: 0xd9cdb5,
  stoneLight: 0xded2ba,
  stoneMid: 0xbcae95,
  stoneDark: 0x8e8270,
  brick: 0xa8553e,
  brickDeep: 0x8d4332,
  creamWall: 0xe9ddc4,
  tanWall: 0xd9c6a5,
  roofRust: 0x964c38,
  roofBrown: 0x6e4e3c,
  roofSlate: 0x576168,
  roofCopper: 0x567f78,
  ink: 0x3f3329,
  windowDark: 0x3b332c,
  redCross: 0xc93b33,
} as const;

const mat = (color: number, roughness = 0.88, metalness = 0.04) =>
  createMatteMaterial(color, { roughness, metalness });

// Shared reusable materials for high-density city infill
const windowMat = mat(MAP_PALETTE.windowDark, 0.5, 0.1);
const trimMat = mat(MAP_PALETTE.ink, 0.9);
const stoneTrimMat = mat(MAP_PALETTE.stoneLight, 0.85);

/** Add simple dark window bands so buildings read clearly from above & street level */
function addWindowBands(
  group: THREE.Group,
  width: number,
  height: number,
  depth: number,
  floors: number
): void {
  const bandW = width * 0.76;
  const bandD = depth * 0.76;
  const bandH = Math.min(0.28, (height / (floors + 1)) * 0.45);
  for (let f = 1; f <= floors; f++) {
    const y = (height * f) / (floors + 1);
    const fb = new THREE.Mesh(
      new THREE.BoxGeometry(bandW, bandH, depth + 0.12),
      windowMat
    );
    fb.position.y = y;
    group.add(fb);

    const lr = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.12, bandH, bandD),
      windowMat
    );
    lr.position.y = y;
    group.add(lr);
  }
}

export function createTree(scale = 1, variant = 0): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.18, 0.85, 6),
    mat(MAP_PALETTE.trunk)
  );
  trunk.position.y = 0.42;
  trunk.castShadow = true;
  tree.add(trunk);

  const colors = [MAP_PALETTE.treeMid, MAP_PALETTE.treeDark, MAP_PALETTE.treeLight];
  const crown1 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.72, 0),
    mat(colors[variant % 3])
  );
  crown1.position.y = 1.25;
  crown1.castShadow = true;
  tree.add(crown1);

  const crown2 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.48, 0),
    mat(colors[(variant + 2) % 3])
  );
  crown2.position.set(0.24, 1.65, 0.16);
  crown2.castShadow = true;
  tree.add(crown2);

  tree.scale.setScalar(scale);
  return tree;
}

/**
 * Stylized Hanseatic gabled townhouse matching the warm hand-drawn look of both maps.
 */
export function createGabledBuilding(
  width: number,
  height: number,
  depth: number,
  wallColor: number,
  roofColor: number,
  floors = 2
): THREE.Group {
  const group = new THREE.Group();

  // Dark ink-toned plinth for crisp cartographic footing
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.14, 0.18, depth + 0.14),
    trimMat
  );
  plinth.position.y = 0.09;
  group.add(plinth);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    mat(wallColor)
  );
  body.position.y = height / 2 + 0.12;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  if (floors > 0 && height >= 1.3) {
    addWindowBands(group, width, height, depth, floors);
  }

  // True triangular prism pitched roof along the longer horizontal axis
  const roofH = Math.min(width, depth) * 0.44 + 0.42;
  const alongX = width >= depth;
  const span = alongX ? depth : width;
  const length = alongX ? width : depth;

  const roofShape = new THREE.Shape();
  roofShape.moveTo(-span / 2 - 0.12, 0);
  roofShape.lineTo(span / 2 + 0.12, 0);
  roofShape.lineTo(0, roofH);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: length + 0.16,
    bevelEnabled: false,
  });
  roofGeo.translate(0, 0, -(length + 0.16) / 2);
  if (alongX) {
    roofGeo.rotateY(Math.PI / 2);
  }

  const roof = new THREE.Mesh(roofGeo, mat(roofColor, 0.78));
  roof.position.y = height + 0.1;
  roof.castShadow = true;
  group.add(roof);

  // Small brick chimney
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, roofH * 0.7 + 0.3, 0.28),
    mat(MAP_PALETTE.brickDeep)
  );
  chimney.position.set(width * 0.22, height + roofH * 0.55, depth * 0.12);
  group.add(chimney);

  return group;
}

/**
 * Dense row of 3–4 attached Hanseatic townhouses for filling Mander City street blocks.
 */
export function createTownhouseRow(
  count: number,
  orientation: 'ew' | 'ns' = 'ew',
  seed = 0
): THREE.Group {
  const row = new THREE.Group();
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

  const unitW = 2.05;
  const totalLen = count * unitW;
  for (let i = 0; i < count; i++) {
    const idx = i + seed;
    const h = 1.65 + ((idx * 3) % 4) * 0.32;
    const d = 2.4 + (idx % 2) * 0.35;
    const house = createGabledBuilding(
      unitW - 0.08,
      h,
      d,
      walls[idx % walls.length],
      roofs[(idx + 1) % roofs.length],
      h > 2.2 ? 3 : 2
    );
    house.position.x = -totalLen / 2 + unitW * (i + 0.5);
    row.add(house);
  }

  if (orientation === 'ns') {
    row.rotation.y = Math.PI / 2;
  }
  return row;
}

/** Magdalen Church: stone Gothic church with tall slender spire (matching mander_city.jpg) */
export function createMagdalenChurch(): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = mat(MAP_PALETTE.stoneMid);
  const roofMat = mat(MAP_PALETTE.roofSlate, 0.72);

  // Nave
  const nave = createGabledBuilding(4.8, 3.1, 2.7, MAP_PALETTE.stoneMid, MAP_PALETTE.roofSlate, 1);
  nave.position.x = 1.0;
  group.add(nave);

  // West bell tower
  const tower = new THREE.Mesh(new THREE.BoxGeometry(2.1, 5.6, 2.1), stoneMat);
  tower.position.set(-1.7, 2.8, 0);
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  // Slender octagonal spire
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.15, 4.8, 8), roofMat);
  spire.position.set(-1.7, 5.6 + 2.4, 0);
  spire.castShadow = true;
  group.add(spire);

  return group;
}

/** Stralsund iconic twin-towered red-brick Gothic cathedral (matching mandervia-map.jpg) */
export function createStralsundCathedral(): THREE.Group {
  const group = new THREE.Group();
  const brick = mat(MAP_PALETTE.brickDeep);
  const roof = mat(MAP_PALETTE.roofSlate, 0.7);

  const nave = createGabledBuilding(7.5, 4.4, 3.8, MAP_PALETTE.brickDeep, MAP_PALETTE.roofBrown, 2);
  nave.position.x = 1.4;
  group.add(nave);

  // Twin tall Gothic west towers
  for (const tz of [-1.45, 1.45]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.6, 2.2), brick);
    tower.position.set(-2.6, 3.8, tz);
    tower.castShadow = true;
    group.add(tower);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.25, 4.4, 4), roof);
    spire.position.set(-2.6, 7.6 + 2.2, tz);
    spire.rotation.y = Math.PI / 4;
    spire.castShadow = true;
    group.add(spire);
  }

  return group;
}

export function createHansaTowerFallback(): THREE.Group {
  const tower = new THREE.Group();
  const brickMat = mat(MAP_PALETTE.brick, 0.84);
  const roofMat = mat(MAP_PALETTE.roofCopper, 0.68);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 2.4), stoneTrimMat);
  plinth.position.y = 0.45;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  tower.add(plinth);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.9, 4.2, 1.9), brickMat);
  shaft.position.y = 3.0;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  tower.add(shaft);

  // Glowing warm clock discs on 4 faces
  const clockMat = mat(0xf6edd2, 0.5);
  const clockGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.08, 12);
  const faces: [number, number, number, number, number][] = [
    [0, 4.1, 0.98, Math.PI / 2, 0],
    [0, 4.1, -0.98, Math.PI / 2, 0],
    [0.98, 4.1, 0, 0, Math.PI / 2],
    [-0.98, 4.1, 0, 0, Math.PI / 2],
  ];
  for (const [x, y, z, rx, rz] of faces) {
    const face = new THREE.Mesh(clockGeo, clockMat);
    face.position.set(x, y, z);
    face.rotation.set(rx, 0, rz);
    tower.add(face);
  }

  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.65, 2.5, 4), roofMat);
  spire.position.y = 6.35;
  spire.rotation.y = Math.PI / 4;
  spire.castShadow = true;
  tower.add(spire);

  return tower;
}

/** Greek-temple style museum with triangular pediment & columns (Hansa Museum on map) */
export function createClassicalTemple(
  width: number,
  height: number,
  depth: number,
  color: number = MAP_PALETTE.creamWall
): THREE.Group {
  const group = new THREE.Group();

  const steps = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.7, 0.45, depth + 0.8),
    mat(MAP_PALETTE.stoneMid)
  );
  steps.position.y = 0.22;
  steps.receiveShadow = true;
  group.add(steps);

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mat(color));
  body.position.y = 0.45 + height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // 6 fluted columns along front (+Z)
  const colGeo = new THREE.CylinderGeometry(0.15, 0.17, height * 0.92, 8);
  const colMat = mat(MAP_PALETTE.road);
  for (let i = 0; i < 6; i++) {
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.set(-width * 0.42 + (i * width * 0.84) / 5, 0.45 + height * 0.46, depth / 2 + 0.28);
    col.castShadow = true;
    group.add(col);
  }

  // Triangular classical pediment roof
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-width / 2 - 0.35, 0);
  pedShape.lineTo(width / 2 + 0.35, 0);
  pedShape.lineTo(0, 1.35);
  pedShape.closePath();
  const pedGeo = new THREE.ExtrudeGeometry(pedShape, {
    depth: depth + 0.85,
    bevelEnabled: false,
  });
  pedGeo.translate(0, 0, -(depth + 0.85) / 2);
  const pediment = new THREE.Mesh(pedGeo, mat(MAP_PALETTE.stoneLight));
  pediment.position.y = 0.45 + height;
  pediment.castShadow = true;
  group.add(pediment);

  return group;
}

/** Institute for Science and Technology: tall ribbed dome + flanking wings (matching map) */
export function createDomedInstitute(): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 2.4, 3.8),
    mat(MAP_PALETTE.creamWall)
  );
  body.position.y = 1.2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  addWindowBands(group, 6.4, 2.4, 3.8, 2);

  // Drum + tall rounded dome
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(1.7, 1.8, 1.1, 16),
    mat(MAP_PALETTE.stoneLight)
  );
  drum.position.y = 2.95;
  drum.castShadow = true;
  group.add(drum);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.72, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    mat(MAP_PALETTE.stoneMid, 0.65, 0.15)
  );
  dome.position.y = 3.5;
  dome.castShadow = true;
  group.add(dome);

  const finial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.16, 0.7, 8),
    mat(MAP_PALETTE.roofSlate)
  );
  finial.position.y = 5.45;
  group.add(finial);

  return group;
}

/** Symmetrical hospital / clinic with rooftop red-cross sign (Colebrooke & General Hospital) */
export function createMedicalBuilding(
  width: number,
  height: number,
  depth: number
): THREE.Group {
  const group = createGabledBuilding(
    width,
    height,
    depth,
    MAP_PALETTE.creamWall,
    MAP_PALETTE.roofBrown,
    Math.max(2, Math.round(height))
  );

  // White parapet emblem block on roof with bold red cross
  const badge = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 1.1, 0.45),
    mat(0xf7f4ec, 0.7)
  );
  badge.position.set(0, height + 1.05, depth * 0.28);
  badge.castShadow = true;
  group.add(badge);

  const crossMat = mat(MAP_PALETTE.redCross, 0.6);
  const barH = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.5), crossMat);
  const barV = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.76, 0.5), crossMat);
  barH.position.copy(badge.position);
  barV.position.copy(badge.position);
  group.add(barH, barV);

  return group;
}

/** The Albertine: iconic half-timbered 3-story grand inn with twin gables (matching map) */
export function createTheAlbertine(): THREE.Group {
  const group = new THREE.Group();
  const main = createGabledBuilding(6.2, 3.2, 3.8, MAP_PALETTE.tanWall, MAP_PALETTE.roofBrown, 3);
  group.add(main);

  // Dark half-timber vertical beams on facade
  for (let i = -2; i <= 2; i++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, 3.92), trimMat);
    beam.position.set(i * 1.35, 1.72, 0);
    group.add(beam);
  }

  // Twin front dormers
  for (const dx of [-1.5, 1.5]) {
    const dormer = createGabledBuilding(1.6, 1.0, 1.4, MAP_PALETTE.creamWall, MAP_PALETTE.roofBrown, 1);
    dormer.position.set(dx, 2.5, 1.5);
    group.add(dormer);
  }

  return group;
}

/** University of Liberal Arts: iconic U-shaped courtyard campus (matching map) */
export function createLiberalArtsCampus(): THREE.Group {
  const group = new THREE.Group();
  const backWing = createGabledBuilding(6.2, 2.5, 1.8, MAP_PALETTE.tanWall, MAP_PALETTE.roofRust, 2);
  backWing.position.set(0, 0, -2.0);
  group.add(backWing);

  const leftWing = createGabledBuilding(1.8, 2.4, 4.6, MAP_PALETTE.tanWall, MAP_PALETTE.roofRust, 2);
  leftWing.position.set(-2.2, 0, 0.4);
  group.add(leftWing);

  const rightWing = createGabledBuilding(1.8, 2.4, 4.6, MAP_PALETTE.tanWall, MAP_PALETTE.roofRust, 2);
  rightWing.position.set(2.2, 0, 0.4);
  group.add(rightWing);

  // Courtyard lawn & tree
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 3.8),
    mat(MAP_PALETTE.meadow)
  );
  quad.rotation.x = -Math.PI / 2;
  quad.position.set(0, 0.14, 0.6);
  group.add(quad);

  const tree = createTree(0.65, 1);
  tree.position.set(0, 0.06, 0.8);
  group.add(tree);

  return group;
}

/** Lencombe School: red-brick schoolhouse with central bell cupola (matching map) */
export function createLencombeSchool(): THREE.Group {
  const group = createGabledBuilding(6.0, 2.7, 3.6, MAP_PALETTE.brick, MAP_PALETTE.roofSlate, 2);

  // Central bell tower / cupola
  const belfry = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.3, 1.1),
    mat(MAP_PALETTE.creamWall)
  );
  belfry.position.y = 4.6;
  belfry.castShadow = true;
  group.add(belfry);

  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(0.85, 1.1, 4),
    mat(MAP_PALETTE.roofSlate)
  );
  cap.position.y = 5.8;
  cap.rotation.y = Math.PI / 4;
  group.add(cap);

  return group;
}

/** Brewer District: brick brewhouse + giant wooden oak barrels outside (matching map icon!) */
export function createBrewerDistrict(): THREE.Group {
  const group = new THREE.Group();
  const hall = createGabledBuilding(4.6, 2.4, 3.4, MAP_PALETTE.brick, MAP_PALETTE.roofBrown, 2);
  hall.position.set(0, 0, -0.3);
  group.add(hall);

  // Two stylized wooden beer barrels in front
  const barrelMat = mat(0x9a6b3e, 0.82);
  const hoopMat = mat(MAP_PALETTE.ink);
  for (const bx of [-0.7, 0.7]) {
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.95, 10),
      barrelMat
    );
    barrel.position.set(bx, 0.48, 1.85);
    barrel.castShadow = true;
    group.add(barrel);

    const hoop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.1, 10),
      hoopMat
    );
    hoop.position.set(bx, 0.48, 1.85);
    group.add(hoop);
  }
  return group;
}

/** Bertalan Café: warm corner townhouse with striped terrace awning & patio umbrellas */
export function createBertalanCafe(): THREE.Group {
  const group = createGabledBuilding(3.8, 2.2, 2.8, MAP_PALETTE.creamWall, MAP_PALETTE.roofRust, 2);
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.14, 0.9),
    mat(MAP_PALETTE.brick)
  );
  awning.position.set(0, 1.25, 1.75);
  awning.rotation.x = 0.25;
  group.add(awning);

  for (const tx of [-0.85, 0.85]) {
    const umbrella = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 0.3, 8),
      mat(MAP_PALETTE.highway)
    );
    umbrella.position.set(tx, 0.95, 2.1);
    group.add(umbrella);
  }
  return group;
}

/** Herford Station: low arched railway hall with crisp raised rails & sleepers */
export function createHerfordStation(): THREE.Group {
  const group = createGabledBuilding(6.2, 2.1, 3.0, MAP_PALETTE.tanWall, MAP_PALETTE.roofSlate, 1);
  const arch = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 2.5, 3.3),
    mat(MAP_PALETTE.stoneLight)
  );
  arch.position.y = 1.25;
  group.add(arch);

  // Wooden sleepers sitting cleanly above cityPad (y = 0.07)
  const sleeperMat = mat(MAP_PALETTE.trunk);
  for (let i = -5; i <= 5; i++) {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.72), sleeperMat);
    tie.position.set(i * 0.75, 0.11, 2.0);
    group.add(tie);
  }

  const railMat = mat(MAP_PALETTE.ink);
  for (const rz of [1.82, 2.18]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.07, 0.09), railMat);
    rail.position.set(0, 0.16, rz);
    group.add(rail);
  }
  return group;
}

/** Fortified square walled Correctional Facility with 4 pitched-roof corner towers (matching map) */
export function createCorrectionalFacility(): THREE.Group {
  const group = new THREE.Group();
  const wallMat = mat(MAP_PALETTE.stoneMid, 0.9);
  const roofMat = mat(MAP_PALETTE.roofBrown, 0.85);

  const w = 8.4;
  const d = 6.2;
  const wallH = 1.9;
  const walls: [number, number, number, number][] = [
    [0, -d / 2, w, 0.45],
    [0, d / 2, w, 0.45],
    [-w / 2, 0, 0.45, d],
    [w / 2, 0, 0.45, d],
  ];
  for (const [x, z, bw, bd] of walls) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(bw, wallH, bd), wallMat);
    seg.position.set(x, wallH / 2, z);
    seg.castShadow = true;
    seg.receiveShadow = true;
    group.add(seg);
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.35, 3.3, 1.35), wallMat);
      tower.position.set((sx * w) / 2, 1.65, (sz * d) / 2);
      tower.castShadow = true;
      group.add(tower);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.2, 4), roofMat);
      cap.position.set((sx * w) / 2, 3.3 + 0.6, (sz * d) / 2);
      cap.rotation.y = Math.PI / 4;
      group.add(cap);
    }
  }

  // Courtyard stone floor + central cellblock
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.5, d - 0.5), mat(MAP_PALETTE.plaza));
  yard.rotation.x = -Math.PI / 2;
  yard.position.y = 0.14;
  group.add(yard);

  const block = createGabledBuilding(4.6, 2.3, 2.6, MAP_PALETTE.stoneLight, MAP_PALETTE.roofBrown, 2);
  group.add(block);

  return group;
}

/** Barth Airport terminal hall (matching mandervia-map.jpg) */
export function createAirportTerminal(): THREE.Group {
  const group = new THREE.Group();
  const hall = new THREE.Mesh(
    new THREE.BoxGeometry(6.0, 1.8, 3.2),
    mat(MAP_PALETTE.creamWall)
  );
  hall.position.y = 0.9;
  hall.castShadow = true;
  group.add(hall);
  addWindowBands(group, 6.0, 1.8, 3.2, 1);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(6.3, 0.45, 3.5),
    mat(MAP_PALETTE.roofSlate)
  );
  roof.position.y = 2.0;
  roof.castShadow = true;
  group.add(roof);

  // Small control tower
  const tower = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 3.4, 1.3),
    mat(MAP_PALETTE.stoneLight)
  );
  tower.position.set(2.4, 1.7, -0.8);
  tower.castShadow = true;
  group.add(tower);

  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.7, 1.5),
    windowMat
  );
  cab.position.set(2.4, 3.5, -0.8);
  group.add(cab);

  return group;
}

/** Biel watermill & pond (matching mandervia-map.jpg) */
export function createWatermill(): THREE.Group {
  const group = new THREE.Group();
  const pond = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 18),
    mat(MAP_PALETTE.sea, 0.25)
  );
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(0.8, 0.12, 2.2);
  group.add(pond);

  const mill = createGabledBuilding(3.4, 2.1, 2.4, MAP_PALETTE.tanWall, MAP_PALETTE.roofBrown, 2);
  mill.position.set(1.4, 0, 0.3);
  group.add(mill);

  const wheel = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.1, 0.3, 12),
    mat(MAP_PALETTE.trunk)
  );
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(1.4, 1.0, 1.65);
  group.add(wheel);

  const barn = createGabledBuilding(3.8, 1.8, 2.4, MAP_PALETTE.creamWall, MAP_PALETTE.roofRust, 1);
  barn.position.set(-2.6, 0, 0.5);
  group.add(barn);

  return group;
}

export function createVillageCluster(count = 5, spread = 4.8): THREE.Group {
  const group = new THREE.Group();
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

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + 0.4;
    const r = i === 0 ? 0 : spread * (0.55 + ((i * 37) % 10) / 22);
    const house = createGabledBuilding(
      1.9 + (i % 2) * 0.5,
      1.3 + (i % 3) * 0.3,
      1.5 + ((i + 1) % 2) * 0.4,
      walls[i % walls.length],
      roofs[i % roofs.length],
      1
    );
    house.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
    house.rotation.y = angle + 0.5;
    group.add(house);
  }
  return group;
}

/** Historic multi-masted Hanseatic tall ship (matching the ships on mandervia-map.jpg!) */
export function createTallShip(scale = 1): THREE.Group {
  const ship = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.75, 3.6),
    mat(MAP_PALETTE.roofBrown)
  );
  hull.position.y = 0.35;
  hull.castShadow = true;
  ship.add(hull);

  // Raised stern castle
  const stern = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.65, 1.1),
    mat(MAP_PALETTE.trunk)
  );
  stern.position.set(0, 0.9, 1.15);
  ship.add(stern);

  const sailMat = mat(0xf6f0e2, 0.92);
  const mastMat = mat(MAP_PALETTE.ink);
  for (const [mz, mh, sw] of [
    [-0.8, 3.0, 1.9],
    [0.2, 3.8, 2.3],
    [1.1, 2.5, 1.4],
  ]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, mh, 6), mastMat);
    mast.position.set(0, 0.7 + mh / 2, mz);
    ship.add(mast);

    const sail = new THREE.Mesh(new THREE.BoxGeometry(sw, mh * 0.55, 0.08), sailMat);
    sail.position.set(0, 0.8 + mh * 0.52, mz - 0.08);
    sail.castShadow = true;
    ship.add(sail);
  }

  ship.scale.setScalar(scale);
  return ship;
}

export function createSailboat(): THREE.Group {
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.22, 1.35),
    mat(0xf5efe6, 0.6)
  );
  hull.position.y = 0.1;
  hull.castShadow = true;
  boat.add(hull);

  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6),
    mat(MAP_PALETTE.trunk)
  );
  mast.position.y = 0.85;
  boat.add(mast);

  const sail = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.2, 3),
    mat(0xffffff, 0.9)
  );
  sail.position.set(0, 0.95, 0.08);
  sail.scale.set(0.15, 1, 1);
  sail.castShadow = true;
  boat.add(sail);

  return boat;
}

/** Corner shop / bakery / bookshop with colorful awning for neighborhood infill */
export function createCornerShop(seed = 0): THREE.Group {
  const walls = [MAP_PALETTE.creamWall, MAP_PALETTE.tanWall, MAP_PALETTE.stoneLight];
  const roofs = [MAP_PALETTE.roofRust, MAP_PALETTE.roofSlate, MAP_PALETTE.roofBrown];
  const awnings = [0xb84a39, 0x2f6d6a, 0xc7922e, 0x3b5978];

  const w = 3.8;
  const h = 2.4 + (seed % 2) * 0.45;
  const d = 3.2;
  const group = createGabledBuilding(
    w,
    h,
    d,
    walls[seed % walls.length],
    roofs[(seed + 1) % roofs.length],
    2
  );

  // Shopfront awning along +Z
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.88, 0.14, 0.85),
    mat(awnings[seed % awnings.length], 0.72)
  );
  awning.position.set(0, 1.25, d / 2 + 0.36);
  awning.rotation.x = 0.28;
  awning.castShadow = true;
  group.add(awning);

  // Warm lit shopfront display window
  const display = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.72, 0.75, 0.08),
    mat(0xf5e5b8, 0.35)
  );
  display.position.set(0, 0.65, d / 2 + 0.04);
  group.add(display);

  return group;
}

/** Whimsical coiled Baltic sea-serpent nod to the cartographic map illustrations */
export function createSeaSerpent(): THREE.Group {
  const group = new THREE.Group();
  const serpentMat = mat(0x4b747a, 0.65);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.8, 7), serpentMat);
  head.position.set(-1.6, 1.1, 0);
  head.rotation.z = -0.35;
  group.add(head);

  for (let i = 0; i < 3; i++) {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.85 - i * 0.12, 0.26 - i * 0.03, 8, 12, Math.PI),
      serpentMat
    );
    arch.position.set(-0.2 + i * 1.4, 0.05, (i % 2) * 0.25);
    group.add(arch);
  }
  return group;
}

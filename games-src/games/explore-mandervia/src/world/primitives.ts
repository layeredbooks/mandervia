import { THREE, createMatteMaterial } from '@mandervia/engine';

const mat = (color: number, roughness = 0.85, metalness = 0.05) =>
  createMatteMaterial(color, { roughness, metalness });

export function createTree(scale = 1): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.22, 0.9, 6),
    mat(0x7c4f2b)
  );
  trunk.position.y = 0.45;
  trunk.castShadow = true;
  tree.add(trunk);

  const crown1 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.75, 0),
    mat(0x3f8f3b)
  );
  crown1.position.y = 1.3;
  crown1.castShadow = true;
  tree.add(crown1);

  const crown2 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.5, 0),
    mat(0x52a847)
  );
  crown2.position.set(0.25, 1.75, 0.15);
  crown2.castShadow = true;
  tree.add(crown2);

  tree.scale.setScalar(scale);
  return tree;
}

export function createGabledBuilding(
  width: number,
  height: number,
  depth: number,
  wallColor: number,
  roofColor: number
): THREE.Group {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    mat(wallColor)
  );
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Pitched prism roof using 4-sided cone/cylinder aligned to box
  const roofHeight = Math.min(width, depth) * 0.45 + 0.5;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(width, depth) * 0.74, roofHeight, 4),
    mat(roofColor, 0.75)
  );
  roof.position.y = height + roofHeight / 2;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(
    width / Math.max(width, depth),
    1,
    depth / Math.max(width, depth)
  );
  roof.castShadow = true;
  group.add(roof);

  return group;
}

export function createChurch(
  wallColor = 0xb8523d,
  roofColor = 0x356c69
): THREE.Group {
  const group = new THREE.Group();

  // Nave
  const nave = createGabledBuilding(4.8, 3.0, 2.8, wallColor, roofColor);
  nave.position.x = 0.8;
  group.add(nave);

  // Bell tower + tall spire
  const tower = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 5.4, 2.0),
    mat(wallColor)
  );
  tower.position.set(-1.6, 2.7, 0);
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(1.3, 4.2, 4),
    mat(roofColor, 0.6)
  );
  spire.position.set(-1.6, 5.4 + 2.1, 0);
  spire.rotation.y = Math.PI / 4;
  spire.castShadow = true;
  group.add(spire);

  return group;
}

export function createHansaTowerFallback(): THREE.Group {
  const tower = new THREE.Group();
  const brickMat = mat(0xc8553d, 0.82);
  const trimMat = mat(0xefe6d5, 0.8);
  const roofMat = mat(0x2f7d7a, 0.65);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 2.2), trimMat);
  plinth.position.y = 0.4;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  tower.add(plinth);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.8, 1.8), brickMat);
  shaft.position.y = 2.7;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  tower.add(shaft);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.2, 4), roofMat);
  spire.position.y = 5.7;
  spire.rotation.y = Math.PI / 4;
  spire.castShadow = true;
  tower.add(spire);

  return tower;
}

export function createClassicalHall(
  width: number,
  height: number,
  depth: number,
  color = 0xebe2d0
): THREE.Group {
  const group = new THREE.Group();

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.5, 0.4, depth + 0.5),
    mat(0xd3c7b4)
  );
  base.position.y = 0.2;
  base.receiveShadow = true;
  group.add(base);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    mat(color)
  );
  body.position.y = 0.4 + height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Portico columns along front (+Z)
  const colCount = 4;
  const colGeo = new THREE.CylinderGeometry(0.16, 0.18, height * 0.9, 8);
  const colMat = mat(0xf6f0e4);
  for (let i = 0; i < colCount; i++) {
    const col = new THREE.Mesh(colGeo, colMat);
    const x = -width * 0.36 + (i * width * 0.72) / (colCount - 1);
    col.position.set(x, 0.4 + height * 0.45, depth / 2 + 0.22);
    col.castShadow = true;
    group.add(col);
  }

  const cornice = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.4, 0.35, depth + 0.6),
    mat(0xc9bca6)
  );
  cornice.position.y = 0.4 + height + 0.17;
  cornice.castShadow = true;
  group.add(cornice);

  return group;
}

export function createDomedInstitute(): THREE.Group {
  const group = createClassicalHall(5.4, 2.5, 4.0, 0xeadfce);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.6, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    mat(0x3a827d, 0.55, 0.2)
  );
  dome.position.y = 3.2;
  dome.castShadow = true;
  group.add(dome);
  return group;
}

export function createMedicalBuilding(
  width: number,
  height: number,
  depth: number
): THREE.Group {
  const group = createGabledBuilding(width, height, depth, 0xf2eee6, 0xb85842);

  // Stylized red cross emblem on roof/front
  const crossMat = mat(0xd93b3b, 0.6);
  const barH = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.28, 0.16), crossMat);
  const barV = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.0, 0.16), crossMat);
  barH.position.set(0, height * 0.65, depth / 2 + 0.06);
  barV.position.set(0, height * 0.65, depth / 2 + 0.06);
  group.add(barH, barV);

  return group;
}

export function createCorrectionalFacility(): THREE.Group {
  const group = new THREE.Group();
  const wallMat = mat(0x9b9284, 0.9);
  const roofMat = mat(0x6e5446, 0.85);

  // Outer courtyard walls
  const w = 7.4;
  const d = 5.4;
  const wallH = 1.6;
  const walls: [number, number, number, number][] = [
    [0, -d / 2, w, 0.35],
    [0, d / 2, w, 0.35],
    [-w / 2, 0, 0.35, d],
    [w / 2, 0, 0.35, d],
  ];
  for (const [x, z, bw, bd] of walls) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(bw, wallH, bd), wallMat);
    seg.position.set(x, wallH / 2, z);
    seg.castShadow = true;
    seg.receiveShadow = true;
    group.add(seg);
  }

  // Corner watchtowers
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.1), wallMat);
      tower.position.set((sx * w) / 2, 1.4, (sz * d) / 2);
      tower.castShadow = true;
      group.add(tower);
    }
  }

  // Central cellblock
  const block = createGabledBuilding(4.2, 2.2, 2.4, 0xb5ab9c, roofMat.color.getHex());
  group.add(block);

  return group;
}

export function createVillageCluster(count = 4, spread = 4.5): THREE.Group {
  const group = new THREE.Group();
  const colors = [0xe8d9be, 0xd8b998, 0xcf7354, 0xeadfd0];
  const roofs = [0xa84732, 0x7c4c38, 0x3f6e68, 0x994a38];

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + 0.4;
    const r = i === 0 ? 0 : spread * (0.55 + ((i * 37) % 10) / 22);
    const house = createGabledBuilding(
      1.6 + (i % 2) * 0.5,
      1.1 + (i % 3) * 0.25,
      1.3 + ((i + 1) % 2) * 0.4,
      colors[i % colors.length],
      roofs[i % roofs.length]
    );
    house.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
    house.rotation.y = angle + 0.5;
    group.add(house);
  }
  return group;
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
    mat(0x6e4b30)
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

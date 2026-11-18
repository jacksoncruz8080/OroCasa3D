import * as THREE from 'three';
import { createMaterialFromPreset, LUXURY_FINISH_PRESETS, FinishPreset } from './materials.ts';

export function createProceduralFurniture(
  modelType: string,
  primaryFinish?: FinishPreset
): THREE.Group {
  const group = new THREE.Group();
  group.name = `furniture_${modelType}`;

  // Default materials
  const upholsteryMat = primaryFinish 
    ? createMaterialFromPreset(primaryFinish)
    : createMaterialFromPreset(LUXURY_FINISH_PRESETS[0]); // Bouclé Cru

  const leatherMat = createMaterialFromPreset(LUXURY_FINISH_PRESETS[3]); // Couro Conhaque
  const woodWalnutMat = createMaterialFromPreset(LUXURY_FINISH_PRESETS[6]); // Nogueira
  const marbleMat = createMaterialFromPreset(LUXURY_FINISH_PRESETS[9]); // Calacatta
  const brassMat = createMaterialFromPreset(LUXURY_FINISH_PRESETS[11]); // Latão ORO

  if (modelType.includes('milano') || modelType.includes('poltrona') || modelType.includes('armchair')) {
    // -------------------------------------------------------------
    // POLTRONA MILANO (Lounge Armchair in Solid Wood & Leather)
    // -------------------------------------------------------------
    const activeUpholstery = (primaryFinish && primaryFinish.category === 'leather') 
      ? upholsteryMat 
      : leatherMat;

    const activeWood = (primaryFinish && primaryFinish.category === 'wood') 
      ? upholsteryMat 
      : woodWalnutMat;

    // 1. Solid Wood Base Frame & Rails
    const baseGeo = new THREE.BoxGeometry(0.78, 0.06, 0.82);
    const baseMesh = new THREE.Mesh(baseGeo, activeWood);
    baseMesh.position.set(0, 0.22, 0);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    group.add(baseMesh);

    // 2. Sculpted Legs (Tapered 4 legs)
    const legGeo = new THREE.CylinderGeometry(0.025, 0.016, 0.26, 16);
    const legPositions: [number, number, number][] = [
      [-0.34, 0.13, -0.36],
      [0.34, 0.13, -0.36],
      [-0.34, 0.13, 0.36],
      [0.34, 0.13, 0.36],
    ];

    legPositions.forEach((pos, idx) => {
      const leg = new THREE.Mesh(legGeo, activeWood);
      leg.position.set(...pos);
      // Subtle outward splay
      leg.rotation.z = (pos[0] > 0 ? -1 : 1) * 0.08;
      leg.rotation.x = (pos[2] > 0 ? 1 : -1) * 0.06;
      leg.castShadow = true;
      group.add(leg);

      // Brass feet tip ferrules (accent detail)
      const ferruleGeo = new THREE.CylinderGeometry(0.019, 0.016, 0.05, 16);
      const ferrule = new THREE.Mesh(ferruleGeo, brassMat);
      ferrule.position.set(pos[0], 0.025, pos[2]);
      ferrule.castShadow = true;
      group.add(ferrule);
    });

    // 3. Thick Deep Lounge Seat Cushion (Upholstery/Leather)
    const seatGeo = new THREE.BoxGeometry(0.72, 0.16, 0.74);
    const seatMesh = new THREE.Mesh(seatGeo, activeUpholstery);
    seatMesh.position.set(0, 0.32, 0.02);
    seatMesh.rotation.x = 0.05; // ergonomic slope
    seatMesh.castShadow = true;
    seatMesh.receiveShadow = true;
    group.add(seatMesh);

    // 4. Ergonomic Inclined Backrest Cushion
    const backGeo = new THREE.BoxGeometry(0.72, 0.52, 0.14);
    const backMesh = new THREE.Mesh(backGeo, activeUpholstery);
    backMesh.position.set(0, 0.62, -0.32);
    backMesh.rotation.x = -0.22; // Relaxed reading pitch
    backMesh.castShadow = true;
    backMesh.receiveShadow = true;
    group.add(backMesh);

    // 5. Left & Right Sculpted Curved Armrests
    [-0.40, 0.40].forEach((xPos) => {
      const armGeo = new THREE.BoxGeometry(0.07, 0.05, 0.78);
      const armMesh = new THREE.Mesh(armGeo, activeWood);
      armMesh.position.set(xPos, 0.52, -0.02);
      armMesh.castShadow = true;
      group.add(armMesh);

      // Vertical arm supports
      const supGeo = new THREE.BoxGeometry(0.05, 0.26, 0.05);
      const supMesh = new THREE.Mesh(supGeo, activeWood);
      supMesh.position.set(xPos, 0.38, 0.25);
      supMesh.castShadow = true;
      group.add(supMesh);

      // Brass decorative connection bolt
      const boltGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.01, 12);
      const boltMesh = new THREE.Mesh(boltGeo, brassMat);
      boltMesh.position.set(xPos + (xPos > 0 ? 0.036 : -0.036), 0.52, 0.25);
      boltMesh.rotation.z = Math.PI / 2;
      group.add(boltMesh);
    });

    // 6. Lumbar Support Roll Cushion
    const lumbarGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.64, 16);
    const lumbarMesh = new THREE.Mesh(lumbarGeo, activeUpholstery);
    lumbarMesh.position.set(0, 0.46, -0.26);
    lumbarMesh.rotation.z = Math.PI / 2;
    lumbarMesh.castShadow = true;
    group.add(lumbarMesh);

  } else if (modelType.includes('firenze') || modelType.includes('mesa') || modelType.includes('dining')) {
    // -------------------------------------------------------------
    // MESA DE JANTAR FIRENZE (Monumental Calacatta Columnar Table)
    // -------------------------------------------------------------
    const activeMarble = (primaryFinish && (primaryFinish.category === 'marble' || primaryFinish.category === 'wood'))
      ? upholsteryMat
      : marbleMat;

    // 1. Heavy Monolithic Beveled Circular Top (Ø 2.0m scaled down to 1.6m in scene)
    const topGeo = new THREE.CylinderGeometry(0.85, 0.88, 0.05, 64);
    const topMesh = new THREE.Mesh(topGeo, activeMarble);
    topMesh.position.set(0, 0.75, 0);
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    group.add(topMesh);

    // 2. Brass Perimeter Chamfer Inlay Ring (Luxury accent)
    const brassRingGeo = new THREE.TorusGeometry(0.87, 0.008, 12, 64);
    const brassRingMesh = new THREE.Mesh(brassRingGeo, brassMat);
    brassRingMesh.position.set(0, 0.735, 0);
    brassRingMesh.rotation.x = Math.PI / 2;
    brassRingMesh.castShadow = true;
    group.add(brassRingMesh);

    // 3. Fluted Monumental Center Column (Fluted ribs)
    const coreGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.68, 32);
    const coreMesh = new THREE.Mesh(coreGeo, activeMarble);
    coreMesh.position.set(0, 0.36, 0);
    coreMesh.castShadow = true;
    coreMesh.receiveShadow = true;
    group.add(coreMesh);

    // 16 Fluted Architectural Grooves around column
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const ribGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.66, 12);
      const ribMesh = new THREE.Mesh(ribGeo, activeMarble);
      ribMesh.position.set(Math.cos(angle) * 0.26, 0.36, Math.sin(angle) * 0.26);
      ribMesh.castShadow = true;
      group.add(ribMesh);
    }

    // 4. Stepped Plinth Base with Brass Lip
    const plinthGeo = new THREE.CylinderGeometry(0.38, 0.42, 0.04, 48);
    const plinthMesh = new THREE.Mesh(plinthGeo, activeMarble);
    plinthMesh.position.set(0, 0.02, 0);
    plinthMesh.castShadow = true;
    plinthMesh.receiveShadow = true;
    group.add(plinthMesh);

    const baseBrassGeo = new THREE.TorusGeometry(0.41, 0.007, 12, 48);
    const baseBrassMesh = new THREE.Mesh(baseBrassGeo, brassMat);
    baseBrassMesh.position.set(0, 0.01, 0);
    baseBrassMesh.rotation.x = Math.PI / 2;
    group.add(baseBrassMesh);

  } else if (modelType.includes('siena') || modelType.includes('aparador') || modelType.includes('sideboard')) {
    // -------------------------------------------------------------
    // APARADOR SIENA (Slatted Oak Credenza with Marble Top & Brass)
    // -------------------------------------------------------------
    const activeWood = (primaryFinish && primaryFinish.category === 'wood')
      ? upholsteryMat
      : woodWalnutMat;

    const activeTop = (primaryFinish && primaryFinish.category === 'marble')
      ? upholsteryMat
      : marbleMat;

    // 1. Main Cabinet Body Box
    const bodyGeo = new THREE.BoxGeometry(1.60, 0.48, 0.44);
    const bodyMesh = new THREE.Mesh(bodyGeo, activeWood);
    bodyMesh.position.set(0, 0.48, 0);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    // 2. Ribbed Vertical Slats on Front Doors
    const slatGeo = new THREE.BoxGeometry(0.015, 0.44, 0.012);
    for (let x = -0.76; x <= 0.76; x += 0.045) {
      const slat = new THREE.Mesh(slatGeo, activeWood);
      slat.position.set(x, 0.48, 0.226);
      slat.castShadow = true;
      group.add(slat);
    }

    // 3. Honed Calacatta Marble Top Slab with Overhang
    const marbleTopGeo = new THREE.BoxGeometry(1.64, 0.03, 0.48);
    const marbleTopMesh = new THREE.Mesh(marbleTopGeo, activeTop);
    marbleTopMesh.position.set(0, 0.735, 0);
    marbleTopMesh.castShadow = true;
    marbleTopMesh.receiveShadow = true;
    group.add(marbleTopMesh);

    // 4. Subtle Inset Brass Perimeter Trim Under Top
    const trimGeo = new THREE.BoxGeometry(1.61, 0.008, 0.45);
    const trimMesh = new THREE.Mesh(trimGeo, brassMat);
    trimMesh.position.set(0, 0.716, 0);
    group.add(trimMesh);

    // 5. Minimalist Sled Base Legs (Architectural Dark Metal/Brass)
    [-0.62, 0.62].forEach((xPos) => {
      // Horizontal bottom runner
      const runnerGeo = new THREE.BoxGeometry(0.04, 0.03, 0.42);
      const runnerMesh = new THREE.Mesh(runnerGeo, brassMat);
      runnerMesh.position.set(xPos, 0.015, 0);
      runnerMesh.castShadow = true;
      group.add(runnerMesh);

      // Two vertical supports
      [-0.16, 0.16].forEach((zPos) => {
        const supGeo = new THREE.BoxGeometry(0.03, 0.22, 0.03);
        const supMesh = new THREE.Mesh(supGeo, brassMat);
        supMesh.position.set(xPos, 0.13, zPos);
        supMesh.castShadow = true;
        group.add(supMesh);
      });
    });

  } else {
    // -------------------------------------------------------------
    // SOFÁ MODULAR VERONA / CHAIR (Organic Sculptural Luxury Sofa)
    // -------------------------------------------------------------
    const activeUpholstery = upholsteryMat;

    // 1. Organic Base Platform
    const baseGeo = new THREE.BoxGeometry(1.50, 0.18, 0.86);
    const baseMesh = new THREE.Mesh(baseGeo, activeUpholstery);
    baseMesh.position.set(0, 0.14, 0);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    group.add(baseMesh);

    // 2. Dual Deep Seat Cushions with Soft Bevel Look
    [-0.37, 0.37].forEach((xPos) => {
      const cushionGeo = new THREE.BoxGeometry(0.70, 0.16, 0.80);
      const cushionMesh = new THREE.Mesh(cushionGeo, activeUpholstery);
      cushionMesh.position.set(xPos, 0.29, 0.04);
      cushionMesh.castShadow = true;
      cushionMesh.receiveShadow = true;
      group.add(cushionMesh);
    });

    // 3. Curved Ergonomic Backrest Enclosure
    const backGeo = new THREE.BoxGeometry(1.50, 0.44, 0.24);
    const backMesh = new THREE.Mesh(backGeo, activeUpholstery);
    backMesh.position.set(0, 0.48, -0.34);
    backMesh.rotation.x = -0.06;
    backMesh.castShadow = true;
    backMesh.receiveShadow = true;
    group.add(backMesh);

    // 4. Integrated Left and Right Pillow Arms
    [-0.72, 0.72].forEach((xPos) => {
      const armGeo = new THREE.BoxGeometry(0.18, 0.34, 0.78);
      const armMesh = new THREE.Mesh(armGeo, activeUpholstery);
      armMesh.position.set(xPos, 0.38, 0.02);
      armMesh.castShadow = true;
      armMesh.receiveShadow = true;
      group.add(armMesh);
    });

    // 5. Modular Throw Pillows
    const pillowGeo = new THREE.BoxGeometry(0.38, 0.34, 0.10);
    const pillow1 = new THREE.Mesh(pillowGeo, activeUpholstery);
    pillow1.position.set(-0.35, 0.46, -0.18);
    pillow1.rotation.y = 0.22;
    pillow1.rotation.x = -0.15;
    pillow1.castShadow = true;
    group.add(pillow1);

    const pillow2 = new THREE.Mesh(pillowGeo, leatherMat);
    pillow2.position.set(0.38, 0.46, -0.18);
    pillow2.rotation.y = -0.28;
    pillow2.rotation.x = -0.15;
    pillow2.castShadow = true;
    group.add(pillow2);

    // 6. Recessed Brushed Brass Shadowline Reveal Feet
    const feetPositions = [
      [-0.65, 0.02, -0.35],
      [0.65, 0.02, -0.35],
      [-0.65, 0.02, 0.35],
      [0.65, 0.02, 0.35],
    ];
    feetPositions.forEach((pos) => {
      const footGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.04, 16);
      const footMesh = new THREE.Mesh(footGeo, brassMat);
      footMesh.position.set(pos[0], pos[1], pos[2]);
      footMesh.castShadow = true;
      group.add(footMesh);
    });
  }

  // Ensure pivot is bottom-center grounded
  const box = new THREE.Box3().setFromObject(group);
  const minY = box.min.y;
  group.position.y -= minY;

  return group;
}

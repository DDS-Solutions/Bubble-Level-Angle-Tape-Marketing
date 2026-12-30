/**
 * DDS Level: Angle & Tape — 3D Workshop Materials, Human Craftsperson NPC & Phone Hardware Rigs
 */

export function createRigSystem(THREE, { screenMat, dirLight }) {
  const mats = {
    npcSkin: new THREE.MeshStandardMaterial({ color: 0xd99f78, roughness: 0.54, metalness: 0.02 }),
    npcSkinShade: new THREE.MeshStandardMaterial({ color: 0xb97b58, roughness: 0.58, metalness: 0.02 }),
    npcHair: new THREE.MeshStandardMaterial({ color: 0x2a1c14, roughness: 0.82, metalness: 0.02 }),
    npcEyeWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.0 }),
    npcIris: new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.2, metalness: 0.05 }),
    npcShirt: new THREE.MeshStandardMaterial({ color: 0x2b507e, roughness: 0.72, metalness: 0.04 }),
    npcUndershirt: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75, metalness: 0.02 }),
    npcApron: new THREE.MeshStandardMaterial({ color: 0x9a6538, roughness: 0.66, metalness: 0.06 }),
    npcBelt: new THREE.MeshStandardMaterial({ color: 0x3b2514, roughness: 0.5, metalness: 0.16 }),
    npcBrass: new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.28, metalness: 0.72 }),
    npcPants: new THREE.MeshStandardMaterial({ color: 0x242d3c, roughness: 0.78, metalness: 0.04 }),
    npcBoots: new THREE.MeshStandardMaterial({ color: 0x6b3e1e, roughness: 0.56, metalness: 0.08 }),
    npcCap: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.68, metalness: 0.05 }),
    npcDark: new THREE.MeshStandardMaterial({ color: 0x181e27, roughness: 0.65, metalness: 0.15 }),
    npcAccent: new THREE.MeshStandardMaterial({ color: 0xff5722, roughness: 0.35, metalness: 0.22 }),
    npcGlassLens: new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.2,
      roughness: 0.12,
      metalness: 0.25,
      depthWrite: false,
    }),
    woodLight: new THREE.MeshStandardMaterial({ color: 0xc48b54, roughness: 0.62, metalness: 0.05 }),
    woodRef: new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.34,
      roughness: 0.55,
      metalness: 0.08,
    }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x6e4726, roughness: 0.68, metalness: 0.05 }),
    wallMat: new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.85, metalness: 0.04 }),
    wallTrim: new THREE.MeshStandardMaterial({ color: 0xdbe3ee, roughness: 0.45, metalness: 0.05 }),
    metalMat: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.72 }),
    phoneBody: new THREE.MeshStandardMaterial({ color: 0x161b24, roughness: 0.24, metalness: 0.72 }),
    phoneFrame: new THREE.MeshStandardMaterial({ color: 0x3b4454, roughness: 0.22, metalness: 0.85 }),
    phoneBezel: new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.14, metalness: 0.35 }),
    phoneBump: new THREE.MeshStandardMaterial({ color: 0x242c38, roughness: 0.25, metalness: 0.78 }),
    phoneLensRing: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.18, metalness: 0.9 }),
    phoneLensGlass: new THREE.MeshStandardMaterial({ color: 0x0a1c2e, roughness: 0.06, metalness: 0.88 }),
    phoneFlash: new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.25, metalness: 0.15 }),
    cardMat: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35, metalness: 0.15 }),
    orangeGlow: new THREE.MeshBasicMaterial({ color: 0xff5722 }),
    yellowGlow: new THREE.MeshBasicMaterial({ color: 0xffd600 }),
    greenGlow: new THREE.MeshBasicMaterial({ color: 0x00e676 }),
    cyanGlow: new THREE.MeshBasicMaterial({ color: 0x00e5ff }),
    frustumCyan: new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.17,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    frustumWarn: new THREE.MeshBasicMaterial({
      color: 0xff5722,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    ringWave: new THREE.MeshBasicMaterial({
      color: 0x00e676,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    }),
  };

  function createPhoneProp() {
    const group = new THREE.Group();

    // Brushed titanium/aluminum outer mid-frame (keeps exact 0.15 x 0.018 x 0.31 envelope for 0 clipping)
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.016, 0.31), mats.phoneFrame);
    group.add(frame);

    // Matte anodized dark glass backplate
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(0.144, 0.0024, 0.304), mats.phoneBody);
    backGlass.position.y = -0.0078;
    group.add(backGlass);

    // Glossy black front OLED glass bezel
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.0022, 0.305), mats.phoneBezel);
    frontGlass.position.y = 0.008;
    group.add(frontGlass);

    // High-res 512x1024 live Android app screen plane (safe 16-bit depth margin above front bezel)
    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.138, 0.292), screenMat);
    screenMesh.rotation.x = -Math.PI / 2;
    screenMesh.position.y = 0.0098;
    group.add(screenMesh);

    // Top ear speaker slit & punch-hole selfie lens
    const earSlit = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.001, 0.0028), mats.phoneFrame);
    earSlit.position.set(0, 0.0101, -0.149);
    group.add(earSlit);

    const frontCam = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0036, 0.001, 12), mats.phoneBezel);
    frontCam.position.set(0, 0.01015, -0.136);
    group.add(frontCam);

    // Bottom USB-C charging port & speaker dots
    const usbc = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.005, 0.002), mats.phoneBezel);
    usbc.position.set(0, 0, 0.1552);
    group.add(usbc);

    // Machined triple-lens rear camera island (clearly visible in Scene 4 180-deg bump calibration!)
    const bump = new THREE.Group();
    bump.position.set(-0.024, -0.013, -0.092);
    const bumpBase = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.011, 0.096), mats.phoneBump);
    bump.add(bumpBase);

    const lensCoords = [
      [-0.015, -0.028],
      [-0.015, 0.0],
      [-0.015, 0.028],
    ];
    for (const [lx, lz] of lensCoords) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0132, 0.0045, 16), mats.phoneLensRing);
      ring.position.set(lx, -0.0068, lz);
      bump.add(ring);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.0092, 0.0092, 0.005, 16), mats.phoneLensGlass);
      glass.position.set(lx, -0.007, lz);
      bump.add(glass);
    }

    // LED flash & laser AF sensor on right side of camera plateau
    const flash = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.002, 12), mats.phoneFlash);
    flash.position.set(0.017, -0.0058, -0.018);
    bump.add(flash);
    const afDot = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.002, 12), mats.phoneBezel);
    afDot.position.set(0.017, -0.0058, 0.016);
    bump.add(afDot);
    group.add(bump);

    // Right-edge tactile Volume rocker & Power button (referenced in Lesson 2 side-button mistake & Lesson 8 voice!)
    const volRocker = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.0055, 0.048), mats.phoneFrame);
    volRocker.position.set(0.0765, 0, -0.056);
    group.add(volRocker);

    const pwrBtn = new THREE.Mesh(new THREE.BoxGeometry(0.0058, 0.0055, 0.024), mats.npcAccent);
    pwrBtn.position.set(0.0765, 0, -0.004);
    group.add(pwrBtn);

    return { group, bump };
  }

  const ARM_UPPER_LEN = 0.27;
  const ARM_FORE_LEN = 0.25;

  function createCraftsmanNPC() {
    const root = new THREE.Group();

    // Anatomically proportioned human pelvis/hips (wider laterally than front-to-back)
    const pelvis = new THREE.Group();
    pelvis.position.y = 0.88;
    root.add(pelvis);

    const hipMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.134, 0.16, 20), mats.npcPants);
    hipMesh.scale.set(1.06, 1.0, 0.76);
    pelvis.add(hipMesh);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.147, 0.146, 0.038, 20), mats.npcBelt);
    belt.scale.set(1.07, 1.0, 0.78);
    belt.position.y = 0.068;
    pelvis.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.042, 0.018), mats.npcBrass);
    buckle.position.set(0, 0.068, 0.114);
    pelvis.add(buckle);

    // Side carpenter tool pouch on right hip
    const hipPouch = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.115, 0.095), mats.npcApron);
    hipPouch.position.set(-0.165, 0.01, 0.015);
    hipPouch.rotation.z = 0.1;
    pelvis.add(hipPouch);

    const torso = new THREE.Group();
    torso.position.set(0, 0.08, 0);
    pelvis.add(torso);

    // Natural human V-taper torso in rolled-sleeve chambray work shirt
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.138, 0.43, 22), mats.npcShirt);
    chest.scale.set(1.08, 1.0, 0.75);
    chest.position.y = 0.215;
    torso.add(chest);

    const shoulderYoke = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.26, 8, 16), mats.npcShirt);
    shoulderYoke.rotation.z = Math.PI / 2;
    shoulderYoke.scale.set(1.0, 1.0, 0.84);
    shoulderYoke.position.set(0, 0.395, -0.005);
    torso.add(shoulderYoke);

    // Subtle undershirt trim + structured work-shirt collar ring around neck base
    const crewTee = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.058, 0.036, 16), mats.npcUndershirt);
    crewTee.position.set(0, 0.434, 0.01);
    torso.add(crewTee);

    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.016, 10, 20), mats.npcShirt);
    collarRing.rotation.x = Math.PI / 2 + 0.08;
    collarRing.scale.set(1.02, 0.92, 1.0);
    collarRing.position.set(0, 0.432, 0.004);
    torso.add(collarRing);

    for (const sx of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.062, 0.018), mats.npcShirt);
      lapel.position.set(sx * 0.055, 0.422, 0.062);
      lapel.rotation.set(0.25, sx * 0.35, sx * -0.42);
      torso.add(lapel);
    }

    // Canvas carpenter shop apron bib, pocket & safety-orange carpenter pencil
    const apronBib = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.33, 0.022), mats.npcApron);
    apronBib.position.set(0, 0.19, 0.118);
    apronBib.rotation.x = -0.045;
    torso.add(apronBib);

    for (const sx of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.14, 0.018), mats.npcApron);
      strap.position.set(sx * 0.082, 0.39, 0.096);
      strap.rotation.set(-0.36, 0, sx * 0.12);
      torso.add(strap);
    }

    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, 0.018), mats.npcBelt);
    pocket.position.set(0, 0.12, 0.13);
    torso.add(pocket);

    const pencil = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.075, 0.008), mats.npcAccent);
    pencil.position.set(-0.048, 0.285, 0.13);
    pencil.rotation.z = 0.08;
    torso.add(pencil);

    // Human neck connecting collar to skull pivot
    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.043, 0.055, 8, 16), mats.npcSkin);
    neck.position.set(0, 0.468, 0.006);
    torso.add(neck);

    // Lifelike human head group pivoting at upper neck (0, 0.505, 0.008)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.505, 0.008);
    headGroup.rotation.order = "YXZ";
    torso.add(headGroup);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.104, 24, 20), mats.npcSkin);
    cranium.scale.set(0.91, 1.04, 0.97);
    cranium.position.set(0, 0.088, 0.004);
    headGroup.add(cranium);

    const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.082, 20, 16), mats.npcSkin);
    jaw.scale.set(0.85, 0.88, 0.95);
    jaw.position.set(0, 0.044, 0.016);
    headGroup.add(jaw);

    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 12), mats.npcSkin);
    chin.scale.set(1.05, 0.88, 1.0);
    chin.position.set(0, 0.01, 0.068);
    headGroup.add(chin);

    // Sculpted human nose bridge + tip
    const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, 0.026, 6, 12), mats.npcSkin);
    noseBridge.position.set(0, 0.074, 0.097);
    noseBridge.rotation.x = -0.3;
    headGroup.add(noseBridge);

    const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.0135, 12, 10), mats.npcSkin);
    noseTip.position.set(0, 0.061, 0.107);
    headGroup.add(noseTip);

    // Subtle focused smile / mouth line
    const mouth = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, 0.024, 4, 8), mats.npcSkinShade);
    mouth.rotation.z = Math.PI / 2;
    mouth.position.set(0, 0.034, 0.089);
    headGroup.add(mouth);

    // Human eyes (sclera, warm brown iris, pupil), eyebrows, ears & sideburns
    for (const sx of [-1, 1]) {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 14, 12), mats.npcEyeWhite);
      sclera.scale.set(1.12, 0.82, 0.62);
      sclera.position.set(sx * 0.035, 0.09, 0.088);
      headGroup.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0088, 12, 10), mats.npcIris);
      iris.scale.set(1.0, 1.0, 0.45);
      iris.position.set(sx * 0.035, 0.09, 0.0945);
      headGroup.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 10, 8), mats.npcDark);
      pupil.scale.set(1.0, 1.0, 0.45);
      pupil.position.set(sx * 0.035, 0.09, 0.097);
      headGroup.add(pupil);

      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0052, 0.022, 4, 8), mats.npcHair);
      brow.rotation.z = Math.PI / 2 - sx * 0.12;
      brow.position.set(sx * 0.036, 0.11, 0.091);
      headGroup.add(brow);

      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), mats.npcSkin);
      ear.scale.set(0.42, 1.08, 0.68);
      ear.position.set(sx * 0.094, 0.082, -0.002);
      ear.rotation.y = sx * -0.22;
      headGroup.add(ear);

      const sideburn = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.03, 4, 8), mats.npcHair);
      sideburn.position.set(sx * 0.087, 0.082, 0.022);
      sideburn.rotation.x = 0.15;
      headGroup.add(sideburn);

      // Clear polycarbonate workshop safety glasses (eyes stay clearly visible through lens)
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.026, 0.004), mats.npcGlassLens);
      lens.position.set(sx * 0.036, 0.09, 0.104);
      headGroup.add(lens);

      const topRim = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.0035, 0.005), mats.npcDark);
      topRim.position.set(sx * 0.036, 0.103, 0.104);
      headGroup.add(topRim);

      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.098), mats.npcDark);
      temple.position.set(sx * 0.089, 0.095, 0.048);
      temple.rotation.y = sx * -0.14;
      headGroup.add(temple);
    }

    const glassBridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.0035, 0.005), mats.npcDark);
    glassBridge.position.set(0, 0.098, 0.104);
    headGroup.add(glassBridge);

    // Natural dark-brown hair back/sides under tradesman cap
    const hairBack = new THREE.Mesh(
      new THREE.SphereGeometry(0.106, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.68),
      mats.npcHair
    );
    hairBack.scale.set(0.93, 1.03, 0.99);
    hairBack.position.set(0, 0.095, -0.006);
    hairBack.rotation.x = -0.35;
    headGroup.add(hairBack);

    // Tradesman baseball cap tilted slightly high so face, brows & eyes read clearly
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 0.108, 0.002);
    capGroup.rotation.x = -0.14;
    headGroup.add(capGroup);

    const capCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.108, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
      mats.npcCap
    );
    capCrown.scale.set(0.94, 0.92, 1.03);
    capGroup.add(capCrown);

    const capBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.098, 0.098, 0.007, 20, 1, false, -0.78, 1.56),
      mats.npcCap
    );
    capBrim.scale.set(0.94, 1.0, 1.28);
    capBrim.position.set(0, 0.012, 0.048);
    capBrim.rotation.x = 0.08;
    capGroup.add(capBrim);

    const capPatch = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.018, 0.008), mats.npcAccent);
    capPatch.position.set(0, 0.042, 0.101);
    capPatch.rotation.x = -0.22;
    capGroup.add(capPatch);

    function makeArm(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.212, 0.395, 0);
      torso.add(shoulder);

      // Rolled-sleeve work shirt shoulder & upper arm
      shoulder.add(new THREE.Mesh(new THREE.SphereGeometry(0.054, 14, 12), mats.npcShirt));

      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.043, 0.185, 8, 14), mats.npcShirt);
      upper.position.y = -0.135;
      shoulder.add(upper);

      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.011, 8, 18), mats.npcShirt);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.245;
      shoulder.add(cuff);

      const elbow = new THREE.Group();
      elbow.position.y = -ARM_UPPER_LEN;
      shoulder.add(elbow);

      elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.037, 12, 10), mats.npcSkin));

      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.175, 8, 14), mats.npcSkin);
      fore.position.y = -0.125;
      elbow.add(fore);

      // Sculpted human hand (palm, opposable thumb, and 4 fingers)
      const hand = new THREE.Group();
      hand.position.y = -ARM_FORE_LEN;
      elbow.add(hand);

      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.033, 12, 10), mats.npcSkin);
      palm.scale.set(0.92, 1.15, 0.55);
      palm.position.y = -0.012;
      hand.add(palm);

      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.022, 5, 8), mats.npcSkin);
      thumb.position.set(-side * 0.024, -0.01, 0.018);
      thumb.rotation.set(0.45, 0, -side * 0.52);
      hand.add(thumb);

      for (let f = 0; f < 4; f++) {
        const fx = (f - 1.5) * 0.0125;
        const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0068, 0.026, 4, 8), mats.npcSkin);
        finger.position.set(fx, -0.044, 0.008);
        finger.rotation.x = 0.28;
        hand.add(finger);
      }

      return { shoulder, elbow, hand, side };
    }

    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.096, -0.06, 0);
      pelvis.add(hip);

      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.29, 8, 14), mats.npcPants);
      thigh.position.y = -0.2;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -0.4;
      hip.add(knee);

      knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), mats.npcPants));

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.29, 8, 14), mats.npcPants);
      shin.position.y = -0.2;
      knee.add(shin);

      // Leather work boot with rounded toe cap and dark lug sole
      const bootAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.05, 0.075, 14), mats.npcBoots);
      bootAnkle.position.set(0, -0.365, 0.005);
      knee.add(bootAnkle);

      const bootVamp = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.088, 8, 14), mats.npcBoots);
      bootVamp.rotation.x = Math.PI / 2;
      bootVamp.scale.set(1.04, 1.0, 0.86);
      bootVamp.position.set(0, -0.39, 0.04);
      knee.add(bootVamp);

      const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.022, 0.185), mats.npcDark);
      bootSole.position.set(0, -0.418, 0.038);
      knee.add(bootSole);

      return { hip, knee };
    }

    return {
      root,
      pelvis,
      torso,
      headGroup,
      leftArm: makeArm(1),
      rightArm: makeArm(-1),
      leftLeg: makeLeg(1),
      rightLeg: makeLeg(-1),
    };
  }

  function createArrow3D(material, length = 0.55) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, length, 10), material);
    shaft.position.y = length / 2;
    g.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.1, 12), material);
    tip.position.y = length + 0.04;
    g.add(tip);
    return g;
  }

  const npc = createCraftsmanNPC();
  const phone = createPhoneProp();

  // Zero-allocation scratch vectors & matrices for IK, head gaze & tangent phone placement
  const _vTarget = new THREE.Vector3();
  const _vRel = new THREE.Vector3();
  const _u0 = new THREE.Vector3();
  const _n0 = new THREE.Vector3(1, 0, 0);
  const _w0 = new THREE.Vector3();
  const _u1 = new THREE.Vector3();
  const _n1 = new THREE.Vector3();
  const _w1 = new THREE.Vector3();
  const _hint = new THREE.Vector3();
  const _mRest = new THREE.Matrix4();
  const _mTgt = new THREE.Matrix4();
  const _px = new THREE.Vector3();
  const _py = new THREE.Vector3();
  const _pz = new THREE.Vector3();
  const _mPhone = new THREE.Matrix4();
  const _qTable = new THREE.Quaternion();
  const _qSpin = new THREE.Quaternion();
  const _qBump = new THREE.Quaternion();
  const _axisY = new THREE.Vector3(0, 1, 0);
  const _axisZ = new THREE.Vector3(0, 0, 1);

  // Rotate NPC root around Y so its +Z front faces world point (tx, tz)
  function faceNpcToward(tx, tz, yawOffset = 0) {
    const dx = tx - npc.root.position.x;
    const dz = tz - npc.root.position.z;
    npc.root.rotation.y = Math.atan2(dx, dz) + yawOffset;
  }

  // Aim human head & eyes naturally toward world point (wx, wy, wz) within anatomical neck limits
  function aimNpcHeadAt(wx, wy, wz) {
    npc.torso.updateWorldMatrix(true, false);
    _vTarget.set(wx, wy, wz);
    npc.torso.worldToLocal(_vTarget);
    _vRel.subVectors(_vTarget, npc.headGroup.position);
    const safeZ = Math.max(0.08, _vRel.z);
    const yaw = Math.max(-0.78, Math.min(0.78, Math.atan2(_vRel.x, safeZ)));
    const horiz = Math.hypot(_vRel.x, safeZ);
    // In +Z-forward local space, negative X rotation pitches gaze UP, positive pitches gaze DOWN
    const pitch = Math.max(-0.68, Math.min(0.62, -Math.atan2(_vRel.y - 0.08, horiz)));
    npc.headGroup.rotation.set(pitch, yaw, 0, "YXZ");
  }

  // Analytical 2-bone human arm IK solver placing hand cleanly at world (wx, wy, wz)
  function reachNpcArmTo(arm, wx, wy, wz, elbowOut = 0.42, elbowBack = -0.28) {
    npc.torso.updateWorldMatrix(true, false);
    _vTarget.set(wx, wy, wz);
    npc.torso.worldToLocal(_vTarget);
    _vRel.subVectors(_vTarget, arm.shoulder.position);
    const maxReach = ARM_UPPER_LEN + ARM_FORE_LEN - 0.004;
    const rawLen = _vRel.length();
    const dist = Math.max(0.12, Math.min(maxReach, rawLen));
    if (rawLen < 1e-5) return;
    _u1.copy(_vRel).divideScalar(rawLen);

    const cosInt = Math.max(
      -1,
      Math.min(
        1,
        (ARM_UPPER_LEN * ARM_UPPER_LEN + ARM_FORE_LEN * ARM_FORE_LEN - dist * dist) /
          (2 * ARM_UPPER_LEN * ARM_FORE_LEN)
      )
    );
    const bend = Math.PI - Math.acos(cosInt);
    arm.elbow.rotation.set(-bend, 0, 0);

    _u0.set(
      0,
      -ARM_UPPER_LEN - ARM_FORE_LEN * Math.cos(bend),
      ARM_FORE_LEN * Math.sin(bend)
    ).normalize();
    _w0.crossVectors(_n0, _u0);
    _mRest.makeBasis(_n0, _w0, _u0).transpose();

    _hint.set(arm.side * elbowOut, -0.85, elbowBack).normalize();
    _n1.crossVectors(_u1, _hint);
    if (_n1.lengthSq() < 1e-6) {
      _n1.set(arm.side, 0, 0);
    } else {
      _n1.normalize();
    }
    _w1.crossVectors(_n1, _u1);
    _mTgt.makeBasis(_n1, _w1, _u1).multiply(_mRest);
    arm.shoulder.quaternion.setFromRotationMatrix(_mTgt);
  }

  // Place phone resting its flat 0.31m long edge flush on a sloped rail/rafter/shelf with 0 clipping
  function placePhoneOnSlopedEdge(pivotX, pivotY, pivotZ, slopeDeg, alongDist, surfaceTopOffset, zShift = 0.012, extraRollDeg = 0) {
    const rad = (slopeDeg * Math.PI) / 180;
    const effRad = ((slopeDeg + extraRollDeg) * Math.PI) / 180;
    const extraLift = Math.abs(Math.sin((extraRollDeg * Math.PI) / 180)) * 0.155;
    const sinR = Math.sin(rad);
    const cosR = Math.cos(rad);
    // Up-left unit vector along rail (-cos, +sin, 0) & outward top-face normal (+sin, +cos, 0)
    const contactX = pivotX - alongDist * cosR + (surfaceTopOffset + 0.076 + extraLift) * sinR;
    const contactY = pivotY + alongDist * sinR + (surfaceTopOffset + 0.076 + extraLift) * cosR;
    phone.group.position.set(contactX, contactY, pivotZ + zShift);

    _px.set(Math.sin(effRad), Math.cos(effRad), 0);
    _py.set(0, 0, 1);
    _pz.set(Math.cos(effRad), -Math.sin(effRad), 0);
    _mPhone.makeBasis(_px, _py, _pz);
    phone.group.quaternion.setFromRotationMatrix(_mPhone);
  }

  function resetNpcPose() {
    npc.root.visible = true;
    npc.root.position.set(0, 0, 0);
    npc.root.rotation.set(0, 0, 0);
    npc.pelvis.position.set(0, 0.88, 0);
    npc.pelvis.rotation.set(0, 0, 0);
    npc.torso.rotation.set(0, 0, 0);
    npc.headGroup.rotation.set(0, 0, 0, "YXZ");
    for (const arm of [npc.leftArm, npc.rightArm]) {
      arm.shoulder.rotation.set(0, 0, 0);
      arm.elbow.rotation.set(0, 0, 0);
      arm.hand.rotation.set(0, 0, 0);
    }
    for (const leg of [npc.leftLeg, npc.rightLeg]) {
      leg.hip.rotation.set(0, 0, 0);
      leg.knee.rotation.set(0, 0, 0);
    }
    phone.group.scale.set(1, 1, 1);
    phone.group.rotation.set(0, 0, 0, "XYZ");
    phone.bump.scale.set(1, 1, 1);
    dirLight.intensity = 1.55;
    dirLight.position.set(3.2, 5.4, 3.6);
  }

  return {
    mats,
    npc,
    phone,
    createArrow3D,
    faceNpcToward,
    aimNpcHeadAt,
    reachNpcArmTo,
    placePhoneOnSlopedEdge,
    resetNpcPose,
    scratch: { _px, _py, _pz, _mPhone, _qTable, _qSpin, _qBump, _axisY, _axisZ },
  };
}

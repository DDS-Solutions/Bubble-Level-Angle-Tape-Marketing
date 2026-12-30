/**
 * DDS Level: Angle & Tape — 10 Parametric Workshop & Job-Site 3D Scene Builders & Frame Animators
 */

import {
  PALETTES,
  THEME_KEYS,
  UNITS,
  UNIT_STR_KEYS,
  AR_OVERLAY_KEYS,
  DWELL_KEYS,
  DWELL_LATCH_THRESHOLDS,
  fmtNum,
  formatAngleUnit,
  formatSixteenths,
} from "./academy-sim3d-hud.js?v=20261230f";

export function createSceneSystem(THREE, ctx) {
  const {
    mats,
    npc,
    phone,
    dirLight,
    stageProps,
    rig,
    drawPhoneHUD: rawDrawPhoneHUD,
    state,
    getStrings,
    dom,
    syncSliderProgressCss,
  } = ctx;
  const {
    createArrow3D,
    faceNpcToward,
    aimNpcHeadAt,
    reachNpcArmTo,
    gripPhone,
    kneelNpc,
    riseFromKneel,
    placePhoneOnSlopedEdge,
    resetNpcPose,
    scratch: { _px, _py, _pz, _mPhone, _qTable, _qSpin, _qBump, _axisY, _axisZ },
  } = rig;
  const { telemetryVal, telemetryCoach, hudChip, sliderVal, slider } = dom;
  const drawPhoneHUD = (hud) => rawDrawPhoneHUD(hud, state.themeIdx);
  const tStr = (key, fallback = "") => getStrings()(key, fallback);

  const sceneCache = new Map();
  let activeRefs = {};
  const down = [0, -1, 0];
  const up = [0, 1, 0];
  const forward = [0, 0, -1];
  const across = [1, 0, 0];

  function smoothProgress(value, start, end) {
    const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
    return t * t * (3 - 2 * t);
  }

  function getOrBuildSceneEntry(sceneId) {
    if (sceneCache.has(sceneId)) return sceneCache.get(sceneId);

    const group = new THREE.Group();
    const refs = {};

    if (sceneId === "uc-1") {
      const island = new THREE.Group();
      island.position.set(0.22, 0.74, 0);
      island.add(new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.08, 0.78), mats.woodLight));
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.62, 0.68), mats.woodDark);
      cab.position.y = -0.35;
      island.add(cab);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.1, 12), mats.npcAccent);
      foot.position.set(-0.5, -0.69, 0.28);
      island.add(foot);
      group.add(island);
      refs.island = island;
      refs.foot = foot;
    } else if (sceneId === "uc-2") {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 0.12), mats.wallMat);
      wall.position.set(0, 1.1, -0.45);
      group.add(wall);

      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.065, 0.24), mats.woodDark);
      shelf.position.set(0, 1.32, -0.28);
      group.add(shelf);
      refs.shelf = shelf;

      const stool = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.56, 0.36), mats.npcDark);
      stool.position.set(-0.22, 0.28, 0.54);
      group.add(stool);
      const drill = new THREE.Group();
      const dBody = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.18, 12), mats.npcAccent);
      dBody.rotation.z = Math.PI / 2;
      const dHandle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.13, 0.045), mats.npcDark);
      dHandle.position.set(-0.03, -0.08, 0);
      drill.add(dBody, dHandle);
      drill.position.set(-0.22, 0.65, 0.54);
      group.add(drill);
      refs.drill = drill;
    } else if (sceneId === "uc-3") {
      // Eave support post, wall top-plate beam & offset king-post stud (zero z-fighting with rafter!)
      const eavePost = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.75, 0.14), mats.woodDark);
      eavePost.position.set(0.65, 0.375, -0.15);
      group.add(eavePost);

      const kingPost = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.58, 0.12), mats.woodDark);
      kingPost.position.set(-0.48, 0.79, -0.28);
      group.add(kingPost);

      const beam = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.09, 0.14), mats.woodDark);
      beam.position.set(0.04, 0.705, -0.15);
      group.add(beam);

      // Reference Rafter A (45.0 deg ghost timber shown when Relative Tare REL is active)
      const refPivot = new THREE.Group();
      refPivot.position.set(0.65, 0.75, -0.29);
      refPivot.rotation.z = (-45 * Math.PI) / 180;
      const refRafter = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.11, 0.1), mats.woodRef);
      refRafter.position.set(-0.62, 0.055, 0);
      refPivot.add(refRafter);
      refPivot.visible = false;
      group.add(refPivot);
      refs.refPivot = refPivot;

      const rafterPivot = new THREE.Group();
      rafterPivot.position.set(0.65, 0.75, -0.15);
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.11, 0.12), mats.woodLight);
      rafter.position.set(-0.62, 0.055, 0);
      rafterPivot.add(rafter);
      group.add(rafterPivot);
      refs.rafterPivot = rafterPivot;
    } else if (sceneId === "uc-4") {
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.92), mats.woodLight);
      table.position.set(0, 0.78, 0);
      table.rotation.z = (1.0 * Math.PI) / 180; // Exact +1.0 deg table slope matching lesson decoder!
      group.add(table);

      const legs = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.74, 0.74), mats.npcDark);
      legs.position.set(0, 0.37, 0);
      group.add(legs);

      const g1Arrow = createArrow3D(mats.yellowGlow, 0.52);
      const g2Arrow = createArrow3D(mats.cyanGlow, 0.52);
      const sumArrow = createArrow3D(mats.greenGlow, 0.68);
      const arrows = new THREE.Group();
      arrows.add(g1Arrow, g2Arrow, sumArrow);
      arrows.position.set(0, 0.827, -0.37);
      group.add(arrows);
      refs.guides = arrows;
      refs.table = table;
      refs.g1Arrow = g1Arrow;
      refs.g2Arrow = g2Arrow;
      refs.sumArrow = sumArrow;
    } else if (sceneId === "uc-5") {
      const house = new THREE.Group();
      house.position.set(0, 0, -2.2);
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 0.25), mats.wallMat);
      base.position.y = 0.675;
      house.add(base);

      const roofL = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.09, 0.3), mats.woodLight);
      roofL.position.set(-0.54, 1.66, 0);
      roofL.rotation.z = 0.46;
      const roofR = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.09, 0.3), mats.woodLight);
      roofR.position.set(0.54, 1.66, 0);
      roofR.rotation.z = -0.46;
      house.add(roofL, roofR);

      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.45, 0.11), mats.wallTrim);
      post.position.set(1.35, 0.725, 0.2);
      house.add(post);
      group.add(house);

      const frustum = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.5, 4, 1, true), mats.frustumCyan);
      frustum.rotation.x = Math.PI / 2;
      group.add(frustum);
      refs.frustum = frustum;
    } else if (sceneId === "uc-6") {
      const cornerGroup = new THREE.Group();
      cornerGroup.position.set(0, 0, -0.95);

      const wallA = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.08), mats.wallMat);
      wallA.position.set(-0.68, 1.1, 0);
      const trimA = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.11, 0.12), mats.wallTrim);
      trimA.position.set(-0.68, 2.12, 0.03);
      cornerGroup.add(wallA, trimA);

      const wallBPivot = new THREE.Group();
      const wallB = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.08), mats.wallMat);
      wallB.position.set(0.68, 1.1, 0);
      const trimB = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.11, 0.12), mats.wallTrim);
      trimB.position.set(0.68, 2.12, 0.03);
      wallBPivot.add(wallB, trimB);
      cornerGroup.add(wallBPivot);
      group.add(cornerGroup);

      const frustum = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.45, 4, 1, true), mats.frustumCyan);
      group.add(frustum);

      refs.wallBPivot = wallBPivot;
      refs.frustum = frustum;
    } else if (sceneId === "uc-7") {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 0.1), mats.wallMat);
      wall.position.set(0, 1.0, -0.55);
      group.add(wall);

      const cabLeft = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.0, 0.32), mats.woodDark);
      cabLeft.position.set(-0.62, 1.25, -0.36);
      const cabRight = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.0, 0.32), mats.woodDark);
      cabRight.position.set(0.62, 1.25, -0.36);
      group.add(cabLeft, cabRight);

      const card = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.115, 0.008), mats.cardMat);
      card.position.set(-0.46, 1.36, -0.195);
      group.add(card);

      const refBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, 0.018), mats.yellowGlow);
      refBar.position.set(-0.46, 1.26, -0.19);
      const spanBar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.022, 0.022), mats.greenGlow);
      spanBar.position.set(0, 1.16, -0.19);
      group.add(refBar, spanBar);

      refs.cabLeft = cabLeft;
      refs.cabRight = cabRight;
      refs.card = card;
      refs.refBar = refBar;
      refs.spanBar = spanBar;
    } else if (sceneId === "uc-8") {
      const joist = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 0.22), mats.woodLight);
      joist.position.set(0, 2.28, -0.1);
      group.add(joist);

      const ladder = new THREE.Group();
      ladder.position.set(0, 0, 0.1);
      for (const sx of [-0.24, 0.24]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.35, 0.07), mats.metalMat);
        rail.position.set(sx, 0.65, 0);
        rail.rotation.x = -0.12;
        ladder.add(rail);
      }
      for (let r = 0; r < 3; r++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.035, 0.14), mats.metalMat);
        step.position.set(0, 0.32 + r * 0.34, 0.04 - r * 0.04);
        ladder.add(step);
      }
      group.add(ladder);

      const wave1 = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 8, 28), mats.ringWave);
      const wave2 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.01, 8, 28), mats.ringWave);
      refs.guides = new THREE.Group();
      refs.guides.add(wave1, wave2);
      group.add(refs.guides);
      refs.wave1 = wave1;
      refs.wave2 = wave2;
      refs.fingerDir = [];
      refs.palmDir = [];
    } else if (sceneId === "uc-9") {
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.09, 0.95), mats.wallMat);
      ramp.position.set(0, 0.26, -0.1);
      ramp.rotation.z = 0.083;
      group.add(ramp);

      const landing = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.46, 0.95), mats.wallMat);
      landing.position.set(1.55, 0.23, -0.1);
      group.add(landing);

      const pins = [];
      for (let i = 0; i < 3; i++) {
        const px = -0.85 + i * 0.85;
        const py = 0.34 + (i - 1) * 0.072;
        const marker = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 14), mats.greenGlow);
        marker.position.set(px, py, 0.28);
        group.add(marker);
        pins.push(marker);
      }
      refs.ramp = ramp;
      refs.pins = pins;
    } else if (sceneId === "uc-10") {
      const deck = new THREE.Group();
      deck.position.set(0.2, 0.55, 0);
      for (let i = -3; i <= 3; i++) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.055, 0.14), mats.woodLight);
        plank.position.set(0, 0, i * 0.155);
        deck.add(plank);
      }
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.5, 1.0), mats.woodDark);
      frame.position.y = -0.27;
      deck.add(frame);
      group.add(deck);

      const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 18), mats.yellowGlow);
      sunOrb.position.set(1.8, 2.5, -1.2);
      group.add(sunOrb);

      refs.deck = deck;
      refs.sunOrb = sunOrb;
    }

    const entry = { group, refs };
    sceneCache.set(sceneId, entry);
    return entry;
  }

  function activateSceneGeometry(sceneId) {
    while (stageProps.children.length > 0) {
      stageProps.remove(stageProps.children[0]);
    }
    resetNpcPose();
    const entry = getOrBuildSceneEntry(sceneId);
    stageProps.add(entry.group);
    activeRefs = entry.refs;
  }

  function applySceneFrame() {
    const id = state.sceneId;
    const uKey = UNITS[state.unitIdx];
    const unitLabel = tStr(UNIT_STR_KEYS[uKey], "DEG °");
    let readout = "";
    let tone = "safe";
    let coach = "";
    let chip = "";

    syncSliderProgressCss();

    // Apply the breath before solving reaches to keep the hands on their targets.
    npc.torso.position.y = 0.08 + (state.playing ? 0.004 * Math.sin(state.playClock * 1.65) : 0);

    if (id === "uc-1") {
      const rawDeg = state.sliderVal / 10;
      const bumpErr = state.mistake ? 1.8 : 0;
      const dispR = rawDeg + bumpErr;
      const dispP = Number((rawDeg * (2 / 3)).toFixed(1));
      const isLvl = Math.abs(dispR) <= 0.5 && Math.abs(dispP) <= 0.5;

      if (activeRefs.island) {
        activeRefs.island.rotation.z = (-rawDeg * Math.PI) / 180;
        activeRefs.island.rotation.x = (dispP * Math.PI) / 180;
        activeRefs.foot.position.y = -0.69 + rawDeg * 0.008;
      }

      phone.group.position.set(0.22, 0.804, 0.02);
      phone.group.rotation.set((dispP * Math.PI) / 180, 0, (-rawDeg * Math.PI) / 180, "XYZ");

      kneelNpc(-0.855, 0.315);
      npc.root.rotation.y = 1.94;
      // Shift weight over the supporting hand and drop the working shoulder.
      npc.torso.rotation.set(0.86, 0, 0.69, "ZXY");
      aimNpcHeadAt(0.22, 0.79, 0.02);
      // Follow the adjusting foot while keeping the fingers below the cabinet lip.
      activeRefs.foot.getWorldPosition(_px);
      reachNpcArmTo(
        npc.rightArm, _px.x - 0.038, _px.y + 0.068 - 0.0067 * rawDeg, _px.z + 0.117,
        [0.28, -1, -0.6], forward
      );
      _px.set(-0.54, 0.077 - 0.001 * rawDeg, -0.068);
      activeRefs.island.localToWorld(_px);
      reachNpcArmTo(npc.leftArm, _px.x, _px.y, _px.z, [1, 0, -0.45], down);

      const pStr = formatAngleUnit(dispP, uKey);
      const rStr = formatAngleUnit(dispR, uKey);
      readout = `P ${pStr}  |  R ${rStr}`;
      tone = isLvl && !state.mistake ? "safe" : "tilted";
      coach = state.mistake
        ? tStr("c1Err")
        : isLvl
          ? tStr("c1Ok")
          : tStr("c1Tilt");
      chip = `2D · ${readout}`;
      drawPhoneHUD({
        kind: "bullseye",
        unitLabel,
        p: dispP,
        r: dispR,
        pStr,
        rStr,
        warnBanner: state.mistake ? "+1.8° BUMP ERROR" : "",
      });
    } else if (id === "uc-2") {
      const rawR = state.sliderVal / 10;
      const btnErr = state.mistake ? 1.4 : 0;
      const liveR = rawR + btnErr;
      const shownR = state.locked ? state.lockedRoll : liveR;
      const isLvl = Math.abs(shownR) <= 0.5;

      if (activeRefs.shelf) {
        activeRefs.shelf.rotation.z = (-rawR * Math.PI) / 180;
      }

      // Rest phone long edge flush on top of the walnut shelf (tilts +1.4 deg when side-button mistake is active)
      placePhoneOnSlopedEdge(0, 1.32, -0.28, rawR, -0.06, 0.0325, 0.025, btnErr);

      const rRad = (rawR * Math.PI) / 180;
      npc.root.position.set(-0.49, 0, 0.17);
      faceNpcToward(-0.08, -0.26);
      const lock = state.poseBlend ?? Number(state.locked);
      npc.torso.rotation.set(0.08 + 0.14 * lock, 0, 0.33 * lock, "ZXY");
      reachNpcArmTo(
        npc.leftArm,
        -0.38 * Math.cos(rRad),
        1.246 + 0.38 * Math.sin(rRad),
        -0.19, [0.62, 0.04, -1], up
      );

      // Sweep the free hand clear of the shelf while turning to the drill.
      const { x, y, z } = phone.group.position;
      const arc = 4 * lock * (1 - lock);
      aimNpcHeadAt(x - (x + 0.18) * lock, y + (0.85 - y) * lock, z + (0.44 - z) * lock);
      reachNpcArmTo(
        npc.rightArm,
        (x - 0.14 * Math.cos(rRad)) * (1 - lock) - 0.25 * lock + 0.15 * arc,
        (y + 0.14 * Math.sin(rRad)) * (1 - lock) + 0.704 * lock + 0.1 * arc,
        -0.178 + 0.693 * lock + 0.08 * arc,
        [0.6 - 0.3 * lock + 0.32 * arc, 0.7 - 1.2 * lock, 1.2 * lock - 0.2 - 0.54 * arc],
        [0, -lock, lock - 1]
      );

      readout = `${state.locked ? "HOLD " : ""}P ${fmtNum(0.2, 1)}°  |  R ${fmtNum(shownR, 1)}°`;
      tone = isLvl && !state.mistake ? "safe" : "tilted";
      coach = state.mistake
        ? tStr("c2Err")
        : state.locked
          ? tStr("c2Lock")
          : isLvl
            ? tStr("c2Ok")
            : tStr("c2Tilt");
      chip = `R ${fmtNum(shownR, 1)}°`;
      drawPhoneHUD({
        kind: "vials",
        locked: state.locked,
        badge: state.locked ? tStr("hudLocked", "HOLD LOCKED") : "",
        warnBanner: state.mistake ? "+1.4° SIDE BUTTON" : "",
        unitLabel: tStr("uDeg", "DEG °"),
        p: 0.2,
        r: shownR,
        pStr: `${fmtNum(0.2, 1)}°`,
        rStr: `${fmtNum(shownR, 1)}°`,
      });
    } else if (id === "uc-3") {
      const deg = state.sliderVal;
      const isRel = state.mistake;
      const dispDeg = isRel ? deg - 45 : deg;
      const snapped = Math.abs(deg - 45) <= 0.5 || (isRel && Math.abs(dispDeg) <= 0.5);

      if (activeRefs.rafterPivot) {
        activeRefs.rafterPivot.rotation.z = (-deg * Math.PI) / 180;
      }
      if (activeRefs.refPivot) {
        activeRefs.refPivot.visible = isRel;
      }

      // Rest phone flat long edge 100% tangent & flush along the top face of the pitched rafter (0 clipping)
      const rad = (deg * Math.PI) / 180;
      const sinR = Math.sin(rad);
      const cosR = Math.cos(rad);
      placePhoneOnSlopedEdge(0.65, 0.75, -0.15, deg, 0.54, 0.11, 0.012);

      // Plant the boots. Follow the moving contact by pivoting at the waist.
      npc.root.position.set(0.051, 0, 0.235);
      npc.root.rotation.y = 2.67;
      const turn = Math.atan2(phone.group.position.x - npc.root.position.x, phone.group.position.z - npc.root.position.z) - npc.root.rotation.y;
      npc.torso.rotation.set(0.47 - 0.18 * sinR, turn, 0.32 * sinR, "YXZ");
      aimNpcHeadAt(phone.group.position.x, phone.group.position.y, phone.group.position.z);

      // Left hand grips & pitches the Douglas-fir rafter up-slope; right hand steadies the phone on the rafter
      reachNpcArmTo(
        npc.leftArm,
        0.65 - 0.78 * cosR + 0.035 * sinR,
        0.75 + 0.78 * sinR + 0.035 * cosR,
        -0.039, [0.48, sinR * 1.5 - 0.47, -0.06], forward
      );
      reachNpcArmTo(
        npc.rightArm,
        phone.group.position.x + 0.174 * cosR + 0.006 * sinR,
        phone.group.position.y - 0.174 * sinR + 0.006 * cosR,
        -0.113, [0.42 * sinR, 0.42 * cosR, -1], [-cosR, sinR, 0], 0.68
      );

      const formatted = formatAngleUnit(dispDeg, uKey);
      readout = `${isRel ? "REL " : ""}${formatted} (🎯 ${fmtNum(45, 1)}°)`;
      tone = snapped ? "safe" : "target";
      coach = isRel ? tStr("c3Rel") : snapped ? tStr("c3Ok") : tStr("c3Move");
      chip = `360° · ${formatted}`;
      drawPhoneHUD({
        kind: "protractor",
        isRel,
        snapped,
        angle: deg,
        relDeg: dispDeg,
        centerText: formatted,
        subText: isRel ? `REL ${formatted}` : `TILT ${formatted}`,
      });
    } else if (id === "uc-4") {
      const t = state.sliderVal / 100;
      const yawSpin = smoothProgress(t, 0.2, 0.8) * Math.PI;

      phone.group.scale.set(1.85, 1.85, 1.85);
      phone.bump.scale.set(1.4, 2.2, 1.4);
      phone.group.position.set(0, 0.888, 0);
      // Compose world table slope (+1.0 deg) * local 180 deg spin * camera-bump tilt (+1.6 deg)
      _qTable.setFromAxisAngle(_axisZ, (1.0 * Math.PI) / 180);
      _qSpin.setFromAxisAngle(_axisY, yawSpin);
      _qBump.setFromAxisAngle(_axisZ, (1.6 * Math.PI) / 180);
      phone.group.quaternion.copy(_qTable).multiply(_qSpin).multiply(_qBump);

      npc.root.position.set(-0.86, 0, 0.31);
      faceNpcToward(0, 0);
      npc.torso.rotation.x = 0.58;
      aimNpcHeadAt(0, 0.89, 0);
      // Lift the fingers as the long corners of the phone swing through.
      const handHeight = 0.917 + 0.048 * (smoothProgress(t, 0.2, 0.32) - smoothProgress(t, 0.68, 0.8));
      reachNpcArmTo(npc.leftArm, -0.3, handHeight, -0.16, across, down);
      reachNpcArmTo(npc.rightArm, -0.242, handHeight, 0.2, across, down);

      if (activeRefs.g1Arrow) {
        activeRefs.g1Arrow.position.x = -0.18;
        activeRefs.g1Arrow.rotation.z = -0.09;
        activeRefs.g2Arrow.visible = t > 0.72 && !state.mistake;
        activeRefs.g2Arrow.position.x = 0.18;
        activeRefs.g2Arrow.rotation.z = -0.01;
        activeRefs.sumArrow.visible = t >= 0.9 && !state.mistake;
        activeRefs.sumArrow.rotation.z = -0.05;
      }

      if (state.mistake) {
        readout = `ERR: +${fmtNum(1.0, 1)}°`;
        tone = "tilted";
        coach = tStr("c4Err");
      } else if (t < 0.25) {
        readout = `STEP 1/2 · P: +${fmtNum(2.6, 1)}° (+${fmtNum(1.0, 1)}° + +${fmtNum(1.6, 1)}°)`;
        tone = "warning";
        coach = tStr("c4S1");
      } else if (t < 0.88) {
        readout = `180° (${Math.round((yawSpin * 180) / Math.PI)}°)`;
        tone = "target";
        coach = tStr("c4Spin");
      } else {
        readout = `DONE · g1 + g2 → ${fmtNum(0.0, 1)}° (+${fmtNum(1.6, 2)}°)`;
        tone = "safe";
        coach = tStr("c4Done");
      }
      chip = `180° · ${t >= 0.88 && !state.mistake ? "0.0°" : "STEP 1–2"}`;
      const calStep = t < 0.25 ? 1 : t < 0.88 ? 2 : 3;
      const liveRawP = 1.6 + 1.0 * Math.cos(yawSpin);
      drawPhoneHUD({
        kind: "wizard",
        warn: state.mistake,
        step: state.mistake ? 1 : calStep,
        badge: state.mistake ? "+1.0° ERR" : calStep === 1 ? "STEP 1/2" : calStep === 2 ? "STEP 2/2" : "DONE",
        stepTitle: state.mistake
          ? "Quick Zero on Sloped Table"
          : calStep === 1
            ? "Step 1: Place on flat surface"
            : calStep === 2
              ? "Step 2: Rotate 180° in place"
              : "Calibration Complete!",
        stepSub: state.mistake
          ? "Baked +1.0° table slope into zero!"
          : calStep === 1
            ? "Hold steady and tap Record Step 1"
            : calStep === 2
              ? "Same spot, flipped 180° — cancels slope"
              : "True zero saved (g1 + g2)",
        rawLine:
          calStep === 3 && !state.mistake
            ? `Offsets: P +${fmtNum(1.6, 2)}° | R ${fmtNum(0.0, 2)}°`
            : `Live Raw: P +${fmtNum(liveRawP, 1)}° | R ${fmtNum(0.0, 1)}°`,
        ctaText: calStep === 1 ? "Record Step 1" : calStep === 2 ? "Record Step 2" : "Done",
        p: calStep === 3 && !state.mistake ? 0 : liveRawP,
        r: calStep === 3 && !state.mistake ? 0 : 1.0,
        pStr: calStep === 3 && !state.mistake ? "0.0°" : `+${fmtNum(liveRawP, 1)}°`,
        rStr: calStep === 3 && !state.mistake ? "0.0°" : `+${fmtNum(1.0, 1)}°`,
      });
    } else if (id === "uc-5") {
      const roll = state.mistake ? 0.0 : state.sliderVal / 2;
      const frozen = state.mistake;
      const ovLabel = tStr(AR_OVERLAY_KEYS[state.overlayIdx], "RETICLE");

      const rollRad = (roll * Math.PI) / 180;
      phone.group.position.set(0, 1.44, 0.38);
      _px.set(Math.cos(rollRad), Math.sin(rollRad), 0);
      _py.set(0, 0, 1);
      _pz.set(Math.sin(rollRad), -Math.cos(rollRad), 0);
      _mPhone.makeBasis(_px, _py, _pz);
      phone.group.quaternion.setFromRotationMatrix(_mPhone);

      npc.root.position.set(0, 0, 0.85);
      faceNpcToward(0, -2.2);
      aimNpcHeadAt(0, 1.48, 0.38);
      gripPhone(npc.leftArm);
      gripPhone(npc.rightArm);

      if (activeRefs.frustum) {
        activeRefs.frustum.position.set(0, 1.46, -0.88);
        activeRefs.frustum.rotation.set(-Math.PI / 2, 0, (roll * Math.PI) / 180);
      }

      const stateTag = frozen ? tStr("hudFrozen", "FROZEN") : "SIGHT";
      readout = `${stateTag} · ${ovLabel} · R ${fmtNum(roll, 1)}°`;
      tone = Math.abs(roll) <= 0.5 ? "safe" : frozen ? "warning" : "target";
      coach = frozen ? tStr("c5Frozen") : tStr("c5Live");
      chip = `AR · ${ovLabel}`;
      drawPhoneHUD({
        forceCameraDark: true,
        kind: "ar",
        frozen,
        badge: frozen ? tStr("hudFrozen", "FROZEN") : `SIGHT · ${ovLabel}`,
        overlayIdx: state.overlayIdx,
        r: roll,
        footer: `P ${fmtNum(26.6, 1)}°  |  R ${fmtNum(roll, 1)}°`,
      });
    } else if (id === "uc-6") {
      const trueCorner = state.sliderVal + 0.4;
      const skewErr = state.mistake ? 6.8 : 0;
      const measured = trueCorner + skewErr;
      const miter = measured / 2;
      const sawScale = Math.abs(90 - miter);

      if (activeRefs.wallBPivot) {
        activeRefs.wallBPivot.rotation.y = ((trueCorner - 90) * Math.PI) / 180;
      }

      const skew = state.poseBlend ?? Number(state.mistake);
      const npcX = 0.88 * skew;
      // Two side steps, planting one boot as the other clears the floor.
      const stride = (skew * 2) % 1;
      const weight = Math.sin(Math.PI * stride) ** 2;
      npc.root.position.set(npcX, -0.034 * weight, 0.72);
      for (const leg of [npc.leftLeg, npc.rightLeg]) {
        const start = leg === npc.rightLeg ? 0 : 0.5;
        const step = smoothProgress(stride, start, start + 0.5);
        const bend = 0.32 * Math.sin(Math.PI * step);
        const spread = (stride - step) * 0.59;
        leg.hip.rotation.set(-bend, 0, spread, "ZXY");
        leg.knee.rotation.x = 2 * bend;
        leg.ankle.rotation.set(-bend, 0, -spread, "XYZ");
      }
      faceNpcToward(0, -0.95);
      const aimYaw = npc.root.rotation.y;
      aimNpcHeadAt(0, 2.08, -0.95);

      const fwdX = Math.sin(aimYaw);
      const fwdZ = Math.cos(aimYaw);
      const phX = npcX + fwdX * 0.38;
      const phY = 1.54 + npc.root.position.y;
      const phZ = 0.72 + fwdZ * 0.38;
      phone.group.position.set(phX, phY, phZ);
      phone.group.rotation.set(Math.PI / 2 - 0.32, aimYaw - Math.PI, 0, "YXZ");

      gripPhone(npc.leftArm);
      gripPhone(npc.rightArm);

      if (activeRefs.frustum) {
        activeRefs.frustum.material = state.mistake ? mats.frustumWarn : mats.frustumCyan;
        activeRefs.frustum.position.set(npcX * 0.45, 1.84, -0.32);
        activeRefs.frustum.rotation.set(-Math.PI / 2 + 0.32, 0, -0.52 * skew);
      }

      readout = state.halfMiter
        ? `${fmtNum(measured, 1)}°  |  ½: ${fmtNum(miter, 1)}° (90°−½ = ${fmtNum(sawScale, 1)}°)`
        : `${fmtNum(measured, 1)}°  (180°−θ = ${fmtNum(180 - measured, 1)}°)`;
      tone = state.mistake ? "tilted" : "safe";
      coach = state.mistake ? tStr("c6Err") : tStr("c6Ok");
      chip = `OPTICAL · ${fmtNum(measured, 1)}°`;
      drawPhoneHUD({
        forceCameraDark: true,
        kind: "optical-angle",
        badge: state.mistake ? tStr("hudParallax", "HOLD LENS PARALLEL!") : "",
        angle: measured,
        showMiter: state.halfMiter,
        warn: state.mistake,
      });
    } else if (id === "uc-7") {
      const trueMm = state.sliderVal;
      const gapMeters = (trueMm / 132) * 0.56;
      if (activeRefs.cabLeft) {
        activeRefs.cabLeft.position.x = -(gapMeters / 2 + 0.28);
        activeRefs.cabRight.position.x = gapMeters / 2 + 0.28;
        activeRefs.spanBar.scale.x = gapMeters / 0.6;
      }

      const cardZ = -0.195 + 0.235 * (state.poseBlend ?? Number(state.mistake));
      if (activeRefs.card) {
        activeRefs.card.position.z = cardZ;
        activeRefs.refBar.position.z = cardZ + 0.005;
      }

      phone.group.position.set(0.16, 1.35, 0.28);
      phone.group.rotation.set(Math.PI / 2, 0, 0);

      npc.root.position.set(-0.1, 0, 0.47);
      npc.root.rotation.y = 3;
      npc.torso.rotation.x = 0.14;
      aimNpcHeadAt(0.16, 1.35, 0.28);
      gripPhone(npc.rightArm);
      reachNpcArmTo(npc.leftArm, -0.38, 1.34, cardZ + 0.09, [-0.3, 0.72, -1], forward);

      const measuredMm = state.mistake ? trueMm * 0.71 : trueMm;
      const impStr = formatSixteenths(measuredMm);
      const metStr =
        measuredMm < 99.95 ? `${fmtNum(measuredMm, 1)} mm` : `${fmtNum(measuredMm / 10, 1)} cm`;
      const primary = state.tapeMetric ? metStr : impStr;
      const secondary = state.tapeMetric ? impStr : metStr;

      readout = `${primary}  (${secondary}) · 85.6 mm`;
      tone = state.mistake ? "tilted" : "safe";
      coach = state.mistake ? tStr("c7Err") : tStr("c7Ok");
      chip = `TAPE · ${primary}`;
      drawPhoneHUD({
        forceCameraDark: true,
        kind: "optical-tape",
        badge: state.mistake ? tStr("hudCoplanar", "NOT COPLANAR!") : "",
        primaryText: primary,
        subText: `${fmtNum(measuredMm / 25.4, 2)}"  •  ${metStr}`,
        refPill: state.tapeMetric ? "Ref: 85.6 mm" : "Ref: 3 3/8\"",
        tapeUnitPill: state.tapeMetric ? "Metric" : "in (1/16\")",
        warn: state.mistake,
      });
    } else if (id === "uc-8") {
      const pct = state.sliderVal;
      const latchAt = DWELL_LATCH_THRESHOLDS[state.dwellIdx] || 60;
      const latched = pct >= latchAt;
      const lowerAt = Math.min(92, latchAt + 22);
      const lowered = pct >= lowerAt;

      // Stand on the lower tread so the cap clears the joist at full reach.
      npc.root.position.set(0, 0.3375, 0.253);
      npc.root.rotation.y = Math.PI - 0.16;

      // Pull straight off the joist before rotating the top edge toward the eyes.
      const travel = Math.max(0, Math.min(1, (pct - latchAt) / (lowerAt - latchAt)));
      const drop = travel * travel * (3 - 2 * travel);
      const turn = Math.max(0, (travel - 0.18) / 0.82);
      const tilt = turn * turn * (3 - 2 * turn);
      const { position, rotation, quaternion } = phone.group;
      position.set(0.06, 2.166 - 0.346 * drop, -0.1 - 0.12 * drop);
      rotation.set(Math.PI + (1.43 - Math.PI) * tilt, -0.16 * tilt, 0, "YXZ");
      aimNpcHeadAt(position.x, position.y, position.z);

      // Relax the wrist around the fingertips as the screen turns upright.
      _px.set(0.075, 0.076 + 0.001 * tilt, 0.025 + 0.02 * tilt).applyQuaternion(quaternion).add(position);
      _py.set(-0.895, -0.43, 0.105 - 0.24 * tilt).applyQuaternion(quaternion).toArray(activeRefs.fingerDir);
      _pz.set(0.33 + 0.14 * tilt, -0.8, -0.52).applyQuaternion(quaternion).toArray(activeRefs.palmDir);
      reachNpcArmTo(npc.rightArm, _px.x, _px.y, _px.z, activeRefs.fingerDir, activeRefs.palmDir, 1.3, -0.25);
      reachNpcArmTo(npc.leftArm, -0.301, 1.31, 0.066, [0, -1, -0.45], across);

      const showWaves = latched || state.mistake;
      if (activeRefs.wave1) {
        activeRefs.wave1.visible = showWaves;
        activeRefs.wave2.visible = showWaves;
        // Let the pulses turn with the screen, staying below the joist.
        activeRefs.wave1.position.copy(position);
        activeRefs.wave2.position.copy(position);
        activeRefs.wave1.rotation.set((1 - tilt) * Math.PI / 2, rotation.y, 0, "YXZ");
        activeRefs.wave2.rotation.copy(activeRefs.wave1.rotation);
        const pulse = 0.05 * Math.cos(pct * Math.PI / 10);
        activeRefs.wave1.scale.setScalar(1 + pulse);
        activeRefs.wave2.scale.setScalar(1 - pulse);
      }

      const dwellLabel = tStr(DWELL_KEYS[state.dwellIdx], "1.2s");
      if (state.mistake) {
        readout = `VOICE · ${fmtNum(0.0, 1)}°`;
        tone = "target";
        coach = tStr("c8Vol");
      } else if (!latched) {
        readout = `${tStr("hudHolding", "HOLDING…")} (${dwellLabel})`;
        tone = "warning";
        coach = tStr("c8HoldTpl").replace("{d}", dwellLabel);
      } else if (!lowered) {
        readout = tStr("hudAutoHold", "AUTO-HOLD • 0.0°");
        tone = "safe";
        coach = tStr("c8Latch");
      } else {
        readout = `${tStr("hudAutoHold", "AUTO-HOLD • 0.0°")} ✓`;
        tone = "safe";
        coach = tStr("c8Lower");
      }
      chip = `AUTO-HOLD · ${latched ? "0.0°" : dwellLabel}`;
      drawPhoneHUD({
        kind: "autohold",
        latched,
        holdProgress: Math.max(0.08, Math.min(0.95, pct / latchAt)),
        badge: latched ? tStr("hudAutoHold", "AUTO-HOLD • 0.0°") : tStr("hudHolding", "HOLDING…"),
      });
    } else if (id === "uc-9") {
      const pct = state.sliderVal;
      const steepFail = state.mistake;
      const stepIdx = pct < 30 ? 0 : pct < 62 ? 1 : pct < 86 ? 2 : 3;

      if (activeRefs.ramp) {
        activeRefs.ramp.rotation.z = steepFail ? 0.12 : 0.083;
      }
      if (activeRefs.pins) {
        activeRefs.pins.forEach((p, idx) => {
          p.visible = idx <= stepIdx;
          p.material = steepFail && idx === 1 ? mats.orangeGlow : mats.greenGlow;
        });
      }

      // Hold at each sampling point, then move to the next one. The same
      // trajectory works for autoplay and scrubbing in either direction.
      const rampAngle = activeRefs.ramp.rotation.z;
      const station = smoothProgress(pct, 9, 30) + smoothProgress(pct, 41, 62);
      const cpX = (station - 1) * 0.85;
      const phBaseX = cpX + 0.08;
      const phBaseY = 0.26 + 0.045 / Math.cos(rampAngle) + phBaseX * Math.tan(rampAngle);
      const lift = smoothProgress(pct, 68, 89);
      const rise = smoothProgress(pct, 70, 92);
      const shift = Math.sin(Math.PI * station) ** 2;
      kneelNpc(cpX - 0.23, 0.618 + 0.39 * rise, true);
      faceNpcToward(phBaseX, -0.06);
      // Alternate the supporting knee while shuffling along the ramp.
      const stride = Math.PI * 4 * station;
      for (const [leg, side] of [[npc.leftLeg, 1], [npc.rightLeg, -1]]) {
        const bend = 0.13 * Math.max(0, -side * Math.sin(stride)) ** 2;
        leg.hip.rotation.z = side * 0.12 * (1 - Math.cos(stride));
        leg.hip.rotation.x -= bend;
        leg.knee.rotation.x += bend;
      }
      if (rise > 0) riseFromKneel(rise);
      npc.torso.rotation.x = (1.18 - 0.13 * station - 0.08 * shift) * (1 - lift);
      // Pick up the phone and read the report beside the ramp, keeping both
      // hands on its rails throughout the lift and the return to the ground.
      const { position, rotation } = phone.group;
      position.set(
        phBaseX - 0.024 * Math.sin(rampAngle) - 0.18 * lift,
        (phBaseY + 0.024 * Math.cos(rampAngle) + 0.05 * shift) * (1 - lift) + (1.17 + npc.root.position.y) * lift,
        -0.06 + 0.32 * lift + 0.39 * rise
      );
      rotation.set(0.85 * lift, (npc.root.rotation.y - Math.PI) * lift, rampAngle * (1 - lift), "YXZ");
      aimNpcHeadAt(position.x, position.y, position.z);
      // Allow space between the sleeves and apron while rising.
      gripPhone(npc.leftArm, 1 - lift, 1.02);
      gripPhone(npc.rightArm, 1 - lift, 0.65);

      const passWord = tStr("hudPass", "PASS");
      const failWord = tStr("hudFail", "FAIL");
      const midVal = steepFail
        ? `${fmtNum(6.9, 1)}° (${fmtNum(12.1, 1)}% ${failWord})`
        : `${fmtNum(4.6, 1)}° (${fmtNum(8.0, 1)}% ${passWord})`;
      if (stepIdx < 3) {
        const cur =
          stepIdx === 1
            ? midVal
            : stepIdx === 0
              ? `${fmtNum(4.1, 1)}° (${fmtNum(7.2, 1)}% ${passWord})`
              : `${fmtNum(4.2, 1)}° (${fmtNum(7.3, 1)}% ${passWord})`;
        readout = `#${stepIdx + 1}/3: ${cur}`;
        tone = steepFail && stepIdx === 1 ? "tilted" : "safe";
        coach = tStr("c9Walk");
      } else {
        readout = `A4 PDF · 3/3 (${steepFail ? failWord : passWord})`;
        tone = steepFail ? "warning" : "safe";
        coach = tStr("c9Pdf");
      }
      chip = `PDF · ${stepIdx < 3 ? `${stepIdx + 1}/3` : "A4"}`;
      drawPhoneHUD({
        kind: "history",
        showPdf: stepIdx === 3,
        visibleCount: Math.min(3, stepIdx + 1),
        rows: [
          { title: "Bay 1 — Bottom Ramp", txt: `${fmtNum(4.1, 1)}° (${fmtNum(7.2, 1)}% ${passWord})`, ok: true },
          {
            title: "Bay 2 — Mid Ramp",
            txt: steepFail
              ? `${fmtNum(6.9, 1)}° (${fmtNum(12.1, 1)}% ${failWord})`
              : `${fmtNum(4.6, 1)}° (${fmtNum(8.0, 1)}% ${passWord})`,
            ok: !steepFail,
          },
          { title: "Bay 3 — Top Landing", txt: `${fmtNum(4.2, 1)}° (${fmtNum(7.3, 1)}% ${passWord})`, ok: true },
        ],
      });
    } else if (id === "uc-10") {
      const sunPct = state.sliderVal / 100;
      const tiltDeg = state.mistake ? 2.1 : 0.0;
      const tKey = THEME_KEYS[state.themeIdx];
      const pal = PALETTES[tKey];
      const themeName = tStr(pal.nameKey, pal.fallbackName);

      dirLight.intensity = 1.0 + sunPct * 2.4;
      dirLight.position.set(-2.2 + sunPct * 4.8, 2.2 + sunPct * 3.4, 2.2);
      if (activeRefs.sunOrb) {
        activeRefs.sunOrb.position.set(-1.6 + sunPct * 3.4, 1.7 + sunPct * 1.1, -1.2);
      }
      if (activeRefs.deck) {
        activeRefs.deck.rotation.z = (-tiltDeg * Math.PI) / 180;
      }

      phone.group.position.set(0.2, 0.602, 0.02);
      phone.group.rotation.set(0, 0, (-tiltDeg * Math.PI) / 180, "XYZ");

      kneelNpc(-1.03, 0.34);
      faceNpcToward(0.2, 0.02);
      npc.torso.rotation.x = 0.67;
      aimNpcHeadAt(0.2, 0.59, 0.02);
      const deckSlope = Math.tan(tiltDeg * Math.PI / 180);
      reachNpcArmTo(npc.rightArm, -0.24, 0.616 + 0.44 * deckSlope, 0.29, across, down);
      reachNpcArmTo(npc.leftArm, -0.34, 0.616 + 0.54 * deckSlope, -0.06, across, down);

      readout = `${themeName} · ${Math.round(sunPct * 100)}% · R ${fmtNum(tiltDeg, 1)}°`;
      tone = tKey === "cb" ? "target" : tiltDeg === 0 ? "safe" : "warning";
      coach =
        tKey === "cb"
          ? tStr("c10Cb")
          : tKey === "hc"
            ? tStr("c10Hc")
            : tKey === "daylight"
              ? tStr("c10Day")
              : tStr("c10Dark");
      chip = `${themeName} · R ${fmtNum(tiltDeg, 1)}°`;
      drawPhoneHUD({
        kind: "bullseye",
        modeTitle: themeName,
        themeDots: [pal.bgTop, pal.roll, pal.safe],
        unitLabel: "DEG °",
        p: tiltDeg * 0.5,
        r: tiltDeg,
        pStr: `${fmtNum(tiltDeg * 0.5, 1)}°`,
        rStr: `${fmtNum(tiltDeg, 1)}°`,
      });
    }

    if (telemetryVal) {
      telemetryVal.textContent = readout;
      telemetryVal.dataset.tone = tone;
    }
    if (telemetryCoach) telemetryCoach.textContent = coach;
    if (hudChip) hudChip.textContent = chip;

    if (sliderVal && slider) {
      if (id === "uc-1" || id === "uc-2") sliderVal.textContent = `${fmtNum(state.sliderVal / 10, 1)}°`;
      else if (id === "uc-3") sliderVal.textContent = `${fmtNum(state.sliderVal, Number.isInteger(state.sliderVal) ? 0 : 1)}°`;
      else if (id === "uc-5") sliderVal.textContent = `${fmtNum(state.sliderVal / 2, 1)}°`;
      else if (id === "uc-6") sliderVal.textContent = `${fmtNum(state.sliderVal + 0.4, 1)}°`;
      else if (id === "uc-7") {
        sliderVal.textContent = state.tapeMetric
          ? `${fmtNum(state.sliderVal / 10, 1)} cm`
          : formatSixteenths(state.sliderVal);
      } else sliderVal.textContent = `${Math.round(state.sliderVal)}%`;
      slider.setAttribute("aria-valuetext", sliderVal.textContent);
    }
  }

  function setScreenView(active) {
    npc.root.visible = !active;
    if (activeRefs.guides) activeRefs.guides.visible = !active;
  }

  return { activateSceneGeometry, applySceneFrame, setScreenView };
}

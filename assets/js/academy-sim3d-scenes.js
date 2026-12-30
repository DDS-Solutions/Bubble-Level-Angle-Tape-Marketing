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
} from "./academy-sim3d-hud.js?v=20261230d";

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
    placePhoneOnSlopedEdge,
    resetNpcPose,
    scratch: { _px, _py, _pz, _mPhone, _qTable, _qSpin, _qBump, _axisY, _axisZ },
  } = rig;
  const { telemetryVal, telemetryCoach, hudChip, sliderVal, slider } = dom;
  const drawPhoneHUD = (hud) => rawDrawPhoneHUD(hud, state.themeIdx);
  const tStr = (key, fallback = "") => getStrings()(key, fallback);

  const sceneCache = new Map();
  let activeRefs = {};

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
      group.add(g1Arrow, g2Arrow, sumArrow);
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

      const wave1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.012, 8, 28), mats.ringWave);
      const wave2 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.01, 8, 28), mats.ringWave);
      group.add(wave1, wave2);
      refs.wave1 = wave1;
      refs.wave2 = wave2;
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

      npc.root.position.set(-0.64, -0.34, 0.32);
      faceNpcToward(0.04, 0.06);
      npc.leftLeg.hip.rotation.x = -1.25;
      npc.leftLeg.knee.rotation.x = 1.45;
      npc.rightLeg.hip.rotation.x = -0.35;
      npc.rightLeg.knee.rotation.x = 1.55;
      npc.torso.rotation.x = 0.28;
      aimNpcHeadAt(0.22, 0.79, 0.02);
      reachNpcArmTo(npc.rightArm, -0.27, 0.09 + rawDeg * 0.008, 0.28);
      reachNpcArmTo(npc.leftArm, -0.34, 0.76, -0.14);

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
      npc.root.position.set(-0.56, 0, 0.24);
      faceNpcToward(-0.08, -0.26);
      reachNpcArmTo(
        npc.leftArm,
        -0.38 * Math.cos(rRad),
        1.32 + 0.38 * Math.sin(rRad),
        -0.2
      );

      if (state.locked) {
        aimNpcHeadAt(-0.18, 0.85, 0.44);
        reachNpcArmTo(npc.rightArm, -0.24, 0.72, 0.5);
      } else {
        aimNpcHeadAt(phone.group.position.x, phone.group.position.y, phone.group.position.z);
        reachNpcArmTo(
          npc.rightArm,
          phone.group.position.x - 0.14 * Math.cos(rRad),
          phone.group.position.y + 0.14 * Math.sin(rRad),
          -0.21
        );
      }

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

      // Step carpenter smoothly closer as rafter pitches steeper (0..60 deg) so both hands hold steady contact
      npc.root.position.set(-0.22 + 0.22 * sinR, 0, 0.22 - 0.05 * sinR);
      faceNpcToward(phone.group.position.x, -0.14);
      npc.torso.rotation.x = 0.08;
      aimNpcHeadAt(phone.group.position.x, phone.group.position.y, phone.group.position.z);

      // Left hand grips & pitches the Douglas-fir rafter up-slope; right hand steadies the phone on the rafter
      reachNpcArmTo(
        npc.leftArm,
        0.65 - 0.74 * cosR + 0.045 * sinR,
        0.75 + 0.74 * sinR + 0.045 * cosR,
        -0.085
      );
      reachNpcArmTo(
        npc.rightArm,
        phone.group.position.x + 0.12 * cosR + 0.03 * sinR,
        phone.group.position.y - 0.12 * sinR + 0.03 * cosR,
        -0.095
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
      const yawSpin = Math.min(1, Math.max(0, (t - 0.2) / 0.6)) * Math.PI;

      phone.group.scale.set(1.85, 1.85, 1.85);
      phone.bump.scale.set(1.4, 2.2, 1.4);
      phone.group.position.set(0, 0.888, 0);
      // Compose world table slope (+1.0 deg) * local 180 deg spin * camera-bump tilt (+1.6 deg)
      _qTable.setFromAxisAngle(_axisZ, (1.0 * Math.PI) / 180);
      _qSpin.setFromAxisAngle(_axisY, yawSpin);
      _qBump.setFromAxisAngle(_axisZ, (1.6 * Math.PI) / 180);
      phone.group.quaternion.copy(_qTable).multiply(_qSpin).multiply(_qBump);

      npc.root.position.set(-0.76, 0, 0.34);
      faceNpcToward(0, 0);
      npc.torso.rotation.x = 0.22;
      aimNpcHeadAt(0, 0.89, 0);
      reachNpcArmTo(npc.leftArm, -0.28, 0.91, -0.16);
      reachNpcArmTo(npc.rightArm, -0.22, 0.91, 0.2);

      if (activeRefs.g1Arrow) {
        activeRefs.g1Arrow.position.set(-0.18, 0.89, 0);
        activeRefs.g1Arrow.rotation.z = -0.09;
        activeRefs.g2Arrow.visible = t > 0.72 && !state.mistake;
        activeRefs.g2Arrow.position.set(0.18, 0.89, 0);
        activeRefs.g2Arrow.rotation.z = -0.01;
        activeRefs.sumArrow.visible = t >= 0.9 && !state.mistake;
        activeRefs.sumArrow.position.set(0, 0.89, 0);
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
      aimNpcHeadAt(0, 1.54, -2.2);
      reachNpcArmTo(npc.leftArm, -0.085, 1.42, 0.4);
      reachNpcArmTo(npc.rightArm, 0.085, 1.42, 0.4);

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

      const npcX = state.mistake ? 0.88 : 0.0;
      npc.root.position.set(npcX, 0, 0.72);
      faceNpcToward(0, -0.95);
      const aimYaw = npc.root.rotation.y;
      aimNpcHeadAt(0, 2.08, -0.95);

      const fwdX = Math.sin(aimYaw);
      const fwdZ = Math.cos(aimYaw);
      const rightX = Math.cos(aimYaw);
      const rightZ = -Math.sin(aimYaw);
      const phX = npcX + fwdX * 0.38;
      const phY = 1.54;
      const phZ = 0.72 + fwdZ * 0.38;
      phone.group.position.set(phX, phY, phZ);
      phone.group.rotation.set(Math.PI / 2 - 0.32, aimYaw - Math.PI, 0, "YXZ");

      // Grip outer left & right phone rails cleanly (rightX = cos(aimYaw) points toward NPC's +X left shoulder)
      reachNpcArmTo(npc.leftArm, phX + rightX * 0.092 - fwdX * 0.014, phY - 0.02, phZ + rightZ * 0.092 - fwdZ * 0.014);
      reachNpcArmTo(npc.rightArm, phX - rightX * 0.092 - fwdX * 0.014, phY - 0.02, phZ - rightZ * 0.092 - fwdZ * 0.014);

      if (activeRefs.frustum) {
        activeRefs.frustum.material = state.mistake ? mats.frustumWarn : mats.frustumCyan;
        activeRefs.frustum.position.set(npcX * 0.45, 1.84, -0.32);
        activeRefs.frustum.rotation.set(-Math.PI / 2 + 0.32, 0, state.mistake ? -0.52 : 0);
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

      const cardZ = state.mistake ? 0.04 : -0.195;
      if (activeRefs.card) {
        activeRefs.card.position.z = cardZ;
        activeRefs.refBar.position.z = cardZ + 0.005;
      }

      phone.group.position.set(0.16, 1.35, 0.28);
      phone.group.rotation.set(Math.PI / 2, 0, 0);

      npc.root.position.set(0.1, 0, 0.72);
      faceNpcToward(-0.06, -0.2);
      aimNpcHeadAt(0.0, 1.34, -0.19);
      reachNpcArmTo(npc.rightArm, 0.2, 1.33, 0.3);
      reachNpcArmTo(npc.leftArm, -0.37, 1.34, Math.max(-0.08, cardZ + 0.05));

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
      const lowered = pct >= Math.min(92, latchAt + 22);

      // Stand cleanly on ladder rung 2 (y = 0.66) with boots resting flush on step
      npc.root.position.set(0, 0.68, 0.04);
      npc.root.rotation.y = Math.PI - 0.16;

      if (lowered) {
        phone.group.position.set(0.06, 1.82, -0.22);
        phone.group.rotation.set(0.62, -0.16, 0, "YXZ");
        aimNpcHeadAt(0.06, 1.82, -0.22);
        reachNpcArmTo(npc.rightArm, 0.11, 1.8, -0.2);
      } else {
        phone.group.position.set(0.06, 2.166, -0.1);
        phone.group.rotation.set(Math.PI, 0, 0, "XYZ");
        aimNpcHeadAt(0.06, 2.166, -0.1);
        reachNpcArmTo(npc.rightArm, 0.08, 2.135, -0.09, 0.35, 0.22);
      }
      reachNpcArmTo(npc.leftArm, -0.24, 1.36, -0.02);

      const showWaves = latched || state.mistake;
      if (activeRefs.wave1) {
        activeRefs.wave1.visible = showWaves;
        activeRefs.wave2.visible = showWaves;
        activeRefs.wave1.position.copy(phone.group.position);
        activeRefs.wave2.position.copy(phone.group.position);
        const pulse = 1 + ((pct % 20) / 20) * 0.45;
        activeRefs.wave1.scale.set(pulse, pulse, pulse);
        activeRefs.wave2.scale.set(pulse * 1.15, pulse * 1.15, pulse * 1.15);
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

      const rampAngle = steepFail ? 0.12 : 0.083;
      if (stepIdx < 3) {
        const cpX = -0.85 + stepIdx * 0.85;
        const phBaseX = cpX + 0.08;
        const phBaseY = 0.26 + 0.045 / Math.cos(rampAngle) + phBaseX * Math.tan(rampAngle);
        phone.group.position.set(
          phBaseX - 0.024 * Math.sin(rampAngle),
          phBaseY + 0.024 * Math.cos(rampAngle),
          -0.06
        );
        phone.group.rotation.set(0, 0, rampAngle, "XYZ");

        npc.root.position.set(cpX - 0.24, -0.34, 0.52);
        faceNpcToward(phBaseX, -0.06);
        npc.leftLeg.hip.rotation.x = -1.2;
        npc.leftLeg.knee.rotation.x = 1.42;
        npc.rightLeg.hip.rotation.x = -0.38;
        npc.rightLeg.knee.rotation.x = 1.52;
        npc.torso.rotation.x = 0.34;
        aimNpcHeadAt(phone.group.position.x, phone.group.position.y, phone.group.position.z);
        reachNpcArmTo(npc.rightArm, phBaseX - 0.04, phBaseY + 0.04, 0.05);
        reachNpcArmTo(npc.leftArm, cpX - 0.16, phBaseY + 0.03, 0.26);
      } else {
        npc.root.position.set(1.48, 0.46, -0.12);
        npc.root.rotation.y = -0.42;
        phone.group.position.set(1.34, 1.56, 0.18);
        phone.group.rotation.set(0.62, -0.42, 0, "YXZ");
        aimNpcHeadAt(1.34, 1.56, 0.18);
        reachNpcArmTo(npc.leftArm, 1.41, 1.53, 0.21);
        reachNpcArmTo(npc.rightArm, 1.27, 1.53, 0.15);
      }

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

      npc.root.position.set(-0.6, -0.26, 0.34);
      faceNpcToward(0.2, 0.02);
      npc.leftLeg.hip.rotation.x = -1.15;
      npc.leftLeg.knee.rotation.x = 1.38;
      npc.rightLeg.hip.rotation.x = -0.35;
      npc.rightLeg.knee.rotation.x = 1.46;
      npc.torso.rotation.x = 0.28;
      aimNpcHeadAt(0.2, 0.59, 0.02);
      reachNpcArmTo(npc.rightArm, 0.02, 0.6, 0.14);
      reachNpcArmTo(npc.leftArm, -0.28, 0.59, -0.12);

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
      else if (id === "uc-3") sliderVal.textContent = `${state.sliderVal}°`;
      else if (id === "uc-5") sliderVal.textContent = `${fmtNum(state.sliderVal / 2, 1)}°`;
      else if (id === "uc-6") sliderVal.textContent = `${fmtNum(state.sliderVal + 0.4, 1)}°`;
      else if (id === "uc-7") {
        sliderVal.textContent = state.tapeMetric
          ? `${fmtNum(state.sliderVal / 10, 1)} cm`
          : formatSixteenths(state.sliderVal);
      } else sliderVal.textContent = `${state.sliderVal}%`;
      slider.setAttribute("aria-valuetext", sliderVal.textContent);
    }
  }

  return { activateSceneGeometry, applySceneFrame };
}

/**
 * DDS Level: Angle & Tape — 3D Workshop Materials, Human Craftsperson NPC & Phone Hardware Rigs
 */

import { ARM_UPPER_LEN, ARM_FORE_LEN, createCraftsmanNPC } from "./academy-sim3d-craftsman.js?v=20261230f";

export function createRigSystem(THREE, { screenMat, dirLight }) {
  const mats = {
    npcDark: new THREE.MeshStandardMaterial({ color: 0x181e27, roughness: 0.65, metalness: 0.15 }),
    npcAccent: new THREE.MeshStandardMaterial({ color: 0xff5722, roughness: 0.35, metalness: 0.22 }),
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

  const npc = createCraftsmanNPC(THREE, mats);
  const neckPivot = npc.headGroup.position.clone();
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
    _vRel.subVectors(_vTarget, neckPivot);
    const safeZ = Math.max(0.08, _vRel.z);
    const lookYaw = Math.atan2(_vRel.x, safeZ);
    const yaw = Math.max(-0.78, Math.min(0.78, lookYaw * 0.8));
    const horiz = Math.hypot(_vRel.x, safeZ);
    // In +Z-forward local space, negative X rotation pitches gaze UP, positive pitches gaze DOWN
    const lookPitch = -Math.atan2(_vRel.y - 0.088, horiz);
    const pitch = Math.max(-0.76, Math.min(0.62, lookPitch * (lookPitch < 0 ? 1 : 0.78)));
    const roll = -0.09 * yaw - 0.68 * npc.torso.rotation.z;
    npc.headGroup.rotation.set(pitch, yaw, roll, "YXZ");
    // The neck flexes forward as the head tips down. Leave room for the
    // jaw above the collar and always measure from the same neutral pivot.
    const tuck = Math.max(0, pitch);
    npc.headGroup.position.copy(neckPivot);
    npc.headGroup.position.y += 0.046 * tuck + 0.014 * Math.abs(roll);
    npc.headGroup.position.z += 0.033 * tuck;

    // Let the eyes finish the turn while keeping the irises inside the lids.
    for (const { iris } of npc.eyes) {
      iris.position.x = Math.max(-0.004, Math.min(0.004, (lookYaw - yaw) * 0.014));
      iris.position.y = Math.max(-0.002, Math.min(0.002, (pitch - lookPitch) * 0.012));
    }
  }

  const handX = new THREE.Vector3();
  const handY = new THREE.Vector3();
  const handZ = new THREE.Vector3();
  const wrist = new THREE.Quaternion();
  const grip = new THREE.Vector3();

  // Solve for the wrist behind the palm, then express the desired world-space
  // hand orientation in the forearm's local frame. Fingers point along -Y.
  function reachNpcArmTo(arm, wx, wy, wz, fingers, palm, elbowOut = 0.42, elbowBack = -0.28) {
    handY.fromArray(fingers).normalize().negate();
    handZ.fromArray(palm).normalize();
    handX.crossVectors(handY, handZ).normalize();
    handZ.crossVectors(handX, handY);
    wrist.setFromRotationMatrix(_mTgt.makeBasis(handX, handY, handZ));
    _vTarget.set(wx, wy, wz).addScaledVector(handY, 0.062);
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
    arm.elbow.getWorldQuaternion(arm.hand.quaternion).invert().multiply(wrist);
  }

  // Portrait grips follow both the phone's tilt and its roll in camera lessons.
  const fingerDir = [0, 0, 0];
  const palmDir = [0, 0, 0];
  function gripPhone(arm, flat = 0, elbowOut) {
    const { quaternion, position } = phone.group;
    // Flatten the grip near the ramp so the fingertips clear its surface.
    grip.set(-arm.side * (0.1 + 0.016 * flat), 0.012 + 0.02 * flat, 0.028 + 0.04 * flat).applyQuaternion(quaternion).add(position);
    _py.set(0, -0.54 + 0.39 * flat, -0.84).applyQuaternion(quaternion).toArray(fingerDir);
    _px.set(arm.side, 0, 0).applyQuaternion(quaternion).toArray(palmDir);
    reachNpcArmTo(arm, grip.x, grip.y, grip.z, fingerDir, palmDir, elbowOut);
  }

  function kneelNpc(x, z, bothKnees = false) {
    // The rear boot points back while the forward sole stays flat on the grid.
    npc.root.position.set(x, -0.36, z);
    const { leftLeg, rightLeg } = npc;
    rightLeg.hip.rotation.x = -0.2;
    rightLeg.knee.rotation.x = 1.856;
    rightLeg.ankle.rotation.x = 0.8;
    leftLeg.hip.rotation.x = bothKnees ? -0.2 : -1.471;
    leftLeg.knee.rotation.x = bothKnees ? 1.856 : 1.471;
    leftLeg.ankle.rotation.x = bothKnees ? 0.8 : 0;
  }

  function standNpc() {
    npc.torso.rotation.set(0, 0, 0, "ZXY");
    for (const leg of [npc.leftLeg, npc.rightLeg]) {
      leg.hip.rotation.set(0, 0, 0);
      leg.knee.rotation.set(0, 0, 0);
      leg.ankle.rotation.set(0, 0, 0);
    }
  }

  function riseFromKneel(t) {
    // Roll from the toe onto the sole. Follow the changing leg height instead
    // of lifting the whole rig independently of the knee and ankle hinges.
    const hip = -0.2 * (1 - t) - 0.48 * Math.sin(Math.PI * t);
    const shin = 1.656 * (1 - t);
    const boot = 2.456 * (1 - t);
    const toe = Math.max(
      0.071 * Math.cos(boot) + 0.172 * Math.sin(boot),
      0.006 * Math.cos(boot) + 0.161 * Math.sin(boot)
    );
    npc.root.position.y = 0.4 * Math.cos(hip) + 0.349 * Math.cos(shin) + toe - 0.82;
    for (const leg of [npc.leftLeg, npc.rightLeg]) {
      leg.hip.rotation.x = hip;
      leg.knee.rotation.x = shin - hip;
      leg.ankle.rotation.x = boot - shin;
    }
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
    standNpc();
    npc.torso.position.y = 0.08;
    npc.headGroup.position.copy(neckPivot);
    npc.headGroup.rotation.set(0, 0, 0, "YXZ");
    for (const { iris, lids } of npc.eyes) {
      iris.position.set(0, 0, 0);
      lids.scale.y = 1;
    }
    for (const arm of [npc.leftArm, npc.rightArm]) {
      arm.shoulder.rotation.set(0, 0, 0);
      arm.elbow.rotation.set(0, 0, 0);
      arm.hand.rotation.set(0, 0, 0);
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
    gripPhone,
    kneelNpc,
    riseFromKneel,
    placePhoneOnSlopedEdge,
    resetNpcPose,
    scratch: { _px, _py, _pz, _mPhone, _qTable, _qSpin, _qBump, _axisY, _axisZ },
  };
}

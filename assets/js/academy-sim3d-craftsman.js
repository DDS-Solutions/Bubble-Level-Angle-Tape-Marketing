/**
 * Shared craftsperson model. Dimensions are in metres, +Z is forward.
 * Each moving joint owns its geometry, so posing needs no per-frame mesh edits.
 */
export const ARM_UPPER_LEN = 0.305;
export const ARM_FORE_LEN = 0.265;

export function createCraftsmanNPC(THREE, { npcAccent, npcDark }) {
  const fabric = (color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });
  const mats = {
    npcAccent,
    npcDark,
    npcSkin: fabric(0xf1ad82, 0.59),
    npcSkinShade: fabric(0xcb7655, 0.67),
    npcHair: fabric(0x392720),
    beard: fabric(0x50352b),
    lip: fabric(0x9e4c3e),
    eyeWhite: fabric(0xfff8eb, 0.36),
    iris: fabric(0x70452a, 0.28),
    pupil: fabric(0x180f0c, 0.24),
    catchLight: new THREE.MeshBasicMaterial({ color: 0xfff8e9 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xc1ebff, transparent: true, opacity: 0.13, roughness: 0.14, depthWrite: false,
    }),
    npcShirt: fabric(0x386da2),
    npcShirtLight: fabric(0x608fbc),
    undershirt: fabric(0xede2c9),
    npcPants: fabric(0x34435b),
    npcDenimLight: fabric(0x465875),
    npcBoots: fabric(0x94512e, 0.58),
    npcLeatherLight: fabric(0xb87341, 0.64),
    npcBelt: fabric(0x583326, 0.56),
    apron: fabric(0xc08345),
    pocket: fabric(0xad6836),
    npcStitch: fabric(0xeab779),
    npcBrass: new THREE.MeshStandardMaterial({ color: 0xf6bc62, roughness: 0.38, metalness: 0.42 }),
    cap: fabric(0x254568),
    capSeam: fabric(0x385b80),
  };

  function part(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function oval(parent, material, x, y, z, rx, ry, rz) {
    const mesh = part(parent, new THREE.SphereGeometry(1, 16, 10), material, x, y, z);
    mesh.scale.set(rx, ry, rz);
    return mesh;
  }

  // Reuse the slim Three.js build's plane grid. Wrap the last column onto the
  // first for seamless normals, or leave open for panels such as the apron.
  function surface(parent, material, rows, columns, sample, wrap = true) {
    const geometry = new THREE.PlaneGeometry(1, 1, columns - 1, rows - 1);
    const { position } = geometry.attributes;
    const indices = [];
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < columns; j++) {
        const k = i * columns + j;
        position.setXYZ(k, ...sample(i, j / (wrap ? columns : columns - 1)));
        if (i === 0 || (!wrap && j === columns - 1)) continue;
        const next = i * columns + ((j + 1) % columns);
        indices.push(k - columns, next - columns, k, next - columns, next, k);
      }
    }
    if (wrap) {
      const top = (rows - 1) * columns;
      for (let j = 1; j < columns - 1; j++) {
        indices.push(0, j + 1, j, top, top + j, top + j + 1);
      }
    }
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return part(parent, geometry, material);
  }

  // Cross sections from bottom to top, with optional offsets for muscle and bone.
  function loft(parent, material, rings, segments = 20, power = 1) {
    const curve = (v) => Math.sign(v) * Math.abs(v) ** power;
    return surface(parent, material, rings.length, segments, (i, u) => {
      const [y, rx, rz, z = 0, x = 0] = rings[i];
      const a = u * Math.PI * 2;
      return [x + rx * curve(Math.sin(a)), y, z + rz * curve(Math.cos(a))];
    });
  }

  // Bake soft contact shadows under the brim, collar and rolled sleeves once.
  // The simulator can keep using its single lighting pass on mobile.
  function shadeRings(mesh, levels) {
    const { geometry } = mesh;
    const colors = geometry.attributes.position.clone();
    const columns = colors.count / levels.length;
    for (let i = 0; i < colors.count; i++) {
      const shade = levels[Math.floor(i / columns)];
      colors.setXYZ(i, shade, shade, shade);
    }
    geometry.setAttribute("color", colors);
    mesh.material = mesh.material.clone();
    mesh.material.vertexColors = true;
  }

  // Sweep a narrow tube along a seam, frame or facial contour.
  function stroke(parent, material, radius, points) {
    const path = points.map((p) => new THREE.Vector3(...p));
    const along = new THREE.Vector3();
    const normal = new THREE.Vector3(0, 0, 1);
    const across = new THREE.Vector3();
    return surface(parent, material, path.length, 8, (i, u) => {
      if (u === 0) {
        along.subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]).normalize();
        if (Math.abs(along.dot(normal)) > 0.99) normal.set(0, 1, 0);
        across.crossVectors(along, normal).normalize();
        normal.crossVectors(across, along);
      }
      const a = u * Math.PI * 2;
      const r = Array.isArray(radius) ? radius[i] : radius;
      return path[i].clone().addScaledVector(across, r * Math.sin(a)).addScaledVector(normal, r * Math.cos(a)).toArray();
    });
  }

  const root = new THREE.Group();
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.88;
  root.add(pelvis);
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  pelvis.add(torso);

  loft(pelvis, mats.npcPants, [
    [-0.107, 0.108, 0.074, -0.006], [-0.086, 0.146, 0.109, -0.01],
    [-0.041, 0.16, 0.123, -0.012], [0.022, 0.16, 0.116], [0.087, 0.148, 0.108],
  ], 24, 0.82);
  loft(pelvis, mats.npcBelt, [
    [0.027, 0.161, 0.119], [0.032, 0.166, 0.125], [0.071, 0.16, 0.12], [0.077, 0.156, 0.117],
  ], 24, 0.8);
  part(pelvis, new THREE.BoxGeometry(0.063, 0.042, 0.013), mats.npcBrass, 0, 0.052, 0.124);
  part(pelvis, new THREE.BoxGeometry(0.045, 0.026, 0.015), mats.npcBelt, 0, 0.052, 0.125);
  const pouch = loft(pelvis, mats.pocket, [
    [-0.078, 0.024, 0.052], [-0.063, 0.039, 0.066], [0.028, 0.036, 0.071],
    [0.039, 0.038, 0.071], [0.045, 0.029, 0.063],
  ], 16, 0.56);
  pouch.position.set(-0.174, 0.006, 0);
  pouch.rotation.z = -0.12;
  part(pouch, new THREE.BoxGeometry(0.008, 0.024, 0.125), mats.npcBelt, -0.035, 0.025, 0);
  for (const s of [-1, 1]) oval(pouch, mats.npcBrass, -0.04, 0.026, s * 0.046, 0.003, 0.005, 0.005);

  // A slight arch at the waist, full chest and sloping trapezius under the collar.
  const shirt = loft(torso, mats.npcShirt, [
    [-0.045, 0.127, 0.091], [0.001, 0.15, 0.111], [0.029, 0.161, 0.121],
    [0.046, 0.155, 0.117], [0.083, 0.16, 0.121], [0.15, 0.159, 0.119],
    [0.245, 0.178, 0.128, 0.003], [0.318, 0.195, 0.135, 0.004],
    [0.366, 0.203, 0.127], [0.397, 0.205, 0.113, -0.004],
    [0.426, 0.195, 0.094, -0.011], [0.448, 0.157, 0.082, -0.014],
    [0.471, 0.087, 0.064, -0.012], [0.474, 0.056, 0.048],
  ], 28, 0.88);
  shadeRings(shirt, [0.5, 0.64, 0.9, 0.78, 0.94, 1, 1, 1, 0.96, 0.88, 0.8, 0.75, 0.62, 0.5]);
  const neck = loft(torso, mats.npcSkin, [
    [0.422, 0.068, 0.062], [0.474, 0.056, 0.053, 0.003],
    [0.514, 0.054, 0.054, 0.008], [0.555, 0.065, 0.062, 0.012],
  ]);
  shadeRings(neck, [0.55, 0.88, 0.66, 0.54]);
  loft(torso, mats.undershirt, [
    [0.371, 0.003, 0.004, 0.126], [0.41, 0.046, 0.017, 0.088],
    [0.432, 0.052, 0.022, 0.071], [0.458, 0.066, 0.044, 0.028], [0.467, 0.065, 0.058, 0.003],
  ]);
  loft(torso, mats.npcShirtLight, [
    [0.428, 0.086, 0.077, -0.009], [0.46, 0.078, 0.077, -0.012],
    [0.483, 0.069, 0.072, -0.012],
  ]);

  // A sewn bib follows the curve of the chest. The straps continue over the
  // shoulders and down the back so the outfit reads in reverse camera views.
  function panel(material, rows) {
    return surface(torso, material, rows.length, 15, (i, u) => {
      const [y, halfWidth, depth, falloff] = rows[i];
      const t = u * 2 - 1;
      return [t * halfWidth, y, depth - t * t * falloff];
    }, false);
  }
  panel(mats.apron, [
    [0.011, 0.146, 0.134, 0.058], [0.09, 0.139, 0.134, 0.05],
    [0.188, 0.124, 0.137, 0.032], [0.264, 0.101, 0.145, 0.018], [0.346, 0.1, 0.145, 0.018],
  ]);
  panel(mats.pocket, [
    [0.065, 0.081, 0.14, 0.014], [0.082, 0.103, 0.143, 0.023],
    [0.18, 0.103, 0.149, 0.022], [0.192, 0.103, 0.151, 0.022],
  ]);
  stroke(torso, mats.npcStitch, 0.0016, [[-0.1, 0.182, 0.13], [-0.05, 0.182, 0.146], [0, 0.182, 0.152], [0.05, 0.182, 0.146], [0.1, 0.182, 0.13]]);
  stroke(torso, mats.npcStitch, 0.0015, [[0.03, 0.067, 0.141], [0.03, 0.18, 0.149]]);
  part(torso, new THREE.BoxGeometry(0.014, 0.102, 0.009), mats.npcAccent, -0.058, 0.216, 0.143).rotation.z = 0.09;
  part(torso, new THREE.ConeGeometry(0.007, 0.018, 8), mats.npcStitch, -0.063, 0.275, 0.143).rotation.z = 0.09;

  const strap = [
    [0.32, 0.079, 0.139], [0.368, 0.086, 0.127], [0.407, 0.102, 0.099],
    [0.433, 0.108, 0.076], [0.453, 0.11, 0.05], [0.47, 0.11, -0.012],
    [0.46, 0.11, -0.067], [0.44, 0.11, -0.09], [0.41, 0.105, -0.11],
    [0.363, 0.092, -0.129], [0.3, 0.07, -0.137], [0.21, 0.015, -0.132],
    [0.11, -0.066, -0.121], [0.055, -0.098, -0.113], [0.0, -0.118, -0.09],
  ];
  for (const s of [-1, 1]) {
    surface(torso, mats.npcBelt, strap.length, 3, (i, u) => {
      const [y, x, z] = strap[i];
      const offset = (u - 0.5) * 0.032;
      return [x * s + offset, y, z - offset * s * x * 4 * Math.sign(z)];
    }, false);
    oval(torso, mats.npcBrass, s * 0.079, 0.339, 0.14, 0.009, 0.009, 0.004);
    const collar = loft(torso, mats.npcShirtLight, [
      [0.377, 0.004, 0.004, 0.121, s * 0.059], [0.417, 0.036, 0.013, 0.091, s * 0.056],
      [0.457, 0.029, 0.012, 0.061, s * 0.051], [0.476, 0.014, 0.012, 0.026, s * 0.061],
    ], 12, 0.75);
    collar.position.z = 0.006;
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.523, 0.013);
  headGroup.rotation.order = "YXZ";
  torso.add(headGroup);

  // A single continuous profile from chin to skull, with a recessed eye line.
  const profile = [
    [-0.029, 0.028, 0.031, 0.054], [-0.022, 0.048, 0.053, 0.044],
    [-0.006, 0.064, 0.069, 0.032], [0.014, 0.077, 0.079, 0.021],
    [0.035, 0.083, 0.086, 0.016], [0.055, 0.088, 0.093, 0.009],
    [0.069, 0.092, 0.098, 0.005], [0.086, 0.092, 0.097, 0.002],
    [0.098, 0.092, 0.098, 0.001], [0.114, 0.094, 0.103, 0.001],
    [0.134, 0.095, 0.103], [0.159, 0.089, 0.098, -0.003],
    [0.188, 0.07, 0.077, -0.005], [0.206, 0.034, 0.046],
  ];
  const face = loft(headGroup, mats.npcSkin, profile, 40, 0.84);
  shadeRings(face, [0.6, 0.7, 0.85, 0.9, 0.92, 1, 1, 0.87, 0.81, 0.92, 0.64, 0.54, 0.5, 0.5]);

  // Short beard follows the jaw, dipping below the lip and rising to the ears.
  surface(headGroup, mats.beard, 7, 40, (i, u) => {
    const a = u * 2 * Math.PI;
    const cheek = Math.abs(Math.sin(a));
    const y = -0.034 + i / 6 * (0.048 + 0.058 * cheek ** 2.3);
    const j = Math.max(1, profile.findIndex(([height]) => height >= y));
    const low = profile[j - 1];
    const high = profile[j];
    const t = Math.max(0, (y - low[0]) / (high[0] - low[0]));
    const lerp = (k) => low[k] + (high[k] - low[k]) * t;
    const trim = Math.cos(a) < -0.32 ? -0.005 : i === 6 ? 0.001 : 0.004;
    const curve = (v) => Math.sign(v) * Math.abs(v) ** 0.84;
    return [(lerp(1) + trim) * curve(Math.sin(a)), y, lerp(3) + (lerp(2) + trim) * curve(Math.cos(a))];
  });

  loft(headGroup, mats.npcSkin, [
    [0.048, 0.009, 0.009, 0.105], [0.054, 0.017, 0.014, 0.112],
    [0.062, 0.016, 0.017, 0.113], [0.073, 0.012, 0.014, 0.108],
    [0.096, 0.009, 0.01, 0.101], [0.113, 0.012, 0.007, 0.099],
  ], 16);
  stroke(headGroup, mats.lip, [0.001, 0.0035, 0.004, 0.0035, 0.001], [
    [-0.025, 0.029, 0.1], [-0.014, 0.024, 0.102], [0, 0.023, 0.103],
    [0.014, 0.024, 0.102], [0.025, 0.029, 0.1],
  ]);
  stroke(headGroup, mats.npcHair, [0.001, 0.0017, 0.0015, 0.0017, 0.001], [
    [-0.026, 0.031, 0.099], [-0.016, 0.028, 0.103], [0, 0.027, 0.105],
    [0.016, 0.028, 0.103], [0.026, 0.031, 0.099],
  ]);

  const eyes = [];
  for (const s of [-1, 1]) {
    stroke(headGroup, mats.beard, [0.002, 0.006, 0.005, 0.001], [
      [0, 0.04, 0.102], [s * 0.012, 0.039, 0.103], [s * 0.023, 0.037, 0.099], [s * 0.033, 0.025, 0.095],
    ]);
    oval(headGroup, mats.npcSkinShade, s * 0.01, 0.053, 0.121, 0.004, 0.0024, 0.003);
    const ear = oval(headGroup, mats.npcSkin, s * 0.091, 0.076, -0.001, 0.015, 0.03, 0.019);
    ear.rotation.z = -s * 0.22;
    oval(headGroup, mats.npcSkinShade, s * 0.102, 0.077, 0.003, 0.005, 0.017, 0.011);
    oval(headGroup, mats.npcSkin, s * 0.1, 0.067, 0.012, 0.006, 0.01, 0.007);

    // Fit the lids to the sloping face. Move only the iris and its highlight.
    const socket = new THREE.Group();
    socket.position.set(s * 0.036, 0.088, 0.094);
    socket.rotation.y = s * 0.275;
    headGroup.add(socket);
    const lids = new THREE.Group();
    socket.add(lids);
    oval(lids, mats.eyeWhite, 0, 0, 0, 0.018, 0.0098, 0.006);
    const eye = new THREE.Group();
    lids.add(eye);
    eyes.push({ lids, iris: eye });
    oval(eye, mats.iris, 0, 0, 0.0045, 0.0086, 0.0088, 0.0032);
    oval(eye, mats.pupil, 0, 0, 0.0068, 0.0051, 0.0055, 0.002);
    oval(eye, mats.catchLight, -0.0024, 0.0026, 0.0085, 0.0019, 0.0019, 0.0009);
    stroke(lids, mats.npcHair, [0.0007, 0.0016, 0.0019, 0.0016, 0.001], [
      [-0.018, 0, 0.001], [-0.011, 0.007, 0.003], [0, 0.009, 0.003],
      [0.011, 0.007, 0.003], [0.018, 0, 0.001],
    ]);
    stroke(socket, mats.npcHair, [0.003, 0.0056, 0.0052, 0.0035, 0.001], [
      [-s * 0.021, 0.023, 0.003], [-s * 0.013, 0.025, 0.006], [s * 0.004, 0.028, 0.006],
      [s * 0.015, 0.026, 0.005], [s * 0.024, 0.02, 0.001],
    ]);

    // Clear wraparound lenses with a light brow bar, hinged arms and nose pads.
    const lens = loft(socket, mats.glass, [
      [-0.02, 0.017, 0.001], [-0.017, 0.026, 0.0015], [-0.009, 0.03, 0.0015],
      [0.012, 0.031, 0.0015], [0.017, 0.026, 0.001],
    ], 16, 0.74);
    lens.position.z = 0.017;
    stroke(socket, mats.npcDark, 0.0021, [
      [-s * 0.029, 0.015, 0.016], [0, 0.017, 0.017], [s * 0.028, 0.016, 0.016],
      [s * 0.032, 0.01, 0.016], [s * 0.031, -0.008, 0.016], [s * 0.025, -0.017, 0.016],
      [s * 0.014, -0.02, 0.016], [-s * 0.016, -0.02, 0.016], [-s * 0.026, -0.016, 0.016],
      [-s * 0.03, 0.002, 0.016], [-s * 0.029, 0.015, 0.016],
    ]);
    stroke(headGroup, mats.npcDark, 0.0034, [
      [s * 0.07, 0.099, 0.102], [s * 0.087, 0.099, 0.079],
      [s * 0.099, 0.1, 0.024], [s * 0.098, 0.097, -0.012],
    ]);
  }
  stroke(headGroup, mats.npcDark, 0.0024, [
    [-0.012, 0.096, 0.117], [0, 0.1, 0.119], [0.012, 0.096, 0.117],
  ]);

  // Recessed hairline at the temples, close crop at the nape. Keep the forehead clear.
  surface(headGroup, mats.npcHair, 5, 36, (i, u) => {
    const a = u * Math.PI * 2;
    const front = Math.cos(a);
    const base = 0.023 + 0.13 * Math.max(0, Math.min(1, front + 0.36));
    const y = base + (0.17 - base) * i / 4;
    const r = Math.sqrt(1 - ((y - 0.106) / 0.145) ** 2);
    return [0.101 * r * Math.sin(a), y, 0.109 * r * front - 0.004];
  });
  const cap = new THREE.Group();
  cap.position.set(0, 0.127, -0.003);
  cap.rotation.x = -0.145;
  headGroup.add(cap);
  const crown = [
    [-0.005, 0.101, 0.112], [0.008, 0.103, 0.115], [0.034, 0.101, 0.113],
    [0.054, 0.094, 0.106], [0.074, 0.077, 0.088], [0.09, 0.049, 0.055], [0.098, 0.012, 0.016],
  ];
  loft(cap, mats.cap, crown, 32);
  for (let j = 0; j < 6; j++) {
    const a = (j + 0.5) * Math.PI / 3;
    stroke(cap, mats.capSeam, 0.0013, crown.map(([y, x, z]) => [x * Math.sin(a), y, z * Math.cos(a)]));
  }
  oval(cap, mats.capSeam, 0, 0.098, 0, 0.013, 0.006, 0.013);
  // Crosswise curvature of a stitched baseball visor.
  const brim = loft(cap, mats.cap, [
    [-0.004, 0.085, 0.06, 0.106], [0, 0.088, 0.064, 0.106], [0.006, 0.086, 0.062, 0.106],
  ], 36, 0.73);
  const brimPos = brim.geometry.attributes.position;
  for (let i = 0; i < brimPos.count; i++) {
    brimPos.setY(i, brimPos.getY(i) + 0.008 - 2.1 * brimPos.getX(i) ** 2);
  }
  brim.geometry.computeVertexNormals();
  const badge = part(cap, new THREE.BoxGeometry(0.048, 0.028, 0.005), mats.npcAccent, 0, 0.046, 0.111);
  badge.rotation.x = -0.34;
  part(badge, new THREE.TorusGeometry(0.008, 0.0017, 6, 16), mats.undershirt, 0, 0, 0.003);
  oval(badge, mats.undershirt, 0, 0, 0.003, 0.003, 0.003, 0.002);

  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.19, 0.403, 0);
    torso.add(shoulder);

    // A continuous sleeve from the shoulder cap to the folds above the roll.
    const sleeve = loft(shoulder, mats.npcShirt, [
      [-ARM_UPPER_LEN + 0.03, 0.045, 0.047],
      [-0.226, 0.053, 0.055, 0.002],
      [-0.209, 0.056, 0.059, -0.002],
      [-0.198, 0.051, 0.054, 0.001],
      [-0.178, 0.055, 0.06, 0.004],
      [-0.116, 0.058, 0.067, 0.003],
      [-0.066, 0.066, 0.068],
      [-0.02, 0.071, 0.071],
      [0.015, 0.065, 0.066],
      [0.04, 0.051, 0.051],
      [0.056, 0.028, 0.03],
      [0.06, 0.009, 0.01],
    ], 16);
    shadeRings(sleeve, [0.56, 0.83, 1, 0.78, 1, 1, 1, 0.98, 0.96, 0.92, 0.88, 0.84]);
    const cuff = loft(shoulder, mats.npcShirtLight, [
      [0.014, 0.043, 0.044],
      [0.017, 0.054, 0.055],
      [0.026, 0.057, 0.058],
      [0.045, 0.058, 0.06, 0.001],
      [0.049, 0.055, 0.056],
      [0.054, 0.058, 0.059, -0.001],
      [0.068, 0.058, 0.061],
      [0.074, 0.052, 0.054],
    ], 16);
    cuff.position.y = -ARM_UPPER_LEN;
    cuff.rotation.z = side * 0.07;

    const elbow = new THREE.Group();
    elbow.position.y = -ARM_UPPER_LEN;
    shoulder.add(elbow);

    // Offset the elbow point back and the forearm muscle toward the thumb.
    const forearm = loft(elbow, mats.npcSkin, [
      [-ARM_FORE_LEN - 0.014, 0.016, 0.013],
      [-ARM_FORE_LEN, 0.026, 0.021],
      [-0.245, 0.027, 0.022],
      [-0.208, 0.028, 0.025],
      [-0.144, 0.036, 0.034, -0.001, -side * 0.003],
      [-0.083, 0.044, 0.043, 0.002, -side * 0.005],
      [-0.047, 0.045, 0.046, 0.002, -side * 0.003],
      [-0.012, 0.042, 0.042, -0.003],
      [0.012, 0.04, 0.036, -0.005],
      [0.031, 0.03, 0.027, -0.004],
      [0.043, 0.012, 0.01],
    ], 16);
    shadeRings(forearm, [0.95, 0.95, 1, 1, 1, 1, 0.96, 0.88, 0.73, 0.64, 0.55]);

    // Wrist pivot, fingertips along -Y, palm facing +Z.
    const hand = new THREE.Group();
    hand.position.y = -ARM_FORE_LEN;
    elbow.add(hand);

    loft(hand, mats.npcSkin, [
      [-0.086, 0.029, 0.01, 0.003],
      [-0.076, 0.036, 0.015, 0.002],
      [-0.057, 0.038, 0.017],
      [-0.033, 0.035, 0.02, 0.001, side * 0.002],
      [-0.009, 0.027, 0.02],
      [0.005, 0.025, 0.02],
      [0.017, 0.018, 0.014],
    ], 14, 0.76);
    loft(hand, mats.npcSkin, [
      [-0.089, 0.004, 0.004, 0.03, side * 0.043],
      [-0.083, 0.01, 0.009, 0.027, side * 0.045],
      [-0.064, 0.011, 0.012, 0.021, side * 0.046],
      [-0.047, 0.014, 0.014, 0.016, side * 0.039],
      [-0.031, 0.017, 0.015, 0.011, side * 0.028],
      [-0.009, 0.011, 0.012, 0.006, side * 0.014],
    ], 10);

    // The ring and little fingers curl farther into the palm than the index.
    const fingers = [
      // length, radius, curl
      [0.067, 0.009, 0.019],
      [0.073, 0.0093, 0.024],
      [0.065, 0.0088, 0.028],
      [0.05, 0.0078, 0.03],
    ];
    for (const [index, [length, radius, curl]] of fingers.entries()) {
      const finger = loft(hand, mats.npcSkin, [
        [-length, radius * 0.35, radius * 0.45, curl],
        [-length + 0.005, radius * 0.79, radius, curl - 0.004],
        [-length * 0.7, radius * 0.87, radius, curl * 0.41],
        [-length * 0.46, radius, radius, curl * 0.14],
        [-length * 0.25, radius * 0.97, radius, 0.001],
        [0.008, radius * 1.13, radius * 1.2],
      ], 8);
      finger.position.set(-side * (index - 1.5) * 0.0175, -0.074, 0.002);
      finger.rotation.z = -side * (index - 1.5) * 0.023;
    }

    return { shoulder, elbow, hand, side };
  }

  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.096, -0.06, 0);
    pelvis.add(hip);

    // Full seat, tapered thigh and a rounded fold over the kneecap.
    // Both trouser pieces extend past the hinge so they meet even on one knee.
    loft(hip, mats.npcPants, [
      [-0.459, 0.022, 0.024, 0.005],
      [-0.445, 0.044, 0.047, 0.006],
      [-0.421, 0.058, 0.062, 0.007],
      [-0.391, 0.063, 0.067, 0.006],
      [-0.345, 0.062, 0.066, 0.002],
      [-0.32, 0.066, 0.071, 0.006],
      [-0.29, 0.065, 0.071, 0.004],
      [-0.175, 0.073, 0.088, 0.004, -side * 0.007],
      [-0.06, 0.081, 0.102, -0.004, -side * 0.014],
      [0.005, 0.084, 0.105, -0.008, -side * 0.018],
      [0.058, 0.068, 0.086, -0.006, -side * 0.018],
    ], 16);

    const knee = new THREE.Group();
    knee.position.y = -0.4;
    hip.add(knee);

    loft(knee, mats.npcPants, [
      [-0.32, 0.045, 0.048],
      [-0.273, 0.054, 0.058, -0.003],
      [-0.255, 0.057, 0.062, -0.001],
      [-0.235, 0.051, 0.057, -0.006],
      [-0.15, 0.06, 0.068, -0.012],
      [-0.103, 0.062, 0.071, -0.011],
      [-0.046, 0.059, 0.062, -0.003],
      [-0.012, 0.062, 0.067, 0.002],
      [0.019, 0.057, 0.059, 0.003],
      [0.046, 0.041, 0.042],
    ], 16);
    loft(knee, mats.npcDenimLight, [
      [-0.3, 0.054, 0.056],
      [-0.296, 0.058, 0.061],
      [-0.271, 0.059, 0.062, -0.002],
      [-0.267, 0.055, 0.059, -0.002],
    ], 16);

    // A separate ankle lets the sole stay planted when the shin leans forward.
    const ankle = new THREE.Group();
    ankle.position.y = -0.349;
    knee.add(ankle);

    // Separate heel and forefoot treads leave the arch clear of the ground.
    loft(ankle, mats.npcDark, [
      [-0.071, 0.049, 0.042, -0.024],
      [-0.055, 0.053, 0.045, -0.024],
    ], 12, 0.62);
    loft(ankle, mats.npcDark, [
      [-0.071, 0.055, 0.06, 0.112],
      [-0.055, 0.06, 0.066, 0.114],
    ], 16, 0.64);
    loft(ankle, mats.npcBelt, [
      [-0.058, 0.059, 0.126, 0.056],
      [-0.047, 0.063, 0.129, 0.056],
      [-0.042, 0.062, 0.128, 0.056],
    ], 20, 0.58);
    loft(ankle, mats.npcBoots, [
      [-0.045, 0.059, 0.124, 0.056],
      [-0.022, 0.059, 0.123, 0.056],
      [-0.006, 0.056, 0.113, 0.048],
      [0.002, 0.054, 0.092, 0.028],
      [0.012, 0.052, 0.075, 0.014],
      [0.032, 0.05, 0.061, 0.003],
      [0.061, 0.05, 0.054],
    ], 20, 0.72);
    loft(ankle, mats.npcLeatherLight, [
      [0.038, 0.051, 0.059],
      [0.044, 0.055, 0.061],
      [0.059, 0.054, 0.058],
      [0.063, 0.05, 0.054],
    ], 16);
    for (const [y, z] of [[0.007, 0.105], [0.017, 0.084], [0.027, 0.071]]) {
      stroke(ankle, mats.npcStitch, 0.0026, [
        [-0.033, y, z - 0.011], [0, y, z], [0.033, y, z - 0.011],
      ]);
    }

    return { hip, knee, ankle };
  }

  return {
    root,
    pelvis,
    torso,
    headGroup,
    eyes,
    leftArm: makeArm(1),
    rightArm: makeArm(-1),
    leftLeg: makeLeg(1),
    rightLeg: makeLeg(-1),
  };
}

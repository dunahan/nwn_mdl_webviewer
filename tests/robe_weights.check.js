// Regression check for nwnRobeWeights() in js/loader.js (not part of the viewer, run with Node):
//   npm install three --no-save
//   node tests/robe_weights.check.js js/loader.js <dir with pmh0.mdl, pmh0_robe001.mdl, pmh0_robe002.mdl>
// The models are Beamdog assets and are not in the repository; point the script at your install.
// Expectations come from the measurements in docs/ROBE_SKINNING.md.
const fs = require('fs'), vm = require('vm'), path = require('path'), THREE = require('three');
const [loaderPath, dir] = [process.argv[2] || 'js/loader.js', process.argv[3] || '.'];

const src = fs.readFileSync(loaderPath, 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = src.indexOf(a); if (i < 0) throw new Error('missing ' + a); return src.slice(i, src.indexOf(b, i) + b.length); };
const i0 = Math.min(...['// Sleeve detection and smoothing', '// Per-vertex weights for a mesh'].map(m => src.indexOf(m)).filter(x => x >= 0));
const code = [cut('function nwnNodeWorldPos', '\n}\n'), cut('const NWN_ROBE_SEGMENTS', '];\n'),
              src.slice(i0, src.indexOf('\nfunction loadFiles(')), ';nwnRobeWeights'].join('\n');
function axisAngleToQuat(ax, ay, az, angle) {
  const len = Math.hypot(ax, ay, az);
  if (len < 1e-6 || Math.abs(angle) < 1e-6) return new THREE.Quaternion(0, 0, 0, 1);
  const s = Math.sin(angle / 2) / len;
  return new THREE.Quaternion(ax * s, ay * s, az * s, Math.cos(angle / 2));
}
const nwnRobeWeights = vm.runInNewContext(code, { THREE, axisAngleToQuat, Math, Array, Map, Set });

function parse(file) {   // nodes with name, parent, position, orientation, verts, faces
  const L = fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r/g, '').split('\n');
  const model = { name: '', nodes: [] };
  for (let i = 0; i < L.length; i++) {
    const t = L[i].trim().split(/\s+/);
    if (t[0] === 'newmodel') model.name = t[1];
    if (t[0] !== 'node') continue;
    const n = { type: t[1], name: t[2], parent: 'NULL', position: [0, 0, 0], orientation: [0, 0, 0, 0], verts: [], faces: [] };
    for (i++; i < L.length; i++) {
      const u = L[i].trim().split(/\s+/);
      if (u[0] === 'endnode') break;
      if (u[0] === 'parent') n.parent = u[1];
      else if (u[0] === 'position') n.position = u.slice(1, 4).map(Number);
      else if (u[0] === 'orientation') n.orientation = u.slice(1, 5).map(Number);
      else if (u[0] === 'verts') for (let j = 0, c = +u[1]; j < c; j++) n.verts.push(L[++i].trim().split(/\s+/).slice(0, 3).map(Number));
      else if (u[0] === 'faces') for (let j = 0, c = +u[1]; j < c; j++) n.faces.push({ v: L[++i].trim().split(/\s+/).slice(0, 3).map(Number) });
    }
    model.nodes.push(n);
  }
  return model;
}

const skel = parse('pmh0.mdl');
const isArm = b => /bicep|forearm|hand/i.test(b);
const arm = w => w.filter(o => isArm(o.bone)).reduce((q, o) => q + o.weight, 0);
let failed = 0;
const expect = (ok, msg) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };

// vertex ids: sleeve = tube vertices that must follow the arm only, skirt = rings beside the cuffs that must not
const cases = {
  pmh0_robe001: { sleeve: [166, 181, 195, 198], skirt: [37, 46, 54] },
  pmh0_robe002: { sleeve: [], skirt: [63, 81, 100] },
};
for (const [file, c] of Object.entries(cases)) {
  const m = parse(file + '.mdl'), node = m.nodes.find(n => n.type === 'trimesh' && n.verts.length > 10);
  const q = axisAngleToQuat(...node.orientation);
  let vs = node.verts.map(v => new THREE.Vector3(...v).applyQuaternion(q).add(new THREE.Vector3(...node.position)));
  const dz = 0.09 - Math.min(...vs.map(v => v.z));   // hem 0.09 above the floor, as nwnRobeFitOffset
  vs = vs.map(v => v.clone().add(new THREE.Vector3(0, 0, dz)));
  const w = nwnRobeWeights(vs, skel, node.faces);

  expect(w.every(ws => ws.length > 0 && Math.abs(ws.reduce((q, o) => q + o.weight, 0) - 1) < 1e-9), file + ': every vertex has weights summing to 1');
  expect(w.every(ws => ws.length <= 4), file + ': at most 4 bones per vertex');
  for (const i of c.sleeve) expect(arm(w[i]) > 0.999, file + ' v' + i + ' (sleeve) uses arm bones only');
  for (const i of c.skirt)  expect(arm(w[i]) < 1e-9, file + ' v' + i + ' (skirt beside a cuff) has no arm weight');
  const leaks = vs.map((v, i) => i).filter(i => arm(w[i]) > 0.5 && vs[i].z < 1.2 && arm(w[i]) < 0.999);
  expect(leaks.length === 0, file + ': no vertex below the elbow is half sleeve' + (leaks.length ? ' (' + leaks.join(',') + ')' : ''));
}
console.log(failed ? failed + ' check(s) failed' : 'all checks passed');
process.exit(failed ? 1 : 0);

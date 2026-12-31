/* ═══════════════════════════════════════════════
   NWN MDL Viewer — File Loader & Supermodel Merge
   ═══════════════════════════════════════════════ */

//  Multi-File Loader  (MDL + textures simultaneously)
// ─────────────────────────────────────────────

  const NWN_BONE_MAP = {
      'chest':  'torso_g',
      'pelvis': 'pelvis_g',
      'belt':   'belt_g1',
      'neck':   'neck_g',
      'head':   'head_g',
      'shol':   'lbicep_g',    // shoulder plate: left shoulder joint
      'shor':   'rbicep_g',    //                 right shoulder joint
      'bicepl': 'lbicep_g',    // upper arm left
      'bicepr': 'rbicep_g',    // upper arm right
      'forel':  'lforearm_g',  // forearm left
      'forer':  'rforearm_g',  // forearm right
      'handl':  'lhand_g',     // hand left
      'handr':  'rhand_g',     // hand right
      'legl':   'lthigh_g',    // thigh left
      'legr':   'rthigh_g',    // thigh right
      'shinl':  'lshin_g',     // shin left
      'shinr':  'rshin_g',     // shin right
      'footl':  'lfoot_g',     // foot left
      'footr':  'rfoot_g',     // foot right*/
      // robe: bone the (rigid) robe FOLLOWS in animations — position comes from the offset, not from this bone.
      // capart.2da attaches robes to "root"; rootdummy is the animated root of the skeleton (pelvis_g would also
      // follow the hip rotation). Unverified in-engine — to revert, set this back to 'pelvis_g'.
      'robe':   'rootdummy',
  };
  
  const NWN_ARM_CHAINS = [
    ['shol', 'bicepl', 'forel', 'handl'],
    ['shor', 'bicepr', 'forer', 'handr'],
  ];

  const NWN_SPINE_GROUPS = [
    ['footl', 'footr'], ['shinl', 'shinr'], ['legl', 'legr'],
    ['pelvis'], ['belt'], ['chest'], ['neck'], ['head'],
  ];

// World position of node `name` inside its own model (NWN space), walking the parent
// chain. Stops (excluding it) at `stopAt`, the model's root node, whose transform the
// scene does not apply either (skeleton root is skipped on merge, robe root is re-placed).
function nwnNodeWorldPos(nodes, name, stopAt) {
  const map = new Map(nodes.map(n => [n.name.toLowerCase(), n]));
  const chain = [];
  for (let n = map.get(name.toLowerCase()); n && chain.length < 64;
       n = map.get((n.parent || '').toLowerCase())) {
    if (n.name.toLowerCase() === stopAt) break;
    chain.unshift(n);
  }
  const m = new THREE.Matrix4(), t = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
  for (const n of chain) {
    t.compose(new THREE.Vector3(...n.position), axisAngleToQuat(...n.orientation), one);
    m.multiply(t);
  }
  return new THREE.Vector3().setFromMatrixPosition(m);
}

// ── Robes ───────────────────────────────────────────────────────────────────
// NEW: parts_robe.2da — row N (= pmh0_robe00N) → Set of body-part keys the engine hides
// ('footr', 'legl', 'chest', …: HIDE<KEY> column = 1). A 2da is configuration, not session
// data: it survives clearSession() and stays until another one is dropped.
let partsRobeTable = null;   // Map<number, Set<string>> | null

function parsePartsRobe2DA(text) {
  const lines = text.replace(/\r/g, '').split('\n').map(l => l.trim()).filter(Boolean);
  const hi = lines.findIndex(l => /(^|\s)HIDEPELVIS(\s|$)/i.test(l));
  if (hi < 0) return null;   // not a parts_robe.2da (e.g. capart.2da)
  const cols  = lines[hi].split(/\s+/).map(c => c.toUpperCase());
  const table = new Map();
  for (const l of lines.slice(hi + 1)) {
    const t  = l.split(/\s+/);
    const nr = parseInt(t[0], 10);
    if (isNaN(nr)) continue;
    const keys = new Set();
    cols.forEach((c, i) => { if (c.startsWith('HIDE') && t[i + 1] === '1') keys.add(c.slice(4).toLowerCase()); });
    table.set(nr, keys);
  }
  return table;
}

// Offset for a rigid robe WITHOUT helper trimeshes (pmh0_robe002, pfh0_robe002): there is no
// bone to anchor on, so the lowest point of the visible mesh decides. Robes authored in floor
// space (pfh0_robe002: lowest z 0.097) need no shift; robes authored around the pelvis
// (pmh0_robe002: lowest z −1.36) are lifted until the hem sits NWN_ROBE_HEM above the floor.
// ponytail: measured on three robes only (hems 0.07–0.11, so ±3 cm); node rotation of the
// mesh is ignored. Upgrade: per-skeleton constant, once a rule from the engine is known.
const NWN_ROBE_HEM = 0.09;
function nwnRobeFitOffset(part) {
  const root = part.name.toLowerCase();
  let minZ = Infinity;
  for (const n of part.nodes) {
    if (n.type !== 'trimesh' || n.render === 0 || n.verts.length === 0) continue;
    const z0 = nwnNodeWorldPos(part.nodes, n.name, root).z;
    for (const v of n.verts) if (z0 + v[2] < minZ) minZ = z0 + v[2];
  }
  if (!isFinite(minZ)) return null;
  return new THREE.Vector3(0, 0, minZ >= -0.05 ? 0 : NWN_ROBE_HEM - minZ);
}

// ── Rigid robes → generated skin weights ────────────────────────────────────
// robe001/002 are plain trimeshes (no weights, no helper links, no robe bone in a_ba), yet in the
// game they follow the whole skeleton. The engine's mechanism is unknown, so rigid robes get
// skin weights generated here and take the same CPU-skinning path as pmh0_robe003.
// Set to false to fall back to the rigid placement (robe root attached to one bone).
const NWN_ROBE_AUTOSKIN = true;

// Body as capsules: [bone, from joint, to joint | [dx,dy,dz] leaf offset, radius in m (human male)].
// A segment's bone is the joint it starts at (that node rotates its children). Radii only decide
// who "owns" a vertex near the body — they are scaled by the skeleton's hip height.
const NWN_ROBE_SEGMENTS = [
  ['torso_g',   'torso_g',   'neck_g',    0.17],
  ['neck_g',    'neck_g',    'head_g',    0.06],
  ['head_g',    'head_g',    'head',      0.11],
  ['pelvis_g',  'pelvis_g',  'lthigh_g',  0.14],
  ['pelvis_g',  'pelvis_g',  'rthigh_g',  0.14],
  ['lthigh_g',  'lthigh_g',  'lshin_g',   0.10],
  ['rthigh_g',  'rthigh_g',  'rshin_g',   0.10],
  ['lshin_g',   'lshin_g',   'lfoot_g',   0.07],
  ['rshin_g',   'rshin_g',   'rfoot_g',   0.07],
  ['lfoot_g',   'lfoot_g',   [0, -0.12, -0.04], 0.06],
  ['rfoot_g',   'rfoot_g',   [0, -0.12, -0.04], 0.06],
  ['lbicep_g',  'lbicep_g',  'lforearm_g', 0.06],
  ['rbicep_g',  'rbicep_g',  'rforearm_g', 0.06],
  ['lforearm_g','lforearm_g','lhand_g',   0.05],
  ['rforearm_g','rforearm_g','rhand_g',   0.05],
  ['lhand_g',   'lhand_g',   [0, 0, -0.10], 0.05],
  ['rhand_g',   'rhand_g',   [0, 0, -0.10], 0.05],
];

// Sleeve detection and smoothing for generated robe weights (see docs/ROBE_SKINNING.md).
// A "share" is the part of a vertex's capsule weight that lies on forearm+hand.
const NWN_ROBE_SLEEVE = {
  shareLo:      0.30,  // share below this: skirt; shareLo..shareHi: blended; above: sleeve
  shareHi:      0.55,
  minGroup:     6,     // connected vertices with share >= shareLo needed for a sleeve (robe001/002: 25-37)
  holeFraction: 0.75,  // a vertex whose neighbours are this much sleeve is sleeve (2 passes; lower creeps to the shoulder)
  follow:       1.0,   // 0..1: how far sleeve vertices follow the arm (0 = sleeves stay rigid on the body)
  smooth:       0.5,   // 0..1: mix of a sleeve vertex's weights with its sleeve neighbours' (0 = off, one pass)
  wristHand:    0.5,   // 0..1: hand part of the pooled forearm+hand weight (0 = cuff follows the forearm only)
};

// Per-vertex weights for a mesh given in skeleton space. Result matches node.vertexWeights:
// [[{bone, weight}, …] per vertex], at most 4 bones.
//   1. Capsule weights: inverse distance to each body capsule surface (power 4), so a vertex
//      inside the torso belongs to the torso alone and one between two legs blends them.
//   2. Sleeve vertices (detected through the mesh, `faces`) take arm bones only, so the hip next to
//      a sleeve cannot pull it into a sheet; the skirt keeps body bones. Arm weights below the elbow
//      fade out for everything that is not sleeve.
//   3. Sleeve weights are smoothed once over the sleeve neighbours (softens the elbow).
// ponytail: geometric guess, not the engine's rule. Without `faces` no sleeve is detected and the
// arms fade out below the elbow. Tuned on pmh0_robe001/002.
function nwnRobeWeights(vertsModel, skeletonModel, faces) {
  const C = NWN_ROBE_SLEEVE;
  const sRoot  = skeletonModel.name.toLowerCase();
  const nameOf = new Map(skeletonModel.nodes.map(n => [n.name.toLowerCase(), n.name]));
  const P = nm => nameOf.has(nm) ? nwnNodeWorldPos(skeletonModel.nodes, nm, sRoot) : null;
  const hip = P('rootdummy');
  const k = hip && hip.z > 0.1 ? hip.z / 1.207 : 1;   // skeleton scale against the human male

  // ── Capsules ──────────────────────────────────────────────────────────────
  const segs = [];
  for (const [bone, from, to, r] of NWN_ROBE_SEGMENTS) {
    const a = P(from);
    const b = Array.isArray(to) ? (a && a.clone().add(new THREE.Vector3(...to).multiplyScalar(k))) : P(to);
    if (!a || !b || !nameOf.has(bone)) continue;
    const ab = b.clone().sub(a);
    segs.push({ bone: nameOf.get(bone), a, ab, len2: Math.max(ab.lengthSq(), 1e-9), r: r * k,
                arm: /bicep|forearm|hand/i.test(bone), low: /forearm|hand/i.test(bone) });
  }
  const armBones = new Set(segs.filter(s => s.arm).map(s => s.bone));
  const lowBones = new Set(segs.filter(s => s.low).map(s => s.bone));
  // forearm/hand pairs per side (names as in pmh0)
  const wrists = ['l', 'r'].map(x => [nameOf.get(x + 'forearm_g'), nameOf.get(x + 'hand_g')]).filter(p => p[0] && p[1]);
  // Arm weights of non-sleeve vertices fade out below the elbow (full at elbow+0.05, none at elbow-0.17).
  const elbow = P('lforearm_g');
  const fade = z => {
    if (!elbow) return 1;
    const t = Math.min(1, Math.max(0, (z - (elbow.z - 0.17 * k)) / (0.22 * k)));
    return t * t * (3 - 2 * t);
  };
  const norm = m => { const sum = [...m.values()].reduce((q, w) => q + w, 0) || 1; return [...m].map(([b, w]) => [b, w / sum]); };
  const smoothstep = x => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
  const top4 = acc => {
    const top = [...acc].sort((x, y) => y[1] - x[1]).slice(0, 4);
    const sum = top.reduce((q, [, w]) => q + w, 0) || 1;
    return top.map(([bone, w]) => ({ bone, weight: w / sum }));
  };

  // ── Pass 1: capsule weights and forearm+hand share of every vertex ─────────────
  const tmp = new THREE.Vector3();
  const pre = vertsModel.map(v => {
    const all = new Map(), noArm = new Map();
    for (const s of segs) {
      const t = Math.max(0, Math.min(1, tmp.copy(v).sub(s.a).dot(s.ab) / s.len2));
      const d = Math.max(0, tmp.copy(v).sub(s.a).addScaledVector(s.ab, -t).length() - s.r);
      const w = 1 / Math.pow(d + 0.01, 4);
      all.set(s.bone, (all.get(s.bone) || 0) + w);
      if (!s.arm) noArm.set(s.bone, (noArm.get(s.bone) || 0) + w);
    }
    for (const [fa, ha] of wrists) {   // cuff rotates about the wrist, not about one of the two bones
      const sum = (all.get(fa) || 0) + (all.get(ha) || 0);
      if (sum > 0) { all.set(fa, sum * (1 - C.wristHand)); all.set(ha, sum * C.wristHand); }
    }
    const armOnly = new Map([...all].filter(([b]) => armBones.has(b)));
    const nAll = norm(all);
    const share = nAll.reduce((q, [b, w]) => q + (lowBones.has(b) ? w : 0), 0);
    return { v, noArm, armOnly, nAll, share };
  });

  // ── Sleeve vertices, found through the mesh ───────────────────────────────────
  // Distance to the arm cannot tell a cuff from the skirt beside it (robe001 cuffs stand 0.03-0.21 from
  // the arm axis), the mesh can: a sleeve is one connected group, a skirt vertex next to a cuff is a
  // group of 1-2.
  const nbr = vertsModel.map(() => new Set());
  const par = pre.map((_, i) => i);
  const find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (const fc of faces || []) for (let j = 0; j < 3; j++) {
    const a = fc.v[j], b = fc.v[(j + 1) % 3];
    if (!nbr[a] || !nbr[b]) continue;
    nbr[a].add(b); nbr[b].add(a);
    if (pre[a].share >= C.shareLo && pre[b].share >= C.shareLo) par[find(a)] = find(b);
  }
  const groupSize = new Map();
  pre.forEach((p, i) => { if (p.share >= C.shareLo) { const r = find(i); groupSize.set(r, (groupSize.get(r) || 0) + 1); } });
  const member = pre.map((p, i) => p.share >= C.shareLo && groupSize.get(find(i)) >= C.minGroup);
  for (let pass = 0; pass < 2; pass++) {   // holes: own share ~0 because the hip capsule is close (robe001 v181)
    const add = [];
    member.forEach((m, i) => { if (!m && nbr[i].size && [...nbr[i]].filter(j => member[j]).length >= C.holeFraction * nbr[i].size) add.push(i); });
    add.forEach(i => { member[i] = true; });
  }

  // ── Pass 2: weights ───────────────────────────────────────────────────────────
  // Sleeve factor g blends arm-only weights with the rest; the rest is capsule weights with arms
  // faded out below the elbow. Each set is normalised first: scaling raw weights would not help,
  // a vertex inside a capsule weighs ~1e8 and would still win.
  const res = pre.map((p, i) => {
    const nb = [...nbr[i]];
    const nbMean = nb.length ? nb.reduce((q, j) => q + pre[j].share, 0) / nb.length : p.share;
    const share = member[i] ? C.shareHi : nbMean;
    const g = C.follow * smoothstep((share - C.shareLo) / (C.shareHi - C.shareLo));
    const f = fade(p.v.z), acc = new Map();
    for (const [b, w] of p.nAll)        acc.set(b, (acc.get(b) || 0) + w * f * (1 - g));
    for (const [b, w] of norm(p.noArm)) acc.set(b, (acc.get(b) || 0) + w * (1 - f) * (1 - g));
    if (g > 0) for (const [b, w] of norm(p.armOnly)) acc.set(b, (acc.get(b) || 0) + w * g);
    const kept = top4(acc).filter(o => o.weight > 0.02);
    const ksum = kept.reduce((q, o) => q + o.weight, 0) || 1;
    return kept.map(o => ({ bone: o.bone, weight: o.weight / ksum }));
  });

  // ── Smoothing of the sleeve weights ───────────────────────────────────────────
  return res.map((w, i) => {
    const nbs = member[i] ? [...nbr[i]].filter(j => member[j]) : [];
    if (C.smooth <= 0 || !nbs.length) return w;
    const acc = new Map();
    for (const { bone, weight } of w) acc.set(bone, (acc.get(bone) || 0) + weight * (1 - C.smooth));
    for (const j of nbs) for (const { bone, weight } of res[j]) acc.set(bone, (acc.get(bone) || 0) + weight * C.smooth / nbs.length);
    return top4(acc);
  });
}

function loadFiles(fileList) {
  if (!fileList || fileList.length === 0) return;

  const files    = Array.from(fileList);
  const mdlFiles = files.filter(f => f.name.toLowerCase().endsWith('.mdl') || f.name.toLowerCase().endsWith('.txt'));
  const setFiles = files.filter(f => f.name.toLowerCase().endsWith('.set'));
  const texFiles = files.filter(f => /\.(tga|png|jpg|jpeg|dds|plt)$/i.test(f.name));
  const txiFiles = files.filter(f => /\.txi$/i.test(f.name));
  const mtrFiles = files.filter(f => /\.mtr$/i.test(f.name));
  const wokFiles = files.filter(f => /\.wok$/i.test(f.name));
  const pwkFiles = files.filter(f => /\.pwk$/i.test(f.name));
  const dwkFiles = files.filter(f => /\.dwk$/i.test(f.name));
  const twodaFiles = files.filter(f => /\.2da$/i.test(f.name));

  if (mdlFiles.length === 0 && texFiles.length === 0 && txiFiles.length === 0 
      && mtrFiles.length === 0 && wokFiles.length === 0 && pwkFiles.length === 0
      && dwkFiles.length === 0 && setFiles.length === 0 && twodaFiles.length === 0) {
    setStatus(L('status_no_files'));
    return;
  }

  if (mdlFiles.length > 0) {
    const isSupermodelLoad = pendingSupermodel && currentModel &&
      mdlFiles.some(f => f.name.replace(/\.[^.]+$/, '').toLowerCase() === pendingSupermodel.toLowerCase());
    if (!isSupermodelLoad) {
      clearSession();
      clearLog();
    //console.clear();  // do I want a complete cleanup, even if errors occurred?
      // Model name hint for collapsed sidebar
      const baseName = mdlFiles[0].name.replace(/\.[^.]+$/, '');
      const hint = document.getElementById('model-name-hint');
      if (hint) { hint.textContent = baseName; hint.classList.add('has-model'); }
    }
  }

  setStatus(fmt('status_loading', { n: files.length }));

  // Global counter: textures + MTR must both be done before onAllTexReady
  let texPending = texFiles.length;
  let txiPending = txiFiles.length;
  let mtrPending = mtrFiles.length;
  let twodaPending = twodaFiles.length;   // parts_robe.2da must be in before the MDLs are assembled
  let texLoaded  = 0;

  function onAllTexReady() {
    updateTextureUI();
    buildPLTPanel();
    if (mdlFiles.length > 0) {
      loadAllMDLFiles(mdlFiles);
    } else if (currentModel) {
      const n = applyTexturesToScene();
      if (typeof HotReload !== 'undefined') HotReload.onModelLoaded();
      resolveMissingTextures();
      setStatus(fmt('status_tex_applied', { n }));
    }
  }

  function checkAllReady() {
    if (texPending === 0 && txiPending === 0 && mtrPending === 0 && twodaPending === 0) onAllTexReady();
  }

  // Read TXI files as text
  for (const file of txiFiles) {
    const key = basename(file.name);
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        txiCache[key] = parseTXI(ev.target.result);
        logInfoI18n('status_txi_loaded', { name: file.name });
      } catch(err) {
        logErrorI18n('err_txi_load', { name: file.name, msg: err.message });
      }
      txiPending--;
      checkAllReady();
    };
    reader.onerror = () => {
      logError(file.name + ' — ' + L('status_read_error'));
      txiPending--;
      checkAllReady();
    };
    reader.readAsText(file);
  }

  // Read MTR files as text
  for (const file of mtrFiles) {
    const key = basename(file.name);
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        mtrCache[key] = parseMTR(ev.target.result);
        logInfoI18n('status_mtr_loaded', { name: file.name });
      } catch(err) {
        logErrorI18n('status_mtr_error', { name: file.name, msg: err.message });
      }
      mtrPending--;
      checkAllReady();
    };
    reader.onerror = () => {
      logError(file.name + ' — ' + L('status_read_error'));
      mtrPending--;
      checkAllReady();
    };
    reader.readAsText(file);
  }

  // Read parts_robe.2da (robe → hidden body parts). Other 2das (capart.2da, …) are ignored.
  for (const file of twodaFiles) {
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const table = parsePartsRobe2DA(ev.target.result);
        if (table) {
          partsRobeTable = table;
          logInfoI18n('status_2da_loaded', { name: file.name, n: table.size });
        }
      } catch(err) {
        logError(file.name + ' — ' + err.message);
      }
      twodaPending--;
      checkAllReady();
    };
    reader.onerror = () => {
      logError(file.name + ' — ' + L('status_read_error'));
      twodaPending--;
      checkAllReady();
    };
    reader.readAsText(file);
  }

  // Read WOK files directly as text (independent of MDL/textures)
  for (const file of wokFiles) {
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const wok = parseWOK(ev.target.result);
        buildWalkMesh(wok);
        // Enable walkmesh button in UI
        const btn = document.getElementById('btn-walkmesh');
        if (btn) btn.disabled = false;
      } catch (err) {
        logErrorI18n('err_wok_load', { name: file.name, msg: err.message });
      }
    };
    reader.readAsText(file);
  }

  // Read PWK files directly as text
  for (const file of pwkFiles) {
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const pwk = parsePWK(ev.target.result);
        buildPWKMesh(pwk);
        const btn = document.getElementById('btn-pwk');
        if (btn) btn.disabled = false;
      } catch (err) {
        logErrorI18n('err_pwk_load', { name: file.name, msg: err.message });
      }
    };
    reader.readAsText(file);
  }

  // Read DWK files directly as text
  for (const file of dwkFiles) {
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const dwk = parseDWK(ev.target.result);
        buildDWKMesh(dwk);
        const btn = document.getElementById('btn-dwk');
        if (btn) btn.disabled = false;
      } catch (err) {
        logErrorI18n('err_dwk_load', { name: file.name, msg: err.message });
      }
    };
    reader.readAsText(file);
  }

  // ── .set Files → Set Browser ─────────────────────────────────────────
  for (const file of setFiles) {
    if (typeof SetBrowser !== 'undefined') {
      SetBrowser.open();
      SetBrowser.loadSetFile(file);
    }
  }

  if (texPending === 0 && mtrPending === 0 && twodaPending === 0) {
    onAllTexReady();
    return;
  }

  for (const file of texFiles) {
    const key = basename(file.name);
    const ext = file.name.split('.').pop().toLowerCase();

    if (ext === 'tga') {
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          textureCache[key] = parseTGA(ev.target.result);
          texLoaded++;
          setStatus(fmt('status_tex_loaded', { name: file.name, n: texLoaded, total: texFiles.length }));
        } catch(err) {
          logErrorI18n('err_tga_load', { name: file.name, msg: err.message });
          setStatus(fmt('status_tga_error', { name: file.name, msg: err.message }));
        }
        texPending--;
        checkAllReady();
      };
      reader.onerror = () => {
        logError(file.name + ' — ' + L('status_read_error'));
        setStatus(fmt('status_read_error'));
        texPending--;
        checkAllReady();
      };
      reader.readAsArrayBuffer(file);
    } else if (ext === 'dds') {
      // NWN/Bioware custom DDS (non-standard DDS header)
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          textureCache[key] = parseNWNDDS(ev.target.result);
          texLoaded++;
          setStatus(fmt('status_tex_loaded', { name: file.name, n: texLoaded, total: texFiles.length }));
        } catch(err) {
          logErrorI18n('err_dds_load', { name: file.name, msg: err.message });
          setStatus(fmt('status_tga_error', { name: file.name, msg: err.message }));
        }
        texPending--;
        checkAllReady();
      };
      reader.onerror = () => {
        logError(file.name + ' — ' + L('status_read_error'));
        setStatus(fmt('status_read_error'));
        texPending--;
        checkAllReady();
      };
      reader.readAsArrayBuffer(file);
    } else if (ext === 'plt') {
      // NWN/Bioware PLT (palette texture)
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          textureCache[key] = parseNWNPLT(ev.target.result);
          textureCache[key].userData.pltTexKey = key;  // for per-part palette lookup
          texLoaded++;
          setStatus(fmt('status_tex_loaded', { name: file.name, n: texLoaded, total: texFiles.length }));
        } catch(err) {
          logErrorI18n('err_plt_load', { name: file.name, msg: err.message });
          setStatus(fmt('status_tga_error', { name: file.name, msg: err.message }));
        }
        texPending--;
        checkAllReady();
      };
      reader.onerror = () => {
        logError(file.name + ' — ' + L('status_read_error'));
        setStatus(fmt('status_read_error'));
        texPending--;
        checkAllReady();
      };
      reader.readAsArrayBuffer(file);
    } else {
      // PNG/JPG: browser handles this natively
      const url = URL.createObjectURL(file);
      const loader = new THREE.TextureLoader();
      loader.load(url, tex => {
        tex.flipY = false;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.userData.hasAlpha = false;
        textureCache[key] = tex;
        texLoaded++;
        setStatus(fmt('status_tex_loaded', { name: file.name, n: texLoaded, total: texFiles.length }));
        texPending--;
        checkAllReady();
      }, undefined, () => {
        texPending--;
        checkAllReady();
      });
    }
  }
}

// ─────────────────────────────────────────────
//  loadMDLFromHandle  (SetBrowser — phase 4)
// ─────────────────────────────────────────────
//
// Loads an MDL from a FileSystemFileHandle — entry point for the
// Set Browser when a tile is loaded by click.
//
// The full loadFiles() path is traversed:
//   clearSession · binary detection · decompile overlay · buildScene
//   applyTexturesToScene · HotReload.onModelLoaded (→ _fillMissingTextures)
//
// Textures come from the existing textureCache — the watcher has already
// pre-loaded them during folder pick (clearSession does not clear the cache).
//
// @param  {FileSystemFileHandle} handle
// @return {Promise<void>}
//
async function loadMDLFromHandle(handle) {
  let file;
  try {
    file = await handle.getFile();
  } catch (e) {
    logMsg(fmt('sb_load_error', { model: handle.name ?? '?', msg: e.message }), 'error');
    return;
  }

  // Keep handle as picker hint so showDirectoryPicker() lands in
  // the correct directory on the next watcher start.
  if (typeof HotReload !== 'undefined') {
    HotReload.setModelFileHandle(handle);
  }

  // Update model name hint in viewport (for collapsed sidebar)
  const baseName = handle.name.replace(/\.[^.]+$/, '');
  const hint = document.getElementById('model-name-hint');
  if (hint) { hint.textContent = baseName; hint.classList.add('has-model'); }

  loadFiles([file]);
}

// ─────────────────────────────────────────────
//  _readMDLHandle  (internal — Set Browser group helper)
// ─────────────────────────────────────────────
//
// Reads an MDL from a FileSystemFileHandle and returns the ASCII text.
// Handles both ASCII and binary MDLs (WASM decompile).
// Returns null if reading or decompiling fails.
//
async function _readMDLHandle(handle) {
  let file;
  try { file = await handle.getFile(); }
  catch (e) { logWarnI18n('sb_group_file_error', { name: handle.name }); return null; }

  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = async e => {
      const buffer = e.target.result;
      try {
        if (isBinaryMDL(buffer)) {
          if (!cm.isReady()) await cm.ready();
          resolve(await cm.decompile(buffer));
        } else {
          resolve(new TextDecoder('utf-8').decode(buffer));
        }
      } catch (err) {
        logWarnI18n('sb_group_decompile_error', { name: handle.name, msg: err.message });
        resolve(null);
      }
    };
    reader.onerror = () => resolve(null);
    reader.readAsArrayBuffer(file);
  });
}

// ─────────────────────────────────────────────
//  loadGroupFromHandles  (Set Browser — group view)
// ─────────────────────────────────────────────
//
// Loads multiple MDL tiles side by side in a grid into the scene.
// Each entry in `entries` is a FileSystemFileHandle (or null for
// empty slots). Order matches the grid: index i → col i%cols, row i/cols.
//
// Tile size: NWN standard 10m × 10m. The group is centred around the origin.
//
// @param {(FileSystemFileHandle|null)[]} entries  grid entries (null = empty slot)
// @param {number}                        cols     column count
// @param {number}                        rows     row count (for centring only)
//
async function loadGroupFromHandles(entries, cols, rows) {
  const TILE_SIZE  = 10.0;
  const TILE_PAUSE = 20;    // ms — short pause between tiles for browser rendering

  clearSession();
  clearLog();

  // Root group holds all tile groups → clearSession() cleans up everything in one call
  const rootGroup = new THREE.Group();
  scene.add(rootGroup);
  modelGroup = rootGroup;   // set immediately so clearSession works correctly

  let loadedCount = 0;

  // FIX: Accumulate nodes and stats across all tiles so the scene graph and
  // model-info panel reflect the entire group, not just the last loaded tile.
  // buildScene() is still called per tile (geometry + nodeObjects build up
  // correctly), but the UI update at the end of buildScene() is overwritten
  // here after the loop with a single aggregate pass.
  const allNodes   = [];   // nodes from every successfully loaded tile
  let   totalVerts = 0;
  let   totalFaces = 0;

  for (let i = 0; i < entries.length; i++) {
    const handle = entries[i];
    if (!handle) continue;   // skip empty slot

    const col = i % cols;
    const row = Math.floor(i / cols);

    // Centring: grid midpoint is at (0, 0, 0)
    // NWN X→ Three.js X,  NWN Y→ Three.js −Z  (after −PI/2 rotation)
    const offsetX =  (col - (cols - 1) / 2) * TILE_SIZE;
    const offsetZ = -(row - (rows - 1) / 2) * TILE_SIZE;

    const text = await _readMDLHandle(handle);
    if (!text) continue;

    let parsed;
    try { parsed = parseMDL(text); }
    catch (e) {
      logWarnI18n('sb_group_parse_error', { name: handle.name, msg: e.message });
      continue;
    }
    if (!parsed) continue;

    setBuildOffset(offsetX, offsetZ);
    buildScene(parsed);
    // currentModel + nodeObjects now point to this tile

    // Apply textures from existing cache immediately
    applyTexturesToScene();

    // Load and apply missing textures from watch folder for THIS tile.
    // Correct because currentModel still points to this tile →
    // getNeededTextures(currentModel) filters only its textures.
    if (typeof HotReload !== 'undefined') await HotReload.onModelLoaded();

    // Detach tile group from scene and attach to rootGroup
    scene.remove(modelGroup);
    rootGroup.add(modelGroup);
    loadedCount++;

    // FIX: Accumulate this tile's nodes and geometry counts.
    for (const node of parsed.nodes) allNodes.push(node);
    for (const node of parsed.nodes) {
      totalVerts += node.verts ? node.verts.length : 0;
      totalFaces += node.faces ? node.faces.length : 0;
    }

    // Short pause: browser renders the finished tile before loading the next
    await new Promise(r => setTimeout(r, TILE_PAUSE));

    // Reset modelGroup to rootGroup after pause
    modelGroup = rootGroup;
  }

  // Ensure modelGroup points to rootGroup (even if the last slot was empty)
  modelGroup = rootGroup;

  if (loadedCount > 0) {
    // FIX: Build a lightweight aggregate model so buildNodeList() and
    // showModelInfo() reflect all tiles, not just the last one.
    // nodeObjects is already complete — buildScene() accumulated all
    // Three.js objects into it across the loop iterations.
    const aggregateModel = {
      name:           fmt('sb_tile_count', { n: loadedCount }),
      supermodel:     null,
      classification: 'Tileset',
      animCount:      0,
      animations:     [],
      restPose:       {},
      nodes:          allNodes,
    };
    currentModel = aggregateModel;

    // Update HUD stats with group totals
    document.getElementById('stat-verts').textContent = totalVerts.toLocaleString('de');
    document.getElementById('stat-faces').textContent = totalFaces.toLocaleString('de');
    document.getElementById('stat-nodes').textContent = allNodes.length;

    // Fit camera to the entire rootGroup bounding box
    const box = new THREE.Box3().setFromObject(rootGroup);
    if (!box.isEmpty()) {
      const center = box.getCenter(new THREE.Vector3());
      const size   = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      orbit.target.copy(center);
      orbit.radius = Math.max(maxDim * 1.4, 4.0);
      orbit.theta  = 0.5; orbit.phi = 1.1;
      updateCamera();
      orbit.initTarget = center.clone();
      orbit.initRadius = orbit.radius;
      orbit.initTheta  = orbit.theta;
      orbit.initPhi    = orbit.phi;
      refreshBBox();
    }

    // Rebuild scene graph and model info for the full group
    buildNodeList(aggregateModel);
    showModelInfo(aggregateModel, totalVerts, totalFaces);

    logInfoI18n('sb_group_loaded', { n: loadedCount });
    setStatus(fmt('sb_group_loaded', { n: loadedCount }));
  } else {
    logMsg(L('sb_group_empty'), 'warn');
    setStatus(L('sb_group_empty'));
  }
}

// ─────────────────────────────────────────────
//  Supermodel Animation Merge
// ─────────────────────────────────────────────
// ─────────────────────────────────────────────
//  Supermodel chain  (e.g. pfa0 → a_fa → a_ba)
//  Follows setsupermodel through the loaded files. Returns the found
//  models (nearest first) and the name of the first missing link (or null).
// ─────────────────────────────────────────────
function resolveSuperChain(model, parsed, extra = {}) {
  const chain = [];
  const seen  = new Set([model.name.toLowerCase()]);   // cycle guard
  let cur = model;
  for (let depth = 0; depth < 8; depth++) {
    const smRaw = cur.supermodel || '';
    const sm    = smRaw.toLowerCase();
    if (!sm || sm === 'null' || seen.has(sm)) return { chain, missing: null };
    seen.add(sm);
    const next = parsed[sm] || Object.values(parsed).find(m => m.name.toLowerCase() === sm) || extra[sm];
    if (!next) return { chain, missing: smRaw };
    chain.push(next);
    cur = next;
  }
  return { chain, missing: null };
}

// ─────────────────────────────────────────────
//  Watch-folder fallback for missing supermodels
//  Uses the folder picked via "Watch Folder" (HotReload). Works for ASCII and
//  binary MDLs (via _readMDLHandle). Returns a parsed model or null.
// ─────────────────────────────────────────────
async function fetchSuperFromWatcher(name) {
  if (typeof HotReload === 'undefined' || typeof HotReload.getMDLHandle !== 'function') return null;
  const handle = HotReload.getMDLHandle(name);
  if (!handle) return null;
  const text = await _readMDLHandle(handle);
  if (!text) return null;
  try {
    const m = parseMDL(text);
    logInfoI18n('super_from_watcher', { name: m.name });
    return m;
  } catch (err) {
    logWarn(handle.name + ' \u2014 ' + err.message);
    return null;
  }
}

// Follows the chain of `model` and fetches every missing link from the watch
// folder into `extra` (lowercase name → parsed model). Stops at the first link
// the watcher does not have.
async function prefetchSuperChain(model, parsed, extra) {
  for (let depth = 0; depth < 8; depth++) {
    const { missing } = resolveSuperChain(model, parsed, extra);
    if (!missing) return;
    const m = await fetchSuperFromWatcher(missing);
    if (!m) return;
    extra[missing.toLowerCase()] = m;
  }
}

// Merges superModel and all its supermodels into model (nearest first, so
// nearer animations win — see the duplicate check in mergeAnimationsFromSupermodel).
// Warns about the next missing link and returns its name (null = chain complete).
function mergeSuperChain(model, superModel, parsed, extra = {}) {
  const { chain, missing } = resolveSuperChain(superModel, parsed, extra);
  for (const m of [superModel, ...chain]) mergeAnimationsFromSupermodel(model, m);
  if (missing) {
    const last = chain.length ? chain[chain.length - 1] : superModel;
    logWarnI18n('super_pending_warn', { name: last.name, super: missing });
    logInfoI18n('super_pending_info', { super: missing });
    setStatus(fmt('super_pending_status', { super: missing }));
  }
  return missing;
}

function mergeAnimationsFromSupermodel(mainModel, superModel) {
  if (superModel.animations.length === 0) {
    logWarnI18n('super_no_anims', { name: superModel.name });
    return;
  }

  // FIX: NWN node names are inconsistently cased across different files
  // (e.g., "Lbicep_g" vs. "lbicep_g") — the same issue already handled
  // during the NWN_BONE_MAP lookup in character part assembly.
  // Lowercase → original-casing map, ensuring animation keys match
  // the mainModel node names (and thus nodeObjects) exactly.
  const mainNodeNamesLC = new Map();
  for (const n of mainModel.nodes) mainNodeNamesLC.set(n.name.toLowerCase(), n.name);

  const superNameLC = superModel.name.toLowerCase();
  const animScale    = mainModel.animationScale || 1.0;
  // FIX: a model's own animations override same-named supermodel ones (MDL-NODE-031)
  const ownAnimNames = new Set(mainModel.animations.map(a => a.name.toLowerCase()));
  let   merged       = 0;

  const haveAnims = new Set(mainModel.animations.map(a => a.name.toLowerCase()));
  for (const anim of superModel.animations) {
    const animKey = anim.name.toLowerCase();
    if (haveAnims.has(animKey)) continue;   // nearer model already provides it
    haveAnims.add(animKey);
    const remapped = { name: anim.name, length: anim.length, transtime: anim.transtime, nodes: {} };
    for (const [nodeName, data] of Object.entries(anim.nodes)) {
      // Root node of the supermodel → root name of the mainModel (case-insensitive)
      const mapped = (nodeName.toLowerCase() === superNameLC)
        ? mainModel.name
        : mainNodeNamesLC.get(nodeName.toLowerCase());

      if (!mapped) continue;  // no matching node in mainModel, even when case-insensitive

      // Scale posKeys if necessary — do not mutate the data object (it is shared with superModel)
      if (animScale !== 1.0 && data.posKeys.length > 0) {
        remapped.nodes[mapped] = {
          ...data,
          // tanIn/tanOut (positionbezierkey) are position-space handles → scale them too,
          // otherwise the Hermite curve in animation.js would be dropped for this model.
          posKeys: data.posKeys.map(k => ({
            ...k,
            x: k.x * animScale, y: k.y * animScale, z: k.z * animScale,
            tanIn:  k.tanIn  && k.tanIn.map(v => v * animScale),
            tanOut: k.tanOut && k.tanOut.map(v => v * animScale),
          }))
        };
      } else {
        remapped.nodes[mapped] = data;
      }
    }
    mainModel.animations.push(remapped);
    merged++;
  }

  mainModel.animCount = mainModel.animations.length;

  // Rest pose from first animation if none present yet
  if (Object.keys(mainModel.restPose).length === 0 && mainModel.animations.length > 0) {
    for (const [nodeName, data] of Object.entries(mainModel.animations[0].nodes)) {
      const firstOri = data.oriKeys[0];
      const firstPos = data.posKeys[0];
      if (firstOri || firstPos) {
        mainModel.restPose[nodeName] = {
          orientation: firstOri ? [firstOri.ax, firstOri.ay, firstOri.az, firstOri.angle] : null,
          position:    firstPos ? [firstPos.x, firstPos.y, firstPos.z] : null,
          // posKeys were already scaled during merge — firstPos is already scaled
        };
      }
    }
  }

  logInfoI18n('super_anims_merged', { name: superModel.name, n: merged });
}

// ─────────────────────────────────────────────
//  Missing Texture Report
// ─────────────────────────────────────────────

// DOM references of log entries: texname → <div.log-entry>
// '__header__' is the counter entry at the top.
const _missingTexEntries = {};

// Returns the texture keys (lowercase, without extension) of a single node.
// Used by hot_reload.js for the node watch indicators in the scene graph.
function getNodeTexKeys(node) {
  const keys   = new Set();
  const mtrKey = node.materialname
    ? node.materialname.toLowerCase()
    : (node.bitmap ? node.bitmap.toLowerCase() : null);
  const mtr    = mtrKey ? (mtrCache[mtrKey] || null) : null;

  if (mtr) {
    for (let i = 0; i <= 7; i++) {
      if (mtr.textures[i]) keys.add(mtr.textures[i].toLowerCase());
    }
  } else {
    if (node.bitmap) keys.add(node.bitmap.toLowerCase());
    if (node.textures) {
      for (const t of Object.values(node.textures)) {
        if (t && t !== 'null') keys.add(t.toLowerCase());
      }
    }
  }
  if (node.emitterTexture) keys.add(node.emitterTexture.toLowerCase());
  keys.delete('null');
  keys.delete('');
  return keys;
}

// Returns all texture keys (lowercase, without extension) needed by the model.
// Shared base for logMissingTextures() and HotReload._fillMissingTextures().
function getNeededTextures(model) {
  const needed = new Set();
  if (!model) return needed;

  for (const node of model.nodes) {
    const mtrKey = node.materialname
      ? node.materialname.toLowerCase()
      : (node.bitmap ? node.bitmap.toLowerCase() : null);
    const mtr = mtrKey ? (mtrCache[mtrKey] || null) : null;

    if (mtr) {
      for (let i = 0; i <= 7; i++) {
        if (mtr.textures[i]) needed.add(mtr.textures[i].toLowerCase());
      }
    } else {
      if (node.bitmap) needed.add(node.bitmap.toLowerCase());
      if (node.textures) {
        for (const t of Object.values(node.textures)) {
          if (t && t !== 'null') needed.add(t.toLowerCase());
        }
      }
    }
    if (node.emitterTexture) needed.add(node.emitterTexture.toLowerCase());
  }

  needed.delete('null');
  needed.delete('');
  return needed;
}

function logMissingTextures(model) {
  if (!model) return;

  // Discard old references on reload
  for (const key of Object.keys(_missingTexEntries)) delete _missingTexEntries[key];

  const needed  = getNeededTextures(model);
  const missing = [...needed].filter(name => !textureCache[name]).sort();

  const logEntries = document.getElementById('log-entries');

  if (missing.length === 0) {
    logInfoI18n('tex_missing_none');
    return;
  }

  logWarnI18n('tex_missing_header', { n: missing.length });
  _missingTexEntries['__header__'] = logEntries.lastElementChild;

  for (const name of missing) {
    logWarn('  ✕ ' + name);
    _missingTexEntries[name] = logEntries.lastElementChild;
  }
}

// Called when textures are reloaded (without a new MDL).
// Removes resolved entries from the log and updates the header counter.
function resolveMissingTextures() {
  if (Object.keys(_missingTexEntries).length === 0) return;

  let remaining = 0;

  for (const [name, el] of Object.entries(_missingTexEntries)) {
    if (name === '__header__') continue;
    if (textureCache[name]) {
      el?.parentNode?.removeChild(el);
      delete _missingTexEntries[name];
    } else {
      remaining++;
    }
  }

  const headerEl = _missingTexEntries['__header__'];
  if (!headerEl) return;

  if (remaining === 0) {
    // All resolved: remove header, log ✓ message
    headerEl.parentNode?.removeChild(headerEl);
    delete _missingTexEntries['__header__'];
    logInfoI18n('tex_missing_none');
  } else {
    // Update counter in header
    const msgSpan = headerEl.querySelector('.log-msg');
    if (msgSpan) msgSpan.textContent = fmt('tex_missing_header', { n: remaining });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  Character Part Positioning  (case D)
//
//  Mode A – With base skeleton (e.g. pmh0.mdl):
//    Traverses the node hierarchy of the skeleton, computes world positions
//    of all attachment nodes (_g suffixes) and places each part exactly there.
//
//  Mode B – Without skeleton (fallback):
//    Bounding-box stacking along the NWN Z axis (Z = up).
// ─────────────────────────────────────────────────────────────────────────────
function positionCharacterParts(charParts, skeletonModel) {
  if (typeof scene === 'undefined' || typeof THREE === 'undefined') return;

  // ── Helper functions ─────────────────────────────────────────────────────

  // "pmh0_chest001" → "chest"
  function partKey(name) {
    const m = name.match(/^p[mf][a-z]\d_([a-z]+)\d+$/i);
    return m ? m[1].toLowerCase() : '';
  }
  function findPart(keyword) {
    return charParts.find(p => partKey(p.name) === keyword) || null;
  }
  function findRoot(partName) {
    return scene.getObjectByName(partName) || null;
  }

  // ── Phase 0: Reset all parts to origin ──────────────────────────────────
  // (eliminate binary MDL attachment offsets from buildScene)
  for (const part of charParts) {
    const root = findRoot(part.name);
    if (root) root.position.set(0, 0, 0);
  }
  scene.updateMatrixWorld(true);

  // ══════════════════════════════════════════════════════════════════════════
  //  Mode A: Skeleton-based positioning
  // ══════════════════════════════════════════════════════════════════════════
  if (skeletonModel) {

    // World positions of all skeleton nodes via hierarchy traversal
    const nodeMap = {};
    for (const n of skeletonModel.nodes) nodeMap[n.name.toLowerCase()] = n;

    const worldPos = {};
    function computeWorld(name) {
      const key = name.toLowerCase();
      if (key in worldPos) return worldPos[key];
      const n = nodeMap[key];
      if (!n) return (worldPos[key] = { x: 0, y: 0, z: 0 });

      const pos = n.position || [0, 0, 0];
      const lx = Array.isArray(pos) ? (pos[0] || 0) : (pos.x || 0);
      const ly = Array.isArray(pos) ? (pos[1] || 0) : (pos.y || 0);
      const lz = Array.isArray(pos) ? (pos[2] || 0) : (pos.z || 0);

      const par = (n.parent || '').toLowerCase().trim();
      if (!par || par === 'null') {
        worldPos[key] = { x: lx, y: ly, z: lz };
      } else {
        const p = computeWorld(par);
        worldPos[key] = { x: p.x + lx, y: p.y + ly, z: p.z + lz };
      }
      return worldPos[key];
    }
    for (const n of skeletonModel.nodes) computeWorld(n.name);

    // Place each part at its attachment node
    for (const part of charParts) {
      const bone = NWN_BONE_MAP[partKey(part.name.toLowerCase())];
      if (!bone) continue;
      const wp = worldPos[bone];
      if (!wp) continue;
      const root = findRoot(part.name);
      if (root) root.position.set(wp.x, wp.y, wp.z);
      logInfoI18n('log_char_bone', { part: part.name, bone, z: wp.z.toFixed(3) });
    }

    logInfoI18n('log_char_positioned');
    return;
  }

  // ══════════════════════════════════════════════════════════════════════════
  //  Mode B: Bounding-box stacking (fallback without skeleton)
  // ══════════════════════════════════════════════════════════════════════════

  // Phase 1: bounding boxes after phase-0 reset
  const origBox = {};
  for (const part of charParts) {
    const root = findRoot(part.name);
    if (!root) continue;
    const box = new THREE.Box3().setFromObject(root);
    if (!box.isEmpty()) origBox[part.name] = box;
  }

  // Phase 2a: spine + legs along Z axis (NWN: Z = up)
  let floorZ = 0, chestTopZ = 0;

  for (const keys of NWN_SPINE_GROUPS) {
    const parts = keys.map(findPart).filter(Boolean);
    if (!parts.length) continue;
    let gMinZ = Infinity, gMaxZ = -Infinity;
    for (const p of parts) {
      const b = origBox[p.name];
      if (!b) continue;
      if (b.min.z < gMinZ) gMinZ = b.min.z;
      if (b.max.z > gMaxZ) gMaxZ = b.max.z;
    }
    if (!isFinite(gMinZ)) continue;
    const offset = floorZ - gMinZ;
    for (const p of parts) {
      const root = findRoot(p.name);
      if (root) root.position.z += offset;
    }
    floorZ += (gMaxZ - gMinZ);
    if (keys.includes('chest')) chestTopZ = floorZ;
  }
  if (chestTopZ === 0) chestTopZ = floorZ;

  // Phase 2b: arms hang downward from the chest top edge
  for (const chain of NWN_ARM_CHAINS) {
    let armTopZ = chestTopZ;
    for (const key of chain) {
      const part = findPart(key);
      if (!part) continue;
      const b = origBox[part.name];
      if (!b) continue;
      const root = findRoot(part.name);
      if (root) root.position.z += armTopZ - b.max.z;
      armTopZ = b.min.z + (armTopZ - b.max.z);
    }
  }

  logInfoI18n('log_char_positioned');
}

// ─────────────────────────────────────────────
//  MDL Loader  (single or multiple files)
// ─────────────────────────────────────────────
function loadAllMDLFiles(mdlFiles) {
  const texts = {};
  let pending = mdlFiles.length;

  async function onAllRead() {
    const extra = {};   // supermodels fetched from the watch folder (kept out of `parsed`)
    // Parse all files
    const parsed = {};
    for (const [baseName, text] of Object.entries(texts)) {
      try {
        parsed[baseName] = parseMDL(text);
      } catch (err) {
        logError(fmt('super_mdl_error', { name: baseName }) + ' — ' + err.message);
      }
    }
    if (Object.keys(parsed).length === 0) return;

    // Watch-folder fallback: fetch missing supermodel links (e.g. a_ba_non_combat).
    for (const m of Object.values(parsed)) {
      try { await prefetchSuperChain(m, parsed, extra); }
      catch (err) { console.warn('[supermodel] watcher fallback failed:', err); }
    }

    // ── Case A: load supermodel ──────────────────────────────────────
    // A model is already waiting for its supermodel.
    if (pendingSupermodel && currentModel) {
      const superName = pendingSupermodel.toLowerCase();
      const superModel =
        parsed[superName] ||
        Object.values(parsed).find(m => m.name.toLowerCase() === superName);

      if (superModel) {
        pendingSupermodel = mergeSuperChain(currentModel, superModel, parsed, extra);
        applyRestPose(currentModel);
        saveGeometryPose();
        buildAnimUI(currentModel);
        refreshBBox();
        setStatus(fmt('super_anims_loaded', { name: superModel.name, n: currentModel.animations.length }));
      } else {
        logWarnI18n('super_not_found');
      }
      return;
    }

    // ── Case D: Character Part Assembly (pmX#_PART### – body parts of dynamic characters) ──
    // Optionally detects the base skeleton (pmh0, pmf0, …) among the loaded files.
    // With skeleton → exact attachment positions from the node hierarchy.
    // Without skeleton → BB stacking as fallback.
    {
      const allParsed = Object.values(parsed);
      if (allParsed.length > 1) {
        const charPartRx    = /^p[mf][a-z]\d_[a-z]+\d+$/i;
        const baseSkeletonRx = /^p[mf][a-z]\d$/i;
        // Cloaks (pmh0_cloak_001) are skinned onto the skeleton's Cloak_g / CL*_g /
        // CM*_g / CR*_g bones. The extra "_" before the number keeps them out of
        // charPartRx, so they need their own pattern.
        const cloakRx       = /^p[mf][a-z]\d_cloak_\d+$/i;
        const robeRx        = /^p[mf][a-z]\d_robe\d+$/i;

        const charParts     = allParsed.filter(m => charPartRx.test(m.name));
        const skeletonModel = allParsed.find(m => baseSkeletonRx.test(m.name)) || null;
        // NEW: skinned robes (pmh0_robe003: a skin node weighted to the skeleton bones) behave
        // like cloaks — CPU skinning, no placement. Rigid robes (robe001/002) are placed below.
        const skinRobes     = charParts.filter(m => robeRx.test(m.name) && m.nodes.some(n => n.type === 'skin'));
        const cloakParts    = allParsed.filter(m => cloakRx.test(m.name)).concat(skinRobes);

        // Case D applies when: only parts loaded  OR  skeleton + parts  OR
        // skeleton + parts + supermodel of skeleton (e.g. a_fa.mdl).
        // The supermodel MDL is excluded from the nonPartNonSkeleton check
        // so it does not block case D (it is used later as animation source).
        const skelSuperName = skeletonModel
          ? (skeletonModel.supermodel || '').toLowerCase()
          : '';
        const nonPartNonSkeleton = allParsed.filter(
          m => !charPartRx.test(m.name) &&
               !cloakRx.test(m.name) &&
               !baseSkeletonRx.test(m.name) &&
               !(skelSuperName && skelSuperName !== 'null' &&
                 m.name.toLowerCase() === skelSuperName)
        );

        // NEW: skeleton + a single robe is a complete character too (the robe carries no body parts).
        const bodyParts = charParts.filter(m => !robeRx.test(m.name));
        const loneRobe  = charParts.length === 1 && bodyParts.length === 0 && !!skeletonModel;
        if ((charParts.length > 1 || loneRobe) && (skeletonModel || bodyParts.length > 0) &&
            nonPartNonSkeleton.length === 0) {
          charParts.sort((a, b) => a.name.localeCompare(b.name));
          // Base = a real body part. A robe is never base (its helper chain would shadow the
          // skeleton bones); robes only → a copy of the skeleton model is the base.
          const base   = bodyParts.find(m => /pelvis/i.test(m.name)) || bodyParts[0] ||
            Object.assign({}, skeletonModel, { nodes: skeletonModel.nodes.slice(), animations: [], restPose: {}, animCount: 0 });
          const others = charParts.filter(m => m !== base);

          logInfoI18n('log_char_assembly', { n: charParts.length, base: base.name });

          // Robes (pmh0_robe001) may ship invisible render-0 helper trimeshes named after the
          // bones they cover (pelvis_g, lthigh_g, torso_g, …) in addition to the visible
          // "Robe" mesh. The helpers are NOT merged (they would shadow the skeleton's bone
          // dummies and show up as boxes).
          const isHelper  = n => n.type === 'trimesh' && n.render === 0 && n.verts.length > 0;
          const robeOffsets = new Map();   // part name → THREE.Vector3 (robe root position in skeleton space)
          // Body parts hidden by robes. Source of truth is the engine's parts_robe.2da (row = robe
          // number); helpers are incomplete there (no belt, robe002 has none). Without a table row
          // the robe's own helper names are the fallback. No table, no helpers → nothing is hidden.
          const robeHideKeys = new Set();
          for (const part of others) {
            const robe = robeRx.test(part.name);
            if (robe) {
              const row = partsRobeTable && partsRobeTable.get(parseInt(part.name.match(/(\d+)$/)[1], 10));
              if (row) row.forEach(k => robeHideKeys.add(k));
              else for (const n of part.nodes) {
                if (!isHelper(n)) continue;
                for (const [k, bone] of Object.entries(NWN_BONE_MAP)) {
                  if (k !== 'robe' && bone === n.name.toLowerCase()) robeHideKeys.add(k);
                }
              }
            }
            if (skinRobes.includes(part)) continue;   // skinned robe → cloak block below
            // A rigid robe is modelled in its own space: its helper bone chain (rootdummy, torso_g, …)
            // sits at different heights than in the skeleton (rootdummy z −0.225 vs 1.207).
            // The helpers therefore double as calibration points: place the robe root so the
            // first helper that also exists in the skeleton lands exactly on the skeleton's bone.
            // Without helpers (robe002): estimate from the mesh, see nwnRobeFitOffset().
            if (robe && skeletonModel) {
              const skelNames = new Set(skeletonModel.nodes.map(n => n.name.toLowerCase()));
              const anchor = part.nodes.find(n => isHelper(n) && skelNames.has(n.name.toLowerCase()));
              let off = null;
              if (anchor) {
                const sRoot = skeletonModel.name.toLowerCase();
                off = nwnNodeWorldPos(skeletonModel.nodes, anchor.name, sRoot)
                  .sub(nwnNodeWorldPos(part.nodes, anchor.name, part.name.toLowerCase()));
              } else {
                off = nwnRobeFitOffset(part);
                if (off) logInfoI18n('log_char_robe_fit', { part: part.name, z: off.z.toFixed(3) });
              }
              // Rigid robe + skeleton: generate skin weights and hand the robe to the cloak/skin
              // block below (offset baked into the skin node's position = pivot in skeleton space).
              if (off && NWN_ROBE_AUTOSKIN) {
                let n = 0;
                part.nodes = part.nodes.map(node => {
                  if (node.type !== 'trimesh' || isHelper(node) || node.faces.length === 0) return node;
                  const q    = axisAngleToQuat(...node.orientation);
                  const pos  = new THREE.Vector3(...node.position).add(off);
                  const vs   = node.verts.map(v => new THREE.Vector3(...v).applyQuaternion(q).add(pos));
                  n += vs.length;
                  return Object.assign({}, node, {
                    type: 'skin',
                    position: pos.toArray(),
                    vertexWeights: nwnRobeWeights(vs, skeletonModel, node.faces),
                  });
                });
                skinRobes.push(part);
                cloakParts.push(part);
                logInfoI18n('log_char_robe_autoskin', { part: part.name, n });
                continue;
              }
              if (off) robeOffsets.set(part.name, off);
            }
            for (const node of part.nodes) {
              if (robe && isHelper(node)) continue;
              base.nodes.push(node);
            }
            logInfoI18n('log_char_part', { part: part.name, base: base.name });
          }

          // ── Integrate skeleton bone nodes into base ─────────────────────────
          // The bone nodes (rootdummy, torso_g, rbicep_g …) from the skeleton
          // (pfa0.mdl) must be present in the scene so that:
          //   a) mergeAnimationsFromSupermodel accepts them as valid targets
          //      (mainNodeNames.has(boneName) → true)
          //   b) applyAnimFrame finds their Three.js objects in nodeObjects
          //   c) applySkinning can read the animated bone transforms
          // The root node of the skeleton is skipped; its direct children
          // are attached under base.name instead (parent remapping).
          if (skeletonModel) {
            const skelRootName = skeletonModel.name.toLowerCase();
            for (const node of skeletonModel.nodes) {
              if (node.name.toLowerCase() === skelRootName) continue;       // skip root
              if (base.nodes.find(n => n.name === node.name)) continue;     // no duplicate
              const patched = Object.assign({}, node);
              if ((patched.parent || '').toLowerCase() === skelRootName) {
                patched.parent = base.name;   // attach direct skeleton children to base root
              }
              base.nodes.push(patched);
            }
            logInfoI18n('log_char_skeleton', { name: skeletonModel.name });
          }
          // ─────────────────────────────────────────────────────────────────────

          // ── Integrate cloak(s) ───────────────────────────────────────────────
          // A cloak MDL repeats the skeleton's bone chain (rootdummy, torso_g,
          // Cloak_g, CL1_g … CR4_g) as invisible render-0 trimeshes plus one skin
          // node (Cloak_Skin) weighted to those bones. Only the skin node is new:
          // every bone name already exists in the skeleton, whose dummies are the
          // ones a_ba animates. So: skip all name duplicates (incl. the cloak's own
          // root dummy) and re-parent whatever hung off the cloak root to base.
          // Without a skeleton there are no bones to skin against → skip with a note.
          if (cloakParts.length > 0) {
            if (!skeletonModel) {
              for (const cloak of cloakParts) logWarnI18n('log_char_cloak_noskel', { name: cloak.name });
            } else {
              const have = new Set(base.nodes.map(n => n.name.toLowerCase()));
              // NEW: skinning looks bones up case-sensitively; skeletons and weights disagree
              // (pmh0 'Lbicep_g' vs robe003 weights 'lbicep_g') → use the skeleton's spelling.
              const skelCase = new Map(base.nodes.map(n => [n.name.toLowerCase(), n.name]));
              for (const cloak of cloakParts) {
                const cloakRoot = cloak.name.toLowerCase();
                let added = 0;
                for (const node of cloak.nodes) {
                  if (have.has(node.name.toLowerCase())) continue;   // bone / root duplicate
                  if (isHelper(node)) continue;                       // invisible bone proxies never render
                  const patched = Object.assign({}, node, { _cloak: true });
                  if (node.vertexWeights) {
                    patched.vertexWeights = node.vertexWeights.map(ps =>
                      ps.map(p => ({ bone: skelCase.get(p.bone.toLowerCase()) || p.bone, weight: p.weight })));
                  }
                  const par = (patched.parent || '').toLowerCase();
                  // MDL-NODE-050 (confirmed in game): a robe node directly under torso_g is drawn
                  // without its orientation (position and children stay). Skin nodes are left alone:
                  // their vertices are placed by the bones, not by the node transform.
                  if (robeRx.test(cloak.name) && par === 'torso_g' && patched.type !== 'skin') {
                    patched.orientation = [0, 0, 0, 0];
                  }
                  if (!par || par === 'null' || par === cloakRoot) patched.parent = base.name;
                  base.nodes.push(patched);
                  have.add(node.name.toLowerCase());
                  added++;
                }
                logInfoI18n(skinRobes.includes(cloak) ? 'log_char_robe_skin' : 'log_char_cloak', { name: cloak.name, n: added });
              }
            }
          }
          // ─────────────────────────────────────────────────────────────────────

          buildScene(base);
          // ── Reparent charpart roots to bones & hide bone debug meshes ────────
          // Skip positionCharacterParts() when skeleton is present:
          // Its computeWorld() ignores bone rotations (additive positions only),
          // causing misplacements. The bone Object3Ds are already correctly placed
          // in space by Three.js (including parent rotations).
          // → boneObj.add(partRoot) + position (0,0,0): part lands exactly at bone origin.
          if (skeletonModel) {

            // Case-insensitive bone lookup: skeletons of different models
            // use different capitalisations (e.g. Lbicep_g vs lbicep_g).
            // NWN_BONE_MAP values are always lowercase → build LC map once.
            const nodeObjLC = {};
            for (const [k, v] of Object.entries(nodeObjects)) {
              if (k) nodeObjLC[k.toLowerCase()] = v;
            }

            // Step 1: attach part roots to their bones, set local position to (0,0,0)
            for (const part of charParts) {
              if (part === base) continue;
              if (robeRx.test(part.name)) continue;   // robes are placed in Step 3 (anchor offset)
              const m = part.name.match(/^p[mf][a-z]\d_([a-z]+)\d+$/i);
              const boneName = NWN_BONE_MAP[m ? m[1].toLowerCase() : ''];
              if (!boneName) continue;
              const partRoot = nodeObjects[part.name];
              const boneObj  = nodeObjLC[boneName];
              if (!partRoot || !boneObj) continue;
              boneObj.add(partRoot);
              partRoot.position.set(0, 0, 0);
              partRoot.quaternion.identity();
            }

            // Reparent pelvis geometry children of base root to pelvis_g.
            // The base root itself cannot be moved (all bones hang from it).
            // Its geometry meshes (non-skeleton nodes) are attached directly
            // under their bone attachment node, like all other parts.
            // Cloak skin meshes stay on the base root: CPU skinning writes
            // vertices in model space, so they must not inherit a bone transform.
            const pelvisGObj   = nodeObjLC[NWN_BONE_MAP['pelvis']];
            const baseRootObj  = nodeObjects[base.name];
            const baseGeom     = [];   // base geometry moved to pelvis_g (needed for robe hiding)
            if (pelvisGObj && baseRootObj) {
              const skelNodeNames = new Set(
                skeletonModel.nodes.map(n => n.name.toLowerCase())
              );
              for (const ch of [...baseRootObj.children]) {
                if (ch.userData.nodeData?._cloak) continue;
                if (!skelNodeNames.has(ch.name.toLowerCase())) {
                  pelvisGObj.add(ch);
                  ch.position.set(0, 0, 0);
                  ch.quaternion.identity();
                  baseGeom.push(ch);
                }
              }
            }

            // Step 2: hide bone debug meshes.
            // Use identity comparison (!== child) instead of name comparison, because
            // debug spheres can carry the same name as their parent bone →
            // nodeObjects[name] would be truthy but point to the bone, not the debug mesh.
            const skelRootName = skeletonModel.name.toLowerCase();
            for (const node of skeletonModel.nodes) {
              if (node.name.toLowerCase() === skelRootName) continue;
              const obj = nodeObjects[node.name];
              if (!obj) continue;
              for (const child of obj.children) {
                if (nodeObjects[child.name] !== child) child.visible = false;
              }
            }

            // Step 3a: robe placement. Put the robe root at its anchor offset under the base
            // root (same frame as the skeleton), then attach() it to the follow bone — attach
            // keeps the world transform, so the robe sits right at rest and moves with the bone.
            for (const part of charParts) {
              if (!robeRx.test(part.name)) continue;
              const partRoot = nodeObjects[part.name];
              const off      = robeOffsets.get(part.name);
              if (!partRoot || !off) continue;
              baseRootObj.add(partRoot);
              partRoot.position.copy(off);
              partRoot.quaternion.identity();
              modelGroup.updateMatrixWorld(true);
              const followBone = nodeObjLC[NWN_BONE_MAP['robe']];
              if (followBone) followBone.attach(partRoot);
              logInfoI18n('log_char_robe_anchor', { part: part.name, z: off.z.toFixed(3) });
            }

            // Step 3: robe → hide the body parts parts_robe.2da (or, as fallback, the robe's helper
            // trimeshes) lists. Data-driven, so robes that cover different parts hide different
            // parts. Not listed → stays visible.
            if (robeHideKeys.size > 0) {
              const keyOf = name => {
                const m = name.match(/^p[mf][a-z]\d_([a-z]+)\d+$/i);
                return m ? m[1].toLowerCase() : '';
              };
              const hidden = [];
              for (const part of charParts) {
                const key = keyOf(part.name);
                if (!robeHideKeys.has(key)) continue;
                if (part === base) baseGeom.forEach(o => { o.visible = false; });
                else if (nodeObjects[part.name]) nodeObjects[part.name].visible = false;
                hidden.push(key);
              }
              logInfoI18n('log_char_robe', { n: hidden.length, parts: hidden.join(', ') });
            }
          } else {
            positionCharacterParts(charParts, skeletonModel);  // fallback mode B (BB stacking)
          }
          // ─────────────────────────────────────────────────────────────────────

          const n = applyTexturesToScene();
          if (typeof HotReload !== 'undefined') HotReload.onModelLoaded();
          logMissingTextures(base);
          if (n > 0) setStatus(fmt('status_model_tex', { name: base.name, n }));

          // ── Adopt supermodel animations from skeleton ────────────────────
          // The supermodel reference is in the skeleton (e.g. pfa0 → a_fa),
          // not in the individual parts. Transfer to base after assembly and
          // either merge immediately (if already loaded) or set pendingSupermodel
          // (for the deferred-load workflow via case A).
          const superSource = skeletonModel || base;
          const smName = (superSource.supermodel || '').toLowerCase();
          if (smName && smName !== 'null' && smName !== superSource.name.toLowerCase()) {
            base.supermodel = superSource.supermodel;

            const superModel =
              parsed[smName] ||
              Object.values(parsed).find(m => m.name.toLowerCase() === smName) ||
              extra[smName];

            if (superModel) {
              // Supermodel was among the loaded files → merge immediately
              const missingSuper = mergeSuperChain(base, superModel, parsed, extra);
              applyRestPose(base);
              saveGeometryPose();
              buildAnimUI(base);
              pendingSupermodel = missingSuper;
              setStatus(fmt('super_anims_loaded', { name: superModel.name, n: base.animations.length }));
            } else {
              // Not yet loaded → hint, user can supply supermodel later
              pendingSupermodel = base.supermodel;
              logWarnI18n('super_pending_warn', { name: base.name, super: base.supermodel });
              logInfoI18n('super_pending_info', { super: base.supermodel });
              setStatus(fmt('super_pending_status', { super: base.supermodel }));
            }
          }
          // ──────────────────────────────────────────────────────────────────

          return;
        }
      }
    }
    // ── End case D ───────────────────────────────────────────────────────────

    // ── Case C: Multi-Part Assembly (e.g. weapon parts _b_ / _m_ / _t_) ──────
    // Multiple MDLs loaded, all with geometry, none references another
    // as supermodel → assemble as a multi-part model.
    {
      const allParsed = Object.values(parsed);
      if (allParsed.length > 1) {

        // Collect supermodel names from all loaded models
        const superNames = new Set(
          allParsed
            .map(m => (m.supermodel || '').toLowerCase())
            .filter(sm => sm && sm !== 'null' && sm !== '')
        );

        // Candidates: have geometry + are not the supermodel of another + may have effects
        const parts = allParsed.filter(m =>
          !superNames.has(m.name.toLowerCase()) &&
          m.nodes.some(n => n.type !== 'dummy')
        );


        // Only if ALL candidates are completely independent (no setsupermodel)
        const allIndependent = parts.every(m => {
          const sm = (m.supermodel || '').toLowerCase();
          return !sm || sm === 'null' || sm === '';
        });

        if (parts.length > 1 && allIndependent) {
          // Sort alphabetically → deterministic (_b_ → _m_ → _t_)
          parts.sort((a, b) => a.name.localeCompare(b.name));
          const base = parts[0];

          for (let i = 1; i < parts.length; i++) {
            for (const node of parts[i].nodes) {
              base.nodes.push(node);
            }
            logInfoI18n('log_multi_part', { part: parts[i].name, base: base.name });
          }

          buildScene(base);
          const n = applyTexturesToScene();
          if (typeof HotReload !== 'undefined') HotReload.onModelLoaded();
          logMissingTextures(base);
          if (n > 0) setStatus(fmt('status_model_tex', { name: base.name, n }));
          return;
        }
      }
    }
    // ── End case C ───────────────────────────────────────────────────────

    // ── Case B: determine main model ──────────────────────────────────
    // Rule: the main model has a setsupermodel reference to a DIFFERENT model
    //       (i.e. NOT NULL and NOT itself).
    // The supermodel is used ONLY for animations, not for geometry.

    let mainModel = null;
    let superModelCandidate = null;

    // Step 1: find model with non-trivial supermodel reference
    for (const model of Object.values(parsed)) {
      const sm = (model.supermodel || '').toLowerCase();
      if (sm && sm !== 'null' && sm !== '' && sm !== model.name.toLowerCase()) {
        mainModel = model;
        break;
      }
    }

    // Step 2: no supermodel reference → prefer first model with geometry,
    // then fall back to any model with nodes (emitter-only, EFFECT class etc.)
    if (!mainModel) {
      for (const model of Object.values(parsed)) {
        const hasMesh = model.nodes.some(n =>
          n.type === 'trimesh' || n.type === 'skin' || n.type === 'danglymesh' || n.type === 'animmesh');
        if (hasMesh) { mainModel = model; break; }
      }
    }

    // Fallback: model without mesh but with nodes (e.g. fx_clouds: dummy + emitter only)
    if (!mainModel) {
      for (const model of Object.values(parsed)) {
        if (model.nodes.length > 0) { mainModel = model; break; }
      }
    }

    if (!mainModel || !mainModel.nodes.length) {
      logErrorI18n('err_no_nodes');
      alert(L('err_parse_title') + '\n' + L('err_no_nodes') + '\n\n' + L('err_parse_hint'));
      return;
    }

    // Step 3: find supermodel (NOT to be used as geometry base)
    if (mainModel.supermodel) {
      const smName = mainModel.supermodel.toLowerCase();
      if (smName && smName !== 'null') {
        superModelCandidate =
          parsed[smName] ||
          Object.values(parsed).find(m =>
            m.name.toLowerCase() === smName &&
            m.name.toLowerCase() !== mainModel.name.toLowerCase()) ||
          extra[smName];
      }
    }

    // Build scene with the geometry of the main model
    buildScene(mainModel);
    const n = applyTexturesToScene();
    if (typeof HotReload !== 'undefined') HotReload.onModelLoaded();
    logMissingTextures(mainModel);
    if (n > 0) setStatus(fmt('status_model_tex', { name: mainModel.name, n }));

    // Apply supermodel animations directly
    if (superModelCandidate) {
      const missingSuper = mergeSuperChain(mainModel, superModelCandidate, parsed, extra);
      applyRestPose(mainModel);
      saveGeometryPose();
      buildAnimUI(mainModel);
      pendingSupermodel = missingSuper;
      refreshBBox();

    } else if (mainModel.supermodel &&
               mainModel.supermodel.toLowerCase() !== 'null' &&
               mainModel.supermodel !== '') {
      // Supermodel was referenced but not loaded → hint
      pendingSupermodel = mainModel.supermodel;
      logWarnI18n('super_pending_warn', { name: mainModel.name, super: mainModel.supermodel });
      logInfoI18n('super_pending_info', { super: mainModel.supermodel });
      setStatus(fmt('super_pending_status', { super: mainModel.supermodel }));
    }
  }

  for (const file of mdlFiles) {
    const baseName = file.name.replace(/\.[^.]+$/, '').toLowerCase();
    const reader = new FileReader();

    reader.onload = async e => {
      const buffer = e.target.result;  // ArrayBuffer

      try {
        // Detect binary MDL and decompile if needed
        if (isBinaryMDL(buffer)) {
          // Show overlay immediately — even if WASM is still loading
          showDecompileOverlay(file.name);

          if (!cm.isReady()) {
            logInfoI18n('wasm_loading');
            cm.onProgress(_setDecompilePhase);
            try { await cm.ready(); } catch(wasmErr) {
              if (!_decompileCancelled) {
                logErrorI18n('wasm_unavailable', { msg: wasmErr.message });
                logErrorI18n('wasm_no_binary',   { name: file.name });
                hideDecompileOverlay();
                pending--;
                if (pending === 0) onAllRead();
              }
              return;
            }
            cm.onProgress(null);
          }

          // WASM ready → show decompile phase and wait one frame
          // so the browser renders the overlay before the sync WASM call blocks.
          _setDecompilePhase({ phase: 'decompile' });
          await new Promise(r => setTimeout(r, 16));

          logInfoI18n('dcmp_decompiling', { name: file.name });
          try {
            const ascii = await cm.decompile(buffer);
            if (_decompileCancelled) return;
            texts[baseName] = ascii;
            logInfoI18n('dcmp_done', { name: file.name });
          } catch (decompErr) {
            if (!_decompileCancelled) {
              logErrorI18n('dcmp_error', { name: file.name, msg: decompErr.message });
            }
          } finally {
            if (!_decompileCancelled) hideDecompileOverlay();
          }
        } else {
          // ASCII MDL: decode directly as text
          texts[baseName] = new TextDecoder('utf-8').decode(buffer);
        }
      } catch (err) {
        if (!_decompileCancelled) logError(file.name + ' — ' + err.message);
      }

      // On cancel: abort loading completely, no onAllRead()
      if (_decompileCancelled) return;

      pending--;
      if (pending === 0) onAllRead();
    };

    reader.onerror = () => {
      logError(file.name + ' — ' + L('status_read_error'));
      pending--;
      if (pending === 0) onAllRead();
    };

    // Always read as ArrayBuffer — we decide ASCII vs. binary afterwards
    reader.readAsArrayBuffer(file);
  }
}

// ─────────────────────────────────────────────
//  Drag & Drop  (multi-file)
// ─────────────────────────────────────────────
const dropZone = document.getElementById('drop-zone');
const viewport = document.getElementById('viewport');

function preventDefaults(e) { e.preventDefault(); e.stopPropagation(); }
['dragenter','dragover','dragleave','drop'].forEach(ev => document.addEventListener(ev, preventDefaults));
['dragenter','dragover'].forEach(ev => {
  viewport.addEventListener(ev, () => dropZone.classList.add('drag-over'));
  dropZone.addEventListener(ev, () => dropZone.classList.add('drag-over'));
});
['dragleave','drop'].forEach(ev => {
  viewport.addEventListener(ev, () => dropZone.classList.remove('drag-over'));
  dropZone.addEventListener(ev, () => dropZone.classList.remove('drag-over'));
});
// Tries to read the FileSystemFileHandle of the MDL file from a drop event
// and passes it to HotReload as the start-folder hint for showDirectoryPicker().
// Only available in Chrome/Edge (getAsFileSystemHandle); no-op in other browsers.
async function _captureModelHandle(items) {
  if (typeof HotReload === 'undefined' || !items) return;
  for (const item of items) {
    if (item.kind !== 'file') continue;
    try {
      const handle = await item.getAsFileSystemHandle();
      if (handle?.kind === 'file' && handle.name.toLowerCase().endsWith('.mdl')) {
        HotReload.setModelFileHandle(handle);
        break;
      }
    } catch (_) { /* API not available or access denied */ }
  }
}

viewport.addEventListener('drop', e => {
  const files = e.dataTransfer.files;          // save synchronously before DataTransfer is cleared
  _captureModelHandle(e.dataTransfer.items);   // fire-and-forget – handle is only needed at picker time
  loadFiles(files);
});
dropZone.addEventListener('drop', e => {
  const files = e.dataTransfer.files;
  _captureModelHandle(e.dataTransfer.items);
  loadFiles(files);
});
document.getElementById('file-input').addEventListener('change', e => { loadFiles(e.target.files); e.target.value=''; });

// ── Viewport drag highlight (only when sidebar is hidden) ───────────────
// Shows a golden border ring + label when files are dragged over the viewport
// and the sidebar is collapsed.
const _vpOverlay = document.getElementById('viewport-drag-overlay');

viewport.addEventListener('dragover', () => {
  if (document.getElementById('sidebar').classList.contains('collapsed')) {
    _vpOverlay.classList.add('drag-active');
  }
});

viewport.addEventListener('dragleave', e => {
  // Only deactivate when the cursor truly leaves the viewport
  if (!e.relatedTarget || !viewport.contains(e.relatedTarget)) {
    _vpOverlay.classList.remove('drag-active');
  }
});

viewport.addEventListener('drop', () => _vpOverlay.classList.remove('drag-active'));

// ── Native file drop (Tauri) ─────────────────────────────────────────────
// WebKitGTK (Linux) fires the HTML5 dragenter/dragover events for files dragged
// in from the file manager but delivers an EMPTY dataTransfer.files on drop, so
// the handlers above load nothing. Tauri's own drag-drop handler reports the
// real paths instead. It only fires when the window has dragDropEnabled: true
// (tauri.linux.conf.json); on Windows/macOS it stays false, no native events
// arrive and the HTML5 handlers above do the work, so nothing loads twice.
// ponytail: all dropped files are read into memory at once; folders are skipped.
(function () {
  const T  = window.__TAURI__;
  const wv = T && T.webview;
  if (!wv || !wv.getCurrentWebview || !T.fs || !T.core) return;   // plain browser

  const sidebar = document.getElementById('sidebar');
  function highlight(on) {
    dropZone.classList.toggle('drag-over', on);
    _vpOverlay.classList.toggle('drag-active', on && sidebar.classList.contains('collapsed'));
  }

  async function filesFromPaths(paths) {
    // Tauri's dialog/drop gives no fs access by itself — grant before reading.
    await T.core.invoke('grant_files_access', { paths });
    const files = [];
    for (const path of paths) {
      const info = await T.fs.stat(path);
      if (info.isDirectory) continue;
      const name = path.split(/[\\/]/).pop();
      files.push(new File([await T.fs.readFile(path)], name,
        { lastModified: info.mtime ? info.mtime.getTime() : Date.now() }));
    }
    return files;
  }

  wv.getCurrentWebview().onDragDropEvent(async ev => {
    const p = ev.payload;
    if (p.type === 'enter' || p.type === 'over') { highlight(true); return; }
    highlight(false);
    if (p.type !== 'drop' || !p.paths || !p.paths.length) return;
    try {
      const files = await filesFromPaths(p.paths);
      // Start folder hint for the Watch-Folder dialog (see hot_reload.js).
      const mdlPath = p.paths.find(x => /\.mdl$/i.test(x));
      if (mdlPath && typeof HotReload !== 'undefined') {
        HotReload.setModelFileHandle({ name: mdlPath.split(/[\\/]/).pop(), path: mdlPath });
      }
      loadFiles(files);
    } catch (e) {
      logError('[Drop] ' + (e && e.message ? e.message : e));
    }
  }).catch(e => console.warn('[Drop] native drop listener failed:', e));
})();

// ─────────────────────────────────────────────
// ─────────────────────────────────────────────
//  Decompile Overlay
// ─────────────────────────────────────────────

// Flag: true = user clicked cancel,
//        WASM is still running in the background but the result is discarded.
let _decompileCancelled = false;

// Updates the progress bar and phase label in the overlay.
// Called both as a cm.onProgress() callback and directly.
function _setDecompilePhase({ phase, pct = 0 }) {
  const bar   = document.getElementById('dcmp-progress-bar');
  const label = document.getElementById('dcmp-phase-label');
  if (!bar || !label) return;

  // Indeterminate phases (no exact %)
  const indeterminate = ['fetch_indeterminate', 'decode', 'compile', 'instantiate', 'wait', 'decompile'];

  if (phase === 'fetch') {
    bar.classList.remove('indeterminate');
    bar.style.width = pct + '%';
    label.textContent = fmt('dcmp_phase_fetch', { pct });
  } else if (phase === 'ready') {
    bar.classList.remove('indeterminate');
    bar.style.width = '100%';
    label.textContent = L('dcmp_phase_ready');
  } else if (indeterminate.includes(phase)) {
    bar.classList.add('indeterminate');
    const key = 'dcmp_phase_' + phase;
    label.textContent = L(key) || label.textContent;
  }
}

function showDecompileOverlay(filename) {
  _decompileCancelled = false;    // every new decompile starts clean
  const overlay   = document.getElementById('decompile-overlay');
  const fileLabel = document.getElementById('dcmp-filename');
  const bar       = document.getElementById('dcmp-progress-bar');
  const label     = document.getElementById('dcmp-phase-label');
  if (!overlay) return;
  if (fileLabel) fileLabel.textContent = filename;
  // Reset progress bar
  if (bar)   { bar.classList.add('indeterminate'); bar.style.width = ''; }
  if (label) label.textContent = L('dcmp_hint') || '';
  // Apply i18n to static texts
  overlay.querySelectorAll('[data-i18n]').forEach(el => {
    if (el.id === 'dcmp-phase-label') return;   // set dynamically
    const val = L(el.getAttribute('data-i18n'));
    if (val) el.textContent = val;
  });
  overlay.classList.add('active');
}

function hideDecompileOverlay() {
  const overlay = document.getElementById('decompile-overlay');
  if (overlay) overlay.classList.remove('active');
}

// Called by the cancel button in the overlay.
// Aborts the WASM fetch (if still running) and discards the result.
function cancelDecompile() {
  _decompileCancelled = true;
  if (typeof cm !== 'undefined' && typeof cm.cancelLoad === 'function') cm.cancelLoad();
  hideDecompileOverlay();
  clearSession();
  clearLog();
  setStatus(L('dcmp_cancelled'));
  logWarnI18n('dcmp_cancelled');
}

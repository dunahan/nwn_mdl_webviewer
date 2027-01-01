/* ═══════════════════════════════════════════════
   NWN MDL Viewer — Animation Engine & Render Loop
   ═══════════════════════════════════════════════ */

//  Animation Engine
// ─────────────────────────────────────────────
const animState = {
  current:  null,   // current animation object
  time:     0,
  playing:  false,
  speed:    1.0,
  scrubbing: false,
};

// Saved rest pose (geometry transforms) for reset
let geometryPose = {};  // nodeName → { pos, quat }

function saveGeometryPose() {
  geometryPose = {};
  for (const [name, obj] of Object.entries(nodeObjects)) {
    geometryPose[name] = {
      pos:   obj.position.clone(),
      quat:  obj.quaternion.clone(),
      scale: obj.scale.clone(),
    };
  }
}

// Linear interpolation between two keyframe arrays
function lerpKeys(keys, time) {
  if (!keys || keys.length === 0) return null;
  if (keys.length === 1) return keys[0];
  // Clamp to valid range
  if (time <= keys[0].t) return keys[0];
  if (time >= keys[keys.length - 1].t) return keys[keys.length - 1];
  // Find surrounding keys
  let lo = 0, hi = keys.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (keys[mid].t <= time) lo = mid; else hi = mid;
  }
  const a = keys[lo], b = keys[hi];
  const alpha = (b.t === a.t) ? 0 : (time - a.t) / (b.t - a.t);
  return { lo: a, hi: b, alpha };
}

// NEW: Cubic Hermite spline for one scalar component of a Bezier controller
// segment (positionbezierkey / scalebezierkey). p0/p1 = key values at the
// segment start/end, m0/m1 = the two Hermite derivatives (callers pass
// 3×tanOut / -3×tanIn — see applyAnimFrame()), s = position within the
// segment [0,1] (== lerpKeys' "alpha").
// Tangent convention verified against plc_a01.mdl (the official Bezier demo
// model) + its reference video: NWN stores tanOut/tanIn as Bezier
// control-point handle offsets (not raw derivatives) with tanIn pointing
// backward — hence ×3 (standard Bezier↔Hermite conversion) and the negation
// on tanIn, both applied at the call sites, not in this function.
function hermite1D(p0, m0, p1, m1, s) {
  const s2 = s * s, s3 = s2 * s;
  const h00 =  2 * s3 - 3 * s2 + 1;
  const h10 =      s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 =      s3 -     s2;
  return h00 * p0 + h10 * m0 + h01 * p1 + h11 * m1;
}

// Interpolation for emitterKey arrays ({ t, vals[] }) — returns interpolated vals array.
function lerpEmitterKey(keys, time) {
  if (!keys || keys.length === 0) return null;
  if (time <= keys[0].t) return keys[0].vals;
  if (time >= keys[keys.length - 1].t) return keys[keys.length - 1].vals;
  let lo = 0, hi = keys.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (keys[mid].t <= time) lo = mid; else hi = mid; }
  const a = keys[lo], b = keys[hi];
  const frac = (b.t === a.t) ? 0 : (time - a.t) / (b.t - a.t);
  return a.vals.map((v, i) => v + (b.vals[i] - v) * frac);
}

function applyAnimFrame(anim, time) {
  for (const [nodeName, data] of Object.entries(anim.nodes)) {
    const obj = nodeObjects[nodeName];
    if (!obj) continue;

    // Interpolate position
    if (data.posKeys.length > 0) {
      const r = lerpKeys(data.posKeys, time);
      if (r && r.alpha !== undefined) {
        // NEW: positionbezierkey carries per-key tanOut/tanIn — use a cubic
        // Hermite curve instead of a straight lerp when both ends have them.
        // Plain positionkey entries have no tanOut/tanIn → falls through to
        // the existing linear path unchanged.
        // FIX: tanIn is stored as a backward-pointing handle (points away from
        // the direction of travel, matching the toolset's tangent-handle
        // convention) — negate it to get the forward derivative the Hermite
        // basis expects. Without this the curve bows inward (cuts corners)
        // instead of bulging outward along the intended path; confirmed
        // against a reference video where the curved paths run outside the
        // straight-line keyframe polygon, not inside it.
        // FIX: tanIn/tanOut are Bezier control-point handle offsets, not raw
        // Hermite derivatives — the standard conversion is derivative = 3 ×
        // handle offset (P1 = P0 + m0/3 for a cubic Bezier from a Hermite
        // tangent). Without ×3 the curve bulges the right direction but far
        // too weakly; confirmed against the reference video's amplitude.
        if (r.lo.tanOut && r.hi.tanIn) {
          obj.position.set(
            hermite1D(r.lo.x, 3 * r.lo.tanOut[0], r.hi.x, -3 * r.hi.tanIn[0], r.alpha),
            hermite1D(r.lo.y, 3 * r.lo.tanOut[1], r.hi.y, -3 * r.hi.tanIn[1], r.alpha),
            hermite1D(r.lo.z, 3 * r.lo.tanOut[2], r.hi.z, -3 * r.hi.tanIn[2], r.alpha)
          );
        } else {
          obj.position.set(
            r.lo.x + (r.hi.x - r.lo.x) * r.alpha,
            r.lo.y + (r.hi.y - r.lo.y) * r.alpha,
            r.lo.z + (r.hi.z - r.lo.z) * r.alpha
          );
        }
      } else if (r) {
        obj.position.set(r.x, r.y, r.z);
      }
    }

    // Interpolate orientation (axis-angle → quaternion → slerp)
    if (data.oriKeys.length > 0) {
      const r = lerpKeys(data.oriKeys, time);
      if (r && r.alpha !== undefined) {
        const qa = axisAngleToQuat(r.lo.ax, r.lo.ay, r.lo.az, r.lo.angle);
        const qb = axisAngleToQuat(r.hi.ax, r.hi.ay, r.hi.az, r.hi.angle);
        obj.quaternion.slerpQuaternions(qa, qb, r.alpha);
      } else if (r) {
        obj.quaternion.copy(axisAngleToQuat(r.ax, r.ay, r.az, r.angle));
      }
    }

    // Interpolate scale (scalekey)
    if (data.scaleKeys && data.scaleKeys.length > 0) {
      const r = lerpKeys(data.scaleKeys, time);
      if (r && r.alpha !== undefined) {
        // NEW: same Hermite/linear split as position, just scalar.
        // FIX: tanIn negated + ×3 handle→derivative factor — see the
        // identical fixes on posKeys above.
        const s = (r.lo.tanOut !== undefined && r.hi.tanIn !== undefined)
          ? hermite1D(r.lo.s, 3 * r.lo.tanOut, r.hi.s, -3 * r.hi.tanIn, r.alpha)
          : r.lo.s + (r.hi.s - r.lo.s) * r.alpha;
        obj.scale.setScalar(s);
      } else if (r) {
        obj.scale.setScalar(r.s);
      }
    }

    // Interpolate alpha (alphakey — EFFECT models animate mesh transparency)
    const aKeys = data.emitterKeys && data.emitterKeys.alpha;
    if (aKeys && aKeys.length > 0) {
      let alpha;
      if (time <= aKeys[0].t) {
        alpha = aKeys[0].vals[0];
      } else if (time >= aKeys[aKeys.length - 1].t) {
        alpha = aKeys[aKeys.length - 1].vals[0];
      } else {
        let lo = 0, hi = aKeys.length - 1;
        while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (aKeys[mid].t <= time) lo = mid; else hi = mid; }
        const a = aKeys[lo], b = aKeys[hi];
        const frac = (b.t === a.t) ? 0 : (time - a.t) / (b.t - a.t);
        alpha = a.vals[0] + (b.vals[0] - a.vals[0]) * frac;
      }
      // Take meshOpacity slider into account (global variable from scene.js / ui.js)
      const mats = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
      for (const mat of mats) {
        mat.opacity     = alpha * (typeof meshOpacity === 'number' ? meshOpacity : 1.0);
        // FIX: a constant "alpha 1" must not push opaque meshes into the blend queue,
        // and must not un-hide render-0 meshes.
        mat.transparent = mat.opacity < 1 || !!obj.userData.baseTransparent;
        mat.visible     = obj.userData.nodeData?.render !== 0 && mat.opacity > 0.001;
      }
    }

    // Interpolate selfillumcolor (selfillumcolorkey / selfillumcolorbezierkey —
    // animated emissive color for EFFECT-class nodes)
    const sicKeys = data.emitterKeys && data.emitterKeys.selfillumcolor;
    if (sicKeys && sicKeys.length > 0) {
      const v = lerpEmitterKey(sicKeys, time);
      if (v && v.length >= 3) {
        const mats = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
        for (const mat of mats) {
          if (mat.emissiveMap) mat.emissive.setRGB(v[0], v[1], v[2]);
        }
      }
    }

    // Animate light properties (colorkey, radiuskey, multiplierkey)
    const mdlLight = obj.userData && obj.userData.mdlLight;
    if (mdlLight && data.emitterKeys) {
      const ck = data.emitterKeys.color;
      if (ck && ck.length > 0) {
        const v = lerpEmitterKey(ck, time);
        if (v && v.length >= 3) mdlLight.color.setRGB(v[0], v[1], v[2]);
      }
      const rk = data.emitterKeys.radius;
      if (rk && rk.length > 0) {
        const v = lerpEmitterKey(rk, time);
        if (v) mdlLight.distance = v[0];
      }
      const mk = data.emitterKeys.multiplier;
      if (mk && mk.length > 0) {
        const v = lerpEmitterKey(mk, time);
        if (v) mdlLight.intensity = v[0];
      }
    }

    // UV animation (animmesh) — animtverts: linear interpolation between frames.
    // Instead of a hard frame step, the UV coordinates of two adjacent frames
    // are blended via alpha → smooth camera pan instead of jumping.
    if (data.animTverts && data.animTverts.length > 0 && data.samplePeriod > 0) {
      const geo = obj.geometry;
      if (geo && geo.userData.animFaceTverts) {
        const vertCount  = geo.userData.animVertCount  || 1;
        const numFrames  = Math.floor(data.animTverts.length / vertCount);
        if (numFrames > 0) {
          // Fractional frame position: e.g. 1.7 → between frame 1 and frame 2
          const rawFrame = (time / data.samplePeriod) % numFrames;
          const frameA   = Math.floor(rawFrame) % numFrames;
          const frameB   = (frameA + 1) % numFrames;
          const alpha    = rawFrame - Math.floor(rawFrame);
          const faceTverts = geo.userData.animFaceTverts;  // Int16Array: faces*3
          const uvArr      = geo.attributes.uv.array;
          const numFaces   = (faceTverts.length / 3) | 0;
          const offA       = frameA * vertCount;
          const offB       = frameB * vertCount;
          for (let fi = 0; fi < numFaces; fi++) {
            for (let k = 0; k < 3; k++) {
              const ti  = faceTverts[fi * 3 + k];
              const uvA = data.animTverts[offA + ti];
              const uvB = data.animTverts[offB + ti];
              uvArr[fi * 6 + k * 2 + 0] = uvA[0] + (uvB[0] - uvA[0]) * alpha;
              uvArr[fi * 6 + k * 2 + 1] = 1.0 - (uvA[1] + (uvB[1] - uvA[1]) * alpha);  // V-flip
            }
          }
          geo.attributes.uv.needsUpdate = true;
        }
      }
    }
  }
}

function resetToPose() {
  // Return to rest pose (geometry transforms + rest pose keys)
  for (const [name, pose] of Object.entries(geometryPose)) {
    const obj = nodeObjects[name];
    if (!obj) continue;
    obj.position.copy(pose.pos);
    obj.quaternion.copy(pose.quat);
    if (pose.scale) obj.scale.copy(pose.scale);
    // Reset light properties to MDL base values
    if (obj.userData && obj.userData.mdlLight && obj.userData.nodeData) {
      const nd    = obj.userData.nodeData;
      const light = obj.userData.mdlLight;
      light.color.setRGB(nd.lightColor[0], nd.lightColor[1], nd.lightColor[2]);
      light.distance  = nd.lightRadius;
      light.intensity = nd.lightMultiplier;
    }
    // FIX: undo animated alpha / selfillum, else they stick in the next animation.
    const nd0 = obj.userData?.nodeData;
    if (obj.userData?.baseOpacity !== undefined && obj.material) {
      const mat = obj.material;
      mat.opacity     = obj.userData.baseOpacity * (typeof meshOpacity === 'number' ? meshOpacity : 1.0);
      mat.transparent = mat.opacity < 1 || obj.userData.baseTransparent;
      mat.visible     = nd0?.render !== 0;
      if (mat.emissiveMap && nd0?.selfIllumColor) mat.emissive.setRGB(...nd0.selfIllumColor);
    }
    // animmesh: reset UVs to the base geometry state
    // so that no stale frame remains visible when switching to an anim without animtverts.
    if (obj.geometry && obj.geometry.userData.baseUVs) {
      obj.geometry.attributes.uv.array.set(obj.geometry.userData.baseUVs);
      obj.geometry.attributes.uv.needsUpdate = true;
    }
  }
}

// ── CPU Skinning (Linear Blend Skinning in NWN Z-Up space) ──────────────────
// Formula per vertex:  finalPos = Σ_i ( weight_i × skinMat_i × bindPos )
// skinMat_i = currentBoneNWN × inverseBoneBindNWN
// All matrices and positions in NWN space (before modelGroup -90° X rotation).
// The modelGroup rotation is applied to the skin mesh automatically by Three.js.
const _sk = {
  mgInv:   new THREE.Matrix4(),
  boneMat: new THREE.Matrix4(),
  vBind:   new THREE.Vector3(),
  vTmp:    new THREE.Vector3(),
  vFinal:  new THREE.Vector3(),
};

// Bone-Name → finale Skin-Matrix (NWN-Space), pro Frame neu befüllt.
// ponytail: Map wird jeden Frame neu angelegt statt gepoolt — bei ~30-60
// Bones ist die Allokation vernachlässigbar gegen die eingesparten
// Matrix-Multiplikationen. Falls GC-Druck je messbar wird: persistenten
// Matrix4-Pool pro Bone anlegen statt Map.clear() pro Frame.
const _skinMatCache = new Map();

function _getSkinMat(bone, bindInv) {
  let m = _skinMatCache.get(bone);
  if (m) return m;
  const boneObj = nodeObjects[bone];
  if (!boneObj || !bindInv[bone]) return null;
  m = new THREE.Matrix4();
  _sk.boneMat.multiplyMatrices(_sk.mgInv, boneObj.matrixWorld);
  m.multiplyMatrices(_sk.boneMat, bindInv[bone]);
  _skinMatCache.set(bone, m);
  return m;
}

function applySkinning() {
  if (!currentModel || !window._nwnBindInvMatrices || !window._nwnModelGroup) return;
  const bindInv = window._nwnBindInvMatrices;
  const mg      = window._nwnModelGroup;

  // Compute mg_inv once per frame: transforms bone.matrixWorld into NWN space
  mg.updateMatrixWorld(true);
  _sk.mgInv.copy(mg.matrixWorld).invert();

  // Eine Skin-Matrix pro Bone für diesen Frame — wird beim ersten
  // Vertex, der den Bone nutzt, berechnet und danach wiederverwendet.
  _skinMatCache.clear();

  for (const node of currentModel.nodes) {
    if (node.type !== 'skin') continue;
    const obj = nodeObjects[node.name];
    if (!obj || !(obj instanceof THREE.Mesh)) continue;
    const geo = obj.geometry;
    if (!geo.userData.hasSkin) continue;

    const bindPos      = geo.userData.bindPositions;   // NWN model-space
    const perVertW     = geo.userData.perVertWeights;
    const posArr       = geo.attributes.position.array;
    const nVerts       = perVertW.length;

    for (let i = 0; i < nVerts; i++) {
      const pairs = perVertW[i];
      _sk.vFinal.set(0, 0, 0);
      _sk.vBind.set(bindPos[i * 3], bindPos[i * 3 + 1], bindPos[i * 3 + 2]);

      let totalW = 0;
      for (const { bone, weight } of pairs) {
        const skinMat = _getSkinMat(bone, bindInv);
        if (!skinMat) continue;

        _sk.vTmp.copy(_sk.vBind).applyMatrix4(skinMat);
        _sk.vFinal.addScaledVector(_sk.vTmp, weight);
        totalW += weight;
      }

      if (totalW < 1e-6) {
        _sk.vFinal.copy(_sk.vBind);        // Fallback: bind position
      } else if (Math.abs(totalW - 1.0) > 0.01) {
        _sk.vFinal.divideScalar(totalW);   // Normalize weights
      }

      posArr[i * 3]     = _sk.vFinal.x;
      posArr[i * 3 + 1] = _sk.vFinal.y;
      posArr[i * 3 + 2] = _sk.vFinal.z;
    }

    geo.attributes.position.needsUpdate = true;
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  }
}

// Apply rest pose from model to scene (required after supermodel merge)
function applyRestPose(model) {
  for (const node of model.nodes) {
    const obj = nodeObjects[node.name];
    if (!obj) continue;
    const restPose = model.restPose && model.restPose[node.name];
    if (restPose) {
      if (restPose.orientation) {
        const [ax, ay, az, angle] = restPose.orientation;
        obj.quaternion.copy(axisAngleToQuat(ax, ay, az, angle));
      }
      if (restPose.position) {
        obj.position.set(...restPose.position);
      }
      if (restPose.scale != null) {
        obj.scale.setScalar(restPose.scale);
      }
    }
  }
}


function buildAnimUI(model) {
  const panel = document.getElementById('anim-panel');
  const sel   = document.getElementById('anim-select');
  if (!model.animations || model.animations.length === 0) {
    panel.style.display = 'none';
    return;
  }
  panel.style.display = 'block';
  sel.innerHTML = '';
  for (const a of model.animations) {
    const opt = document.createElement('option');
    opt.value = a.name;
    opt.textContent = a.name + '  (' + a.length.toFixed(2) + 's)';
    sel.appendChild(opt);
  }
  // Select first animation but do not start it
  selectAnim(model.animations[0].name, false);
}

function selectAnim(name, autoPlay) {
  const model = currentModel;
  if (!model) return;
  const anim = model.animations.find(a => a.name === name);
  if (!anim) return;
  animState.current  = anim;
  animState.time     = 0;
  animState.playing  = false;
  document.getElementById('btn-anim-play').textContent = '▶';
  document.getElementById('anim-scrubber').value = 0;
  updateAnimTimeDisplay();
  resetToPose();
  applyAnimFrame(anim, 0);
  applySkinning();
  if (autoPlay) { animState.playing = true; document.getElementById('btn-anim-play').textContent = '⏸'; }
}

function onAnimSelect(name) { selectAnim(name, false); }

function toggleAnimPlay() {
  if (!animState.current) return;
  animState.playing = !animState.playing;
  document.getElementById('btn-anim-play').textContent = animState.playing ? '⏸' : '▶';
}

function onScrub(val) {
  if (!animState.current) return;
  animState.time = (val / 1000) * animState.current.length;
  animState.playing = false;
  document.getElementById('btn-anim-play').textContent = '▶';
  applyAnimFrame(animState.current, animState.time);
  applySkinning();
  updateAnimTimeDisplay();
}

function setAnimSpeed(s) {
  animState.speed = s;
  document.querySelectorAll('.speed-btn').forEach(b => {
    b.classList.toggle('active', parseFloat(b.textContent) === s ||
      (s === 0.25 && b.textContent === '¼×') ||
      (s === 0.5  && b.textContent === '½×') ||
      (s === 1    && b.textContent === '1×') ||
      (s === 2    && b.textContent === '2×'));
  });
}

function updateAnimTimeDisplay() {
  if (!animState.current) return;
  const cur = animState.time.toFixed(2).padStart(5);
  const tot = animState.current.length.toFixed(2);
  document.getElementById('anim-time-display').textContent = cur + ' / ' + tot;
  if (!animState.scrubbing) {
    const frac = animState.current.length > 0 ? animState.time / animState.current.length : 0;
    document.getElementById('anim-scrubber').value = Math.round(frac * 1000);
  }
}

function tickAnimation(dt) {
  if (!animState.playing || !animState.current) return;
  animState.time += dt * animState.speed;
  if (animState.time >= animState.current.length) {
    animState.time = animState.time % animState.current.length;
  }
  applyAnimFrame(animState.current, animState.time);
  applySkinning();
  updateAnimTimeDisplay();
}

// ── TXI proceduretype cycle ────────────────────────────────────────────────
// Animates textures with proceduretype cycle (numx/numy/fps from TXI cache).
// Runs independently of the MDL animation channel on a real-time basis.
// txiCache is populated by txi.js; each entry: { proceduretype, numx, numy, fps, blending, ... }
let txiWallTime = 0;

function tickTxiCycle(dt) {
  txiWallTime += dt;
  if (!currentModel) return;
  if (typeof txiCache === 'undefined') return;
  for (const node of currentModel.nodes) {
    if (node.type !== 'trimesh' && node.type !== 'animmesh') continue;
    const bitmapKey = node.bitmap ? node.bitmap.toLowerCase() : '';
    if (!bitmapKey) continue;
    const txi = txiCache[bitmapKey];
    if (!txi || (txi.proceduretype || '').toLowerCase() !== 'cycle') continue;
    const numx = txi.numx || 1;
    const numy = txi.numy || 1;
    const fps  = txi.fps  || 1;
    const totalFrames = numx * numy;
    const frameIdx = Math.floor(txiWallTime * fps) % totalFrames;
    const col = frameIdx % numx;
    const row = Math.floor(frameIdx / numx);
    const obj = nodeObjects[node.name];
    if (!obj || !obj.material) continue;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (!mat || !mat.map) continue;
    // Set texture crop via repeat/offset (no UV buffer update needed).
    mat.map.repeat.set(1 / numx, 1 / numy);
    mat.map.offset.set(col / numx, (numy - 1 - row) / numy);  // V-flip for Three.js
  }
}


function resize() {
  const vp = document.getElementById('viewport');
  const w = vp.clientWidth, h = vp.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

window.addEventListener('resize', resize);
resize();
updateCamera();
loadLanguage();   // Load language (async) — applies data-i18n attributes

let lastTime = 0;
function animate(time) {
  requestAnimationFrame(animate);
  const dt = (time - lastTime) * 0.001;
  lastTime = time;
  if (autoRotate && modelGroup) {
    orbit.theta += dt * 0.4;
    updateCamera();
  }
  tickAnimation(dt);
  if (typeof tickAllEmitters === 'function') tickAllEmitters(dt);
  if (typeof tickDangly === 'function') tickDangly(dt);
  tickTxiCycle(dt);
  renderer.render(scene, camera);
}
animate(0);

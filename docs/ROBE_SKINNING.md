# Rigid robes: generated skin weights

`pmh0_robe001` / `pmh0_robe002` are plain trimeshes without weights. The engine's mechanism for them is yet
unknown to me (see the comment above `NWN_ROBE_AUTOSKIN` in `js/loader.js`), so the viewer generates skin weights
from the skeleton (`nwnRobeWeights()`, `js/loader.js`) and the robe takes the normal CPU-skinning path.

## What it does

1. **Capsule weights.** Every vertex weighs `1 / (distance to the capsule surface + 0.01)^4` against body
   capsules (`NWN_ROBE_SEGMENTS`). Inside a capsule the weight is ~1e8, so a vertex inside the torso belongs to
   the torso alone.
2. **Sleeves are found through the mesh, not through distance.** A *share* is the part of a vertex's weight that
   lies on forearm+hand. Vertices with share >= `shareLo` are joined along mesh edges; a group of >= `minGroup`
   vertices is a sleeve (robe001/002: 25-37 per side). Skirt vertices beside a cuff (robe001 v37/46/54,
   robe002 v63/81/100) sit 0.03-0.2 from the arm and look like sleeve by distance, but form groups of 1-2.
   Vertices whose neighbours are >= `holeFraction` sleeve are sleeve too (robe001 v181/198: share ~0 because
   the hip capsule is close).
3. **Sleeve vertices take arm bones only** (bicep, forearm, hand). Body bones next to the tube (pelvis,
   thigh) held 20-40 % of the cuff weight, which stretched the sleeve into a sheet down to the skirt in
   raised-arm poses (`worship`, `salute`).
4. **Everything else loses its arm weights below the elbow** (fade from elbow+0.05 to elbow-0.17), so the
   skirt next to the hands stays on the body.
5. **Forearm and hand are pooled and split `wristHand`** (0.5), so the cuff turns about the wrist.
6. **One smoothing pass** over the sleeve neighbours (`smooth` 0.5) softens the elbow crease.

The two sets (arm-only and rest) are normalised first and then blended by the sleeve factor. Scaling raw
weights would not work: a vertex inside a capsule weighs ~1e8 and would still win at a factor of 0.01.

## Tuning (`NWN_ROBE_SLEEVE`)

| Key | Default | Effect |
|---|---|---|
| `shareLo`, `shareHi` | 0.30, 0.55 | share range from skirt to sleeve; a symmetric pair can straddle it |
| `minGroup` | 6 | smallest connected group that counts as a sleeve |
| `holeFraction` | 0.75 | neighbour fraction that makes a vertex sleeve; 0.5 creeps ring by ring to the shoulder |
| `follow` | 1.0 | 0 = sleeves stay rigid on the body (hands poke out), 1 = they follow the arm |
| `smooth` | 0.5 | 0 = off; more than one pass smears the cuff towards the elbow |
| `wristHand` | 0.5 | 0 = cuff follows the forearm only |

## Limits

- Geometric guess tuned on robe001/002, not the engine's rule. Other robes may need different thresholds.
- Without `faces` no sleeve is detected; the arms then just fade out below the elbow.
- The elbow bend in `worship` is in the skeleton/animation (the bare arms bend the same); the weights do
  not change it.
- Bone names are those of `pmh0` (`lforearm_g`, `lhand_g`, ...).

## Check

`tests/robe_weights.check.js` checks the vertices above against your install (the models are Beamdog assets
and not in this repository):

    npm install three --no-save
    node tests/robe_weights.check.js js/loader.js <dir with pmh0.mdl, pmh0_robe001.mdl, pmh0_robe002.mdl>

// 12 Handcrafted BlackcardU Kingsway Mansion Mini-Golf Holes
// Each hole includes a clean `theme` object so every hole is distinctly styled and easy to customize further.

function polyWalls(pts, style = "stone") {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    out.push([a[0], a[1], b[0], b[1], style]);
  }
  return out;
}

export const HOLES = [
  // 1. Kingsway Front Walk — Par 2
  {
    id: 1,
    name: "Kingsway Front Walk",
    par: 2,
    subtitle: "Straight down the rose-lined walk toward the 4 pillars",
    theme: {
      id: "rose-walk",
      label: "Kingsway Rose Garden",
      flowerColors: [0xe11d48, 0xf43f5e, 0xfbbf24],
      hedgeColor: 0x2c7a44,
      lightTint: 0xffe4b5,
      arch: { x: 0, z: -10.0, span: 5.4, rotY: 0 },
      medallion: { x: 0, z: 11.2, r: 1.75 },
      flowerBeds: [[-4.2, 4.5, 3.4, 1.1, Math.PI/2], [4.2, 4.5, 3.4, 1.1, Math.PI/2], [-4.2, -3.5, 3.4, 1.1, Math.PI/2], [4.2, -3.5, 3.4, 1.1, Math.PI/2]],
      topiaries: [[-3.8, 8.2], [3.8, 8.2], [-3.8, -8.2], [3.8, -8.2]],
      hedges: [[-5.6, 0.5, 6.0, Math.PI/2], [5.6, 0.5, 6.0, Math.PI/2]],
    },
    start: [0, 7.2],
    cup: [0, -7.2],
    cameraYaw: 0,
    scenery: {
      mansionPos: [0, 0, -21],
      mansionRotY: 0,
      fountainPos: [-11.5, 0, -6],
      lampposts: [[-4.4, -0.5, true], [4.4, 1.2, false]],
    },
    surfaces: [
      { x: 0, z: 0, w: 5.2, d: 17.6, type: "turf", y: 0 },
    ],
    walls: [
      ...polyWalls([[-2.6, 8.8], [2.6, 8.8], [2.6, -8.8], [-2.6, -8.8]], "stone"),
      [-2.6, -7.0, -1.2, -8.8, "marble"],
      [2.6, -7.0, 1.2, -8.8, "marble"],
    ],
    bumpers: [],
    movers: [],
  },

  // 2. Lantern Bend — Par 2
  {
    id: 2,
    name: "Lantern Bend",
    par: 2,
    subtitle: "Bank off the marble corner under the Kingsway lantern",
    theme: {
      id: "lavender-bend",
      label: "Lavender Lantern Walk",
      flowerColors: [0xa855f7, 0xc084fc, 0x38bdf8],
      hedgeColor: 0x2a7542,
      lightTint: 0xffe0c4,
      arch: { x: 0.5, z: -4.5, span: 5.0, rotY: Math.PI / 2 },
      flowerBeds: [[-9.4, 2.0, 4.2, 1.2, Math.PI/2], [2.5, -8.4, 5.2, 1.2, 0], [1.5, -0.6, 4.0, 1.1, 0]],
      topiaries: [[-9.2, 7.2], [-9.2, -6.5], [9.4, -6.5], [9.4, -2.5]],
      hedges: [[-1.5, 3.0, 5.2, Math.PI/2]],
    },
    start: [-5.5, 6.2],
    cup: [6.2, -4.5],
    cameraYaw: 0,
    scenery: {
      mansionPos: [4, 0, -21],
      mansionRotY: -0.15,
      fountainPos: [-12, 0, -10],
      lampposts: [[-8.8, -7.2, true], [9.5, -7.2, false]],
    },
    surfaces: [
      { x: -5.5, z: 1.0, w: 4.6, d: 13.6, type: "turf", y: 0 },
      { x: 1.8, z: -4.5, w: 12.6, d: 4.6, type: "turf", y: 0 },
      // v1.4.3: corner patch inside the marble diagonal rail at the bottom-left bend.
      // The vertical lane turf stops at z=-5.8 and the cross lane starts at x=-4.5, which left a
      // dark-lawn pocket (false OUT OF BOUNDS). Patch overlaps both lanes by 0.15 and runs to the
      // wall centrelines and the diagonal centreline from (-7.8,-4.2) to (-5.2,-6.8).
      { type: "turf", y: 0, x: -5.35, z: -6.225, w: 2.0, d: 1.15, poly: [[-6.35, -5.65], [-5.2, -6.8], [-4.35, -6.8], [-4.35, -5.65], [-6.35, -5.65]] },
    ],
    walls: [
      ...polyWalls([
        [-7.8, 7.8], [-3.2, 7.8], [-3.2, -2.2],
        [8.1, -2.2], [8.1, -6.8], [-7.8, -6.8]
      ], "stone"),
      [-7.8, -4.2, -5.2, -6.8, "marble"],
    ],
    bumpers: [],
    movers: [],
  },

  // 3. Tumnus Fountain Courtyard — Par 3
  {
    id: 3,
    name: "Tumnus Fountain Courtyard",
    par: 3,
    subtitle: "Wrap left or right around the Ian Tumnus statue fountain",
    theme: {
      id: "hydrangea-courtyard",
      label: "Tumnus Hydrangea Courtyard",
      flowerColors: [0x38bdf8, 0x818cf8, 0xf43f5e],
      hedgeColor: 0x2f8048,
      lightTint: 0xffebc2,
      arch: { x: 0, z: -12.0, span: 6.2, rotY: 0 },
      medallion: { x: 0, z: 13.0, r: 1.85 },
      flowerBeds: [[-7.4, 3.6, 4.0, 1.2, Math.PI/2], [7.4, 3.6, 4.0, 1.2, Math.PI/2], [-7.4, -3.6, 4.0, 1.2, Math.PI/2], [7.4, -3.6, 4.0, 1.2, Math.PI/2]],
      topiaries: [[-4.8, 10.2], [4.8, 10.2], [-4.8, -10.2], [4.8, -10.2]],
      hedges: [[-8.8, 0, 7.0, Math.PI/2], [8.8, 0, 7.0, Math.PI/2]],
    },
    start: [0, 9.2],
    cup: [0, -9.0],
    cameraYaw: 0,
    scenery: {
      mansionPos: [0, 0, -24],
      mansionRotY: 0,
      fountainPos: [0, 0, 0],
      fountainInPlay: true,
      fountainRadius: 2.65,
      lampposts: [[-7.6, 0, true], [7.6, 0, false]],
    },
    surfaces: [
      { x: 0, z: 0, w: 11.4, d: 21.6, type: "turf", y: 0 },
    ],
    walls: [
      ...polyWalls([
        [-3.2, 10.8], [3.2, 10.8], [5.7, 5.2], [5.7, -5.2],
        [3.2, -10.8], [-3.2, -10.8], [-5.7, -5.2], [-5.7, 5.2]
      ], "marble"),
    ],
    bumpers: [
      { x: 0, z: 0, r: 2.85, style: "fountain", bouncy: false },
    ],
    movers: [],
  },

  // 4. The Penguin Slide — Par 3
  {
    id: 4,
    name: "The Penguin Slide",
    par: 3,
    subtitle: "Ride the downhill garden terrace past bouncy bumpers",
    theme: {
      id: "marigold-terrace",
      label: "Marigold Terrace",
      flowerColors: [0xf59e0b, 0xfacc15, 0xf97316],
      hedgeColor: 0x2c7840,
      lightTint: 0xffe6b8,
      arch: { x: 0, z: 3.0, span: 6.0, rotY: 0 },
      flowerBeds: [[-4.6, 5.5, 4.0, 1.2, Math.PI/2], [4.6, 5.5, 4.0, 1.2, Math.PI/2], [-5.0, -6.0, 4.0, 1.2, Math.PI/2], [5.0, -6.0, 4.0, 1.2, Math.PI/2]],
      topiaries: [[-4.2, 9.2], [4.2, 9.2], [-4.8, -9.2], [4.8, -9.2]],
      hedges: [[-5.8, 0, 5.0, Math.PI/2], [5.8, 0, 5.0, Math.PI/2]],
    },
    start: [0, 8.6],
    cup: [0, -8.4],
    cameraYaw: 0,
    scenery: {
      mansionPos: [-4, 0, -23],
      mansionRotY: 0.14,
      fountainPos: [10.5, 0, -5],
      lampposts: [[-4.8, 2, false], [4.8, -5, true]],
    },
    surfaces: [
      { x: 0, z: 6.2, w: 5.6, d: 6.8, type: "turf", y: 0.45 },
      { x: 0, z: 0, w: 5.6, d: 5.6, type: "ramp", y: 0.22, slope: [0, -2.4], yStart: 0.45, yEnd: 0.0, zStart: 2.8, zEnd: -2.8 },
      { x: 0, z: -6.2, w: 6.8, d: 6.8, type: "turf", y: 0 },
    ],
    walls: [
      ...polyWalls([
        [-2.8, 9.6], [2.8, 9.6], [2.8, -2.8], [3.4, -3.4],
        [3.4, -9.6], [-3.4, -9.6], [-3.4, -3.4], [-2.8, -2.8]
      ], "timber"),
    ],
    bumpers: [
      { x: -1.1, z: -1.0, r: 0.62, style: "wood", bouncy: true },
      { x: 1.1, z: -1.0, r: 0.62, style: "wood", bouncy: true },
      { x: 0.0, z: -4.8, r: 0.68, style: "gold", bouncy: true },
    ],
    movers: [],
  },

  // 5. Vampire Crypt Corridor — Par 3
  {
    id: 5,
    name: "Vampire Crypt Corridor",
    par: 3,
    subtitle: "Time the swinging crimson gate & bounce the angled stone",
    theme: {
      id: "crimson-rose-crypt",
      label: "Crimson Rose Arbor",
      flowerColors: [0xdc2626, 0x991b1b, 0xf43f5e],
      hedgeColor: 0x1e5c35,
      lightTint: 0xffd2b8,
      arch: { x: 0, z: -1.4, span: 6.8, rotY: 0 },
      flowerBeds: [[-4.8, 5.5, 4.0, 1.2, Math.PI/2], [4.8, 5.5, 4.0, 1.2, Math.PI/2], [-4.8, -5.5, 4.0, 1.2, Math.PI/2], [4.8, -5.5, 4.0, 1.2, Math.PI/2]],
      topiaries: [[-4.6, 9.8], [4.6, 9.8], [-4.6, -9.8], [4.6, -9.8]],
      hedges: [[-6.2, 0, 7.5, Math.PI/2], [6.2, 0, 7.5, Math.PI/2]],
    },
    start: [0, 8.8],
    cup: [0, -8.6],
    cameraYaw: 0,
    scenery: {
      mansionPos: [0, 0, -23],
      mansionRotY: 0,
      fountainPos: [-11, 0, -2],
      lampposts: [[-4.8, -2, true], [4.8, 5, false]],
    },
    surfaces: [
      { x: 0, z: 0, w: 6.4, d: 20.4, type: "turf", y: 0 },
    ],
    walls: [
      ...polyWalls([[-3.2, 10.2], [3.2, 10.2], [3.2, -10.2], [-3.2, -10.2]], "stone"),
      [-3.2, 3.6, -1.2, 1.8, "marble"],
      [3.2, 3.6, 1.2, 1.8, "marble"],
      [-3.2, -5.2, -1.4, -7.2, "marble"],
      [3.2, -5.2, 1.4, -7.2, "marble"],
    ],
    bumpers: [],
    movers: [
      { type: "slider", x: 0, z: -1.4, w: 2.3, d: 0.55, ampX: 1.65, speed: 1.45, phase: 0, style: "crimson" },
    ],
  },

  // 6. Piledriver Ramp — Par 3
  {
    id: 6,
    name: "Piledriver Ramp",
    par: 3,
    subtitle: "Hit the cyan boost pad to blast up the garden bridge",
    theme: {
      id: "goldenrod-bridge",
      label: "Goldenrod Bridge",
      flowerColors: [0xfacc15, 0x38bdf8, 0xf97316],
      hedgeColor: 0x2e7d45,
      lightTint: 0xffe9c4,
      arch: { x: 0, z: -3.2, span: 4.2, rotY: 0 },
      flowerBeds: [[-4.4, 6.8, 4.0, 1.2, Math.PI/2], [4.4, 6.8, 4.0, 1.2, Math.PI/2], [-4.8, -6.8, 4.0, 1.2, Math.PI/2], [4.8, -6.8, 4.0, 1.2, Math.PI/2]],
      topiaries: [[-3.8, 0], [3.8, 0], [-4.4, -9.8], [4.4, -9.8]],
      hedges: [[-5.6, 0, 5.4, Math.PI/2], [5.6, 0, 5.4, Math.PI/2]],
    },
    start: [0, 9.0],
    cup: [0, -8.5],
    cameraYaw: 0,
    scenery: {
      mansionPos: [5, 0, -24],
      mansionRotY: -0.18,
      fountainPos: [-10.5, 0, -8],
      lampposts: [[-4.6, 4, false], [4.6, -4, true]],
    },
    surfaces: [
      { x: 0, z: 6.6, w: 5.4, d: 6.8, type: "turf", y: 0 },
      { x: 0, z: 4.0, w: 2.6, d: 2.2, type: "boost", y: 0.01, boostDir: [0, -10.5] },
      { x: 0, z: 0, w: 3.4, d: 6.4, type: "ramp", y: 0.35, slope: [0, 2.2], yStart: 0.0, yEnd: 0.70, zStart: 3.2, zEnd: -3.2 },
      { x: 0, z: -6.6, w: 6.4, d: 6.8, type: "turf", y: 0.70 },
    ],
    walls: [
      ...polyWalls([
        [-2.7, 10.0], [2.7, 10.0], [2.7, 3.2], [1.7, 3.2],
        [1.7, -3.2], [3.2, -3.2], [3.2, -10.0], [-3.2, -10.0],
        [-3.2, -3.2], [-1.7, -3.2], [-1.7, 3.2], [-2.7, 3.2]
      ], "timber"),
    ],
    bumpers: [
      { x: -1.5, z: -6.2, r: 0.55, style: "gold", bouncy: true },
      { x: 1.5, z: -6.2, r: 0.55, style: "gold", bouncy: true },
    ],
    movers: [],
  },

  // 7. Red Door Gallery — Par 3
  {
    id: 7,
    name: "Red Door Gallery",
    par: 3,
    subtitle: "Weave the S-curve right in front of the iconic Red Door",
    theme: {
      id: "red-door-gallery",
      label: "Red Door Rose Parterre",
      flowerColors: [0xe11d48, 0xfb7185, 0xfef08a],
      hedgeColor: 0x2c7a44,
      lightTint: 0xffe4c2,
      arch: { x: 0, z: 0, span: 5.2, rotY: Math.PI / 2 },
      medallion: { x: 0, z: -10.5, r: 1.75 },
      flowerBeds: [[-8.8, 3.5, 5.0, 1.2, Math.PI/2], [8.8, -3.5, 5.0, 1.2, Math.PI/2], [-3.6, -4.6, 4.2, 1.2, 0], [3.6, 4.6, 4.2, 1.2, 0]],
      topiaries: [[-8.4, 8.6], [-1.4, 8.6], [8.4, -8.6], [1.4, -8.6]],
      hedges: [],
    },
    start: [-4.8, 7.6],
    cup: [4.8, -7.2],
    cameraYaw: 0,
    scenery: {
      mansionPos: [0, 0, -19.5],
      mansionRotY: 0,
      fountainPos: [-13, 0, 2],
      lampposts: [[-8.2, -5, true], [8.2, -5, false]],
    },
    surfaces: [
      { x: -4.8, z: 3.4, w: 4.8, d: 11.2, type: "turf", y: 0 },
      { x: 0, z: 0, w: 14.4, d: 4.8, type: "turf", y: 0 },
      { x: 4.8, z: -3.4, w: 4.8, d: 11.2, type: "turf", y: 0 },
    ],
    walls: [
      ...polyWalls([
        [-7.2, 9.0], [-2.4, 9.0], [-2.4, 2.4], [7.2, 2.4],
        [7.2, -9.0], [2.4, -9.0], [2.4, -2.4], [-7.2, -2.4]
      ], "marble"),
      [-7.2, -0.4, -5.2, -2.4, "stone"],
      [7.2, 0.4, 5.2, 2.4, "stone"],
    ],
    bumpers: [
      { x: -1.1, z: 0, r: 0.55, style: "marble", bouncy: false },
      { x: 1.1, z: 0, r: 0.55, style: "marble", bouncy: false },
    ],
    movers: [],
  },

  // 8. Turtle's Boardroom — Par 3
  {
    id: 8,
    name: "Turtle's Boardroom",
    par: 3,
    subtitle: "Thread the topiary maze or bank the executive outer rail",
    theme: {
      id: "emerald-topiary",
      label: "Executive Hedge Maze",
      flowerColors: [0x10b981, 0xfbbf24, 0xf8fafc],
      hedgeColor: 0x256d3c,
      lightTint: 0xffe8c6,
      flowerBeds: [[-8.2, 4.0, 4.5, 1.2, Math.PI/2], [8.2, -4.0, 4.5, 1.2, Math.PI/2], [-8.2, -4.0, 4.5, 1.2, Math.PI/2], [8.2, 4.0, 4.5, 1.2, Math.PI/2]],
      topiaries: [[-7.8, 9.2], [7.8, 9.2], [-7.8, -9.2], [7.8, -9.2]],
      hedges: [[0, -11.0, 8.0, 0]],
    },
    start: [-4.5, 8.0],
    cup: [4.5, -7.8],
    cameraYaw: 0,
    scenery: {
      mansionPos: [0, 0, -23],
      mansionRotY: 0,
      fountainPos: [12, 0, 2],
      lampposts: [[-8.2, 0, true], [8.2, -6, false]],
    },
    surfaces: [
      { x: 0, z: 0, w: 13.0, d: 19.0, type: "turf", y: 0 },
    ],
    walls: [
      ...polyWalls([[-6.5, 9.5], [6.5, 9.5], [6.5, -9.5], [-6.5, -9.5]], "timber"),
      [-6.5, 2.6, 1.8, 2.6, "timber"],
      [-1.8, -2.6, 6.5, -2.6, "timber"],
      [6.5, -7.0, 4.0, -9.5, "marble"],
      [-6.5, 7.0, -4.0, 9.5, "marble"],
    ],
    bumpers: [
      { x: 4.2, z: 5.5, r: 0.65, style: "gold", bouncy: true },
    ],
    movers: [],
  },

  // 9. Lyin' Ryan's Courtyard — Par 4
  {
    id: 9,
    name: "Lyin' Ryan's Courtyard",
    par: 4,
    subtitle: "Clear the golden sand bunker in the sunflower courtyard",
    theme: {
      id: "sunflower-courtyard",
      label: "Oz Sunflower Garden",
      flowerColors: [0xfacc15, 0xf59e0b, 0xef4444],
      hedgeColor: 0x328246,
      lightTint: 0xffebb8,
      arch: { x: 5.6, z: -10.8, span: 5.4, rotY: 0 },
      flowerBeds: [[-10.2, 3.0, 5.2, 1.2, Math.PI/2], [10.2, -4.8, 5.2, 1.2, Math.PI/2], [-2.5, -7.0, 4.5, 1.2, 0]],
      topiaries: [[-9.8, 9.4], [-2.2, 9.4], [9.8, -9.4], [1.4, -9.4]],
      hedges: [],
    },
    start: [-6.0, 8.2],
    cup: [5.6, -7.6],
    cameraYaw: 0,
    scenery: {
      mansionPos: [-2, 0, -24],
      mansionRotY: 0.08,
      fountainPos: [1.5, 0, 5.5],
      lampposts: [[-9.8, -3, true], [9.8, -6, false]],
    },
    surfaces: [
      { x: -6.0, z: 2.2, w: 5.2, d: 15.0, type: "turf", y: 0 },
      { x: 0.0, z: -2.6, w: 17.2, d: 5.6, type: "turf", y: 0 },
      { x: 5.6, z: -5.8, w: 6.0, d: 7.4, type: "turf", y: 0 },
      { x: 0.2, z: -2.5, w: 4.4, d: 3.4, type: "sand", y: 0.01 },
    ],
    walls: [
      ...polyWalls([
        [-8.6, 9.7], [-3.4, 9.7], [-3.4, 0.2], [8.6, 0.2],
        [8.6, -9.5], [2.6, -9.5], [2.6, -5.4], [-8.6, -5.4]
      ], "stone"),
      [-8.6, -3.0, -6.2, -5.4, "marble"],
    ],
    bumpers: [
      { x: 5.6, z: -3.0, r: 0.6, style: "wood", bouncy: true },
    ],
    movers: [],
  },

  // 10. Storm Drain Sluice — Par 3
  {
    id: 10,
    name: "Storm Drain Sluice",
    par: 3,
    subtitle: "Catch the boost through the bluebell garden sluice",
    theme: {
      id: "bluebell-sluice",
      label: "Bluebell Brook",
      flowerColors: [0x38bdf8, 0x6366f1, 0xe879f9],
      hedgeColor: 0x266f44,
      lightTint: 0xffe4d0,
      arch: { x: 0.2, z: 0, span: 5.0, rotY: Math.PI / 2 },
      flowerBeds: [[9.0, 4.5, 4.8, 1.2, Math.PI/2], [-8.6, -4.5, 4.8, 1.2, Math.PI/2], [-3.2, 4.2, 4.0, 1.1, 0], [3.2, -4.2, 4.0, 1.1, 0]],
      topiaries: [[8.4, 9.4], [1.6, 9.4], [-8.2, -9.4], [-1.2, -9.4]],
      hedges: [],
    },
    start: [5.0, 8.4],
    cup: [-4.6, -8.0],
    cameraYaw: 0,
    scenery: {
      mansionPos: [0, 0, -23],
      mansionRotY: 0,
      fountainPos: [12, 0, -4],
      lampposts: [[-8.6, -6, true], [8.6, 6, false]],
    },
    surfaces: [
      { x: 5.0, z: 5.0, w: 4.8, d: 9.6, type: "turf", y: 0 },
      { x: 5.0, z: 2.0, w: 2.4, d: 2.0, type: "boost", y: 0.01, boostDir: [-3.5, -8.5] },
      { x: 0.2, z: 0.0, w: 14.4, d: 4.6, type: "turf", y: 0, slope: [-1.4, 0] },
      { x: -4.6, z: -5.0, w: 4.8, d: 9.6, type: "turf", y: 0 },
    ],
    walls: [
      ...polyWalls([
        [2.6, 9.8], [7.4, 9.8], [7.4, -2.3], [-2.2, -2.3],
        [-2.2, -9.8], [-7.0, -9.8], [-7.0, 2.3], [2.6, 2.3]
      ], "stone"),
      [7.4, -0.2, 5.2, -2.3, "marble"],
      [-7.0, 0.2, -4.8, 2.3, "marble"],
    ],
    bumpers: [
      { x: 0.2, z: 0.0, r: 0.65, style: "gold", bouncy: true },
    ],
    movers: [],
  },

  // 11. Blackcard Vault — Par 4
  {
    id: 11,
    name: "Blackcard Vault",
    par: 4,
    subtitle: "Slip past the twin vault guards & climb the royal terrace",
    theme: {
      id: "royal-gold-vault",
      label: "Blackcard Royal Terrace",
      flowerColors: [0xf4c542, 0xe11d48, 0xf8fafc],
      hedgeColor: 0x246b3e,
      lightTint: 0xffebc0,
      arch: { x: 0, z: -2.2, span: 5.8, rotY: 0 },
      medallion: { x: 0, z: 12.6, r: 1.8 },
      flowerBeds: [[-5.2, 6.2, 4.4, 1.2, Math.PI/2], [5.2, 6.2, 4.4, 1.2, Math.PI/2], [-5.2, -6.8, 4.4, 1.2, Math.PI/2], [5.2, -6.8, 4.4, 1.2, Math.PI/2]],
      topiaries: [[-4.8, 10.4], [4.8, 10.4], [-4.8, -11.2], [4.8, -11.2]],
      hedges: [[-6.8, 0, 7.0, Math.PI/2], [6.8, 0, 7.0, Math.PI/2]],
    },
    start: [0, 9.6],
    cup: [0, -9.4],
    cameraYaw: 0,
    scenery: {
      mansionPos: [0, 0, -25],
      mansionRotY: 0,
      fountainPos: [-12.5, 0, -5],
      lampposts: [[-5.6, 3, false], [5.6, -5, true]],
    },
    surfaces: [
      { x: 0, z: 6.4, w: 7.2, d: 8.4, type: "turf", y: 0 },
      { x: 0, z: 0, w: 5.4, d: 4.4, type: "ramp", y: 0.28, slope: [0, 1.8], yStart: 0.0, yEnd: 0.56, zStart: 2.2, zEnd: -2.2 },
      { x: 0, z: -6.8, w: 7.2, d: 9.2, type: "turf", y: 0.56 },
      { x: -2.2, z: -6.2, w: 2.2, d: 2.8, type: "sand", y: 0.57 },
      { x: 2.2, z: -6.2, w: 2.2, d: 2.8, type: "sand", y: 0.57 },
    ],
    walls: [
      ...polyWalls([
        [-3.6, 10.6], [3.6, 10.6], [3.6, 2.2], [2.7, 2.2],
        [2.7, -2.2], [3.6, -2.2], [3.6, -11.4], [-3.6, -11.4],
        [-3.6, -2.2], [-2.7, -2.2], [-2.7, 2.2], [-3.6, 2.2]
      ], "marble"),
    ],
    bumpers: [],
    movers: [
      { type: "slider", x: 0, z: 4.4, w: 2.1, d: 0.55, ampX: 2.0, speed: 1.7, phase: 0, style: "gold" },
      { type: "slider", x: 0, z: -4.0, w: 2.1, d: 0.55, ampX: 2.0, speed: 1.7, phase: Math.PI, style: "crimson" },
    ],
  },

  // 12. Grand Kingsway Finale — Par 4
  {
    id: 12,
    name: "Grand Kingsway Finale",
    par: 4,
    subtitle: "Wrap the Ian Tumnus fountain & climb to the Mansion steps!",
    theme: {
      id: "grand-estate-finale",
      label: "Grand Kingsway Garden",
      flowerColors: [0xe11d48, 0xf4c542, 0xa855f7, 0x38bdf8],
      hedgeColor: 0x2c7e47,
      lightTint: 0xffecc6,
      arch: { x: 0, z: -8.6, span: 5.2, rotY: 0 },
      medallion: { x: 0, z: 14.0, r: 2.0 },
      flowerBeds: [[-7.4, 5.2, 4.4, 1.2, Math.PI/2], [7.4, 5.2, 4.4, 1.2, Math.PI/2], [-7.4, -2.0, 4.4, 1.2, Math.PI/2], [7.4, -2.0, 4.4, 1.2, Math.PI/2]],
      topiaries: [[-4.8, 11.4], [4.8, 11.4], [-4.6, -12.0], [4.6, -12.0]],
      hedges: [[-9.0, 1.5, 8.0, Math.PI/2], [9.0, 1.5, 8.0, Math.PI/2]],
    },
    start: [0, 10.6],
    cup: [0, -10.8],
    cameraYaw: 0,
    scenery: {
      mansionPos: [0, 0, -22.5],
      mansionRotY: 0,
      fountainPos: [0, 0, 1.5],
      fountainInPlay: true,
      fountainRadius: 2.55,
      lampposts: [[-7.6, 1.5, true], [7.6, 1.5, false], [-4.8, -9.0, false], [4.8, -9.0, false]],
    },
    surfaces: [
      { x: 0, z: 1.5, w: 11.4, d: 20.6, type: "turf", y: 0 },
      { x: 0, z: -6.4, w: 4.6, d: 4.4, type: "ramp", y: 0.28, slope: [0, 1.6], yStart: 0.0, yEnd: 0.56, zStart: -4.2, zEnd: -8.6 },
      { x: 0, z: -10.5, w: 6.4, d: 3.8, type: "turf", y: 0.56 },
      { x: -3.9, z: 1.5, w: 2.0, d: 2.2, type: "boost", y: 0.01, boostDir: [0, -8.5] },
      { x: 3.9, z: 1.5, w: 2.0, d: 2.2, type: "boost", y: 0.01, boostDir: [0, -8.5] },
    ],
    walls: [
      ...polyWalls([
        [-3.4, 11.8], [3.4, 11.8], [5.7, 6.2], [5.7, -3.5],
        [2.3, -4.4], [2.3, -8.6], [3.2, -8.6], [3.2, -12.4],
        [-3.2, -12.4], [-3.2, -8.6], [-2.3, -8.6], [-2.3, -4.4],
        [-5.7, -3.5], [-5.7, 6.2]
      ], "marble"),
    ],
    bumpers: [
      { x: 0, z: 1.5, r: 2.75, style: "fountain", bouncy: false },
      { x: -1.7, z: -9.8, r: 0.45, style: "gold", bouncy: true },
      { x: 1.7, z: -9.8, r: 0.45, style: "gold", bouncy: true },
    ],
    movers: [
      { type: "slider", x: 0, z: -5.4, w: 1.7, d: 0.48, ampX: 1.25, speed: 1.6, phase: 0, style: "gold" },
    ],
  },
];

export const TOTAL_PAR = HOLES.reduce((acc, h) => acc + h.par, 0);

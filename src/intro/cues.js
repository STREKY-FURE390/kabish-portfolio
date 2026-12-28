// Every beat of the opening, in seconds. Stage (WebGL) and Hero (DOM) both read from here.
export const PANELS = [
  { k: 'eyes', t: 0, f: [0.46, 0.62], z: [1.0, 1.12], n: 0.5 },
  { k: 'hand', t: 0.52, f: [0.4, 0.48], z: [1.16, 1.04], n: 0.42 },
  { k: 'face', t: 1.0, f: [0.66, 0.5], z: [1.0, 1.05], n: 0.8, heat: 0.75 },
  { k: 'clack', t: 1.56, f: [0.46, 0.5], z: [1.0, 1.06], n: 0.44, heat: 0.7, word: { s: 'CLACK!', x: 0.715, y: 0.29, h: 0.26, r: -0.09, n: [0.47, 0.2] } },
  { k: 'zap', t: 2.12, f: [0.49, 0.5], z: [1.0, 1.07], n: 0.49, heat: 0.9, word: { s: 'ZAP!', x: 0.245, y: 0.8, h: 0.29, r: -0.06, n: [0.44, 0.84] } },
  { k: 'boom', t: 2.64, f: [0.55, 0.5], z: [1.0, 1.05], n: 0.58, heat: 0.6, word: { s: 'BOOM!', x: 0.8, y: 0.72, h: 0.29, r: -0.07, n: [0.6, 0.85] } },
  { k: 'ship', t: 3.18, f: [0.47, 0.5], z: [1.0, 1.07], n: 0.46, heat: 0.9, word: { s: 'SHIP!', x: 0.215, y: 0.25, h: 0.3, r: -0.08, n: [0.36, 0.17] } },
  { k: 'look', t: 3.78, f: [0.55, 0.5], z: [1.1, 1.03], n: 0.6, heat: 0.55 },
  { k: 'desk', t: 4.32, f: [0.5, 0.5], z: [1.0, 1.0], n: 0.5, heat: 0.7 },
]
export const MELT = 0.28 // length of one panel-to-panel melt

export const CUE = {
  desk: 4.48, // layered monitor scene takes over from the flat panel
  lean: 5.0, // over the shoulder
  open: [5.2, 6.05], // white screen opens onto the corridor
  frameGone: 6.35,
  poster: [7.35, 8.05], // light becomes the poster
  red: [12.0, 13.35], // black studio turns red, letterbox opens
  drain: [13.5, 13.95],
  sheen: [13.9, 14.9],
  walk: [14.9, 17.35],
  plate: [15.95, 16.6], // nameplate becomes the logo
  title: 16.42,
  copy: 17.35,
  end: 18.7,
}

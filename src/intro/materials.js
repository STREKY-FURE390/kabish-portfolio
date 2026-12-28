import { AdditiveBlending, Color, DoubleSide, NormalBlending, ShaderMaterial, Vector2, Vector3 } from 'three'

// All shaders work in display colour, so what is written here is what appears on screen.
const NOISE = /* glsl */ `
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }`

const WORLD_VERT = /* glsl */ `
varying vec3 vN, vW, vL; varying vec2 vUv;
void main(){
  vUv = uv; vL = position;
  vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz;
  vN = normalize(transpose(inverse(mat3(modelMatrix))) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`

export const RED = new Color(0xe50914)
const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return new Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

// Shared by every lit surface, so the whole set brightens and dims together.
export const light = {
  uLight: { value: 1 }, // overall key light
  uSheen: { value: -99 }, // x of the travelling highlight
  uSheenAmt: { value: 0 },
  uRedWall: { value: 1 }, // 0 = black studio, 1 = red wall
  uPointer: { value: new Vector2() },
}

export function metalMaterial({ streak = 1, box = [0, 1] } = {}) {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: { ...light, uStreak: { value: streak }, uBox: { value: new Vector2(...box) } },
    vertexShader: WORLD_VERT,
    fragmentShader: /* glsl */ `
precision highp float;
uniform float uLight, uSheen, uSheenAmt, uRedWall, uStreak; uniform vec2 uPointer, uBox;
varying vec3 vN, vW, vL; varying vec2 vUv;
${NOISE}
void main(){
  vec3 N = normalize(vN); if(!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vW);
  float face = smoothstep(.55, .95, abs(N.z));
  float h = clamp((vL.y - uBox.x) / (uBox.y - uBox.x), 0., 1.);
  // brushed steel: long horizontal scratches, stronger towards the bottom edge
  float s = vn(vec2(vL.x*1.7 + 7., vL.y*150.)) * .55 + vn(vec2(vL.x*5.3, vL.y*420.)) * .45;
  float scratch = (s - .5) * mix(.30, .10, h) * uStreak;
  vec3 steel = mix(vec3(.665,.655,.635), vec3(.905,.90,.885), smoothstep(-.1, .85, h + uPointer.y*.12));
  steel += scratch;
  // reflections of two soft boxes move across the metal as it turns
  vec3 R = reflect(-V, normalize(N + vec3(0., (s-.5)*.22, 0.)));
  float boxA = smoothstep(.80, .97, dot(R, normalize(vec3(-.55 + uPointer.x*.5, .55, .85))));
  float boxB = smoothstep(.90, .99, dot(R, normalize(vec3(.75, .10, .65))));
  steel += (vec3(.105,.10,.09) * boxA + vec3(.07) * boxB) * (.6 + .8*s);
  float band = exp(-pow((vW.x + vW.y*.35 - uSheen) * 1.35, 2.)) * uSheenAmt;
  steel += vec3(.42,.40,.36) * band * (.75 + s*.5);
  // turned away from the camera light it falls off
  steel *= mix(.34, 1., smoothstep(.15, .98, N.z));
  vec3 side = mix(vec3(.085,.07,.075), vec3(.30,.27,.27), smoothstep(.1, 1., N.y*.75 - N.x*.45));
  side = mix(side, side*.55 + vec3(.36,.0,.025) * (.55 + .45*smoothstep(.0, -1., N.y)), uRedWall * .75);
  vec3 c = mix(side, steel, face) * uLight;
  gl_FragColor = vec4(c, 1.);
}`,
  })
}

// Pictures on the inside walls of the cut-out letters. They later drain to red.
export function posterMaterial(map, glow) {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: { map: { value: map }, ...glow, uTint: { value: map ? 1 : 0 } },
    vertexShader: WORLD_VERT,
    fragmentShader: /* glsl */ `
precision highp float;
uniform sampler2D map; uniform float uAmb, uEnd, uDrain, uTint; uniform vec3 uEndPos;
varying vec3 vN, vW, vL; varying vec2 vUv;
void main(){
  vec3 N = normalize(vN);
  vec3 c = mix(vec3(.80,.02,.06), texture2D(map, vUv).rgb, uTint);
  vec3 to = uEndPos - vW; float d = length(to);
  float spill = uEnd * (.25 + .75*max(dot(N, to/d), 0.)) / (.22 + d*d*2.4);
  float near = smoothstep(.02, .34, distance(vW, cameraPosition));
  c *= mix(.45, 1., mix(near, 1., uAmb)) * (uAmb + spill);
  c = mix(c, vec3(.94,.93,.92) * max(min(uAmb + spill, 1.), .25), smoothstep(.968, .982, vL.z));
  float f = dot(N, normalize(vec3(-.62, .70, .35)));
  vec3 red = mix(vec3(.80,.012,.055), vec3(.27,.0,.02), smoothstep(-.7, .75, f));
  red *= .72 + .28*vL.z;
  gl_FragColor = vec4(mix(c, red, uDrain), 1.);
}`,
  })
}

// The bright wall at the end of the corridor: light first, then the poster.
export function endMaterial(map, glow) {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: { map: { value: map }, ...glow },
    vertexShader: WORLD_VERT,
    fragmentShader: /* glsl */ `
precision highp float;
uniform sampler2D map; uniform float uPoster, uDrain, uAmb; varying vec3 vN, vW, vL; varying vec2 vUv;
${NOISE}
void main(){
  float b = vn(vec2(vUv.x*9., 1.5)) * .6 + vn(vec2(vUv.x*31., 4.)) * .4;
  vec3 lightWall = mix(vec3(.93,.60,.28), vec3(1.,.985,.94), smoothstep(.22, .62, b + .22*(1.-uPoster) ));
  lightWall = mix(lightWall, vec3(1.,.97,.90), (1.-uPoster)*.30);
  vec3 c = mix(lightWall, texture2D(map, vUv).rgb, smoothstep(.0, 1., uPoster));
  c = mix(c, vec3(1.), smoothstep(.968, .982, vL.z));
  gl_FragColor = vec4(mix(c, vec3(.33,.0,.022)*(.72+.28*vL.z), uDrain), 1.);
}`,
  })
}

// Corridor floor: brushed metal that mirrors the end wall, later a picture, later the red wall.
export function floorMaterial(map, end, glow) {
  return new ShaderMaterial({
    transparent: true,
    uniforms: { map: { value: map }, end: { value: end }, ...glow, uMetal: { value: end ? 1 : 0 }, uEndBox: { value: new Vector3() }, uDepth: { value: 0.4 } },
    vertexShader: WORLD_VERT,
    fragmentShader: /* glsl */ `
precision highp float;
uniform sampler2D map, end; uniform float uAmb, uEnd, uDrain, uPic, uMetal, uPoster, uDepth; uniform vec3 uEndPos, uEndBox;
varying vec3 vN, vW, vL; varying vec2 vUv;
${NOISE}
void main(){
  vec3 pic = texture2D(map, vUv).rgb * clamp(uAmb, 0., 1.);
  vec3 c = pic;
  if(uMetal > .5){
    float s = vn(vec2(vL.x*130., vL.y*1.3)) * .6 + vn(vec2(vL.x*420., vL.y*3.)) * .4;
    vec3 v = normalize(vW - cameraPosition); vec3 r = vec3(v.x + (s-.5)*.05, v.y, abs(v.z));
    float k = (uEndBox.z - vW.y) / max(r.y, .001);
    vec3 hit = vW + r*k; vec2 e = vec2((hit.x - uEndBox.x) / uEndBox.y, hit.z / uDepth);
    float inside = step(0., r.y) * smoothstep(-.10,.06,e.x) * smoothstep(1.10,.94,e.x) * smoothstep(1.12,.80,e.y);
    vec3 mir = mix(vec3(1.,.90,.74), texture2D(end, clamp(e, .0, 1.)).rgb, uPoster);
    vec3 metal = mix(vec3(.10,.085,.075), vec3(.46,.41,.36), s) * (.28 + uEnd*.55 + uAmb*.4);
    metal += mir * inside * (.30 + .75*s) * mix(.85, .60, uPoster);
    c = mix(metal, pic, uPic);
  }
  gl_FragColor = vec4(c, 1. - uDrain);
}`,
  })
}

export function wallMaterial() {
  return new ShaderMaterial({
    uniforms: { ...light, uGlowAt: { value: new Vector2(-0.35, -0.55) }, uSize: { value: new Vector2(1, 1) } },
    vertexShader: /* glsl */ `varying vec2 vS; varying vec3 vW; void main(){ vW = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); vS = gl_Position.xy/gl_Position.w; }`,
    fragmentShader: /* glsl */ `
precision highp float; uniform float uRedWall, uLight; uniform vec2 uGlowAt, uPointer; varying vec2 vS; varying vec3 vW;
${NOISE}
void main(){
  vec2 p = vS - uGlowAt - uPointer*.10; float d = length(p * vec2(.75, .9));
  vec3 red = mix(vec3(.93,.020,.055), vec3(.76,.0,.045), smoothstep(.0, 1.55, d));
  red *= .985 + .03*vn(vW.xy*9.) + .018*(h2(gl_FragCoord.xy) - .5);
  gl_FragColor = vec4(mix(vec3(.012,.008,.014), red, uRedWall) * mix(1., uLight, uRedWall), 1.);
}`,
  })
}

export function shadowMaterial(map) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { map: { value: map }, uA: { value: 0.6 }, ...light },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:
      'precision highp float; uniform sampler2D map; uniform float uA, uRedWall; varying vec2 vUv; void main(){ gl_FragColor = vec4(.09,.0,.012, texture2D(map, vUv).a * uA * uRedWall); }',
  })
}

// Drawn panels, each melting into the next through hot light.
export function comicMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      a: { value: null },
      b: { value: null },
      uMix: { value: 0 },
      uAlpha: { value: 1 },
      uFade: { value: 1 },
      uA: { value: [1, 1, 0, 0] },
      uB: { value: [1, 1, 0, 0] },
      uBlur: { value: new Vector2() },
      uHeat: { value: 0 },
      uTint: { value: rgb('#ffb43a') },
      uC: { value: new Vector2(0.5, 0.5) },
      uTime: { value: 0 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */ `
precision highp float;
uniform sampler2D a, b; uniform float uMix, uAlpha, uHeat, uTime, uFade; uniform vec4 uA, uB; uniform vec2 uBlur, uC; uniform vec3 uTint; varying vec2 vUv;
${NOISE}
vec3 tap(sampler2D t, vec4 m, vec2 p, float blur, float n){
  vec3 s = texture2D(t, p*m.xy + m.zw).rgb;
  if(blur > .004){
    s = vec3(0.);
    for(int i=0;i<12;i++){ float k = (float(i)+n)/12.; s += texture2D(t, mix(p, uC, k*blur)*m.xy + m.zw).rgb; }
    s /= 12.;
  }
  return s;
}
void main(){
  float n = h2(gl_FragCoord.xy);
  float wave = uMix*(1.-uMix)*4.;
  vec2 warp = (vec2(vn(vUv*3.+uTime*2.), vn(vUv*3.+9.-uTime*2.)) - .5) * .11 * wave;
  float m = smoothstep(.0, 1., uMix*1.7 - .35 + (vn(vUv*2.6+4.)-.5)*.7*wave);
  vec3 c = mix(tap(a, uA, vUv+warp, uBlur.x, n), tap(b, uB, vUv+warp, uBlur.y, n), clamp(m,0.,1.));
  float core = exp(-pow(length((vUv-uC)*vec2(1.6,1.))*1.5, 2.));
  c += uTint * uHeat * (.16 + 1.05*core);
  c = mix(c, vec3(1.,.95,.80), clamp(uHeat*uHeat*core*.9, 0., 1.));
  gl_FragColor = vec4(c * uFade, uAlpha);
}`,
  })
}

// The glowing monitor: white that opens from its centre onto the corridor.
export function screenMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { uOpen: { value: 0 }, uAlpha: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */ `
precision highp float; uniform float uOpen, uAlpha; varying vec2 vUv;
void main(){ vec2 p = (vUv-vec2(.5,.55))*vec2(1.9,1.); float d = length(p);
  float a = smoothstep(uOpen*1.55-.55, uOpen*1.55, d);
  vec3 c = mix(vec3(1.,.995,.965), vec3(1.,.86,.62), smoothstep(.35,1.1,d)*.65);
  gl_FragColor = vec4(c, a*uAlpha); }`,
  })
}

export const flatMaterial = (map, additive) =>
  new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: additive ? AdditiveBlending : NormalBlending,
    uniforms: { map: { value: map }, uAlpha: { value: 1 }, uFade: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:
      'precision highp float; uniform sampler2D map; uniform float uAlpha, uFade; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); gl_FragColor = vec4(c.rgb*uFade, c.a*uAlpha); }',
  })

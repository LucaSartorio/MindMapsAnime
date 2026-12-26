import { C, El, F, G, L, clip, dark, flip, light, lum, mix, nextId, shape, star } from './draw';

/** Contorni del viso: occhi a y ≈ 234, mento a y ≈ 316, asse x = 200. */
export const FACES: Record<string, string> = {
  male: 'M137 176 C135 214 136 240 143 258 C151 279 172 302 190 314 C196 318 204 318 210 314 C228 302 249 279 257 258 C264 240 265 214 263 176 C262 130 138 130 137 176 Z',
  square: 'M134 176 L135 238 C137 260 143 276 151 288 C163 303 179 315 190 319 C196 321 204 321 210 319 C221 315 237 303 249 288 C257 276 263 260 265 238 L266 176 C264 128 136 128 134 176 Z',
  long: 'M141 172 L142 234 C144 256 150 274 160 290 C171 306 182 319 190 326 C196 330 204 330 210 326 C218 319 229 306 240 290 C250 274 256 256 258 234 L259 172 C258 126 142 126 141 172 Z',
  female: 'M139 178 C137 212 138 236 146 255 C155 276 177 299 192 310 C197 313.5 203 313.5 208 310 C223 299 245 276 254 255 C262 236 263 212 261 178 C260 130 140 130 139 178 Z',
  round: 'M134 180 C130 218 132 246 143 266 C155 288 178 306 194 311 C198 312 202 312 206 311 C222 306 245 288 257 266 C268 246 270 218 266 180 C264 130 136 130 134 180 Z',
  fat: 'M132 178 C126 210 118 240 122 266 C128 296 160 322 200 322 C240 322 272 296 278 266 C282 240 274 210 268 178 C264 128 136 128 132 178 Z',
  gaunt: 'M140 174 L142 226 C142 240 152 254 156 272 C161 296 180 320 192 326 C197 328 203 328 208 326 C220 320 239 296 244 272 C248 254 258 240 258 226 L260 174 C258 128 142 128 140 174 Z',
};
/** Con `skull` la fronte prosegue nella calotta (teste calve o con capelli solo in cima). */
export const facePath = (shapeName: string | undefined, skull = false) => {
  const d = FACES[shapeName ?? 'male'] ?? FACES.male;
  return skull ? d.replace(/C(\d+) \d+ (\d+) \d+ (\d+ \d+) Z$/, (_, a: string, b: string, end: string) => `C${+a + 8} 66 ${+b - 8} 66 ${end} Z`) : d;
};

const INK = '#1c0f16';

/** Pelle con ombra netta a destra, ombra dei capelli e linea di contorno. */
export function faceSkin(d: string, skin: string, hairShadow: string): string {
  const sh = skinShade(skin);
  return shape(d, { fill: sh, line: INK, w: 2.6, inside: G('translate(-13 -3)', F(d, skin)) + F('M120 60 H200 C246 90 254 150 250 200 H120Z', skin) + (hairShadow ? G('translate(4 11)', clip('M110 90 H290 V400 H110Z', hairShadow)) : '') });
}
export const skinShade = (skin: string) => (lum(skin) > 0.88 ? mix(skin, '#8d6fa8', 0.36) : mix(skin, '#b0402a', lum(skin) > 0.45 ? 0.32 : 0.2) === skin ? dark(skin) : mix(mix(skin, '#c0492f', 0.24), '#3a1030', 0.1));

interface EyeSpec { white: string; lid: string; low: string; cx: number; cy: number; rx: number; ry: number; blackMax?: number; ink?: number }
const EYES: Record<string, EyeSpec> = {
  round: { white: 'M149 234 C151 217 180 213 189 230 C190 242 184 251 170 251 C157 251 150 245 149 234Z', lid: 'M145 234 C149 211 181 208 192 228 L189 232 C179 216 157 217 150 236Z', low: 'M159 253 C166 255 175 255 181 252', cx: 170, cy: 234, rx: 11, ry: 14.5 },
  wide: { white: 'M152 235 C152 219 160 213 171 213 C182 213 190 220 190 234 C190 246 182 251 171 251 C160 251 153 246 152 235Z', lid: 'M149 234 C149 209 192 205 193 233 C186 217 159 216 152 235Z', low: 'M153 240 C158 253 184 253 190 238', cx: 172, cy: 234, rx: 8.6, ry: 11 },
  sharp: { white: 'M150 221 C158 218 176 222 189 231 C190 240 185 246 177 247 L163 246 C155 243 150 234 150 221Z', lid: 'M145 217 C156 211 178 217 192 231 L190 235 C176 226 162 223 152 224 C151 232 153 238 157 243 C149 238 146 228 145 217Z', low: 'M162 248 C168 250 175 250 181 248', cx: 174, cy: 235, rx: 8.4, ry: 11 },
  narrow: { white: 'M147 224 C158 219 178 224 190 236 C178 242 158 241 147 224Z', lid: 'M140 217 C156 215 178 221 193 237 C177 228 160 222 147 222 C144 221 142 220 140 217Z', low: 'M153 235 C163 242 178 243 189 238', cx: 171, cy: 231, rx: 7.8, ry: 8.6 },
  big: { white: 'M147 232 C150 211 180 208 190 228 C191 243 184 254 169 254 C155 254 148 246 147 232Z', lid: 'M139 226 C147 206 181 202 193 226 L190 231 C179 213 156 213 150 236 L145 232 L147 238 L139 233 L145 228Z', low: 'M157 256 C165 258.5 175 258 181 254', cx: 170, cy: 233, rx: 12.6, ry: 17.5 },
  calm: { white: 'M147 233 C152 220 180 218 190 232 C190 242 183 249 169 249 C156 249 148 243 147 233Z', lid: 'M139 227 C149 213 181 212 193 231 L190 234 C178 222 157 222 149 236 L144 232 L146 238 L139 233 L145 228Z', low: 'M157 251 C165 253 175 253 181 250', cx: 170, cy: 235, rx: 11, ry: 13 },
  small: { white: 'M157 234 C158 225 176 224 181 233 C180 242 160 243 157 234Z', lid: 'M154 233 C158 222 178 221 184 232 C176 227 162 227 154 233Z', low: 'M160 243 C166 245 173 245 178 242', cx: 169, cy: 234, rx: 5.4, ry: 6.4 },
};
const DARKEYE = 0.3;

function iris(e: EyeSpec, color: string): string {
  const { cx, cy, rx, ry } = e;
  const r = Math.min(rx, ry);
  switch (color) {
    case 'sharingan': return El(cx, cy, rx, ry, '#c81e28', ` stroke="${INK}" stroke-width="2.2"`) + C(cx, cy, r * 0.62, 'none', 1, ` stroke="#5a0a12" stroke-width="1.2"`) + C(cx, cy, r * 0.26, INK) + [-90, 30, 150].map((a) => C(cx + Math.cos((a * Math.PI) / 180) * r * 0.62, cy + Math.sin((a * Math.PI) / 180) * r * 0.62, r * 0.18, INK)).join('');
    case 'ripple': return El(cx, cy, 24, 24, '#b9a9e0') + [16, 11, 6].map((q) => C(cx, cy, q, 'none', 1, ` stroke="#4a3a78" stroke-width="1.5"`)).join('') + C(cx, cy, 2.6, INK);
    case 'byakugan': return El(cx, cy, rx, ry, '#e4e0f2', ' stroke="#a79fc4" stroke-width="1.6"') + El(cx, cy, r * 0.36, r * 0.42, '#cfc8e4');
    case 'cross': return El(cx, cy, rx, ry, '#f4f6ff', ` stroke="${INK}" stroke-width="2"`) + L(`M${cx - r * 0.5} ${cy} H${cx + r * 0.5} M${cx} ${cy - r * 0.6} V${cy + r * 0.6}`, INK, 2.4);
    default: break;
  }
  if (lum(color) < DARKEYE) return El(cx, cy, rx * 0.86, ry * 0.94, mix(color, '#120d14', 0.72)) + El(cx, cy + ry * 0.44, rx * 0.5, ry * 0.34, mix(color, '#ffffff', 0.12)) + El(cx - rx * 0.3, cy - ry * 0.42, rx * 0.3, ry * 0.28, '#fff');
  return El(cx, cy, rx, ry, color, ` stroke="${mix(color, '#120a24', 0.72)}" stroke-width="2.2"`) + El(cx, cy + ry * 0.48, rx * 0.68, ry * 0.42, light(color, 0.5)) + El(cx, cy, rx * 0.4, ry * 0.42, mix(color, '#0a0614', 0.86)) + El(cx - rx * 0.36, cy - ry * 0.38, rx * 0.32, ry * 0.3, '#fff') + C(cx + rx * 0.42, cy + ry * 0.5, rx * 0.15, '#fff');
}

/** Occhio di sinistra (di chi guarda) nella posizione nativa; quello di destra è specchiato. */
export function eye(kind: string, color: string, sclera = '#ffffff'): string {
  switch (kind) {
    case 'none': case 'hidden': return '';
    case 'closed': return L('M147 236 C156 246 180 246 190 235', INK, 3.4) + L('M147 236 L141 233 M151 241 L146 243', INK, 2);
    case 'smile': return L('M147 242 C154 226 180 226 190 240', INK, 3.6);
    case 'blank': return shape(EYES.sharp.white, { fill: sclera === '#ffffff' ? '#f4f4fa' : sclera, line: INK, w: 2 }) + F(EYES.sharp.lid, INK);
    case 'rings': return C(168, 236, 17, 'none', 1, ` stroke="${color}" stroke-width="4"`) + C(168, 236, 9, 'none', 1, ` stroke="${color}" stroke-width="3.4"`) + C(168, 236, 3, color);
    case 'dot': return El(170, 235, 4.6, 7, INK) + C(168.6, 232.4, 1.5, '#fff');
    case 'slit': { const e = EYES.narrow; return clip(e.white, F(e.white, color) + F(e.white, light(color, 0.4), 0.4) + El(e.cx, e.cy, 2.2, 9, INK)) + F(e.lid, INK) + L(e.low, INK, 1.8); }
    case 'star': return shape(EYES.wide.white, { fill: '#fff', line: INK, w: 2.2 }) + F(star(171, 233, 11, 0.4, 4), color) + F(EYES.wide.lid, INK);
    case 'hollow': return shape('M148 232 C150 212 182 212 192 232 C190 252 154 254 148 232Z', { fill: '#0c0810', line: INK, w: 2.4, inside: C(171, 234, 4.6, lum(color) < 0.2 ? '#e8d24a' : color) });
    case 'dark': return shape(EYES.sharp.white, { fill: '#17121c', line: INK, w: 2, inside: C(174, 234, 5.4, lum(color) < 0.2 ? '#e8d24a' : color) + C(174, 234, 2, '#17121c') }) + F(EYES.sharp.lid, INK);
    case 'spiral': return C(170, 234, 15, '#fff', 1, ` stroke="${INK}" stroke-width="2.4"`) + L('M170 234 m0 0 a3 3 0 0 1 6 1 a7 7 0 0 1 -13 2 a10 10 0 0 1 19 -5', INK, 2.2);
    case 'patch': return shape('M147 222 C160 214 182 216 192 228 C190 248 176 256 166 254 C152 250 146 238 147 222Z', { fill: '#1d1a24', line: INK, w: 2.2, inside: L('M154 228 C162 222 174 222 182 228', '#5a556c', 3) });
    default: break;
  }
  const e = EYES[kind] ?? EYES.round, id = nextId();
  const soft = kind === 'big' || kind === 'calm';
  return `<clipPath id="${id}"><path d="${e.white}"/></clipPath>${F(e.white, sclera)}<g clip-path="url(#${id})">${iris(e, color)}${F('M136 205 H198 V229 C182 221 160 220 144 236Z', '#2c2250', 0.26)}</g>${F(e.lid, soft ? mix(INK, color.startsWith('#') ? color : '#8a80b0', 0.12) : INK)}${L(e.low, INK, soft ? 1.5 : 2)}${soft ? L('M148 213 C158 203 180 203 190 214', INK, 1.3, 0.6) : ''}`;
}

export function brow(kind: string | undefined, color: string): string {
  const c = lum(color) > 0.75 ? mix(color, '#7a7490', 0.35) : mix(color, '#0c060c', 0.42), ln = mix(c, '#0c060c', 0.7);
  switch (kind) {
    case 'none': return '';
    case 'thick': return shape('M141 206 C150 194 168 196 193 214 L190 224 C173 213 158 208 141 206Z', { fill: c, line: ln, w: 1.4 });
    case 'angry': return shape('M143 200 C154 195 172 203 194 220 L190 227 C173 214 158 206 143 206Z', { fill: c, line: ln, w: 1.4 });
    case 'thin': return L('M146 207 C156 199 174 200 189 209', c, 3.4);
    case 'raised': return L('M146 201 C156 190 174 191 189 203', c, 4);
    case 'sad': return L('M145 212 C156 208 174 202 188 198', c, 4);
    case 'spiral': return L('M190 210 C176 200 160 200 150 207 a6 6 0 1 0 7 -5', c, 4);
    case 'split': return shape('M143 202 L160 192 L158 201 L174 197 L172 205 L193 214 L190 221 C173 212 158 208 143 202Z', { fill: c, line: ln, w: 1.4 });
    case 'bushy': return shape('M138 208 C140 192 166 188 194 206 L193 222 C174 216 156 214 138 208Z', { fill: c, line: ln, w: 1.8, inside: L('M148 206 l6 -8 M162 208 l5 -9 M176 211 l4 -9', ln, 1.4) });
    case 'round': return El(168, 200, 9, 5, c);
    default: return shape('M145 207 C156 198 174 199 191 209 L189 215 C174 208 160 206 147 212Z', { fill: c, line: ln, w: 1.2 });
  }
}

export function nose(kind: string | undefined, skin: string, soft: boolean): string {
  const s = skinShade(skin);
  switch (kind) {
    case 'none': return '';
    case 'big': return shape('M192 236 C186 254 180 264 188 272 C196 278 212 278 217 270 C221 262 212 252 207 236', { fill: skin, line: INK, w: 2.4, inside: F('M206 236 L224 262 L206 282 L200 268Z', s) });
    case 'long': return shape('M194 236 C190 256 176 280 184 290 C192 296 210 288 212 272 C213 258 208 246 206 236', { fill: skin, line: INK, w: 2.4, inside: F('M204 236 L218 262 L196 296 L198 270Z', s) });
    case 'usopp': return shape('M192 244 C196 238 206 238 208 246 L238 262 C246 270 238 280 228 278 L194 268 C186 262 187 250 192 244Z', { fill: skin, line: INK, w: 2.4, inside: F('M190 262 L244 268 L236 284 L196 274Z', s) });
    case 'clown': return C(200, 262, 13, '#d8263a', 1, ` stroke="${INK}" stroke-width="2.4"`) + El(196, 257, 4, 3, '#ffb0a8');
    case 'blue': return C(200, 262, 12, '#2f6fd0', 1, ` stroke="${INK}" stroke-width="2.4"`) + El(196, 257, 4, 3, '#bfe0ff');
    case 'saw': return shape('M193 244 L186 250 L176 256 L186 260 L172 268 L186 270 L178 280 L200 274 L208 250Z', { fill: skin, line: INK, w: 2.2 });
    case 'skull': return F('M196 248 L186 268 L197 266Z M204 248 L214 268 L203 266Z', INK);
    case 'flat': return L('M190 262 C194 266 206 266 210 262 M194 258 v3 M206 258 v3', INK, 2.2);
    case 'pig': return El(200, 262, 16, 11, mix(skin, '#e0707a', 0.3), ` stroke="${INK}" stroke-width="2.4"`) + El(194, 262, 3, 5, INK) + El(206, 262, 3, 5, INK);
    default: return soft
      ? F('M202 250 L207 263 L200 265 C203 260 203 255 202 250Z', s) + L('M198 264 C201 266 204 265.6 206 264', INK, 1.8)
      : F('M203 242 L211 262 L200 266 C204 257 204 250 203 242Z', s) + L('M206 250 L211.6 261.4 C209 265 204 266 199 265', INK, 2.2) + L('M191 263 L194 265', INK, 1.7);
  }
}

const TEETH = (d: string, line: string, xs: number[], y0: number, y1: number, w = 2.6) => shape(d, { fill: '#fff', line: INK, w, inside: F('M212 260 L262 256 L254 312 L208 316 C222 300 222 284 212 260Z', '#cbc3d8') + L(line, INK, 1.6) + L(xs.map((x) => `M${x} ${y0} L${200 + (x - 200) * 0.92} ${y1}`).join(''), INK, 1.2, 0.8) });
export function mouth(kind: string | undefined, lip = '#a8324a'): string {
  switch (kind) {
    case 'none': return '';
    case 'grin': return shape('M174 277 C188 282.6 212 282.6 227 274 C227 291 216 302 202 302 C188 302 176 293 174 277Z', { fill: '#7c1a28', line: INK, w: 2.4, inside: F('M168 270 L234 268 L226 286 C211 291 190 291 177 287Z', '#fff') + F('M184 306 C190 295 214 295 220 304Z', '#ee7f86') }) + L('M227 274 L230.6 270 M174 277 L171.6 273.6', INK, 2.1);
    case 'smile': return L('M177 282 C187 290 212 291 225 279', INK, 2.7) + L('M225 279 L227.6 275.6 M175 279 L178 284', INK, 2) + L('M193 298 C198 299.6 205 299.6 209 298', INK, 1.5, 0.6);
    case 'smirk': return L('M180 287 C192 291 212 288 226 276', INK, 2.7) + L('M226 276 L228 271.6', INK, 2.2) + L('M194 299 C199 300 206 299.4 210 297.6', INK, 1.5, 0.6);
    case 'lips': return F('M182 285 C190 279 196 280 200 282 C204 280 210 279 218 285 C210 296 190 296 182 285Z', lip) + F('M190 289 C196 292.6 204 292.6 210 289 C205 294 195 294 190 289Z', '#ffd3d6', 0.6) + L('M180 285 C190 287 194 285 200 286.4 C206 285 210 287 220 285', INK, 1.8);
    case 'frown': return L('M179 292 C190 284 210 284 221 292', INK, 2.8) + L('M192 301 C198 299 204 299 209 301', INK, 1.6, 0.6);
    case 'open': return shape('M184 280 C194 276 206 276 216 280 C220 292 212 304 200 304 C188 304 180 292 184 280Z', { fill: '#7c1a28', line: INK, w: 2.4, inside: F('M178 272 H222 V283 H178Z', '#fff') + F('M186 306 C192 296 208 296 214 306Z', '#ee7f86') });
    case 'shout': return shape('M172 274 C190 270 212 270 228 274 C234 294 218 312 200 312 C182 312 166 294 172 274Z', { fill: '#7c1a28', line: INK, w: 2.6, inside: F('M166 266 H234 V282 C212 286 188 286 166 282Z', '#fff') + F('M180 316 C188 298 212 298 220 316Z', '#ee7f86') });
    case 'teeth': return TEETH('M168 275 C184 281 216 281 232 275 C231 291 218 299 200 299 C182 299 169 291 168 275Z', 'M169 286 C184 291 216 291 231 286', [178, 189, 200, 211, 222], 276, 300, 2.4);
    case 'biggrin': case 'wide': return TEETH('M158 269 C180 278.6 220 278.6 242 269 C241 287 222 301 200 301 C178 301 159 287 158 269Z', 'M160 282.4 C181 291.4 219 291.4 240 282.4', [168, 179, 189.5, 200, 210.5, 221, 232], 268, 304) + L('M158 269 C154.6 267 153 264 153 261 M242 269 C245.4 267 247 264 247 261', INK, 2.2);
    case 'gap': return TEETH('M160 270 C182 278 218 278 240 270 C239 290 220 302 200 302 C180 302 161 290 160 270Z', 'M162 284 C182 292 218 292 238 284', [170, 182, 194, 206, 218, 230], 270, 304) + F('M182 276 H194 V288 H182Z M218 288 H230 L226 298 H216Z', INK) + L('M160 270 L156 265 M240 270 L244 265', INK, 2.2);
    case 'kiss': return shape('M186 268 C180 258 220 258 214 268 C224 276 224 296 214 300 C206 306 194 306 186 300 C176 296 176 276 186 268Z', { fill: '#e07a86', line: INK, w: 2.6 }) + El(200, 284, 7, 9, '#7c1a28', ` stroke="${INK}" stroke-width="2"`);
    case 'kiss_big': return shape('M170 276 C176 262 194 262 200 270 C206 262 224 262 230 276 C226 300 214 308 200 308 C186 308 174 300 170 276Z', { fill: '#e8909a', line: INK, w: 2.6 }) + L('M172 280 C190 290 210 290 228 280', INK, 2.6);
    case 'clown': return shape('M160 268 C180 286 220 286 240 268 C242 292 222 308 200 308 C178 308 158 292 160 268Z', { fill: '#d8263a', line: INK, w: 2.4, inside: F('M170 276 C186 288 214 288 230 276 C228 292 214 300 200 300 C186 300 172 292 170 276Z', '#fff') + L('M171 286 C186 295 214 295 229 286', INK, 1.6) });
    case 'tusks': return L('M174 286 C190 292 210 292 226 286', INK, 2.8) + shape('M178 288 L172 268 L188 288Z', { fill: '#fff8e4', line: INK, w: 2 }) + shape('M222 288 L228 268 L212 288Z', { fill: '#fff8e4', line: INK, w: 2 });
    case 'fangs': return shape('M172 276 C188 282 212 282 228 275 C227 291 216 301 201 301 C186 301 174 292 172 276Z', { fill: '#7c1a28', line: INK, w: 2.4, inside: F('M172 274 L230 274 L226 282 L218 281 L213 293 L207 283 L193 283 L187 293 L182 281 L174 282Z', '#fff') });
    case 'skull': return shape('M164 282 H236 V304 C222 312 178 312 164 304Z', { fill: '#f6f2e6', line: INK, w: 2.4, inside: L('M164 293 H236 M176 280 V312 M188 280 V312 M200 280 V312 M212 280 V312 M224 280 V312', INK, 1.8) });
    case 'cat': return L('M200 272 V280 C196 290 184 290 180 282 M200 280 C204 290 216 290 220 282', INK, 2.6);
    case 'pout': return L('M190 288 C196 283 204 283 210 288', INK, 2.7) + L('M194 297 C198 295.6 203 295.6 206 297', INK, 1.5, 0.6);
    default: return L('M181 287 C192 289 208 289 219 287', INK, 2.7) + L('M193 299 C198 300 204 300 208 299', INK, 1.5, 0.6);
  }
}

export const ears = (skin: string, pointy: boolean): string => {
  const s = skinShade(skin);
  const e = pointy
    ? shape('M141 214 C128 200 112 184 96 180 C98 206 116 240 142 246 Z', { fill: skin, line: INK, w: 2.4, inside: F('M140 220 L110 192 L122 224 L142 244Z', s) })
    : shape('M141 210 C126 198 119 210 124 228 C128 245 138 252 145 246 Z', { fill: skin, line: INK, w: 2.4, inside: L('M129 215 C135 218 136 228 137 236', s, 4) });
  return e + flip(e);
};
export { INK };

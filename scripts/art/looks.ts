
/**
 * Formato compatto degli aspetti (`src/data/<mondo>/looks.ts`), una riga per personaggio:
 *
 *   id | capelli acconciatura | abito colore[/secondario[/dettagli]] | volto occhi sopracciglia bocca [naso] | occhi pelle [accento] | segni…
 *
 * - `id` senza il prefisso del mondo; `?` finale = aspetto non documentato con certezza, ricavato dai fatti del dataset.
 * - acconciatura: `fronte+retro` o un nome unico (`scripts/art/hair.ts`). Volto animale: `beast:<forma>` al posto del volto.
 * - segni: elenco separato da spazi; `eyes2= hair2= fur= eyeL= eyeR=` per le asimmetrie; `-` = valore predefinito.
 */
export interface LookFace { shape?: string; eyes?: string; eyeL?: string; eyeR?: string; brows?: string; nose?: string; mouth?: string }
export interface Look {
  /** I colori sono nomi della palette (`palette.ts`) o hex. */
  hair?: string; hair2?: string; hairStyle?: string;
  eyes?: string; eyes2?: string; skin?: string; accent?: string; fur?: string;
  /** Colore del bianco dell'occhio (es. occhi neri dei ghoul/hollow). */
  sclera?: string;
  clothes?: string; outfit?: string; outfit2?: string; outfit3?: string;
  marks?: string[]; species?: 'beast'; face?: LookFace;
  /** Aspetto non documentato con certezza. */
  unsure?: boolean;
}

export function parseLooks(text: string, prefix: string): Map<string, Look> {
  const out = new Map<string, Look>();
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length < 5) throw new Error(`entity-art: riga incompleta "${line}"`);
    const [key, hair, clothes, face, colors, marks = ''] = cells;
    const unsure = key.endsWith('?'), name = unsure ? key.slice(0, -1) : key;
    const id = name.startsWith('char-') ? name : prefix + name;
    if (out.has(id)) throw new Error(`entity-art: aspetto doppio "${id}"`);
    const def = (v: string | undefined) => (!v || v === '-' ? undefined : v);
    const [hc, hs] = hair.split(/\s+/), [kind, tints = ''] = clothes.split(/\s+/), [o1, o2, o3] = tints.split('/');
    const [eyes, skin, accent] = colors.split(/\s+/);
    const look: Look = { hair: def(hc), hairStyle: def(hs) ?? 'bald', clothes: def(kind) ?? 'tshirt', outfit: def(o1), outfit2: def(o2), outfit3: def(o3), eyes: def(eyes), skin: def(skin), accent: def(accent), ...(unsure ? { unsure } : {}) };
    if (face.startsWith('beast:')) { look.species = 'beast'; look.face = { shape: face.slice(6).trim() }; } else {
      const [shape, e, brows, mouth, nose] = face.split(/\s+/);
      if (!mouth) throw new Error(`entity-art: volto incompleto "${line}"`);
      look.face = { shape, eyes: e, brows, mouth, ...(nose ? { nose } : {}) };
    }
    for (const m of marks.split(/\s+/).filter(Boolean)) {
      const eq = m.indexOf('=');
      if (eq < 0) { (look.marks ??= []).push(m); continue; }
      const k = m.slice(0, eq), v = m.slice(eq + 1);
      if (k === 'eyeL' || k === 'eyeR') look.face = { ...look.face, [k]: v };
      else if (k === 'sclera' || k === 'eyes2' || k === 'hair2' || k === 'fur') look[k] = v;
      else throw new Error(`entity-art: campo sconosciuto "${m}" in "${line}"`);
    }
    out.set(id, look);
  }
  return out;
}

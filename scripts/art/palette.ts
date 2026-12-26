/** Nomi di colore usati negli aspetti (`src/data/<mondo>/appearance.ts`); un valore `#rrggbb` passa invariato. */
export const PORTRAIT_COLORS: Record<string, string> = {
  black: '#22232b', darkbrown: '#4a3324', brown: '#7b5233', auburn: '#93432c', chestnut: '#a5673a', sand: '#c8a26a', blond: '#f0cd5a', gold: '#e3a92b', platinum: '#efe6c8',
  orange: '#f0882c', red: '#cc3030', crimson: '#9b1b2c', maroon: '#6a2430', pink: '#f29cc2', rose: '#e0608a', white: '#f1f1f1', silver: '#c9cdd6', gray: '#8e929c', charcoal: '#43464f',
  blue: '#3b70d8', lightblue: '#8fc6f0', navy: '#283b6b', teal: '#2aa59a', green: '#3f9a4a', darkgreen: '#2f5a3a', olivegreen: '#6a7a3a', lime: '#9ccc4a', mint: '#a8e0c0',
  purple: '#7b4ab0', darkpurple: '#4a2f6a', lavender: '#b79be0', magenta: '#c83a9a', cream: '#e9e4d6', beige: '#d8c8a4', khaki: '#b8a070', yellow: '#e6c234',
  pale: '#f2e6dc', fair: '#f6dbc4', light: '#efc9a6', tan: '#d8a477', olive: '#c9a070', brownskin: '#a4704a', dark: '#6f472e', deep: '#52321f',
  hazel: '#9a7a3a', amber: '#d99a2a', violet: '#8e5ad0',
  jonin: '#4f6a3a', aka: '#1a1a22',
};
export function portraitColor(value: string | undefined, fallback: string): string {
  const v = value ?? fallback;
  if (v.startsWith('#') || v === 'sharingan' || v === 'byakugan' || v === 'ripple' || v === 'cross') return v;
  const c = PORTRAIT_COLORS[v];
  if (!c) throw new Error(`entity-art: colore sconosciuto "${v}"`);
  return c;
}

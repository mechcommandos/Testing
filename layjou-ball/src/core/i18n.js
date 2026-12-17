/* Bilingue FR / EN : français si la langue du téléphone est le français, anglais sinon. */
export const Lang = {
  fr: (navigator.language || 'en').toLowerCase().startsWith('fr'),
};

/** Texte traduit en ligne : t('Jouer', 'Play'). */
export const t = (fr, en) => (Lang.fr ? fr : en);

/** Texte de catalogue { fr, en } → chaîne dans la langue courante. */
export const tx = (o) => (o ? (Lang.fr ? o.fr : o.en) : '');

/** Remplace {clé} par les valeurs. */
export function fmt(s, vars) {
  let out = s;
  for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  return out;
}

/** 12500 → « 12,5k », 1250000 → « 1,25M ». */
export function short(n) {
  const sep = Lang.fr ? ',' : '.';
  const f = (v, d) => {
    let s = v.toFixed(d);
    if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s.replace('.', sep);
  };
  if (n >= 1000000) return `${f(n / 1000000, 2)}M`;
  if (n >= 10000) return `${f(n / 1000, 1)}k`;
  return String(Math.round(n));
}

/** 20 pedine e 12 colori. Per ora sono simboli; nella versione 3D diventano modelli. */
export const PEDINE = [
  ['boccale', '🍺', 'Boccale'], ['fenicottero', '🦩', 'Fenicottero'], ['squalo', '🦈', 'Squalo'], ['palma', '🌴', 'Palma'],
  ['anguria', '🍉', 'Anguria'], ['ciabatta', '🩴', 'Ciabatta'], ['pallone', '🏐', 'Pallone'], ['bottiglia', '🍾', 'Bottiglia'],
  ['cocktail', '🍹', 'Cocktail'], ['ananas', '🍍', 'Ananas'], ['polpo', '🐙', 'Polpo'], ['granchio', '🦀', 'Granchio'],
  ['tartaruga', '🐢', 'Tartaruga'], ['occhiali', '🕶️', 'Occhiali'], ['gelato', '🍦', 'Gelato'], ['cocco', '🥥', 'Cocco'],
  ['delfino', '🐬', 'Delfino'], ['ombrellone', '⛱️', 'Ombrellone'], ['salvagente', '🛟', 'Salvagente'], ['chitarra', '🎸', 'Chitarra'],
] as const;

export const COLORI = [
  ['#ff5a5f', 'Rosso'], ['#3fa9ff', 'Azzurro'], ['#ffd23f', 'Giallo'], ['#3ddc84', 'Verde'], ['#c77dff', 'Viola'], ['#ff8c2b', 'Arancio'],
  ['#ff7ac8', 'Rosa'], ['#2ee6d6', 'Turchese'], ['#f4f1ea', 'Bianco'], ['#b9e02f', 'Lime'], ['#a9794f', 'Marrone'], ['#8fa3bf', 'Grigio'],
] as const;

export const simbolo = (pedina: string) => PEDINE.find((p) => p[0] === pedina)?.[1] ?? '🍺';

// The six drinks and the art files. Ids match js/game.js DRINKS and the files in art/.

export const DRINK_NAMES = {
  pineapple: 'Pineapple cup',
  lime: 'Lime margarita',
  pink: 'Pink hurricane',
  blue: 'Blue coupe',
  coconut: 'Coconut cup',
  sunset: 'Sunset highball',
};

export const drinkSrc = (id, poisoned = false) => `art/drinks/${id}${poisoned ? '-poison' : ''}.webp`;

export const FLAMINGO = {
  float: 'art/flamingo-float.webp',
  lean: 'art/flamingo-lean.webp',
  smug: 'art/flamingo-smug.webp',
};

export const SCENE_FILES = ['art/canopy.webp', 'art/bamboo-wall.webp', 'art/counter.webp', 'art/water.webp'];

/** Every image the game shows, for preloading and the offline cache. */
export const ALL_ART = [
  ...SCENE_FILES,
  ...Object.keys(DRINK_NAMES).flatMap((id) => [drinkSrc(id), drinkSrc(id, true)]),
  ...Object.values(FLAMINGO),
];

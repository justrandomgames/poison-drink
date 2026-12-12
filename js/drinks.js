// The twelve drinks and the art files. Ids match js/game.js DRINKS and the files in art/.

export const DRINK_NAMES = {
  pineapple: 'Pineapple cup',
  lime: 'Lime margarita',
  pink: 'Pink hurricane',
  blue: 'Blue coupe',
  coconut: 'Coconut cup',
  sunset: 'Sunset highball',
  watermelon: 'Watermelon cup',
  strawberry: 'Strawberry smoothie',
  rainbow: 'Rainbow mug',
  tea: 'Iced tea',
  cream: 'Coconut cream goblet',
  orange: 'Orange cup',
};

/** A drink's picture: as served, `poison` (fizzing purple) or `empty` (sipped). */
export const drinkSrc = (id, state = '') => `art/drinks/${id}${state ? `-${state}` : ''}.webp`;

export const FLAMINGO = {
  float: 'art/flamingo-float.webp',
  lean: 'art/flamingo-lean.webp',
  smug: 'art/flamingo-smug.webp',
};

export const SCENE_FILES = ['art/canopy.webp', 'art/bar.webp', 'art/pool.webp'];

/** Every image the game shows, for preloading and the offline cache. */
export const ALL_ART = [
  ...SCENE_FILES,
  ...Object.keys(DRINK_NAMES).flatMap((id) => [drinkSrc(id), drinkSrc(id, 'poison'), drinkSrc(id, 'empty')]),
  ...Object.values(FLAMINGO),
];

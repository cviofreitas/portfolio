// Two sizes of every photo: `src` for the grid (900px wide) and
// `full` for the lightbox (2400px). The originals are 4000x6000 and took up
// to a quarter of a second each to decode, which made scrolling stutter.
const grid = require.context('../assets/photos/grid', false, /\.jpg$/);
const full = require.context('../assets/photos/full', false, /\.jpg$/);

const list = [
  ['Ferry', 'Ferry', 900, 600],
  ['NYGrind', 'New York grind', 900, 1350],
  ['WTC', 'World Trade Center', 900, 1350],
  ['Classic', 'Classic', 900, 1350],
  ['GoldenGateBridge', 'Golden Gate Bridge', 900, 600],
  ['NewYorkWorker', 'New York worker', 900, 1350],
  ['ThroughTheTrees', 'Tree sunrise', 900, 600],
  ['Lot', 'Lot', 900, 1350],
  ['Coastal', 'Coastal', 900, 1350],
  ['LaurenHillside', 'Lauren, hillside', 900, 1350],
  ['Isolated', 'Isolated', 900, 600],
  ['Heavenly', 'Heavenly', 900, 1350],
  ['CreekBridge', 'Creek bridge', 900, 1350],
  ['HouseOnAPrarie', 'House on a prairie', 900, 1350],
  ['Horse', 'Horse', 900, 600],
  ['OldTown', 'Old town', 900, 600],
  ['LightBreak', 'Light break', 900, 1350],
  ['Pond', 'Pond', 900, 1350],
  ['Sign', 'Signs', 900, 1350],
  ['Reflection', 'Reflection', 900, 600],
  ['Riding', 'Riding', 900, 1350],
  ['TurquoiseSunset', 'Coastal sunset', 900, 600],
  ['TheRock', 'The rock', 900, 1350],
  ['StarryNight', 'Milky Way', 900, 1350],
  ['Waterfall', 'Waterfall', 900, 1348],
  ['hawaii', 'Hawaii beach', 900, 600],
  ['Waiting', 'Waiting', 900, 1350],
  ['LaurenCanonBeach', 'Lauren, Canon Beach', 900, 1350],
  ['Frozen', 'Frozen', 900, 1350],
  ['Foggy', 'Foggy path', 900, 600],
  ['ManOnABoat', 'Man on a boat', 900, 1350],
  ['StormRising', 'Stormy beach', 900, 600],
  ['HouseOfRefuge', 'House of Refuge', 900, 1350],
];

// Width and height let the grid reserve each photo's space before it
// loads, so the columns don't jump as images arrive.
const photos = list.map(([file, title, width, height]) => ({
  title,
  width,
  height,
  src: grid(`./${file}.jpg`),
  full: full(`./${file}.jpg`),
}));

export default photos;

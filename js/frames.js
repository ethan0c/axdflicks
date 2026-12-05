// One line per photo. Photo N (its line, counting from 1) is images/full/NN.jpg and images/thumb/NN.jpg. The order they are shown in is WALL in js/main.js.
// tools/add_photos.py appends to this list; edit `cat`, `at` and `alt` by hand any time.
// cat is one of: Portraits, Editorial, Street, Events.
// tone is the photo's overall colour, one of: blue (blue, green, any cool cast), red (red, pink, magenta), warm (orange, brown, gold),
// mono (black and white, or so dark it reads as black). The wall uses it so no row has two of the same. tools/add_photos.py guesses it: check.
// code is the frame's name on the site and in links (axdflicks.com/#ST12): the category's two letters, PT, ED, ST or EV, and its number in that category.
// The first codes went by rank on the wall (PT01 is the strongest portrait); new photos get the next number up.
// Never change or reuse a code once the site is live: people quote them in messages and share links to them. Moving a photo to another category keeps its code.
// at: 'x% y%' sets where the crop centres on the film strip and the leader, e.g. '50% 10%' for a face near the top.

const FRAMES = [
  { code: 'PT01', cat: 'Portraits', tone: 'mono', w: 1066, h: 1600, alt: 'Black and white portrait of a man in a bowler hat and suit' },
  { code: 'ED02', cat: 'Editorial', tone: 'mono', w: 1068, h: 1600, alt: 'Black and white low-angle photo of a woman in a suit' },
  { code: 'ED03', cat: 'Editorial', tone: 'mono', w: 1066, h: 1600, at: '50% 0%', alt: 'Black and white photo of a man in a suit and hat leaning back against a concrete wall' },
  { code: 'PT02', cat: 'Portraits', tone: 'blue', w: 1600, h: 1068, alt: 'Fisheye portrait of a woman in a grey blazer leaning into the lens' },
  { code: 'ED06', cat: 'Editorial', tone: 'mono', w: 1066, h: 1600, alt: 'Woman in a dark suit leaning on a rail in a concrete stairwell' },
  { code: 'PT04', cat: 'Portraits', tone: 'blue', w: 1068, h: 1600, alt: 'Woman reaching an open hand toward the lens' },
  { code: 'ST01', cat: 'Street', tone: 'blue', w: 1600, h: 1048, at: '32% 50%', alt: 'Close-up of a man in a blue hood covering his face with snowy gloves' },
  { code: 'PT11', cat: 'Portraits', tone: 'mono', w: 1066, h: 1600, alt: 'Low-key portrait of a man with locs, face half in shadow' },
  { code: 'PT13', cat: 'Portraits', tone: 'mono', w: 1600, h: 1038, alt: 'Black and white photo of a man in shadow beside a metal shutter' },
  { code: 'ST05', cat: 'Street', tone: 'red', w: 1280, h: 1600, alt: 'Person in a red jacket and white scarf walking across a campus path' },
  { code: 'ST10', cat: 'Street', tone: 'warm', w: 1280, h: 1600, alt: 'Group of students walking down outdoor steps in winter coats' },
  { code: 'EV01', cat: 'Events', tone: 'red', w: 959, h: 1600, alt: 'Two people on a stage, one in a red gown, in front of red curtains' },
  { code: 'EV03', cat: 'Events', tone: 'mono', w: 1167, h: 1600, alt: 'Hand on a lit DJ controller in the dark' },
  { code: 'ED08', cat: 'Editorial', tone: 'mono', w: 1280, h: 1600, alt: 'Two hands raised over a hidden face against a dark background' },
  { code: 'PT06', cat: 'Portraits', tone: 'blue', w: 1230, h: 1600, alt: 'Man in a black suit in hard sunlight with a brick building behind' },
  { code: 'ED05', cat: 'Editorial', tone: 'warm', w: 1280, h: 1600, alt: 'Woman in a leather jacket and jeans standing in dappled sunlight' },
  { code: 'ST02', cat: 'Street', tone: 'warm', w: 1341, h: 2048, at: '50% 0%', alt: 'Skater in a brown vest riding a ramp with a cigarette in his mouth, kids on bikes behind' },
  { code: 'PT14', cat: 'Portraits', tone: 'mono', w: 2048, h: 1365, alt: 'Black and white profile of a person in silhouette wearing a hoop earring' },
  { code: 'ST03', cat: 'Street', tone: 'red', w: 1365, h: 2048, at: '50% 15%', alt: 'Four friends in bright punk outfits and dyed hair posing on a street at dusk' },
  { code: 'PT15', cat: 'Portraits', tone: 'mono', w: 2048, h: 1365, alt: 'Man with locs looking down from the dark beside a bank of white flowers' },
  { code: 'EV02', cat: 'Events', tone: 'warm', w: 1638, h: 2048, at: '50% 0%', alt: 'Skater in mid-air above a ramp with a crowd watching from the street below' },
  { code: 'PT03', cat: 'Portraits', tone: 'red', w: 2048, h: 1536, alt: 'Graduate lying on the grass smiling, with a red stole, photos and keepsakes around her' },
  { code: 'ST06', cat: 'Street', tone: 'mono', w: 2048, h: 1365, alt: 'Black and white flash photo of a man in a durag pulling his jacket open' },
  { code: 'ED01', cat: 'Editorial', tone: 'warm', w: 1366, h: 2048, alt: 'Poster of a figure standing on an orange floor against black, with the word Boring' },
  { code: 'PT07', cat: 'Portraits', tone: 'mono', w: 1638, h: 2048, alt: 'Black and white photo of a person in a patterned keffiyeh hood, face in shadow' },
  { code: 'ST11', cat: 'Street', tone: 'blue', w: 2048, h: 1365, alt: 'A cow stretching its tongue up toward a raised hand' },
  { code: 'PT09', cat: 'Portraits', tone: 'red', w: 1536, h: 2048, at: '50% 62%', alt: 'Close-up of an orange graduation tassel and medal on a red satin stole' },
  { code: 'ST08', cat: 'Street', tone: 'warm', w: 1365, h: 2048, alt: 'Woman with locs and sunglasses holding a can in a crowd at dusk' },
  { code: 'ED09', cat: 'Editorial', tone: 'mono', w: 1365, h: 2048, alt: 'Dark silhouette of a person leaning into the corner of a concrete wall' },
  { code: 'ST09', cat: 'Street', tone: 'blue', w: 2048, h: 1365, alt: 'Four friends laughing beside a parked car at night, lit by flash' },
  { code: 'ED04', cat: 'Editorial', tone: 'warm', w: 1470, h: 2048, alt: 'Magazine-cover layout of a skater leaning over the lens holding a skateboard, titled AXD' },
  { code: 'PT10', cat: 'Portraits', tone: 'warm', w: 1149, h: 2048, alt: 'Graduate in a gown and red stole laughing under an iron arch in bright sun' },
  { code: 'ST04', cat: 'Street', tone: 'blue', w: 1365, h: 2048, at: '50% 55%', alt: 'Orange bearded dragon sitting on the shoulder of a man' },
  { code: 'PT16', cat: 'Portraits', tone: 'mono', w: 1365, h: 2048, alt: 'Person in near darkness pointing both hands at the lens' },
  { code: 'ST13', cat: 'Street', tone: 'warm', w: 2048, h: 1365, alt: 'Three white ducks swimming across red-brown water' },
  { code: 'ST07', cat: 'Street', tone: 'blue', w: 1341, h: 2048, alt: 'Man in sunglasses and a white tank top smiling, half in shadow under trees' },
  { code: 'PT12', cat: 'Portraits', tone: 'red', w: 2048, h: 883, alt: 'Hands resting on a black graduation cap beside a red stole on the grass' },
  { code: 'ED07', cat: 'Editorial', tone: 'red', w: 2048, h: 1365, alt: 'Long-exposure blur of red and green light with faces dissolving into it' },
  { code: 'PT05', cat: 'Portraits', tone: 'warm', w: 2048, h: 1365, alt: 'Close flash portrait of a young man looking down into the lens at dusk' },
  { code: 'ST12', cat: 'Street', tone: 'warm', w: 2048, h: 1365, alt: 'Bonfire of stacked logs burning in a farmyard' },
  { code: 'PT17', cat: 'Portraits', tone: 'mono', w: 2048, h: 556, alt: 'Wide, dark panorama of a person in a black jacket in profile in front of a hedge' },
  { code: 'PT08', cat: 'Portraits', tone: 'red', w: 1365, h: 2048, alt: 'Portrait of a man in glasses and a distressed white graphic tee looking down, hands in his pockets, against a red wall' },
];

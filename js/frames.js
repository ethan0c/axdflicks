// One line per photo, in strip order. Photo N is images/full/NN.jpg and images/thumb/NN.jpg.
// tools/add_photos.py appends to this list; edit `cat` and `alt` by hand any time.
// cat is one of: Portraits, Editorial, Street, Events.

const FRAMES = [
  { cat: 'Portraits', w: 1066, h: 1600, alt: 'Black and white portrait of a man in a bowler hat and suit' },
  { cat: 'Editorial', w: 1068, h: 1600, alt: 'Black and white low-angle photo of a woman in a suit' },
  { cat: 'Editorial', w: 1066, h: 1600, alt: 'Black and white photo of a man in a suit and hat leaning back against a concrete wall' },
  { cat: 'Portraits', w: 1600, h: 1068, alt: 'Fisheye portrait of a woman in a grey blazer leaning into the lens' },
  { cat: 'Editorial', w: 1066, h: 1600, alt: 'Woman in a dark suit leaning on a rail in a concrete stairwell' },
  { cat: 'Portraits', w: 1068, h: 1600, alt: 'Woman reaching an open hand toward the lens' },
  { cat: 'Street', w: 1600, h: 1048, alt: 'Close-up of a man in a blue hood covering his face with snowy gloves' },
  { cat: 'Portraits', w: 1066, h: 1600, alt: 'Low-key portrait of a man with locs, face half in shadow' },
  { cat: 'Portraits', w: 1600, h: 1038, alt: 'Black and white photo of a man in shadow beside a metal shutter' },
  { cat: 'Street', w: 1280, h: 1600, alt: 'Person in a red jacket and white scarf walking across a campus path' },
  { cat: 'Street', w: 1280, h: 1600, alt: 'Group of students walking down outdoor steps in winter coats' },
  { cat: 'Events', w: 959, h: 1600, alt: 'Two people on a stage, one in a red gown, in front of red curtains' },
  { cat: 'Events', w: 1167, h: 1600, alt: 'Hand on a lit DJ controller in the dark' },
  { cat: 'Editorial', w: 1280, h: 1600, alt: 'Two hands raised over a hidden face against a dark background' },
  { cat: 'Portraits', w: 1230, h: 1600, alt: 'Man in a black suit in hard sunlight with a brick building behind' },
  { cat: 'Editorial', w: 1280, h: 1600, alt: 'Woman in a leather jacket and jeans standing in dappled sunlight' },
];

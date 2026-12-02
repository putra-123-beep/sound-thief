// The word bank: homophone pairs. `show` is the word the player sees, `answer`
// is its sound-twin to steal, `clue` is the definition of the answer — the only
// hint besides the answer's first letter and its length. Every pair was picked
// so the clue + the sound point at exactly one common English word.
export const PAIRS = [
  { show: 'FLOWER', answer: 'FLOUR', clue: 'White powder for baking bread' },
  { show: 'PAIR', answer: 'PEAR', clue: 'A green fruit that keeps the doctor away' },
  { show: 'KNIGHT', answer: 'NIGHT', clue: 'When the stars come out' },
  { show: 'RIGHT', answer: 'WRITE', clue: 'Put words on paper with a pen' },
  { show: 'SON', answer: 'SUN', clue: 'The star at the centre of our day' },
  { show: 'SEA', answer: 'SEE', clue: 'Use your eyes' },
  { show: 'TO', answer: 'TWO', clue: 'One plus one' },
  { show: 'THEIR', answer: 'THERE', clue: 'Over yonder — not here' },
  { show: 'WEAK', answer: 'WEEK', clue: 'Seven days in a row' },
  { show: 'BREAK', answer: 'BRAKE', clue: 'Press it to stop the car' },
  { show: 'BREAD', answer: 'BRED', clue: 'Raised, as a child is' },
  { show: 'CELL', answer: 'SELL', clue: 'Trade it for money' },
  { show: 'CENT', answer: 'SENT', clue: 'Mailed away' },
  { show: 'DEAR', answer: 'DEER', clue: 'A graceful animal with antlers' },
  { show: 'HAIR', answer: 'HARE', clue: 'A fast animal like a rabbit' },
  { show: 'HEAR', answer: 'HERE', clue: 'In this place, not there' },
  { show: 'HOLE', answer: 'WHOLE', clue: 'Complete — all of it' },
  { show: 'MAIL', answer: 'MALE', clue: 'A boy or a man' },
  { show: 'MEET', answer: 'MEAT', clue: 'Beef, pork or chicken on the plate' },
  { show: 'PEACE', answer: 'PIECE', clue: 'One slice of the whole' },
  { show: 'PLAIN', answer: 'PLANE', clue: 'It flies through the sky' },
  { show: 'RAIN', answer: 'REIN', clue: 'Hold it to steer the horse' },
  { show: 'SAIL', answer: 'SALE', clue: 'Prices cut — everything must go' },
  { show: 'SOLE', answer: 'SOUL', clue: 'Your inner spirit' },
  { show: 'STAIR', answer: 'STARE', clue: 'Look hard without blinking' },
  { show: 'STEAL', answer: 'STEEL', clue: 'Strong metal for bridges' },
  { show: 'TAIL', answer: 'TALE', clue: 'A story told by firelight' },
  { show: 'WEAR', answer: 'WHERE', clue: 'In what place?' },
  { show: 'THREW', answer: 'THROUGH', clue: 'In one side and out the other' },
  { show: 'BARE', answer: 'BEAR', clue: 'A big furry forest animal' },
  { show: 'BLUE', answer: 'BLEW', clue: 'The wind did it yesterday' },
  { show: 'BY', answer: 'BUY', clue: 'Pay money to take it home' },
  { show: 'FLEA', answer: 'FLEE', clue: 'Run away fast' },
  { show: 'GRATE', answer: 'GREAT', clue: 'Wonderful — really, really good' },
  { show: 'HEARD', answer: 'HERD', clue: 'A group of cows' },
  { show: 'HIGH', answer: 'HI', clue: 'A friendly hello' },
  { show: 'KNOW', answer: 'NO', clue: 'The opposite of yes' },
  { show: 'MADE', answer: 'MAID', clue: 'She cleans the house' },
  { show: 'MISSED', answer: 'MIST', clue: 'Morning fog on the field' },
  { show: 'OUR', answer: 'HOUR', clue: 'Sixty minutes' },
  { show: 'PAIL', answer: 'PALE', clue: 'White as a ghost' },
  { show: 'ROSE', answer: 'ROWS', clue: 'Lines of crops in a field' },
  { show: 'SEEN', answer: 'SCENE', clue: 'Where the play happens' },
  { show: 'SEW', answer: 'SOW', clue: 'Plant seeds in the ground' },
  { show: 'TIDE', answer: 'TIED', clue: 'Knotted up tight' },
  { show: 'ATE', answer: 'EIGHT', clue: 'One more than seven' },
  { show: 'BALL', answer: 'BAWL', clue: 'Cry loudly' },
  { show: 'BE', answer: 'BEE', clue: 'It makes honey' },
  { show: 'CHORD', answer: 'CORD', clue: 'A rope or a cable' },
  { show: 'COARSE', answer: 'COURSE', clue: 'A class at school' },
  { show: 'FAIR', answer: 'FARE', clue: 'The price of a ride' },
  { show: 'FOR', answer: 'FOUR', clue: 'One more than three' },
  { show: 'LEAD', answer: 'LED', clue: 'Guided the way' },
  { show: 'LOAN', answer: 'LONE', clue: 'All by itself' },
  { show: 'MOOSE', answer: 'MOUSSE', clue: 'A chocolate dessert' },
  { show: 'PRINCIPAL', answer: 'PRINCIPLE', clue: 'A rule to live by' },
  { show: 'RODE', answer: 'ROAD', clue: 'Cars drive on it' },
  { show: 'SERIAL', answer: 'CEREAL', clue: 'Breakfast in a bowl with milk' },
  { show: 'VAIN', answer: 'VEIN', clue: 'Blood runs through it' },
  { show: 'WAIST', answer: 'WASTE', clue: 'Throw it away' },
  { show: 'AISLE', answer: 'ISLE', clue: 'A small island' },
  { show: 'BITE', answer: 'BYTE', clue: 'Eight bits in a computer' },
  { show: 'CAPITOL', answer: 'CAPITAL', clue: 'The city where the government sits' },
  { show: 'HEEL', answer: 'HEAL', clue: 'Make it better' },
  { show: 'IDLE', answer: 'IDOL', clue: 'A pop star people worship' },
  { show: 'WON', answer: 'ONE', clue: 'A single thing' },
];

/** The deck for one game: the first `count` pairs of a seeded shuffle. */
export function buildDeck(random, count) {
  const order = [];
  for (let i = 0; i < PAIRS.length; i += 1) order.push(i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }
  return order.slice(0, count).map((index) => PAIRS[index]);
}

/** A guess counts when it spells the twin exactly (case and spaces ignored). */
export function normalise(text) {
  return String(text ?? '').toUpperCase().replace(/[^A-Z]/g, '');
}

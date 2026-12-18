'use strict';

// Local recreations. The source links and original dates are documented in README.md.
const tweets = [
  {
    id: 'what', author: 'SBF', title: '1) What',
    lines: ['1) What'], size: 126, date: '3:01 AM UTC  ·  Nov 14, 2022',
  },
  {
    id: 'steady-lads', author: 'Do Kwon', title: 'Steady lads',
    lines: ['Deploying more capital', '- steady lads'], size: 68, date: '6:36 PM UTC  ·  May 9, 2022',
  },
  {
    id: 'ftx-is-fine', author: 'SBF', title: 'FTX is fine',
    lines: ['FTX is fine.', 'Assets are fine.'], size: 76, date: 'Nov 7, 2022  ·  Excerpt',
  },
  {
    id: 'dai', author: 'Do Kwon', title: '$DAI',
    lines: ['By my hand', '$DAI will die.'], size: 76, date: 'Mar 23, 2022',
  },
  {
    id: 'sol', author: 'SBF', title: 'SOL at $3',
    lines: ["I'll buy as much SOL has you have,", 'right now, at $3. Sell me all you want.', 'Then go fuck off.'],
    size: 44, date: 'Jan 9, 2021',
  },
];

// Render only the selected tweet. The same image goes to the display and the recording.
function tweetCard({ author, lines, size, date }) {
  const card = document.createElement('canvas');
  card.width = 1624;
  card.height = 1100;
  const g = card.getContext('2d');
  g.scale(2, 2);
  const terra = author === 'Do Kwon';
  const ink = terra ? '#f7f9fa' : '#0f1419';
  const muted = terra ? '#acbdc9' : '#536471';
  function disc(x, y, radius, color) {
    g.beginPath();
    g.arc(x, y, radius, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  }
  function text(str, x, y, px, color, weight = 400) {
    g.font = weight + ' ' + px + 'px Arial, sans-serif';
    g.letterSpacing = -px * 0.032 + 'px';
    g.fillStyle = color;
    g.fillText(str, x, y, 718);
    return x + g.measureText(str).width;
  }
  g.beginPath();
  g.roundRect(1, 1, 810, 548, 32);
  g.fillStyle = terra ? '#172634' : '#fff';
  g.fill();
  g.strokeStyle = terra ? '#324250' : '#d6e0e7';
  g.lineWidth = 1.4;
  g.stroke();

  // Project marks take the place of profile photos.
  disc(101, 96, 54, terra ? '#153379' : '#101924');
  if (terra) {
    disc(101, 96, 35, '#ffd44e');
    g.beginPath();
    g.ellipse(118, 94, 30, 17, 0.4, 0, 2 * Math.PI);
    g.fillStyle = '#153379';
    g.fill();
    g.beginPath();
    g.ellipse(124, 101, 13, 6, 0.45, 0, 2 * Math.PI);
    g.fillStyle = '#fd902e';
    g.fill();
  } else {
    g.fillStyle = '#79d7dd';
    g.fillRect(75, 68, 53, 16);
    g.fillStyle = '#00a4b9';
    g.fillRect(66, 88, 16, 16);
    g.fillRect(86, 108, 16, 16);
    g.fillStyle = '#2cbecf';
    g.fillRect(86, 88, 49, 16);
  }
  let end = text(author, 178, 90, 39, ink, 700);
  if (terra) {
    disc(end + 28, 76, 17, '#ffda56');
    end += 52;
  }
  g.save();
  g.translate(end + 26, 76);
  g.beginPath();
  for (let j = 0; j < 20; j++) {
    const angle = j * Math.PI / 10, radius = j % 2 ? 14 : 17;
    g.lineTo(radius * Math.cos(angle), radius * Math.sin(angle));
  }
  g.closePath();
  g.fillStyle = g.strokeStyle = '#1d9bf0';
  g.lineJoin = 'round';
  g.lineWidth = 3;
  g.fill();
  g.stroke();
  g.strokeStyle = 'white';
  g.lineWidth = 3.8;
  g.stroke(new Path2D('M-8 0L-2 5L8 -6'));
  g.restore();
  text(terra ? '@stablekwon' : '@SBF_FTX', 178, 132, 32, muted);
  for (let i = 0; i < 3; i++) disc(731 + 13 * i, 76, 4, muted);

  lines.forEach((line, i) => {
    const y = 259 + size * (0.36 + 1.13 * (i - (lines.length - 1) / 2));
    text(line, 47, y, size, ink);
  });
  text(date, 47, 402, 30, muted);
  g.fillStyle = terra ? '#344656' : '#e2e8ec';
  g.fillRect(47, 436, 718, 1.5);
  const actions = [
    'M21 11a9 9 0 1 0-9 9v2c6-3 9-7 9-11Z',
    'M1 7l4-4 4 4M5 4v13q0 3 3 3h7M23 17l-4 4-4-4M19 20V7q0-3-3-3H9',
    'M12 21C9 19 2 14 2 8.8A5.2 5.2 0 0 1 12 7a5.2 5.2 0 0 1 10 1.8C22 14 15 19 12 21Z',
    'M12 16V2m-5 5 5-5 5 5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
  ];
  actions.forEach((path, i) => {
    g.save();
    g.translate(105 + 190 * i, 472);
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = 1.9;
    g.strokeStyle = muted;
    g.scale(1.5, 1.5);
    g.stroke(new Path2D(path));
    g.restore();
  });
  return card;
}

/* The demo's shelves: which DreamKit effects each genre will show. Stories are added genre by genre. */
window.DK_STORIES = window.DK_STORIES || [];
window.DK_GENRES = [
  { name: 'Horror', color: '#d6453d', effects: ['Knife slash', 'Eyes in the dark', 'Blood drip', 'Claw scratches', 'Possessed text', 'Lights out', 'Bloody handprint'] },
  { name: 'Romance', color: '#e7709a', effects: ['Petal dissolve', 'Lipstick kiss', 'Rain on glass', 'Letter fold', 'Fade to gold', 'Ink tears'] },
  { name: 'Fantasy', color: '#9b6cf0', effects: ['Dragon fire', 'Spell burn', 'Map unfold', 'Portal', 'Frost'] },
  { name: 'Sci-fi', color: '#33c2d6', effects: ['Glitch', 'Hologram', 'Warp jump', 'System alert', 'Decrypt'] },
  { name: 'Thriller', color: '#e0a83a', effects: ['Redacted', 'Clue highlight', 'Phone buzz', 'Bullet holes', 'Typewriter'] },
  { name: 'Action', color: '#f06a2a', effects: ['Shatter', 'Explosion', 'Impact frame', 'Car crash'] },
  { name: 'Drama', color: '#6f9fd8', effects: ['Water damage', 'Memory fade', 'Crumple', 'Burned photo'] },
  { name: 'Comedy', color: '#7ccf5a', effects: ['Record scratch', 'Spit take', 'Text pratfall', 'Stamp'] },
  { name: 'Any genre', color: '#9a8fb0', effects: ['Heartbeat', 'Screen shake', 'Weather', 'Chapter transition', 'Reader choice'] }
];

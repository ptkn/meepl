const MIN_PLAYERS = 2;
const STORAGE_KEY = 'meepl-game';
const DARK_TEXT = ['pink', 'yellow']; // Colours that need dark text on top.

const colourButtons = [...document.querySelectorAll('.colour')];
const setupScreen = document.getElementById('setup');
const scoreScreen = document.getElementById('scores');
const startButton = document.getElementById('start-game');
const rows = document.getElementById('rows');
const endButton = document.getElementById('end-game');
const endDialog = document.getElementById('end-dialog');
const addDialog = document.getElementById('add-dialog');
const addPlayer = document.getElementById('add-player');
const addPoints = document.getElementById('add-points');
const minusButton = document.getElementById('minus');
const plusButton = document.getElementById('plus');
const submitButton = document.getElementById('submit-points');
const confirmDialog = document.getElementById('confirm-dialog');
const confirmTitle = document.getElementById('confirm-title');
const confirmPlayers = document.getElementById('confirm-players');
const starter = document.getElementById('starter');

// The current game: its players and a log of every score entry.
// Totals are always worked out from the log.
let game = loadGame();
let adding = null; // { colour, points } while the pop-up is open.

function loadGame() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function saveGame() {
  if (game) localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
  else localStorage.removeItem(STORAGE_KEY);
}

function total(colour) {
  return game.entries
    .filter((entry) => entry.colour === colour)
    .reduce((sum, entry) => sum + entry.points, 0);
}

function buttonFor(colour) {
  return colourButtons.find((button) => button.dataset.colour === colour);
}

// Players are always listed in the order the colours appear on screen.
function selectedPlayers() {
  return colourButtons.filter((button) => button.getAttribute('aria-pressed') === 'true');
}

function render() {
  const count = selectedPlayers().length;
  const ready = count >= MIN_PLAYERS;
  startButton.disabled = !ready;
  startButton.textContent = ready
    ? `Start game (${count} players)`
    : `Pick at least ${MIN_PLAYERS} colours`;
}

// A meeple in the button's colour, with a caption underneath.
function meeple(button, tag, caption) {
  const item = document.createElement(tag);
  item.innerHTML = '<svg class="meeple" viewBox="0 0 100 100" aria-hidden="true"><use href="#meeple"/></svg>';
  item.firstChild.style.setProperty('--meeple', button.style.getPropertyValue('--meeple'));
  item.append(caption);
  return item;
}

colourButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const pressed = button.getAttribute('aria-pressed') === 'true';
    button.setAttribute('aria-pressed', !pressed);
    render();
  });
});

startButton.addEventListener('click', () => {
  const players = selectedPlayers();
  const first = players[Math.floor(Math.random() * players.length)];
  confirmTitle.textContent = `Starting a game with ${players.length} players`;
  confirmPlayers.replaceChildren(
    ...players.map((button) => meeple(button, 'li', button.dataset.name)));
  starter.replaceChildren(meeple(first, 'div', `${first.dataset.name} goes first`));
  confirmDialog.returnValue = '';
  confirmDialog.showModal();
});

confirmDialog.addEventListener('close', () => {
  if (confirmDialog.returnValue !== 'start') return;
  game = { players: selectedPlayers().map((button) => button.dataset.colour), entries: [] };
  saveGame();
  showGame();
});

// Shows the score screen if a game is in progress, otherwise the colour screen.
function showGame() {
  setupScreen.hidden = Boolean(game);
  scoreScreen.hidden = !game;
  if (!game) return;
  rows.replaceChildren(...game.players.map((colour) => {
    const button = buttonFor(colour);
    const { name } = button.dataset;
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'row';
    row.dataset.player = colour;
    row.style.setProperty('--meeple', button.style.getPropertyValue('--meeple'));
    row.style.setProperty('--ink', DARK_TEXT.includes(colour) ? '#111' : '#fff');
    row.setAttribute('aria-label', `${name}: ${total(colour)} points. Add points`);
    const who = meeple(button, 'span', name);
    who.className = 'who';
    who.firstChild.style.removeProperty('--meeple');
    const score = document.createElement('span');
    score.className = 'total';
    score.textContent = total(colour);
    const plus = document.createElement('span');
    plus.className = 'add';
    plus.textContent = '+';
    row.append(who, score, plus);
    row.addEventListener('click', () => openAddDialog(colour));
    return row;
  }));
}

function openAddDialog(colour) {
  const button = buttonFor(colour);
  adding = { colour, points: 0 };
  addPlayer.replaceChildren(meeple(button, 'div', button.dataset.name));
  addPlayer.firstChild.id = 'add-name';
  renderAddDialog();
  addDialog.returnValue = '';
  addDialog.showModal();
}

function renderAddDialog() {
  const { colour, points } = adding;
  const size = Math.abs(points);
  const unit = size === 1 ? 'point' : 'points';
  addPoints.textContent = points;
  addDialog.classList.toggle('adjusting', points < 0);
  // A score can be corrected downwards, but never below zero.
  minusButton.disabled = points <= -total(colour);
  submitButton.disabled = points === 0;
  submitButton.textContent = points === 0 ? 'Add points'
    : points > 0 ? `Add ${size} ${unit}` : `Take off ${size} ${unit}`;
}

function step(amount) {
  adding.points += amount;
  renderAddDialog();
}

minusButton.addEventListener('click', () => step(-1));
plusButton.addEventListener('click', () => step(1));

addDialog.addEventListener('close', () => {
  if (addDialog.returnValue !== 'add') return;
  game.entries.push({ ...adding, at: Date.now() });
  saveGame();
  showGame();
});

endButton.addEventListener('click', () => {
  endDialog.returnValue = '';
  endDialog.showModal();
});

endDialog.addEventListener('close', () => {
  if (endDialog.returnValue !== 'end') return;
  game = null;
  saveGame();
  colourButtons.forEach((button) => button.setAttribute('aria-pressed', 'false'));
  render();
  showGame();
});

showGame();

// Offline support. Only runs when served over http(s), not from a file.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js');
}

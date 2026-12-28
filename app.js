const MIN_PLAYERS = 2;
const STORAGE_KEY = 'meepl-game';
const HISTORY_KEY = 'meepl-history';
const TYPES = { city: 'City', road: 'Road', monastery: 'Monastery', final: 'Final' };
const STEPS = { city: 2, road: 1 }; // Points added by one tap of the big button.
// The small button always takes off 1.
// A lane is this many points long, like the board's track, until the leader
// passes it.
const LANE_POINTS = 50;
const CROWN = '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19 2 6l6 5 4-8 4 8 6-5-1 13Z"/></svg>';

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
const countPoints = document.getElementById('count-points');
const stepDown = document.getElementById('step-down');
const stepUp = document.getElementById('step-up');
const views = ['types', 'count', 'monastery', 'adjust']
  .map((name) => [name, document.getElementById(`view-${name}`)]);
const undoButton = document.getElementById('undo');
const logButton = document.getElementById('show-log');
const logDialog = document.getElementById('log-dialog');
const logList = document.getElementById('log-list');
const undoDialog = document.getElementById('undo-dialog');
const undoWhat = document.getElementById('undo-what');
const confirmDialog = document.getElementById('confirm-dialog');
const confirmTitle = document.getElementById('confirm-title');
const confirmPlayers = document.getElementById('confirm-players');
const starter = document.getElementById('starter');
const pastButton = document.getElementById('past-games');
const pastScreen = document.getElementById('past');
const pastList = document.getElementById('past-list');
const newButton = document.getElementById('new-game');
const adjustButton = document.getElementById('adjust-scores');
const continueButton = document.getElementById('continue-game');
const pastBackButton = document.getElementById('past-back');

// The current game: its players and a log of every score entry.
// Totals are always worked out from the log. Entries are only ever added:
// Undo adds an entry that cancels an earlier one.
let game = loadGame();
// Finished games, each { id, players, entries }. None are ever removed.
let pastGames = loadHistory();
// Which past game screen is open, if any: 'list', or the game being looked at.
let browsing = null;
// While the scoring pop-up is open: { colour, type, points, typing }.
let adding = null;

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
  if (phase() === 'results') keepInHistory();
}

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) ?? [];
  } catch {
    return [];
  }
}

// A game that is continued and finished again replaces its earlier copy.
function keepInHistory() {
  const { players, entries } = game;
  const id = game.id ?? entries[0].at;
  // Counted once per game, however often its scores are changed afterwards.
  if (!pastGames.some((past) => past.id === id)) stats.event('game-finished', 'Game finished');
  pastGames = [...pastGames.filter((past) => past.id !== id), { id, players, entries }];
  localStorage.setItem(HISTORY_KEY, JSON.stringify(pastGames));
}

// The game on screen: a past one being looked at, or else the current one.
function shown() {
  return typeof browsing === 'object' && browsing ? browsing : game;
}

function total(colour) {
  return shown().entries
    .filter((entry) => entry.colour === colour)
    .reduce((sum, entry) => sum + entry.points, 0);
}

function addEntry(entry) {
  game.entries.push({ ...entry, at: Date.now() });
  saveGame();
  showGame();
  if (!entry.undo && phase() === 'play') flash(entry); // Undo has its own pop-up.
}

// Shows "+8" on the player's row for a moment.
function flash({ colour, points }) {
  const badge = document.createElement('span');
  badge.className = points < 0 ? 'flash negative' : 'flash';
  badge.textContent = signed(points);
  badge.addEventListener('animationend', () => badge.remove());
  rows.querySelector(`[data-player="${colour}"]`).append(badge);
}

// Keeps the screen on during a game. The browser drops the lock whenever the
// app is hidden or the phone is locked, so it is asked for again on return.
let wakeLock = null;
let askingForWakeLock = false;

async function keepScreenOn() {
  if (!('wakeLock' in navigator)) return;
  if (!game) {
    await wakeLock?.release();
    wakeLock = null;
    return;
  }
  if (askingForWakeLock || (wakeLock && !wakeLock.released)) return;
  if (document.visibilityState !== 'visible') return;
  askingForWakeLock = true;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
  } catch {
    // Refused, for example by battery saver. Scoring works without it.
  }
  askingForWakeLock = false;
}

document.addEventListener('visibilitychange', keepScreenOn);
// Some browsers only allow the lock after a tap, such as after a reload.
document.addEventListener('click', keepScreenOn);

// The newest score that has not been undone, or -1 if there is none.
function lastScoreIndex() {
  const undone = new Set(game.entries.filter((entry) => entry.undo).map((entry) => entry.of));
  return game.entries.findLastIndex((entry, i) => !entry.undo && !undone.has(i));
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
  game = {
    id: Date.now(),
    players: selectedPlayers().map((button) => button.dataset.colour),
    entries: [],
  };
  saveGame();
  showGame();
  const count = game.players.length;
  stats.event(`game-started-${count}-players`, `Game started, ${count} players`);
});

// Shows the screen for the current game. With no game in progress, that is the
// colour screen or one of the past game screens.
function showGame() {
  const past = !game && shown(); // A past game being looked at.
  setupScreen.hidden = Boolean(game) || browsing !== null;
  pastScreen.hidden = browsing !== 'list';
  scoreScreen.hidden = phase() !== 'play';
  finalScreen.hidden = phase() !== 'final';
  resultsScreen.hidden = phase() !== 'results' && !past;
  newButton.hidden = adjustButton.hidden = Boolean(past);
  continueButton.hidden = pastBackButton.hidden = !past;
  keepScreenOn();
  if (browsing === 'list') renderPast();
  if (past) renderResults();
  if (!game) return;
  if (phase() === 'final') renderFinal();
  if (phase() === 'results') renderResults();
  if (phase() !== 'play') return;
  const lead = Math.max(...game.players.map(total));
  const laneLength = Math.max(LANE_POINTS, lead);
  undoButton.disabled = lastScoreIndex() === -1;
  rows.replaceChildren(...game.players.map((colour) => {
    const button = buttonFor(colour);
    const { name } = button.dataset;
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'row';
    row.dataset.player = colour;
    row.style.setProperty('--meeple', button.style.getPropertyValue('--meeple'));
    row.style.setProperty('--ink', `var(--ink-${colour})`);
    const leading = lead > 0 && total(colour) === lead;
    row.setAttribute('aria-label',
      `${name}: ${total(colour)} points${leading ? ', leading' : ''}. Add points`);
    const who = meeple(button, 'span', '');
    who.className = 'who';
    who.firstChild.style.removeProperty('--meeple');
    const score = document.createElement('span');
    score.className = 'total';
    score.textContent = total(colour);
    if (leading) who.insertAdjacentHTML('beforeend', CROWN);
    const plus = document.createElement('span');
    plus.className = 'add';
    plus.textContent = '+';
    const lane = document.createElement('span');
    lane.className = 'lane';
    lane.style.setProperty('--share', total(colour) / laneLength);
    lane.innerHTML = '<span class="run"></span><svg class="runner" viewBox="0 0 100 100" aria-hidden="true"><use href="#meeple"/></svg>';
    row.append(who, score, plus, lane);
    row.addEventListener('click', () => openAddDialog(colour));
    return row;
  }));
}

function openAddDialog(colour) {
  const button = buttonFor(colour);
  adding = { colour };
  addPlayer.replaceChildren(meeple(button, 'div', button.dataset.name));
  addPlayer.firstChild.id = 'add-name';
  chooseType(null);
  styleFor(document.getElementById('view-types'), colour);
  addDialog.returnValue = '';
  addDialog.showModal();
}

// null shows the grid of score types.
function chooseType(type) {
  adding = { colour: adding.colour, type, points: 0, typing: false };
  renderAddDialog();
}

function renderAddDialog() {
  const { colour, type, points } = adding;
  const view = !type ? 'types' : STEPS[type] ? 'count' : type;
  views.forEach(([name, element]) => { element.hidden = name !== view; });
  // Name the type, as the City and Road screens look alike.
  addPlayer.firstChild.lastChild.textContent =
    [buttonFor(colour).dataset.name, TYPES[type]].filter(Boolean).join(' · ');
  submitButton.hidden = view === 'types' || view === 'monastery';

  const size = Math.abs(points);
  const unit = size === 1 ? 'point' : 'points';
  submitButton.disabled = points === 0;
  submitButton.textContent = points === 0 ? 'Add points'
    : points > 0 ? `Add ${size} ${unit}` : `Take off ${size} ${unit}`;

  if (view === 'count') {
    const amount = STEPS[type];
    countPoints.textContent = points;
    stepDown.textContent = '−1';
    stepUp.textContent = `+${amount}`;
    stepDown.disabled = points === 0;
  }
  addPoints.textContent = points;
  addDialog.classList.toggle('adjusting', points < 0);
  // A score can be corrected downwards, but never below zero.
  minusButton.disabled = points <= -total(colour);
}

function step(amount) {
  adding.points += amount;
  adding.typing = false;
  renderAddDialog();
}

// The first digit replaces whatever is shown; further digits are appended.
function pressKey(key) {
  const digits = String(adding.points);
  if (key === 'clear') adding.points = 0;
  else if (key === 'back') adding.points = Number(digits.slice(0, -1));
  else adding.points = Number((adding.typing ? digits : '') + key) % 1000;
  adding.typing = key !== 'clear';
  renderAddDialog();
}

minusButton.addEventListener('click', () => step(-1));
plusButton.addEventListener('click', () => step(1));
stepDown.addEventListener('click', () => step(-1));
stepUp.addEventListener('click', () => step(STEPS[adding.type]));

document.querySelectorAll('#view-types button').forEach((button) => {
  button.addEventListener('click', () => chooseType(button.dataset.type));
});

document.querySelectorAll('#keypad button').forEach((button) => {
  button.addEventListener('click', () => pressKey(button.dataset.key));
});

// A monastery needs one tap only: the number is added straight away.
document.querySelectorAll('#view-monastery button').forEach((button) => {
  button.addEventListener('click', () => {
    adding.points = Number(button.textContent);
    addDialog.close('add');
  });
});

addDialog.addEventListener('close', () => {
  if (addDialog.returnValue !== 'add') return;
  const { colour, type, points } = adding;
  addEntry({ colour, points, type });
});

// "+6", or "−2" for an adjustment.
function signed(points) {
  return points >= 0 ? `+${points}` : `−${-points}`;
}

let lastUndone = null; // The score shown in the Undone pop-up.

undoButton.addEventListener('click', () => {
  const of = lastScoreIndex();
  const { colour, points, type, final } = game.entries[of];
  lastUndone = { colour, points, type, final };
  addEntry({ colour, points: -points, type, final, undo: true, of });

  const button = buttonFor(colour);
  undoWhat.replaceChildren(
    meeple(button, 'div',
      [button.dataset.name, TYPES[type], signed(points)].filter(Boolean).join(' ')));
  undoDialog.returnValue = '';
  undoDialog.showModal();
});

undoDialog.addEventListener('close', () => {
  if (undoDialog.returnValue === 'put-back') addEntry({ ...lastUndone, putBack: true });
});

// A tap on the grey area around a pop-up closes it. Such taps land on the
// dialog element itself, but outside its box.
[addDialog, undoDialog, logDialog].forEach((dialog) => {
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right
      && event.clientY >= box.top && event.clientY <= box.bottom;
    if (!inside) dialog.close();
  });
});

// One line per score, newest first, with the player's total at that point.
function renderLog() {
  const { entries } = shown();
  const totals = {};
  // Fills compare the scores that stand. Undone scores and adjustments get
  // none, so a mistake cannot dwarf everything else.
  const undone = new Set(entries.filter((entry) => entry.undo).map((entry) => entry.of));
  const stands = (entry, i) => entry.points > 0 && !entry.undo && !undone.has(i);
  const biggest = Math.max(...entries.filter(stands).map((entry) => entry.points));
  const items = entries.map((entry, i) => {
    const button = buttonFor(entry.colour);
    totals[entry.colour] = (totals[entry.colour] ?? 0) + entry.points;
    const item = meeple(button, 'li', '');
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = button.dataset.name;
    if (TYPES[entry.type]) {
      const kind = document.createElement('small');
      kind.textContent = TYPES[entry.type];
      name.append(kind);
    }
    const change = document.createElement('span');
    change.className = 'change';
    // An undo shows the score it cancelled, marked "undone".
    change.textContent = signed(entry.undo ? -entry.points : entry.points);
    const after = document.createElement('span');
    after.className = 'after';
    after.textContent = totals[entry.colour];
    // Undos and adjustments share the red style.
    const red = entry.undo || (entry.points < 0 && !entry.putBack);
    if (red) item.className = 'adjustment';
    const label = entry.undo ? 'undone' : entry.putBack ? 'put back' : red ? 'adjustment' : '';
    if (label) {
      const note = document.createElement('small');
      note.textContent = label;
      change.append(note);
    }
    item.append(name, change, after);
    if (stands(entry, i)) {
      item.style.setProperty('--meeple', button.style.getPropertyValue('--meeple'));
      item.style.setProperty('--share', entry.points / biggest);
    }
    return item;
  }).reverse();
  if (items.length === 0) {
    const empty = document.createElement('li');
    empty.textContent = 'No scores yet';
    items.push(empty);
  }
  logList.replaceChildren(...items);
}

// The log opens from the score, final scoring and results screens.
[logButton, ...document.querySelectorAll('.open-log')].forEach((button) => {
  button.addEventListener('click', () => {
    renderLog();
    logDialog.showModal();
    logList.scrollTop = 0;
  });
});

endButton.addEventListener('click', () => {
  endDialog.returnValue = '';
  endDialog.showModal();
});

endDialog.addEventListener('close', () => {
  if (endDialog.returnValue !== 'end') return;
  setPhase('final');
});

// ---- Final scoring and results ----

const finalScreen = document.getElementById('final');
const resultsScreen = document.getElementById('results');
const race = document.getElementById('race');
const finalEntry = document.getElementById('final-entry');
const finalDone = document.getElementById('final-done');
const finalWho = document.getElementById('final-who');
const finalSubmit = document.getElementById('final-submit');
const resultsTitle = document.getElementById('results-title');
const resultsList = document.getElementById('results-list');

let chosen = null; // A player picked by tapping, instead of the next in line.
let finalInput = { colour: null, points: 0, typing: false };
let finishing = false; // True while the last meeple is still moving.

// 'play', 'final' or 'results'; null when there is no game.
function phase() {
  return game ? game.phase ?? 'play' : null;
}

function setPhase(next) {
  game.phase = next;
  chosen = null;
  finalInput = { colour: null, points: 0, typing: false };
  saveGame();
  showGame();
}

// Final scores from position `from` in the log onwards.
function finalEntries(colour, from = 0) {
  const { entries } = shown();
  const undone = new Set(entries.filter((entry) => entry.undo).map((entry) => entry.of));
  return entries.filter((entry, i) =>
    i >= from && entry.colour === colour && entry.final && !entry.undo && !undone.has(i));
}

const finalPoints = (colour, from) =>
  finalEntries(colour, from).reduce((sum, entry) => sum + entry.points, 0);
// This round of final scoring: a continued game starts a new one, with no ticks.
const hasScored = (colour) => finalEntries(colour, game.scoredFrom).length > 0;
const roundPoints = (colour) => finalPoints(colour, game.scoredFrom);

// Lowest score goes first, judged on the scores before final scoring.
function nextToScore() {
  const before = (colour) => total(colour) - roundPoints(colour);
  return game.players.filter((colour) => !hasScored(colour))
    .sort((a, b) => before(a) - before(b))[0] ?? null;
}

function styleFor(element, colour) {
  element.style.setProperty('--meeple', buttonFor(colour).style.getPropertyValue('--meeple'));
  element.style.setProperty('--ink', `var(--ink-${colour})`);
}

// The lanes are made once and then moved, so that changes are animated.
function buildRace() {
  const key = game.players.join();
  if (race.dataset.players === key) return;
  race.dataset.players = key;
  race.style.setProperty('--count', game.players.length);
  race.replaceChildren(...game.players.map((colour) => {
    const lane = document.createElement('button');
    lane.type = 'button';
    lane.className = 'racer';
    lane.dataset.player = colour;
    styleFor(lane, colour);
    lane.innerHTML = `<span class="tick"></span>
      <span class="course"><span class="run"></span><svg class="runner" viewBox="0 0 100 100" aria-hidden="true"><use href="#meeple"/></svg></span>
      <span class="sum"></span>`;
    lane.addEventListener('click', () => {
      if (finishing) return;
      chosen = colour;
      finalInput.colour = null; // Start their entry afresh.
      renderFinal();
    });
    return lane;
  }));
}

function renderFinal() {
  buildRace();
  const length = Math.max(LANE_POINTS, ...game.players.map(total));
  // Lowest at the top, leader at the bottom.
  const order = [...game.players].sort((a, b) => total(a) - total(b));
  const current = chosen ?? nextToScore();

  race.querySelectorAll('.racer').forEach((lane) => {
    const colour = lane.dataset.player;
    const done = hasScored(colour);
    lane.style.setProperty('--rank', order.indexOf(colour));
    lane.style.setProperty('--share', total(colour) / length);
    lane.classList.toggle('current', colour === current);
    lane.querySelector('.tick').textContent = done ? '✓' : '';
    lane.querySelector('.sum').textContent = total(colour);
    lane.setAttribute('aria-label',
      `${buttonFor(colour).dataset.name}: ${total(colour)} points${done ? ', final score in' : ''}`);
  });

  finalEntry.hidden = !current;
  finalDone.hidden = Boolean(current);
  if (!current) return;

  const done = hasScored(current);
  if (finalInput.colour !== current) {
    finalInput = { colour: current, points: done ? roundPoints(current) : 0, typing: false };
  }
  const button = buttonFor(current);
  const who = meeple(button, 'div', `${button.dataset.name}${done ? ' (change)' : ''}`);
  const value = document.createElement('output');
  value.textContent = finalInput.points;
  who.append(value);
  finalWho.replaceChildren(who);
  finalSubmit.textContent = done ? `Change to ${finalInput.points}`
    : `Add ${finalInput.points} ${finalInput.points === 1 ? 'point' : 'points'}`;
}

document.querySelectorAll('[data-final-key]').forEach((button) => {
  button.addEventListener('click', () => {
    if (finishing) return;
    const key = button.dataset.finalKey;
    const digits = String(finalInput.points);
    if (key === 'clear') finalInput.points = 0;
    else if (key === 'back') finalInput.points = Number(digits.slice(0, -1));
    else finalInput.points = Number((finalInput.typing ? digits : '') + key) % 1000;
    finalInput.typing = key !== 'clear';
    renderFinal();
  });
});

finalSubmit.addEventListener('click', () => {
  if (finishing) return;
  const { colour, points } = finalInput;
  // The log only ever grows, so a change is recorded as the difference.
  const difference = points - roundPoints(colour);
  const changed = !hasScored(colour) || difference !== 0;
  chosen = null;
  finalInput = { colour: null, points: 0, typing: false };
  if (changed) addEntry({ colour, points: difference, type: 'final', final: true });
  else renderFinal();

  if (game.players.every(hasScored)) {
    finishing = true;
    setTimeout(() => {
      finishing = false;
      if (phase() === 'final') setPhase('results');
    }, 1200);
  }
});

function renderResults() {
  const ranked = [...shown().players].sort((a, b) => total(b) - total(a));
  const best = total(ranked[0]);
  const winners = ranked.filter((colour) => total(colour) === best)
    .map((colour) => buttonFor(colour).dataset.name);
  resultsTitle.textContent = winners.length === 1 ? `${winners[0]} wins!`
    : `${winners.slice(0, -1).join(', ')} and ${winners.at(-1)} tie!`;

  resultsList.replaceChildren(...ranked.map((colour) => {
    const won = total(colour) === best;
    // Equal scores share a place.
    const place = ranked.findIndex((other) => total(other) === total(colour)) + 1;
    const item = document.createElement('li');
    item.className = won ? 'winner' : '';
    styleFor(item, colour);
    item.innerHTML = `<span class="place">${won ? CROWN : place}</span>
      <svg class="meeple" viewBox="0 0 100 100" role="img"><use href="#meeple"/></svg>
      <span class="split">${total(colour) - finalPoints(colour)} ${signed(finalPoints(colour))} final</span>
      <span class="sum">${total(colour)}</span>`;
    item.querySelector('.meeple').setAttribute('aria-label', buttonFor(colour).dataset.name);
    return item;
  }));
}

document.getElementById('back-to-game').addEventListener('click', () => {
  if (!finishing) setPhase('play');
});
document.getElementById('show-results').addEventListener('click', () => setPhase('results'));
adjustButton.addEventListener('click', () => setPhase('final'));
// The finished game is already in Past games, so there is nothing to confirm.
newButton.addEventListener('click', () => {
  game = null;
  race.dataset.players = '';
  saveGame();
  colourButtons.forEach((button) => button.setAttribute('aria-pressed', 'false'));
  render();
  showGame();
});

// ---- Past games ----

const finishedAt = (past) => past.entries.at(-1).at;

// "Wed 23 Dec, 19:42" in the phone's own time zone, with the year if not this one.
function when(time) {
  const date = new Date(time);
  const year = date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
  return date.toLocaleString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year, hour: '2-digit', minute: '2-digit',
  });
}

// Newest first.
function renderPast() {
  pastList.replaceChildren(...[...pastGames].sort((a, b) => finishedAt(b) - finishedAt(a)).map((past) => {
    const totals = past.players.map((colour) => past.entries
      .filter((entry) => entry.colour === colour)
      .reduce((sum, entry) => sum + entry.points, 0));
    const best = Math.max(...totals);
    const winners = past.players.filter((colour, i) => totals[i] === best)
      .map((colour) => buttonFor(colour).dataset.name);

    const button = document.createElement('button');
    button.type = 'button';
    button.innerHTML = '<span class="when"></span><span class="count"></span><span class="who-played"></span><span class="result"></span>';
    const [time, count, who, result] = button.children;
    time.textContent = when(finishedAt(past));
    count.textContent = `${past.players.length} players`;
    who.append(...past.players.map((colour) => meeple(buttonFor(colour), 'span', '')));
    result.textContent = winners.length === 1 ? `${winners[0]} won with ${best}`
      : `${winners.join(' and ')} tied on ${best}`;
    button.addEventListener('click', () => browse(past));
    const item = document.createElement('li');
    item.append(button);
    return item;
  }));
}

function browse(to) {
  browsing = to;
  showGame();
}

pastButton.addEventListener('click', () => {
  if (pastGames.length > 0) browse('list');
});
document.getElementById('past-home').addEventListener('click', () => browse(null));
pastBackButton.addEventListener('click', () => browse('list'));

// Picks a finished game up where it left off, with every score still in place.
continueButton.addEventListener('click', () => {
  const { id, players, entries } = browsing;
  game = { id, players, entries: [...entries], scoredFrom: entries.length };
  browsing = null;
  race.dataset.players = '';
  saveGame();
  showGame();
});

// A game finished before past games were kept is added now.
if (phase() === 'results') keepInHistory();
render();
showGame();

// Offline support. Only runs when served over http(s), not from a file.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js');
}

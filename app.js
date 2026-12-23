const MIN_PLAYERS = 2;

const colourButtons = [...document.querySelectorAll('.colour')];
const setupScreen = document.getElementById('setup');
const scoreScreen = document.getElementById('scores');
const startButton = document.getElementById('start-game');
const backButton = document.getElementById('back-to-setup');
const confirmDialog = document.getElementById('confirm-dialog');
const confirmTitle = document.getElementById('confirm-title');
const confirmPlayers = document.getElementById('confirm-players');
const starter = document.getElementById('starter');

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
  setupScreen.hidden = true;
  scoreScreen.hidden = false;
});

backButton.addEventListener('click', () => {
  scoreScreen.hidden = true;
  setupScreen.hidden = false;
});

// Offline support. Only runs when served over http(s), not from a file.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js');
}

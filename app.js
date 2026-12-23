const MIN_PLAYERS = 2;

const colourButtons = document.querySelectorAll('.colour');
const startButton = document.getElementById('start-game');
const nextDialog = document.getElementById('next-dialog');
const playerOrder = document.getElementById('player-order');

// Selected colour buttons, in the order they were tapped (the turn order).
let players = [];

function render() {
  colourButtons.forEach((button) => {
    button.setAttribute('aria-pressed', players.includes(button));
  });
  const ready = players.length >= MIN_PLAYERS;
  startButton.disabled = !ready;
  startButton.textContent = ready
    ? `Start game (${players.length} players)`
    : `Pick at least ${MIN_PLAYERS} colours`;
}

colourButtons.forEach((button) => {
  button.addEventListener('click', () => {
    players = players.includes(button)
      ? players.filter((player) => player !== button)
      : [...players, button];
    render();
  });
});

startButton.addEventListener('click', () => {
  const names = players.map((button) => button.dataset.name);
  playerOrder.textContent = `Turn order: ${names.join(', ')}`;
  nextDialog.showModal();
});

// Offline support. Only runs when served over http(s), not from a file.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js');
}

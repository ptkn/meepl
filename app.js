const startButton = document.getElementById('start-game');
const helloDialog = document.getElementById('hello-dialog');

startButton.addEventListener('click', () => {
  helloDialog.showModal();
});

// Offline support. Only runs when served over http(s), not from a file.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js');
}

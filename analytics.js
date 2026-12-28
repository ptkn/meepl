// Anonymous visit counts, sent to GoatCounter, which uses no cookies. A player
// can turn them off, and then its script is not loaded at all.
const stats = (() => {
  const KEY = 'meepl-stats'; // 'off' once turned off.
  const button = document.getElementById('stats');
  let on = localStorage.getItem(KEY) !== 'off';
  let loaded = false;

  function load() {
    if (loaded) return;
    loaded = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://gc.zgo.at/count.js';
    script.dataset.goatcounter = 'https://meepl.goatcounter.com/count';
    document.head.append(script);
  }

  function render() {
    button.innerHTML = `Anonymous visit counts are ${on ? 'on' : 'off'}. <u>Turn ${on ? 'off' : 'on'}</u>`;
    if (on) load();
  }

  button.addEventListener('click', () => {
    on = !on;
    localStorage.setItem(KEY, on ? 'on' : 'off');
    render();
  });
  render();

  return {
    // Counted every time: without no_session, a second game on the same phone
    // within a few hours would be ignored. Does nothing offline or if blocked.
    event(path, title) {
      if (on) window.goatcounter?.count?.({ path, title, event: true, no_session: true });
    },
  };
})();

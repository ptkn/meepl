// Anonymous visit counts, sent to GoatCounter, which uses no cookies.
const stats = (() => {
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://gc.zgo.at/count.js';
  script.dataset.goatcounter = 'https://meepl.goatcounter.com/count';
  document.head.append(script);

  return {
    // Counted every time: without no_session, a second game on the same phone
    // within a few hours would be ignored. Does nothing offline or if blocked.
    event(path, title) {
      window.goatcounter?.count?.({ path, title, event: true, no_session: true });
    },
  };
})();

// Feedback: loads the shared feedback widget (https://kipergil.github.io/feedback/) once a Directus
// address is set in data/manifest.json under "feedback". Any element with data-feedback opens it.
// Until then, every "Send feedback" link stays hidden (see .has-feedback in styles.css).
// The floating button hides during practice sessions and tests (body.in-session), so it never covers answers.

const WIDGET = 'https://kipergil.github.io/feedback/feedback.js?v=1';

export function initFeedback(cfg) {
  if (!/^https:\/\//.test(cfg?.endpoint || '')) return;
  const s = document.createElement('script');
  s.src = WIDGET;
  s.defer = true;
  Object.assign(s.dataset, {
    endpoint: cfg.endpoint,
    app: cfg.app || 'TT Umpire Study',
    lang: 'en',
    offset: '20', // this app has no bottom menu, so the button can sit low
    intro: 'Spotted a wrong answer, have an idea, or want to say thanks? I read every message.'
  });
  if (cfg.privacy) s.dataset.privacy = cfg.privacy;
  document.head.appendChild(s);
  document.documentElement.classList.add('has-feedback');
  document.addEventListener('click', (e) => {
    const el = e.target.closest?.('[data-feedback]');
    if (!el) return;
    e.preventDefault();
    openFeedback();
  });
}

export function openFeedback() {
  if (window.AppFeedback) window.AppFeedback.open();
  else alert('Sending feedback needs an internet connection. Please try again when you are online.');
}

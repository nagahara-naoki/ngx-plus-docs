(() => {
  const links = [...document.querySelectorAll('.api-link')];
  const articles = [...document.querySelectorAll('.api-entry')];
  const disclosure = document.querySelector('.browse');
  const panel = document.querySelector('#side-panel');
  const search = document.querySelector('.filter input');
  const mobile = window.matchMedia('(max-width: 760px)');
  document.documentElement.classList.add('enhanced');

  document.querySelector('.skip').addEventListener('click', event => {
    event.preventDefault();
    const main = document.getElementById('content');
    main.tabIndex = -1;
    main.focus();
  });

  function setExpanded(expanded) {
    disclosure.setAttribute('aria-expanded', String(expanded));
  }
  disclosure.addEventListener('click', () => {
    setExpanded(disclosure.getAttribute('aria-expanded') !== 'true');
  });
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobile.matches) {
      setExpanded(false);
      disclosure.focus();
    }
  });
  function selectPage(hash = location.hash) {
    const current = articles.find(article => '#' + article.id === hash) ?? articles[0];
    for (const article of articles) {
      article.hidden = article !== current;
    }
    for (const link of panel.querySelectorAll('nav a')) {
      const selected = current ? link.hash === '#' + current.id : link.hash === hash;
      if (selected) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    }
    if (current) {
      disclosure.querySelector('.current-api').textContent =
        current.querySelector('h2').textContent;
      document.title = current.id + ' · ngx-plus API reference';
    }
  }
  panel.addEventListener('click', event => {
    const link = event.target.closest('nav a');
    if (!link || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
      return;
    }
    if (mobile.matches) {
      setExpanded(false);
    }
    const target = document.getElementById(link.hash.slice(1));
    if (!target) {
      return;
    }
    selectPage(link.hash);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    if (link.hash === location.hash) {
      target.scrollIntoView({ block: 'start' });
    }
  });
  window.addEventListener('hashchange', () => selectPage());
  selectPage();
  if (search) {
    search.closest('label').hidden = false;
    search.addEventListener('input', () => {
      const query = search.value.trim().toLowerCase();
      for (const link of links) {
        link.parentElement.hidden =
          !link.hash.toLowerCase().includes(query) &&
          !link.textContent.toLowerCase().includes(query);
      }
      for (const group of panel.querySelectorAll('.nav-group')) {
        group.hidden = !group.querySelector('li:not([hidden])');
      }
      panel.querySelector('.empty').hidden = links.some(link => !link.parentElement.hidden);
    });
    document.addEventListener('keydown', event => {
      if (
        event.key !== '/' ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.target.closest('input, textarea, [contenteditable]')
      ) {
        return;
      }
      event.preventDefault();
      if (mobile.matches) {
        setExpanded(true);
      }
      search.focus();
    });
  }
  function highlight(code) {
    const source = code.textContent;
    const tokens =
      /(\/\/[^\n]*|<!--[\s\S]*?-->)|('[^'\n]*'|"[^"\n]*")|\b(import|from|export|default|readonly|const|return|as|null|true|false)\b|\b([\w$]+)(?=\()/g;
    let offset = 0;
    code.textContent = '';
    for (const match of source.matchAll(tokens)) {
      code.append(source.slice(offset, match.index));
      const span = document.createElement('span');
      span.className = match[1]
        ? 'syn-comment'
        : match[2]
          ? 'syn-string'
          : match[3]
            ? 'syn-key'
            : 'syn-call';
      span.textContent = match[0];
      code.append(span);
      offset = match.index + match[0].length;
    }
    code.append(source.slice(offset));
  }
  function enableCopy(article) {
    const code = article.querySelector('pre code');
    const copy = article.querySelector('.copy');
    const feedback = document.createElement('span');
    feedback.className = 'sr-only';
    feedback.setAttribute('role', 'status');
    copy.after(feedback);
    copy.hidden = false;
    let reset;
    copy.addEventListener('click', async () => {
      clearTimeout(reset);
      try {
        await navigator.clipboard.writeText(code.textContent);
        copy.textContent = 'Copied';
        feedback.textContent = 'Code copied.';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent = 'Copy manually';
        feedback.textContent = 'Code selected. Use your device’s copy command.';
      }
      reset = setTimeout(() => {
        copy.textContent = 'Copy';
        feedback.textContent = '';
      }, 3000);
    });
    highlight(code);
  }
  function enableWalkthrough(article) {
    const steps = article.querySelector('.steps');
    const states = [...steps.children];
    const player = document.querySelector('#walkthrough').content.cloneNode(true);
    const badge = player.querySelector('.status');
    const count = player.querySelector('.step-counter');
    const message = player.querySelector('.state-message');
    const next = player.querySelector('button');
    const trace = steps.dataset.trace === 'query';
    const signals = player.querySelector('.query-signals');
    const value = signals.querySelector('.trace-value');
    const requests = signals.querySelector('.trace-count');
    if (trace) {
      player.querySelector('.mini').textContent = 'Recorded with Angular';
      signals.hidden = false;
    }
    let index = 0;
    function showStep() {
      const item = states[index];
      const last = index === states.length - 1;
      badge.textContent = item.querySelector('strong').textContent;
      badge.dataset.state = last || badge.textContent === 'success' ? 'done' : 'pending';
      message.textContent = item.querySelector('span').textContent;
      count.textContent = 'Step ' + (index + 1) + ' / ' + states.length;
      next.textContent = last ? 'Replay ↺' : 'Next step →';
      if (trace) {
        value.textContent = item.dataset.value;
        requests.textContent = item.dataset.requests;
      }
    }
    next.addEventListener('click', () => {
      index = (index + 1) % states.length;
      showStep();
    });
    showStep();
    steps.hidden = true;
    steps.after(player);
  }
  for (const article of articles) {
    enableCopy(article);
    enableWalkthrough(article);
  }
  const sample = document.querySelector('.sample-run');
  if (sample) {
    sample.hidden = false;
    sample.addEventListener('click', () => {
      sample.disabled = true;
      const state = sample.nextElementSibling;
      state.textContent = 'Pending';
      state.dataset.state = 'pending';
      setTimeout(() => {
        state.textContent = 'Success';
        state.dataset.state = 'done';
        sample.disabled = false;
      }, 600);
    });
  }
})();

(() => {
  const links = [...document.querySelectorAll('.api-link')];
  const articles = [...document.querySelectorAll('.api-entry')];
  const disclosure = document.querySelector('.browse');
  const panel = document.querySelector('#side-panel');
  const search = document.querySelector('.filter input');
  const mobile = window.matchMedia('(max-width: 760px)');
  const japanese = document.documentElement.lang === 'ja';
  const words = japanese
    ? {
        title: 'APIリファレンス',
        copied: 'コピーしました',
        copy: 'コピー',
        manual: '手動でコピー',
        selected: 'コードを選択しました。端末のコピー操作を使ってください。',
        recorded: 'Angular で記録',
        step: 'ステップ',
        next: '次へ →',
        replay: '最初に戻る ↺',
        play: '連続再生',
        pause: '一時停止',
        pending: '実行中',
        success: '完了',
      }
    : {
        title: 'API reference',
        copied: 'Copied',
        copy: 'Copy',
        manual: 'Copy manually',
        selected: 'Code selected. Use your device’s copy command.',
        recorded: 'Recorded with Angular',
        step: 'Step',
        next: 'Next step →',
        replay: 'Replay ↺',
        play: 'Play sequence',
        pause: 'Pause',
        pending: 'Pending',
        success: 'Success',
      };
  const languageLink = document.querySelector('.language-link');
  let stopPlayback;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopPlayback?.();
    }
  });
  window.addEventListener('pagehide', () => stopPlayback?.());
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
    languageLink.hash = current ? '#' + current.id : hash;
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
      document.title = current.id + ' · ngx-plus ' + words.title;
    }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('#side-panel nav a, .related-api a');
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
    stopPlayback?.();
    selectPage(link.hash);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    if (link.hash === location.hash) {
      target.scrollIntoView({ block: 'start' });
    }
  });
  window.addEventListener('hashchange', () => {
    stopPlayback?.();
    selectPage();
  });
  selectPage();
  if (search) {
    const terms = new Map(
      links.map(link => {
        const article = document.getElementById(link.hash.slice(1));
        return [link, article.querySelector('.entry-heading').textContent.toLowerCase()];
      }),
    );
    search.closest('label').hidden = false;
    search.addEventListener('input', () => {
      const query = search.value.trim().toLowerCase();
      for (const link of links) {
        link.parentElement.hidden = !terms.get(link).includes(query);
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
    const code = article.querySelector('.code-panel pre code');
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
        copy.textContent = words.copied;
        feedback.textContent = words.copied;
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent = words.manual;
        feedback.textContent = words.selected;
      }
      reset = setTimeout(() => {
        copy.textContent = words.copy;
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
    const next = player.querySelector('.primary');
    const play = player.querySelector('.play-steps');
    const map = player.querySelector('.step-map');
    map.style.setProperty('--step-count', String(states.length));
    const trace = steps.dataset.trace === 'query';
    const signals = player.querySelector('.query-signals');
    const value = signals.querySelector('.trace-value');
    const requests = signals.querySelector('.trace-count');
    if (trace) {
      player.querySelector('.mini').textContent = words.recorded;
      signals.hidden = false;
    }
    let index = 0;
    let timer;
    const buttons = states.map((item, position) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'step-point';
      const label = item.querySelector('strong').textContent;
      button.textContent = String(position + 1).padStart(2, '0');
      button.setAttribute('aria-label', words.step + ' ' + (position + 1) + ' · ' + label);
      button.addEventListener('click', () => {
        stop();
        showStep(position);
      });
      map.append(button);
      return button;
    });
    function stop() {
      clearInterval(timer);
      timer = undefined;
      if (stopPlayback === stop) {
        stopPlayback = undefined;
      }
      play.textContent = words.play;
    }
    function showStep(position) {
      index = position;
      map.style.setProperty('--progress', String(index / (states.length - 1)));
      buttons.forEach((button, i) => {
        if (i === position) {
          button.setAttribute('aria-current', 'step');
        } else {
          button.removeAttribute('aria-current');
        }
        button.classList.toggle('passed', i < position);
      });
      const item = states[index];
      const last = index === states.length - 1;
      badge.textContent = item.querySelector('strong').textContent;
      badge.dataset.state = last || badge.textContent === 'success' ? 'done' : 'pending';
      message.textContent = item.querySelector('span').textContent;
      count.textContent = words.step + ' ' + (index + 1) + ' / ' + states.length;
      next.textContent = last ? words.replay : words.next;
      if (trace) {
        value.textContent = item.dataset.value;
        requests.textContent = item.dataset.requests;
      }
    }
    next.addEventListener('click', () => {
      stop();
      showStep((index + 1) % states.length);
    });
    play.addEventListener('click', () => {
      if (timer !== undefined) {
        stop();
        return;
      }
      stopPlayback?.();
      if (index === states.length - 1) {
        showStep(0);
      }
      stopPlayback = stop;
      play.textContent = words.pause;
      timer = setInterval(() => {
        showStep(index + 1);
        if (index === states.length - 1) {
          stop();
        }
      }, 2500);
    });
    showStep(0);
    steps.hidden = true;
    steps.after(player);
  }
  for (const article of articles) {
    enableCopy(article);
    enableWalkthrough(article);
    for (const code of article.querySelectorAll('.recipe pre code')) {
      highlight(code);
    }
  }
  const sample = document.querySelector('.sample-run');
  if (sample) {
    sample.hidden = false;
    sample.addEventListener('click', () => {
      sample.disabled = true;
      const state = sample.nextElementSibling;
      state.textContent = words.pending;
      state.dataset.state = 'pending';
      setTimeout(() => {
        state.textContent = words.success;
        state.dataset.state = 'done';
        sample.disabled = false;
      }, 600);
    });
  }
})();

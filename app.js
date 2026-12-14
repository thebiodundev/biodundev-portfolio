(() => {
  'use strict';

  /* ========================================================================
     ENVIRONMENT & ACCESSIBILITY PROFILE
     ======================================================================== */
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const isFinePointer = () =>
    window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ========================================================================
     DOM REFERENCES
     ======================================================================== */
  const dom = {
    root: document.documentElement,
    body: document.body,
    themeWelcome: document.getElementById('theme-welcome'),
    themeToggle: document.getElementById('theme-toggle'),
    bootScreen: document.getElementById('boot-screen'),
    terminalWindow: document.getElementById('terminal-window'),
    terminalBody: document.getElementById('terminal-body'),
    terminalOutput: document.getElementById('terminal-output'),
    terminalInputLine: document.getElementById('terminal-input-line'),
    terminalTyping: document.getElementById('terminal-typing'),
    terminalCursor: document.getElementById('terminal-cursor'),
    progressBar: document.getElementById('boot-progressbar'),
    progressCaption: document.getElementById('progress-caption'),
    progressFilled: document.getElementById('progress-filled'),
    progressEmpty: document.getElementById('progress-empty'),
    progressPct: document.getElementById('progress-pct'),
    progressBarFill: document.getElementById('progress-bar-fill'),
    identityHome: document.getElementById('identity-home'),
    identityName: document.getElementById('identity-name'),
    identityLocation: document.getElementById('identity-location'),
    identityContact: document.getElementById('identity-contact'),
    identityActions: document.getElementById('identity-actions'),
    launchTerminalBtn: document.getElementById('launch-terminal-btn'),
    chatTerminal: document.getElementById('chat-terminal'),
    chatBody: document.getElementById('chat-body'),
    chatOutput: document.getElementById('chat-output'),
    chatBootLine: document.getElementById('chat-boot-line'),
    chatBootTyping: document.getElementById('chat-boot-typing'),
    chatBootCursor: document.getElementById('chat-boot-cursor'),
    chatForm: document.getElementById('chat-form'),
    chatInput: document.getElementById('chat-input'),
    chatInputMirror: document.getElementById('chat-input-mirror'),
    chatCursor: document.getElementById('chat-cursor'),
    closeTerminalBtn: document.getElementById('close-terminal-btn'),
    cursorLight: document.getElementById('cursor-light'),
    replayTrigger: document.getElementById('replay-trigger')
  };

  /* ========================================================================
     DETERMINISTIC LINUX TERMINAL BOOT SEQUENCE (NO RANDOM CONTENT)
     ======================================================================== */
  const TERMINAL_STEPS = [
    {
      cmd: 'whoami',
      targetPct: 10,
      pauseAfter: 160,
      outputs: [
        { type: 'plain', text: 'bidoundev' }
      ]
    },
    {
      cmd: 'hostname',
      targetPct: 20,
      pauseAfter: 160,
      outputs: [
        { type: 'plain', text: 'thebiodundev.com' }
      ]
    },
    {
      cmd: 'location --current',
      targetPct: 30,
      pauseAfter: 180,
      outputs: [
        { type: 'plain', text: 'Lagos, Nigeria' }
      ]
    },
    {
      cmd: 'systemctl status portfolio.service',
      targetPct: 45,
      pauseAfter: 210,
      outputs: [
        { type: 'service', text: 'portfolio.service - BIDOUNDEV Personal Website' },
        { type: 'kv', key: 'Loaded:', value: 'loaded' },
        { type: 'kv', key: 'Active:', value: 'activating', greenValue: true }
      ]
    },
    {
      cmd: 'check_dependencies',
      targetPct: 58,
      pauseAfter: 190,
      outputs: [
        { type: 'ok', badge: '[OK]', text: 'HTML environment' },
        { type: 'ok', badge: '[OK]', text: 'CSS stylesheets' },
        { type: 'ok', badge: '[OK]', text: 'JavaScript runtime' }
      ]
    },
    {
      cmd: 'verify_assets',
      targetPct: 72,
      pauseAfter: 190,
      outputs: [
        { type: 'ok', badge: '[OK]', text: 'Typography loaded' },
        { type: 'ok', badge: '[OK]', text: 'Stylesheets initialized' },
        { type: 'ok', badge: '[OK]', text: 'Interface components ready' }
      ]
    },
    {
      cmd: 'initialize_interface',
      targetPct: 85,
      pauseAfter: 190,
      outputs: [
        { type: 'ok', badge: '[OK]', text: 'Desktop environment' },
        { type: 'ok', badge: '[OK]', text: 'Mobile responsiveness' },
        { type: 'ok', badge: '[OK]', text: 'Contact endpoint' }
      ]
    },
    {
      cmd: 'systemctl start portfolio.service',
      targetPct: 93,
      pauseAfter: 200,
      outputs: [
        { type: 'ok', badge: '[ OK ]', text: 'PERSONAL ENVIRONMENT INITIALIZED.', bold: true }
      ]
    },
    {
      cmd: 'echo "WELCOME TO BIDOUNDEV"',
      targetPct: 98,
      pauseAfter: 220,
      outputs: [
        { type: 'plain', text: 'WELCOME TO BIDOUNDEV', bold: true },
        { type: 'spacer' },
        { type: 'green', text: 'ACCESS GRANTED.' }
      ]
    }
  ];

  /* ========================================================================
     TIMER & SMOOTH PROGRESS MANAGEMENT
     ======================================================================== */
  const activeTimers = new Set();
  let bootRunId = 0;
  let bootActive = false;
  let bootCompleted = false;
  let bootStartTime = 0;

  let currentPct = 0;
  let targetPct = 0;
  let progressRafId = null;

  function scheduleTimeout(fn, delay) {
    const id = window.setTimeout(() => {
      activeTimers.delete(id);
      fn();
    }, delay);
    activeTimers.add(id);
    return id;
  }

  function clearAllTimers() {
    activeTimers.forEach((id) => window.clearTimeout(id));
    activeTimers.clear();
  }

  function getProgressBlockCount() {
    return window.innerWidth <= 480 ? 18 : 24;
  }

  function renderProgress(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    const rounded = Math.round(clamped);
    const totalBlocks = getProgressBlockCount();
    const filledCount = Math.round((clamped / 100) * totalBlocks);
    const emptyCount = Math.max(0, totalBlocks - filledCount);

    dom.progressFilled.textContent = '█'.repeat(filledCount);
    dom.progressEmpty.textContent = '░'.repeat(emptyCount);
    dom.progressPct.textContent = `${rounded}%`;
    dom.progressBarFill.style.width = `${clamped.toFixed(1)}%`;
    dom.progressBar.setAttribute('aria-valuenow', String(rounded));
  }

  function setTargetProgress(nextTarget) {
    targetPct = Math.max(targetPct, Math.min(100, nextTarget));
    if (!progressRafId) {
      progressRafId = requestAnimationFrame(animateProgress);
    }
  }

  function animateProgress() {
    const diff = targetPct - currentPct;
    if (Math.abs(diff) <= 0.15) {
      currentPct = targetPct;
      renderProgress(currentPct);
      progressRafId = null;
      return;
    }

    currentPct += diff * 0.14;
    renderProgress(currentPct);
    progressRafId = requestAnimationFrame(animateProgress);
  }

  function stopProgressLoop() {
    if (progressRafId) {
      cancelAnimationFrame(progressRafId);
      progressRafId = null;
    }
  }

  /* ========================================================================
     TERMINAL RENDERING HELPERS
     ======================================================================== */
  function formatElapsedStamp() {
    const elapsed = Math.max(0, (performance.now() - bootStartTime) / 1000);
    return `[${elapsed.toFixed(2).padStart(5, '0')}]`;
  }

  function scrollTerminalToBottom() {
    dom.terminalBody.scrollTop = dom.terminalBody.scrollHeight;
  }

  function appendCommandRow(cmdText) {
    const row = document.createElement('div');
    row.className = 'term-row is-cmd';

    const ts = document.createElement('span');
    ts.className = 'term-timestamp';
    ts.textContent = formatElapsedStamp();

    const prompt = document.createElement('span');
    prompt.className = 'term-prompt';
    prompt.textContent = '$';

    const cmd = document.createElement('span');
    cmd.className = 'term-cmd-text';
    cmd.textContent = cmdText;

    row.appendChild(ts);
    row.appendChild(prompt);
    row.appendChild(cmd);
    dom.terminalOutput.appendChild(row);
    scrollTerminalToBottom();
  }

  function appendOutputRow(item) {
    if (item.type === 'spacer') {
      const spacer = document.createElement('div');
      spacer.className = 'term-row is-spacer';
      dom.terminalOutput.appendChild(spacer);
      return;
    }

    const row = document.createElement('div');
    row.className = 'term-row';

    if (item.type === 'plain') {
      const text = document.createElement('span');
      text.className = `term-text${item.bold ? ' is-bold' : ''}`;
      text.textContent = item.text;
      row.appendChild(text);
    } else if (item.type === 'green') {
      const text = document.createElement('span');
      text.className = 'term-text is-green';
      text.textContent = item.text;
      row.appendChild(text);
    } else if (item.type === 'service') {
      const dot = document.createElement('span');
      dot.className = 'term-dot';
      dot.textContent = '●';

      const text = document.createElement('span');
      text.className = 'term-text';
      text.textContent = item.text;

      row.appendChild(dot);
      row.appendChild(text);
    } else if (item.type === 'kv') {
      row.classList.add('is-indented');
      const key = document.createElement('span');
      key.className = 'term-text is-muted';
      key.textContent = item.key;

      const val = document.createElement('span');
      val.className = `term-text${item.greenValue ? ' is-green' : ''}`;
      val.textContent = item.value;

      row.appendChild(key);
      row.appendChild(val);
    } else if (item.type === 'ok') {
      const badge = document.createElement('span');
      badge.className = 'term-ok';
      badge.textContent = item.badge || '[OK]';

      const text = document.createElement('span');
      text.className = `term-text${item.bold ? ' is-bold' : ''}`;
      text.textContent = item.text;

      row.appendChild(badge);
      row.appendChild(text);
    }

    dom.terminalOutput.appendChild(row);
    scrollTerminalToBottom();
  }

  /* ========================================================================
     SEQUENTIAL COMMAND ENGINE
     ======================================================================== */
  function wait(ms, runId) {
    return new Promise((resolve, reject) => {
      scheduleTimeout(() => {
        if (runId !== bootRunId) {
          reject(new Error('cancelled'));
        } else {
          resolve();
        }
      }, ms);
    });
  }

  async function typeCommand(cmdText, runId) {
    dom.terminalInputLine.classList.remove('is-hidden');
    dom.terminalTyping.textContent = '';

    if (prefersReducedMotion()) {
      dom.terminalTyping.textContent = cmdText;
      await wait(45, runId);
      dom.terminalTyping.textContent = '';
      appendCommandRow(cmdText);
      return;
    }

    dom.terminalCursor.classList.add('is-typing');

    for (let i = 1; i <= cmdText.length; i++) {
      if (runId !== bootRunId) throw new Error('cancelled');
      dom.terminalTyping.textContent = cmdText.slice(0, i);
      scrollTerminalToBottom();

      const ch = cmdText[i - 1];
      const delay = ch === ' ' || ch === '-' || ch === '.' ? 34 : 21;
      await wait(delay, runId);
    }

    dom.terminalCursor.classList.remove('is-typing');
    await wait(75, runId);

    dom.terminalTyping.textContent = '';
    appendCommandRow(cmdText);
  }

  function resetBootUI() {
    bootRunId++;
    clearAllTimers();
    stopProgressLoop();

    bootActive = false;
    bootCompleted = false;
    currentPct = 0;
    targetPct = 0;

    dom.terminalOutput.innerHTML = '';
    dom.terminalTyping.textContent = '';
    dom.terminalCursor.classList.remove('is-typing');
    dom.terminalInputLine.classList.remove('is-hidden');
    dom.terminalWindow.classList.remove('is-clearing');
    dom.progressCaption.textContent = 'INITIALIZING PERSONAL ENVIRONMENT...';
    dom.progressCaption.classList.remove('is-complete');
    renderProgress(0);

    dom.bootScreen.classList.remove('is-fading', 'is-hidden');
    dom.bootScreen.setAttribute('aria-hidden', 'false');

    dom.identityHome.classList.remove('is-revealed', 'is-native-reveal');
    dom.identityHome.setAttribute('aria-hidden', 'true');
    dom.body.classList.add('is-booting');

    resetHomepageAnimationTargets();
  }

  async function startBootSequence() {
    resetBootUI();
    const runId = bootRunId;
    bootActive = true;
    bootStartTime = performance.now();

    const reduced = prefersReducedMotion();

    try {
      await wait(reduced ? 80 : 220, runId);

      for (let s = 0; s < TERMINAL_STEPS.length; s++) {
        const step = TERMINAL_STEPS[s];

        // Type and execute the command
        await typeCommand(step.cmd, runId);

        // Advance progress smoothly in sync with this operation
        const prevPct = s === 0 ? 0 : TERMINAL_STEPS[s - 1].targetPct;
        const outputCount = step.outputs.length;

        for (let o = 0; o < outputCount; o++) {
          appendOutputRow(step.outputs[o]);
          const stepFraction = (o + 1) / outputCount;
          setTargetProgress(prevPct + (step.targetPct - prevPct) * stepFraction);
          await wait(reduced ? 30 : 68, runId);
        }

        await wait(reduced ? 45 : step.pauseAfter, runId);
      }

      // Final 100% completion step
      dom.terminalInputLine.classList.add('is-hidden');
      setTargetProgress(100);
      dom.progressCaption.textContent = 'INITIALIZATION COMPLETE.';
      dom.progressCaption.classList.add('is-complete');

      appendOutputRow({ type: 'spacer' });
      appendOutputRow({ type: 'ok', badge: '[OK]', text: 'INITIALIZATION COMPLETE.', bold: true });

      await wait(reduced ? 240 : 680, runId);
      finishAndRevealHomepage(runId);
    } catch (err) {
      if (err && err.message === 'cancelled') return;
      finishAndRevealHomepage(runId);
    }
  }

  function finishAndRevealHomepage(runId) {
    if (bootCompleted || (runId !== undefined && runId !== bootRunId)) return;
    bootCompleted = true;
    bootActive = false;

    stopProgressLoop();
    currentPct = 100;
    targetPct = 100;
    renderProgress(100);

    if (prefersReducedMotion()) {
      dom.bootScreen.classList.add('is-hidden');
      dom.bootScreen.setAttribute('aria-hidden', 'true');
      revealHomepage();
      return;
    }

    // 1. Cleanly clear the terminal buffer
    dom.terminalWindow.classList.add('is-clearing');

    scheduleTimeout(() => {
      dom.terminalOutput.innerHTML = '';
      dom.terminalTyping.textContent = '';

      // 2. Fade smoothly out of the terminal into the final BIDOUNDEV homepage
      dom.bootScreen.classList.add('is-fading');
      revealHomepage();

      scheduleTimeout(() => {
        dom.bootScreen.classList.add('is-hidden');
        dom.bootScreen.classList.remove('is-fading');
        dom.bootScreen.setAttribute('aria-hidden', 'true');
      }, 600);
    }, 280);
  }

  /* ========================================================================
     PHASE 2: MINIMALIST HOMEPAGE REVEAL & MICRO-INTERACTIONS (PRESERVED)
     ======================================================================== */
  const SCRAMBLE_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_./';
  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const nameChars = Array.from(dom.identityName.querySelectorAll('.char'));

  function resetHomepageAnimationTargets() {
    dom.identityHome.classList.add('is-pre-reveal');
    if (window.gsap) {
      window.gsap.killTweensOf([nameChars, dom.identityLocation, dom.identityContact, dom.identityActions]);
      window.gsap.set([nameChars, dom.identityLocation, dom.identityContact, dom.identityActions], {
        clearProps: 'all'
      });
    } else {
      nameChars.forEach((ch) => {
        ch.style.transitionDelay = '0ms';
      });
    }
  }

  function revealHomepage() {
    dom.body.classList.remove('is-booting');
    dom.identityHome.setAttribute('aria-hidden', 'false');
    dom.identityHome.classList.add('is-revealed');

    if (prefersReducedMotion()) {
      dom.identityHome.classList.remove('is-pre-reveal');
      dom.identityHome.classList.add('is-native-reveal');
      if (window.gsap) {
        window.gsap.set([nameChars, dom.identityLocation, dom.identityContact, dom.identityActions], {
          clearProps: 'all'
        });
      }
      return;
    }

    if (window.gsap) {
      dom.identityHome.classList.remove('is-pre-reveal');

      const tl = window.gsap.timeline({ defaults: { ease: 'power4.out' } });

      tl.fromTo(
        nameChars,
        { y: '115%', opacity: 0, filter: 'blur(6px)' },
        {
          y: '0%',
          opacity: 1,
          filter: 'blur(0px)',
          duration: 0.92,
          stagger: 0.048,
          clearProps: 'transform,filter,opacity'
        }
      )
        .fromTo(
          dom.identityLocation,
          { y: 14, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          },
          '-=0.45'
        )
        .fromTo(
          dom.identityContact,
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.9,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          },
          '-=0.58'
        )
        .fromTo(
          dom.identityActions,
          { y: 14, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          },
          '-=0.62'
        );
    } else {
      nameChars.forEach((ch, index) => {
        ch.style.transitionDelay = `${index * 45}ms`;
      });
      requestAnimationFrame(() => {
        dom.identityHome.classList.remove('is-pre-reveal');
        dom.identityHome.classList.add('is-native-reveal');
      });
    }
  }

  /* ------------------------------------------------------------------------
     Subtle Desktop-Only Mouse Spotlight (Auto-Idling LERP)
     ------------------------------------------------------------------------ */
  function initCursorLight() {
    if (!dom.cursorLight || !isFinePointer() || prefersReducedMotion()) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;
    let rafId = null;
    let visible = false;

    const halfSize = 270;

    const render = () => {
      const dx = targetX - currentX;
      const dy = targetY - currentY;

      currentX += dx * 0.11;
      currentY += dy * 0.11;

      dom.cursorLight.style.transform = `translate3d(${(currentX - halfSize).toFixed(1)}px, ${(currentY - halfSize).toFixed(1)}px, 0)`;

      if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25) {
        rafId = requestAnimationFrame(render);
      } else {
        rafId = null;
      }
    };

    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse' || dom.body.classList.contains('is-booting')) return;
        targetX = e.clientX;
        targetY = e.clientY;
        if (!visible) {
          visible = true;
          currentX = targetX;
          currentY = targetY;
          dom.cursorLight.classList.add('is-visible');
        }
        if (!rafId) {
          rafId = requestAnimationFrame(render);
        }
      },
      { passive: true }
    );

    document.addEventListener('pointerleave', () => {
      visible = false;
      dom.cursorLight.classList.remove('is-visible');
    });
  }

  /* ------------------------------------------------------------------------
     Subtle Monochrome Text Distortion on Name Hover
     ------------------------------------------------------------------------ */
  function initNameHoverDistortion() {
    if (!isFinePointer() || prefersReducedMotion()) return;

    let hoverLock = false;

    dom.identityName.addEventListener('mouseenter', () => {
      if (hoverLock || dom.body.classList.contains('is-booting')) return;
      hoverLock = true;

      dom.identityName.classList.add('is-hover-distort');

      const indices = [];
      const count = 3;
      while (indices.length < count) {
        const idx = randInt(0, nameChars.length - 2);
        if (!indices.includes(idx)) indices.push(idx);
      }

      indices.forEach((idx, order) => {
        const el = nameChars[idx];
        const original = el.dataset.char;
        let frames = 0;

        const scrambleStep = () => {
          frames++;
          if (frames <= 3) {
            el.textContent = SCRAMBLE_GLYPHS[(Math.random() * SCRAMBLE_GLYPHS.length) | 0];
            window.setTimeout(scrambleStep, 38);
          } else {
            el.textContent = original;
          }
        };

        window.setTimeout(scrambleStep, order * 35);
      });

      window.setTimeout(() => {
        dom.identityName.classList.remove('is-hover-distort');
      }, 340);

      window.setTimeout(() => {
        hoverLock = false;
      }, 650);
    });
  }

  /* ========================================================================
     PHASE 3: INTERACTIVE LINUX TERMINAL CHATBOT
     ======================================================================== */
  const CHAT_BOOT_LINES = [
    { text: 'Initializing terminal...', green: false },
    { text: 'Loading BIDOUNDEV environment...', green: false },
    { text: 'Establishing session...', green: false },
    { text: 'Terminal ready.', green: true }
  ];

  let chatOpen = false;
  let chatBusy = false;
  let chatRunId = 0;
  const chatHistory = [];
  let chatHistoryIdx = -1;

  function scrollChatToBottom() {
    if (dom.chatBody) {
      dom.chatBody.scrollTop = dom.chatBody.scrollHeight;
    }
  }

  function syncChatCursor() {
    if (!dom.chatInput || !dom.chatInputMirror || !dom.chatCursor) return;
    const val = dom.chatInput.value;
    dom.chatInputMirror.textContent = val;

    const atEnd =
      dom.chatInput.selectionStart === null ||
      (dom.chatInput.selectionStart === val.length && dom.chatInput.selectionEnd === val.length);
    const fitsWithoutScroll = dom.chatInput.scrollLeft === 0 && dom.chatInput.scrollWidth <= dom.chatInput.clientWidth + 2;

    if (atEnd && fitsWithoutScroll) {
      dom.chatCursor.classList.remove('is-hidden');
      dom.chatInput.classList.add('has-block-cursor');
    } else {
      dom.chatCursor.classList.add('is-hidden');
      dom.chatInput.classList.remove('has-block-cursor');
    }
  }

  function chatWait(ms, runId) {
    return new Promise((resolve, reject) => {
      window.setTimeout(() => {
        if (runId !== chatRunId) {
          reject(new Error('chat-cancelled'));
        } else {
          resolve();
        }
      }, ms);
    });
  }

  function appendChatBootLine(text, isGreen) {
    const row = document.createElement('div');
    row.className = 'term-row';

    const span = document.createElement('span');
    span.className = `term-text${isGreen ? ' is-green' : ' is-muted'}`;
    span.textContent = text;

    row.appendChild(span);
    dom.chatOutput.appendChild(row);
    scrollChatToBottom();
  }

  function appendChatUserLine(inputText) {
    const row = document.createElement('div');
    row.className = 'term-row is-cmd';

    const prompt = document.createElement('span');
    prompt.className = 'chat-prompt';
    prompt.textContent = 'biodundev@portfolio:~$';

    const text = document.createElement('span');
    text.className = 'term-cmd-text';
    text.textContent = inputText;

    row.appendChild(prompt);
    row.appendChild(text);
    dom.chatOutput.appendChild(row);
    scrollChatToBottom();
  }

  function appendChatSystemLine({ text = '', segments = null, muted = false, noLabel = false }) {
    const row = document.createElement('div');
    row.className = 'term-row';

    if (!muted && !noLabel) {
      const label = document.createElement('span');
      label.className = 'chat-system-label';
      label.textContent = 'SYSTEM:';
      row.appendChild(label);
    }

    const body = document.createElement('span');
    body.className = `term-text${muted ? ' is-muted' : ''}`;

    if (Array.isArray(segments)) {
      segments.forEach((seg) => {
        if (typeof seg === 'string') {
          body.appendChild(document.createTextNode(seg));
        } else if (seg && seg.href) {
          const a = document.createElement('a');
          a.className = 'chat-link';
          a.href = seg.href;
          a.textContent = seg.label || seg.href;
          if (seg.href.startsWith('http')) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
          }
          body.appendChild(a);
        }
      });
    } else {
      body.textContent = text;
    }

    row.appendChild(body);
    dom.chatOutput.appendChild(row);
    scrollChatToBottom();
  }

  async function streamChatSystemReply(text, runId) {
    if (prefersReducedMotion()) {
      appendChatSystemLine({ text });
      return;
    }

    const row = document.createElement('div');
    row.className = 'term-row';

    const label = document.createElement('span');
    label.className = 'chat-system-label';
    label.textContent = 'SYSTEM:';

    const body = document.createElement('span');
    body.className = 'term-text';
    body.textContent = '';

    row.appendChild(label);
    row.appendChild(body);
    dom.chatOutput.appendChild(row);

    await chatWait(60, runId);

    for (let i = 1; i <= text.length; i++) {
      if (runId !== chatRunId) throw new Error('chat-cancelled');
      body.textContent = text.slice(0, i);
      scrollChatToBottom();
      await chatWait(12, runId);
    }
  }

  async function runChatOpeningSequence(runId) {
    dom.chatOutput.innerHTML = '';
    dom.chatForm.classList.add('is-hidden');
    dom.chatBootLine.classList.remove('is-hidden');
    dom.chatBootTyping.textContent = '';

    const reduced = prefersReducedMotion();

    try {
      await chatWait(reduced ? 40 : 120, runId);

      for (let i = 0; i < CHAT_BOOT_LINES.length; i++) {
        const line = CHAT_BOOT_LINES[i];

        if (reduced) {
          appendChatBootLine(line.text, line.green);
          await chatWait(35, runId);
        } else {
          dom.chatBootCursor.classList.add('is-typing');
          for (let c = 1; c <= line.text.length; c++) {
            if (runId !== chatRunId) throw new Error('chat-cancelled');
            dom.chatBootTyping.textContent = line.text.slice(0, c);
            scrollChatToBottom();
            await chatWait(14, runId);
          }
          dom.chatBootCursor.classList.remove('is-typing');
          await chatWait(95, runId);
          dom.chatBootTyping.textContent = '';
          appendChatBootLine(line.text, line.green);
          await chatWait(i === CHAT_BOOT_LINES.length - 1 ? 120 : 85, runId);
        }
      }

      dom.chatBootLine.classList.add('is-hidden');
      appendChatSystemLine({
        text: 'Type "hello" to start a conversation or "help" for available commands.',
        muted: true
      });

      dom.chatForm.classList.remove('is-hidden');
      dom.chatInput.value = '';
      syncChatCursor();
      dom.chatInput.focus();
      scrollChatToBottom();
    } catch (err) {
      if (err && err.message === 'chat-cancelled') return;
    }
  }

  /* ------------------------------------------------------------------------
     Extensible Local Command & Natural-Language Registry
     Add new commands here by appending an object with { id, exact, patterns, respond }
     ------------------------------------------------------------------------ */
  const PROFILE_LINKS = {
    email: { label: 'thebiodundev@gmail.com', href: 'mailto:thebiodundev@gmail.com' },
    whatsapp: { label: '+2348135143664', href: 'https://wa.me/2348135143664' },
    github: { label: 'https://github.com/thebiodundev', href: 'https://github.com/thebiodundev' }
  };

  const HELP_COMMAND_GROUPS = [
    'help        hello       about       whoami',
    'location    skills      stack       frontend',
    'backend     projects    contact     email',
    'whatsapp    github      website     hire me',
    'date        time        ls          clear       exit'
  ];

  const CHAT_COMMANDS = [
    {
      id: 'clear',
      exact: ['clear', 'cls'],
      patterns: [/^clear(\s+(screen|history|terminal))?$/],
      respond: () => ({ kind: 'clear' })
    },
    {
      id: 'exit',
      exact: ['exit', 'quit', 'close'],
      patterns: [/^(exit|quit|close)(\s+terminal)?$/],
      respond: () => ({ kind: 'close' })
    },
    {
      id: 'help',
      exact: ['help', '?', 'commands'],
      patterns: [/\b(available\s+commands|show\s+commands|list\s+commands|what\s+can\s+i\s+type)\b/],
      respond: () => ({
        kind: 'lines',
        lines: [
          { text: 'Available commands:' },
          ...HELP_COMMAND_GROUPS.map((row) => ({ text: `  ${row}`, noLabel: true })),
          {
            text: 'You can also ask natural questions like "What is your name?", "Where are you based?", or "How can I hire you?"',
            muted: true
          }
        ]
      })
    },
    {
      id: 'whatsapp',
      exact: ['whatsapp', 'wa', 'whatsapp number', 'contact whatsapp'],
      patterns: [/\bwhatsapp\b/, /\bwa\.me\b/, /\b(phone|chat)\s+(number|on\s+wa)\b/],
      respond: () => ({
        kind: 'lines',
        lines: [
          {
            segments: [
              'You can reach BIDOUNDEV on WhatsApp: ',
              PROFILE_LINKS.whatsapp
            ]
          }
        ]
      })
    },
    {
      id: 'hire',
      exact: ['hire me', 'hire'],
      patterns: [
        /\bhire\b/,
        /\bwork\s+with\s+you\b/,
        /\bwork\s+together\b/,
        /\bavailable\s+for\s+(work|hire|projects)\b/,
        /\bfreelance\b/,
        /\bcollaborate\b/,
        /\bbook\s+you\b/
      ],
      respond: () => ({
        kind: 'lines',
        lines: [
          {
            segments: [
              'Interested in working together? Reach me through ',
              { label: 'email', href: PROFILE_LINKS.email.href },
              ' or ',
              { label: 'WhatsApp', href: PROFILE_LINKS.whatsapp.href },
              '.'
            ]
          },
          {
            segments: [
              'Email: ',
              PROFILE_LINKS.email,
              '  |  WhatsApp: ',
              PROFILE_LINKS.whatsapp
            ],
            muted: true
          }
        ]
      })
    },
    {
      id: 'email',
      exact: ['email', 'mail', 'e-mail', 'email address'],
      patterns: [/\b(email|e-mail|mail)\b/],
      respond: () => ({
        kind: 'lines',
        lines: [
          {
            segments: [
              'You can email me at ',
              PROFILE_LINKS.email,
              '.'
            ]
          }
        ]
      })
    },
    {
      id: 'contact',
      exact: ['contact', 'contact me', 'contact info'],
      patterns: [/\b(contact|reach\s+(you|me|out)|get\s+in\s+touch)\b/],
      respond: () => ({
        kind: 'lines',
        lines: [
          {
            segments: [
              'You can reach me at ',
              PROFILE_LINKS.email,
              '.'
            ]
          }
        ]
      })
    },
    {
      id: 'github',
      exact: ['github', 'git', 'repo', 'repos'],
      patterns: [/\bgithub\b/, /\b(repositories|repos|source\s+code|your\s+code)\b/],
      respond: () => ({
        kind: 'lines',
        lines: [
          { text: 'Check out my GitHub profile.' },
          {
            segments: ['Link: ', PROFILE_LINKS.github],
            noLabel: true
          }
        ]
      })
    },
    {
      id: 'website',
      exact: ['website', 'site', 'portfolio', 'domain'],
      patterns: [/\b(website|this\s+site|your\s+portfolio|web\s+address|domain)\b/],
      respond: () => ({
        kind: 'stream',
        text: 'You\'re already exploring my personal portfolio.'
      })
    },
    {
      id: 'projects',
      exact: ['projects', 'my projects', 'work'],
      patterns: [/\bprojects?\b/, /\bwhat\s+have\s+you\s+built\b/, /\bshow\s+me\s+your\s+work\b/],
      respond: () => ({
        kind: 'lines',
        lines: [
          {
            segments: [
              'I work on websites, web applications and other digital projects. Visit my ',
              { label: 'GitHub', href: PROFILE_LINKS.github.href },
              ' to explore my work.'
            ]
          }
        ]
      })
    },
    {
      id: 'frontend',
      exact: ['frontend', 'front-end', 'front end'],
      patterns: [/\b(frontend|front-end|front\s+end|client[\s-]side|ui\s+dev)\b/],
      respond: () => ({
        kind: 'stream',
        text: 'I build responsive and modern interfaces using HTML, CSS, JavaScript and React.'
      })
    },
    {
      id: 'backend',
      exact: ['backend', 'back-end', 'back end'],
      patterns: [/\b(backend|back-end|back\s+end|server[\s-]side|php|laravel)\b/],
      respond: () => ({
        kind: 'stream',
        text: 'I work with PHP and Laravel to build backend systems and web applications.'
      })
    },
    {
      id: 'stack',
      exact: ['stack', 'tech stack'],
      patterns: [/\b(tech\s+stack|your\s+stack|stack)\b/],
      respond: () => ({
        kind: 'stream',
        text: 'My technology stack includes PHP, Laravel, JavaScript, React, HTML and CSS.'
      })
    },
    {
      id: 'skills',
      exact: ['skills', 'technologies', 'tech', 'languages'],
      patterns: [
        /\b(what\s+technologies|technologies|programming\s+languages|languages\s+do\s+you\s+know|skills|frameworks|tools)\b/
      ],
      respond: () => ({
        kind: 'stream',
        text: 'I work with technologies such as PHP, JavaScript, React, Laravel, HTML and CSS.'
      })
    },
    {
      id: 'services',
      exact: ['services', 'what do you do'],
      patterns: [/\b(what\s+do\s+you\s+do|what\s+can\s+you\s+do|what\s+do\s+you\s+build|services)\b/],
      respond: () => ({
        kind: 'stream',
        text: 'I build websites, web applications and digital experiences.'
      })
    },
    {
      id: 'about',
      exact: ['about', 'bio'],
      patterns: [/\b(about\s+(you|yourself|bidoundev|thebiodundev)|tell\s+me\s+about|introduce\s+yourself|bio)\b/],
      respond: () => ({
        kind: 'stream',
        text: 'I\'m BIDOUNDEV, a developer based in Lagos, Nigeria, passionate about building digital experiences.'
      })
    },
    {
      id: 'whoami',
      exact: ['whoami', 'who are you', 'name'],
      patterns: [/\b(who\s+are\s+you|who\s+is\s+(bidoundev|thebiodundev)|what\s+is\s+your\s+name|what'?s\s+your\s+name|your\s+name)\b/],
      respond: () => ({
        kind: 'stream',
        text: 'I\'m BIDOUNDEV, a developer from Lagos, Nigeria.'
      })
    },
    {
      id: 'location',
      exact: ['location', 'location --current', 'where'],
      patterns: [/\b(location|where\s+are\s+you|where\s+do\s+you\s+live|where\s+are\s+you\s+based|where\s+is\s+bidoundev|lagos|nigeria)\b/],
      respond: () => ({
        kind: 'stream',
        text: 'Lagos, Nigeria.'
      })
    },
    {
      id: 'time',
      exact: ['time', 'local time', 'current time'],
      patterns: [/\b(what\s+time|current\s+time|local\s+time|time\s+now)\b/],
      respond: () => ({
        kind: 'stream',
        text: `Local time: ${new Date().toLocaleTimeString()}`
      })
    },
    {
      id: 'date',
      exact: ['date', 'today', 'current date'],
      patterns: [/\b(what\s+(is\s+the\s+)?date|today'?s\s+date|current\s+date|what\s+day\s+is\s+it)\b/],
      respond: () => ({
        kind: 'stream',
        text: new Date().toLocaleDateString(undefined, {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })
      })
    },
    {
      id: 'ls',
      exact: ['ls', 'dir'],
      patterns: [/^ls(\s+-\w+)?$/],
      respond: () => ({
        kind: 'stream',
        text: 'about.txt   skills.txt   stack.txt   projects/   contact.txt'
      })
    },
    {
      id: 'hello',
      exact: ['hello', 'hi', 'hey', 'yo', 'hola', 'sup', 'greetings'],
      patterns: [/^(hello|hi|hey|yo|hola|sup|good\s+(morning|afternoon|evening)|what'?s\s+up|whats\s+up)\b/],
      respond: () => ({
        kind: 'stream',
        text: 'Hello! How are you?'
      })
    },
    {
      id: 'how_are_you',
      exact: ['how are you', 'hru'],
      patterns: [/\b(how\s+are\s+you|how\s+r\s+u|how'?s\s+it\s+going)\b/],
      respond: () => ({
        kind: 'stream',
        text: 'I\'m doing great — all systems running smoothly in Lagos. How can I help you today?'
      })
    },
    {
      id: 'mood_good',
      exact: ['fine', 'good', 'great', 'alright', 'ok', 'okay'],
      patterns: [/^(i'?m\s+fine|im\s+fine|i\s+am\s+fine|i'?m\s+good|im\s+good|i\s+am\s+good|doing\s+well|not\s+bad|awesome|amazing)\b/],
      respond: () => ({
        kind: 'stream',
        text: 'Glad to hear that! Type "help" to see available commands, or ask me about BIDOUNDEV.'
      })
    },
    {
      id: 'thanks',
      exact: ['thanks', 'thank you', 'thx'],
      patterns: [/^(thanks|thank\s+you|thx|appreciate\s+it)\b/],
      respond: () => ({
        kind: 'stream',
        text: 'You\'re welcome! Type "contact" or "whatsapp" if you\'d like to reach out.'
      })
    },
    {
      id: 'bye',
      exact: ['bye', 'goodbye', 'see ya'],
      patterns: [/^(bye|goodbye|see\s+ya|later)\b/],
      respond: () => ({
        kind: 'stream',
        text: 'Goodbye! Type "exit" or click CLOSE whenever you want to return to the homepage.'
      })
    }
  ];

  function normalizeCommandInput(raw) {
    return raw
      .trim()
      .toLowerCase()
      .replace(/[?!.,]+$/g, '')
      .replace(/\s+/g, ' ');
  }

  function resolveChatbotResponse(rawInput) {
    const cleaned = rawInput.trim();
    const normalized = normalizeCommandInput(cleaned);

    // Pass 1: Exact command match
    for (let i = 0; i < CHAT_COMMANDS.length; i++) {
      const cmd = CHAT_COMMANDS[i];
      if (cmd.exact && cmd.exact.includes(normalized)) {
        return cmd.respond(cleaned);
      }
    }

    // Pass 2: Natural-language intent match
    for (let i = 0; i < CHAT_COMMANDS.length; i++) {
      const cmd = CHAT_COMMANDS[i];
      if (cmd.patterns && cmd.patterns.some((re) => re.test(normalized))) {
        return cmd.respond(cleaned);
      }
    }

    // Pass 3: Friendly fallback for unrecognized input
    return {
      kind: 'stream',
      text: `I didn't recognize "${cleaned}". Type "help" for available commands, or ask about BIDOUNDEV, skills, projects, email, or WhatsApp.`
    };
  }

  function openChatTerminal() {
    if (bootActive || chatOpen || !dom.chatTerminal) return;
    chatOpen = true;
    chatRunId++;
    const runId = chatRunId;

    dom.chatTerminal.classList.add('is-open');
    dom.chatTerminal.setAttribute('aria-hidden', 'false');
    dom.body.classList.add('is-booting');

    runChatOpeningSequence(runId);
  }

  function closeChatTerminal() {
    if (!chatOpen || !dom.chatTerminal) return;
    chatRunId++;
    chatOpen = false;
    chatBusy = false;

    dom.chatTerminal.classList.remove('is-open');
    dom.chatTerminal.setAttribute('aria-hidden', 'true');
    dom.body.classList.remove('is-booting');

    if (dom.launchTerminalBtn) {
      dom.launchTerminalBtn.focus();
    }
  }

  function initInteractiveChatbot() {
    if (!dom.launchTerminalBtn || !dom.chatTerminal) {
      return;
    }

    dom.launchTerminalBtn.addEventListener('click', () => {
      openChatTerminal();
    });

    if (dom.closeTerminalBtn) {
      dom.closeTerminalBtn.addEventListener('click', () => {
        closeChatTerminal();
      });
    }

    // Clicking backdrop closes terminal
    dom.chatTerminal.addEventListener('click', (e) => {
      if (e.target === dom.chatTerminal) {
        closeChatTerminal();
      }
    });

    // Clicking terminal body focuses keyboard input
    dom.chatBody.addEventListener('click', (e) => {
      if (e.target.tagName !== 'A' && !dom.chatForm.classList.contains('is-hidden')) {
        dom.chatInput.focus();
        syncChatCursor();
      }
    });

    // Sync blinking green cursor with user input
    dom.chatInput.addEventListener('input', syncChatCursor);
    dom.chatInput.addEventListener('keyup', syncChatCursor);
    dom.chatInput.addEventListener('click', syncChatCursor);
    dom.chatInput.addEventListener('focus', syncChatCursor);

    // Command history navigation with ArrowUp / ArrowDown
    dom.chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp') {
        if (chatHistory.length === 0) return;
        e.preventDefault();
        chatHistoryIdx = Math.max(0, chatHistoryIdx - 1);
        dom.chatInput.value = chatHistory[chatHistoryIdx];
        syncChatCursor();
      } else if (e.key === 'ArrowDown') {
        if (chatHistory.length === 0) return;
        e.preventDefault();
        chatHistoryIdx = Math.min(chatHistory.length, chatHistoryIdx + 1);
        dom.chatInput.value = chatHistoryIdx < chatHistory.length ? chatHistory[chatHistoryIdx] : '';
        syncChatCursor();
      }
    });

    dom.chatForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (chatBusy) return;

      const value = dom.chatInput.value.trim();
      if (!value) return;

      chatHistory.push(value);
      chatHistoryIdx = chatHistory.length;
      dom.chatInput.value = '';
      syncChatCursor();

      appendChatUserLine(value);

      const response = resolveChatbotResponse(value);

      if (response.kind === 'clear') {
        dom.chatOutput.innerHTML = '';
        dom.chatInput.focus();
        return;
      }

      if (response.kind === 'close') {
        closeChatTerminal();
        return;
      }

      const runId = chatRunId;
      chatBusy = true;

      try {
        if (response.kind === 'stream') {
          await streamChatSystemReply(response.text, runId);
        } else if (response.kind === 'lines') {
          for (let i = 0; i < response.lines.length; i++) {
            appendChatSystemLine(response.lines[i]);
          }
        }
      } catch (err) {
        if (err && err.message === 'chat-cancelled') return;
      } finally {
        chatBusy = false;
        if (chatOpen) {
          dom.chatInput.focus();
          syncChatCursor();
          scrollChatToBottom();
        }
      }
    });
  }

  /* ========================================================================
     PHASE 0: EXTENSIBLE THEME SYSTEM (DARK MODE / LIGHT MODE + PERSISTENCE)
     ======================================================================== */
  const THEME_STORAGE_KEY = 'bidoundev-theme';
  const THEME_REGISTRY = {
    dark: { metaColor: '#000000', toggleLabel: 'Switch to light mode' },
    light: { metaColor: '#fafafa', toggleLabel: 'Switch to dark mode' }
  };

  let welcomeActive = false;
  let themeSwitchTimer = null;

  function getSavedTheme() {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      return saved && Object.prototype.hasOwnProperty.call(THEME_REGISTRY, saved) ? saved : null;
    } catch (err) {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (err) {
      // Ignore storage errors in restricted private browsing modes
    }
  }

  function getActiveTheme() {
    const current = dom.root.getAttribute('data-theme');
    return current && Object.prototype.hasOwnProperty.call(THEME_REGISTRY, current) ? current : 'dark';
  }

  function updateThemeToggleState(theme) {
    if (!dom.themeToggle) return;
    const config = THEME_REGISTRY[theme] || THEME_REGISTRY.dark;
    dom.themeToggle.setAttribute('aria-label', config.toggleLabel);
    dom.themeToggle.setAttribute('title', config.toggleLabel);
  }

  function applyTheme(theme, { persist = true, animate = false } = {}) {
    if (!Object.prototype.hasOwnProperty.call(THEME_REGISTRY, theme)) return;

    if (animate && !prefersReducedMotion()) {
      dom.root.classList.add('is-theme-switching');
      if (themeSwitchTimer) window.clearTimeout(themeSwitchTimer);
      themeSwitchTimer = window.setTimeout(() => {
        dom.root.classList.remove('is-theme-switching');
        themeSwitchTimer = null;
      }, 420);
    }

    dom.root.setAttribute('data-theme', theme);
    dom.root.setAttribute('data-has-theme', 'true');

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', THEME_REGISTRY[theme].metaColor);
    }

    updateThemeToggleState(theme);

    if (persist) {
      saveTheme(theme);
    }
  }

  function initThemeToggle() {
    if (!dom.themeToggle) return;
    updateThemeToggleState(getActiveTheme());

    dom.themeToggle.addEventListener('click', () => {
      const nextTheme = getActiveTheme() === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme, { persist: true, animate: true });
    });
  }

  function startExperience() {
    const saved = getSavedTheme();

    if (saved) {
      // Returning visitor: apply remembered theme immediately & proceed straight to loading animation
      applyTheme(saved, { persist: false, animate: false });
      if (dom.themeWelcome) {
        dom.themeWelcome.classList.add('is-hidden');
        dom.themeWelcome.setAttribute('aria-hidden', 'true');
      }
      welcomeActive = false;
      startBootSequence();
      return;
    }

    // First-time visitor: show minimalist WELCOME theme selection screen before loading animation
    if (!dom.themeWelcome) {
      applyTheme('dark', { persist: false, animate: false });
      startBootSequence();
      return;
    }

    welcomeActive = true;
    dom.themeWelcome.setAttribute('aria-hidden', 'false');

    const choiceButtons = Array.from(dom.themeWelcome.querySelectorAll('[data-theme-choice]'));
    let selectionLocked = false;

    choiceButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (selectionLocked) return;
        const chosen = btn.getAttribute('data-theme-choice');
        if (!chosen || !Object.prototype.hasOwnProperty.call(THEME_REGISTRY, chosen)) return;

        selectionLocked = true;
        dom.themeWelcome.classList.add('is-selecting');
        btn.classList.add('is-selected');
        choiceButtons.forEach((other) => {
          if (other !== btn) other.classList.add('is-dimmed');
        });

        applyTheme(chosen, { persist: true, animate: false });

        const exitDelay = prefersReducedMotion() ? 40 : 180;
        const handoffDelay = prefersReducedMotion() ? 60 : 440;

        window.setTimeout(() => {
          dom.themeWelcome.classList.add('is-exiting');
          startBootSequence();
          window.setTimeout(() => {
            dom.themeWelcome.classList.remove('is-selecting');
            dom.themeWelcome.classList.add('is-hidden');
            dom.themeWelcome.setAttribute('aria-hidden', 'true');
            welcomeActive = false;
          }, handoffDelay);
        }, exitDelay);
      });
    });
  }

  /* ------------------------------------------------------------------------
     Replay Boot Trigger, Resize Re-render & Keyboard Shortcuts
     ------------------------------------------------------------------------ */
  function initControls() {
    if (dom.replayTrigger) {
      dom.replayTrigger.addEventListener('click', () => {
        if (!welcomeActive && !bootActive && !chatOpen) {
          startBootSequence();
        }
      });
    }

    window.addEventListener(
      'resize',
      () => {
        if (bootActive) {
          renderProgress(currentPct);
        }
        if (chatOpen) {
          syncChatCursor();
        }
      },
      { passive: true }
    );

    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape') {
        if (chatOpen) {
          closeChatTerminal();
          return;
        }
        if (bootActive && !bootCompleted) {
          bootRunId++;
          clearAllTimers();
          finishAndRevealHomepage();
        }
        return;
      }

      const activeTag = document.activeElement && document.activeElement.tagName;
      if (welcomeActive || chatOpen || activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      if ((e.key === 'r' || e.key === 'R') && !bootActive) {
        startBootSequence();
      }
    });
  }

  /* ========================================================================
     BOOTSTRAP
     ======================================================================== */
  initThemeToggle();
  initCursorLight();
  initNameHoverDistortion();
  initInteractiveChatbot();
  initControls();
  startExperience();
})();

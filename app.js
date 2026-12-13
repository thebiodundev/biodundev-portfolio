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
    body: document.body,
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
      window.gsap.killTweensOf([nameChars, dom.identityLocation, dom.identityContact]);
      window.gsap.set([nameChars, dom.identityLocation, dom.identityContact], {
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
        window.gsap.set([nameChars, dom.identityLocation, dom.identityContact], {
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

  /* ------------------------------------------------------------------------
     Replay Boot Trigger, Resize Re-render & Keyboard Shortcuts
     ------------------------------------------------------------------------ */
  function initControls() {
    if (dom.replayTrigger) {
      dom.replayTrigger.addEventListener('click', () => {
        if (!bootActive) {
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
      },
      { passive: true }
    );

    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if ((e.key === 'r' || e.key === 'R') && !bootActive) {
        startBootSequence();
        return;
      }

      if (e.key === 'Escape' && bootActive && !bootCompleted) {
        bootRunId++;
        clearAllTimers();
        finishAndRevealHomepage();
      }
    });
  }

  /* ========================================================================
     BOOTSTRAP
     ======================================================================== */
  initCursorLight();
  initNameHoverDistortion();
  initControls();
  startBootSequence();
})();

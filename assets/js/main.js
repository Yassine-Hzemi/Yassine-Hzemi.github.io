/* Yassine Hzemi — portfolio interactions. No dependencies. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SVGNS = 'http://www.w3.org/2000/svg';

  /* ---------- Project data (used by the flow diagrams and the details modal) ---------- */
  const PROJECTS = {
    generator: {
      title: 'AI Form & Document Generator',
      sub: 'multi-agent generation service',
      tags: ['Agentic AI', 'Qualipro · 2026'],
      desc: 'Turns a plain-language request into a ready-to-use form, audit checklist, document or action plan.',
      how: [
        'A small model reads the request and routes it, and a larger model generates the result.',
        'Every answer is JSON validated against a schema built for that specific request, so the application can render it safely.',
        "It only uses the components the user's account is allowed to use.",
        'Output streams in live over SSE, and prompt caching keeps long system prompts cheap.'
      ],
      stack: ['.NET 10', 'C#', 'Claude API', 'Structured outputs', 'JSON Schema', 'SSE', 'Prompt caching'],
      flow: [['request', 'o'], ['router', 'd'], ['generator', 's'], ['schema check', 's'], ['SSE stream', 's']]
    },
    'data-agent': {
      title: 'Conversational Analytics Assistant',
      sub: 'agentic RAG over live business data',
      tags: ['Agentic RAG', 'Qualipro · 2026'],
      desc: 'Answers questions on business data in plain language and builds dashboards from the results.',
      how: [
        'A tool-calling agent loop fetches data through MCP servers.',
        'When a request is unclear, the agent asks before it acts.',
        'Dashboards can be edited, refreshed or exported on demand.',
        "Every tool runs with the signed-in user's own permissions, so the agent never sees more than they can."
      ],
      stack: ['.NET', 'LLM tool calling', 'MCP', 'Agentic RAG', 'Streaming'],
      flow: [['question', 'o'], ['agent loop', 'd'], ['MCP tools', 's'], ['live data', 'o'], ['dashboard', 's']],
      loop: [2, 1]
    },
    matching: {
      title: 'AI Data Matching API',
      sub: 'sync between two independent systems',
      tags: ['Automation', 'Qualipro · 2026'],
      desc: "Moves records from one system to another and maps each drop-down value to the target system's own vocabulary.",
      how: [
        'Exact, fuzzy and cached matches are tried first; only then is an LLM asked.',
        'A second, independent LLM pass has to confirm each answer before it is used.',
        'Caching confirmed matches made repeat syncs 5x faster.',
        'Personal data is stripped before any LLM call.'
      ],
      stack: ['ASP.NET Core', 'SQL Server', 'LLM APIs', 'Background workers'],
      flow: [['record', 'o'], ['exact', 's'], ['fuzzy', 's'], ['cache', 's'], ['LLM', 'd'], ['2nd check', 's']]
    },
    triage: {
      title: 'Mailbox Classification System',
      sub: 'LLM classification, human in the loop',
      tags: ['Automation', 'Qualipro · 2026'],
      desc: 'Reads shared Outlook mailboxes through Microsoft Graph and summarises, classifies and prioritises every email.',
      how: [
        'Confidence thresholds decide whether a mail is handled automatically, checked by a person, or answered with a request for missing details.',
        'Each case gets an SLA-based priority and moves through a five-step workflow.',
        'Every decision is recorded in an audit log.'
      ],
      stack: ['Flask', 'SQLAlchemy', 'htmx', 'Alpine.js', 'MSAL', 'Microsoft Graph', 'pytest'],
      flow: [['Outlook', 'o'], ['summarise', 's'], ['classify', 'd'], ['confidence', 's'], ['auto / human', 's']]
    },
    quality: {
      title: 'Automated Data Quality Platform',
      sub: 'AI engineering internship, 2026',
      tags: ['Data & BI', 'Qualipro · internship'],
      desc: 'An AI-driven data management platform that automates data cleaning, quality monitoring and analysis.',
      how: [
        'AI agents profile incoming data, detect missing values and remove duplicates.',
        'A LangChain chatbot turns plain-language questions into SQL on PostgreSQL, so non-technical users can explore the data.',
        'Results feed interactive Power BI dashboards; cleaning, quality checks and reporting run automatically.'
      ],
      stack: ['Python', 'LangChain', 'PostgreSQL', 'Power BI', 'RAG'],
      flow: [['raw data', 'o'], ['agents', 'd'], ['clean + dedupe', 's'], ['NL → SQL', 's'], ['Power BI', 's']]
    },
    migration: {
      title: 'Data Migration & Cleansing Tool',
      sub: 'rule-based cleansing of personal data',
      tags: ['Data'],
      desc: 'Audits a legacy export and turns each business decision into a declarative transformation rule with a before-and-after preview.',
      how: [
        'Generates import-ready files with a log of every change.',
        'Re-audits the output to catch side effects.',
        'Applies thousands of fixes automatically in each migration.',
        'Everything is processed on-premise.'
      ],
      stack: ['Python', 'openpyxl', 'calamine', 'Local web UI'],
      flow: [['legacy export', 'o'], ['audit', 's'], ['rules', 'd'], ['import files', 's'], ['re-audit', 's']],
      loop: [4, 1]
    }
  };

  /* ---------- Small helpers ---------- */
  const el = (tag, attrs = {}, ns = SVGNS) => {
    const n = document.createElementNS(ns, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  };
  let toastTimer;
  const toast = (msg) => {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  };

  /* ---------- Flow diagram renderer ---------- */
  let flowId = 0;
  function renderFlow(host, key, big = false) {
    const p = PROJECTS[key];
    if (!host || !p) return;
    host.innerHTML = '';
    host.dataset.key = key;
    host.dataset.big = big ? '1' : '';
    // Draw at the container's real pixel size so labels stay legible on phones.
    const W = Math.max(280, Math.round(host.clientWidth || 600));
    const H = Math.round(host.clientHeight || (big ? 170 : 128));
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet' });
    const n = p.flow.length, pad = W < 480 ? 30 : 52, x0 = pad, x1 = W - pad, step = (x1 - x0) / (n - 1);
    const narrow = step < 82;
    const y = Math.round(H / 2) - (narrow ? 0 : 8);
    const xs = p.flow.map((_, i) => x0 + i * step);
    const uid = 'f' + (++flowId);

    // grid dots
    const defs = el('defs');
    const glow = el('filter', { id: uid + 'g', x: '-200%', y: '-200%', width: '500%', height: '500%' });
    glow.append(el('feGaussianBlur', { stdDeviation: '2', result: 'b' }));
    const merge = el('feMerge'); merge.append(el('feMergeNode', { in: 'b' }), el('feMergeNode', { in: 'SourceGraphic' }));
    glow.append(merge); defs.append(glow); svg.append(defs);

    // edges
    for (let i = 0; i < n - 1; i++) {
      svg.append(el('path', { id: `${uid}e${i}`, class: 'fe', d: `M${xs[i]},${y} L${xs[i + 1]},${y}` }));
    }
    // optional feedback loop (dashed arc)
    if (p.loop && !narrow) {
      const [a, b] = p.loop, xa = xs[a], xb = xs[b], dy = 30;
      svg.append(el('path', { d: `M${xa},${y - 16} C${xa},${y - 16 - dy} ${xb},${y - 16 - dy} ${xb},${y - 16}`, fill: 'none', stroke: '#1B5A52', 'stroke-width': '1.2', 'stroke-dasharray': '3 4' }));
    }
    // nodes + labels
    p.flow.forEach(([label, shape], i) => {
      const x = xs[i];
      if (shape === 'd') {
        svg.append(el('rect', { class: 'fn', x: x - 11, y: y - 11, width: 22, height: 22, transform: `rotate(45 ${x} ${y})`, 'stroke-width': '1.8' }));
        svg.append(el('circle', { cx: x, cy: y, r: 3.5, fill: '#19F2D0', filter: `url(#${uid}g)` }));
      } else if (shape === 'o') {
        svg.append(el('rect', { class: 'fn alt', x: x - 7, y: y - 7, width: 14, height: 14, rx: 3 }));
      } else {
        svg.append(el('rect', { class: 'fn', x: x - 11, y: y - 11, width: 22, height: 22, rx: 4 }));
      }
      const above = narrow && i % 2 === 1;
      const ty = above ? y - (shape === 'd' ? 24 : 21) : y + (shape === 'd' ? 34 : 32);
      // keep the first/last labels inside the frame on narrow screens
      const edge = narrow && (i === 0 || i === n - 1);
      const tx = edge ? (i === 0 ? x - 10 : x + 10) : x;
      const t = el('text', { class: 'ft', x: tx, y: ty, 'text-anchor': edge ? (i === 0 ? 'start' : 'end') : 'middle' });
      t.textContent = label;
      svg.append(t);
    });
    // pulses
    if (!reduceMotion) {
      for (let i = 0; i < n - 1; i++) {
        const c = el('circle', { r: 2.6, class: 'fp', filter: `url(#${uid}g)` });
        const am = el('animateMotion', { dur: '1.6s', begin: `-${(i * 0.4).toFixed(2)}s`, repeatCount: 'indefinite' });
        const mp = el('mpath'); mp.setAttribute('href', `#${uid}e${i}`);
        am.append(mp); c.append(am); svg.append(c);
      }
    }
    host.append(svg);
  }
  $$('[data-flow]').forEach((h) => renderFlow(h, h.dataset.flow));
  let rsz, lastW = innerWidth;
  addEventListener('resize', () => {
    clearTimeout(rsz);
    rsz = setTimeout(() => {
      if (innerWidth === lastW) return; // ignore mobile URL-bar height changes
      lastW = innerWidth;
      $$('[data-key]').forEach((h) => renderFlow(h, h.dataset.key, !!h.dataset.big));
    }, 160);
  });

  /* ---------- Nav, progress, back-to-top ---------- */
  const nav = $('#nav'), bar = $('.progress span'), toTop = $('#to-top');
  const onScroll = () => {
    const y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle('scrolled', y > 10);
    bar.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    toTop.classList.toggle('show', y > innerHeight * 0.8);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

  const burger = $('#burger');
  const setMenu = (open) => {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('#menu a').forEach((a) => a.addEventListener('click', () => setMenu(false)));

  // Active section in nav
  const links = $$('.nav-links a[href^="#"]');
  const byId = Object.fromEntries(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting && byId[e.target.id]) {
        links.forEach((a) => a.classList.remove('active'));
        byId[e.target.id].classList.add('active');
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => spy.observe(s));

  /* ---------- Reveal on scroll ---------- */
  const revealer = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const sibs = $$('.reveal:not(.in)', e.target.parentElement);
      const i = Math.max(0, sibs.indexOf(e.target));
      e.target.style.transitionDelay = `${Math.min(i, 6) * 60}ms`;
      e.target.classList.add('in');
      revealer.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((r) => (reduceMotion ? r.classList.add('in') : revealer.observe(r)));

  /* ---------- Typing role line ---------- */
  const typed = $('#typed');
  const roles = ['"AI & Data Engineer"', '"Agentic Systems Builder"', '"RAG Pipeline Engineer"', '"Data Platform Engineer"'];
  if (typed && !reduceMotion) {
    let r = 0, i = roles[0].length, del = true;
    const tick = () => {
      if (del) {
        i--;
        typed.textContent = roles[r].slice(0, i);
        if (i <= 1) { del = false; r = (r + 1) % roles.length; }
        return setTimeout(tick, 36);
      }
      i++;
      typed.textContent = roles[r].slice(0, i);
      if (i >= roles[r].length) { del = true; return setTimeout(tick, 2200); }
      setTimeout(tick, 68);
    };
    setTimeout(tick, 2600);
  }

  /* ---------- Count-up stats ---------- */
  const counters = $$('[data-count]');
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const node = e.target, end = +node.dataset.count, t0 = performance.now(), dur = 1100;
      const frame = (t) => {
        const k = Math.min((t - t0) / dur, 1), eased = 1 - Math.pow(1 - k, 3);
        node.textContent = Math.round(end * eased);
        if (k < 1) requestAnimationFrame(frame);
      };
      if (!reduceMotion) { node.textContent = '0'; requestAnimationFrame(frame); }
      countIO.unobserve(node);
    });
  }, { threshold: 0.6 });
  counters.forEach((c) => countIO.observe(c));

  /* ---------- Principles light up the agent graph ---------- */
  const nodes = $$('#approach [data-node]');
  const light = (keys) => nodes.forEach((g) => {
    const on = keys.includes(g.dataset.node);
    g.querySelectorAll('.node').forEach((n) => n.classList.toggle('lit', on));
    g.querySelectorAll('.g-lbl').forEach((n) => n.classList.toggle('lit', on));
  });
  $$('.principle').forEach((p) => {
    const keys = p.dataset.lights.split(' ');
    const on = () => { $$('.principle').forEach((q) => q.classList.remove('on')); p.classList.add('on'); light(keys); };
    const off = () => { p.classList.remove('on'); light([]); };
    p.addEventListener('mouseenter', on);
    p.addEventListener('mouseleave', off);
    p.addEventListener('focusin', on);
    p.addEventListener('focusout', off);
    p.tabIndex = 0;
  });

  /* ---------- Filters ---------- */
  function setupFilter(group, items, after) {
    const tabs = $$(`[data-filter-group="${group}"] .tab`);
    tabs.forEach((t) => {
      const f = t.dataset.f;
      const count = f === 'all' ? items.length : items.filter((it) => it.dataset.cat.split(' ').includes(f)).length;
      const ct = document.createElement('span'); ct.className = 'ct'; ct.textContent = count; t.append(ct);
      t.addEventListener('click', () => {
        tabs.forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
        items.forEach((it) => {
          const show = f === 'all' || it.dataset.cat.split(' ').includes(f);
          it.classList.toggle('hide', !show);
          if (show) it.classList.add('in');
        });
        after && after(f);
      });
    });
  }
  setupFilter('journey', $$('.tl-item'));

  const featured = $$('#featured .p-card'), repos = $$('#repos .r-card'), also = $('.also');
  setupFilter('projects', [...featured, ...repos], (f) => {
    const showAlso = f === 'all' || f === 'agentic';
    also.style.display = showAlso ? '' : 'none';
    const anyFeat = featured.some((c) => !c.classList.contains('hide'));
    const anyRepo = repos.some((c) => !c.classList.contains('hide'));
    $('#featured').style.display = anyFeat ? '' : 'none';
    $('#repos').style.display = anyRepo ? '' : 'none';
    $('.sub-head').style.display = anyRepo ? '' : 'none';
    $('#empty').classList.toggle('show', !anyFeat && !anyRepo);
  });

  /* ---------- Project modal ---------- */
  const modal = $('#modal');
  let current = null, lastFocus = null;
  const visibleIds = () => featured.filter((c) => !c.classList.contains('hide')).map((c) => c.dataset.id);
  function fillModal(id) {
    const p = PROJECTS[id]; if (!p) return;
    current = id;
    $('#m-title').textContent = p.title;
    $('#m-sub').textContent = p.sub;
    $('#m-desc').textContent = p.desc;
    $('#m-meta').innerHTML = p.tags.map((t, i) => `<span class="p-tag"${i ? ' style="color:var(--text-2);border-color:var(--line)"' : ''}>${t}</span>`).join('') +
      '<span class="p-lock"><svg><use href="#i-lock"/></svg>Private</span>';
    $('#m-how').innerHTML = p.how.map((h) => `<li>${h}</li>`).join('');
    $('#m-stack').innerHTML = p.stack.map((s) => `<span class="chip">${s}</span>`).join('');
    renderFlow($('#m-flow'), id, true);
    $('.modal-box', modal).scrollTop = 0;
  }
  function openModal(id) {
    lastFocus = document.activeElement;
    fillModal(id);
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lock');
    $('.modal-x', modal).focus();
  }
  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lock');
    lastFocus && lastFocus.focus();
  }
  const go = (d) => { const ids = visibleIds(), i = ids.indexOf(current); fillModal(ids[(i + d + ids.length) % ids.length]); };
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => openModal(b.dataset.open)));
  $$('.p-card .p-flow').forEach((f) => { f.style.cursor = 'pointer'; f.addEventListener('click', () => openModal(f.closest('.p-card').dataset.id)); });
  $$('[data-close]', modal).forEach((b) => b.addEventListener('click', closeModal));
  $('#m-prev').addEventListener('click', () => go(-1));
  $('#m-next').addEventListener('click', () => go(1));
  addEventListener('keydown', (e) => {
    if (!modal.classList.contains('open')) { if (e.key === 'Escape') setMenu(false); return; }
    if (e.key === 'Escape') closeModal();
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'Tab') { // keep focus inside the dialog
      const f = $$('button, a[href], [tabindex]:not([tabindex="-1"])', $('.modal-box', modal));
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Copy buttons ---------- */
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); toast('Copied to clipboard'); }
    catch { toast(b.dataset.copy); }
  }));

  /* ---------- Contact form ---------- */
  const form = $('#contact-form'), status = $('#form-status');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    status.classList.remove('err');
    if (!d.name.trim() || !/^\S+@\S+\.\S+$/.test(d.email) || !d.message.trim()) {
      status.classList.add('err');
      status.textContent = 'Please add your name, a valid email and a message.';
      return;
    }
    const endpoint = form.dataset.endpoint;
    if (endpoint) {
      status.textContent = 'Sending…';
      try {
        const res = await fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(res.status);
        form.reset();
        status.textContent = "Thanks, your message is on its way. I'll get back to you soon.";
      } catch {
        status.classList.add('err');
        status.textContent = `Something went wrong. Please email ${form.dataset.to} directly.`;
      }
      return;
    }
    const subject = d.subject.trim() || `Hello from ${d.name.trim()}`;
    const body = `${d.message.trim()}\n\n${d.name.trim()}\n${d.email.trim()}`;
    window.location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = `Your email app should open with the message ready. If it doesn't, write to ${form.dataset.to}.`;
  });

  /* ---------- Reviews (Supabase) ----------
     Visitors can only insert rows (approved = false) and read rows marked approved.
     Approve a review by ticking "approved" in the Supabase table editor. */
  const rvApp = $('#reviews-app');
  if (rvApp) {
    const SB_URL = (rvApp.dataset.supabaseUrl || '').replace(/\/$/, '');
    const SB_KEY = rvApp.dataset.supabaseKey || '';
    const NOTIFY = rvApp.dataset.notify || '';
    const ready = SB_URL && SB_KEY;
    const sbHeaders = (extra = {}) => {
      const h = { apikey: SB_KEY, ...extra };
      if (!SB_KEY.startsWith('sb_')) h.Authorization = `Bearer ${SB_KEY}`; // legacy anon JWT keys
      return h;
    };
    const star = (on) => `<svg class="${on ? '' : 'off'}"><use href="#i-star"/></svg>`;
    const starsHTML = (n) => [1, 2, 3, 4, 5].map((i) => star(i <= Math.round(n))).join('');
    const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
    const SHOW = 4;
    let all = [], expanded = false;

    const card = (r) => {
      const a = document.createElement('article');
      a.className = 'rv-card panel';
      a.innerHTML = '<div class="rv-top"><div><h3></h3><span class="rv-role"></span></div><span class="rv-stars"></span></div><blockquote></blockquote><span class="rv-date"></span>';
      $('h3', a).textContent = r.name;
      const role = $('.rv-role', a);
      if (r.role) role.textContent = r.role; else role.remove();
      const st = $('.rv-stars', a);
      st.innerHTML = starsHTML(r.rating);
      st.setAttribute('aria-label', `${r.rating} out of 5 stars`);
      $('blockquote', a).textContent = r.message;
      $('.rv-date', a).textContent = fmtDate(r.created_at);
      return a;
    };
    function render() {
      const list = $('#rv-list');
      list.innerHTML = '';
      $('#rv-empty').hidden = all.length > 0;
      $('#rv-summary').hidden = all.length === 0;
      if (!all.length) return;
      const avg = all.reduce((s, r) => s + r.rating, 0) / all.length;
      $('#rv-avg').textContent = avg.toFixed(1);
      $('#rv-avg-stars').innerHTML = starsHTML(avg);
      $('#rv-avg-stars').setAttribute('aria-label', `Average ${avg.toFixed(1)} out of 5`);
      $('#rv-count').textContent = `${all.length} review${all.length === 1 ? '' : 's'}`;
      const navRv = $('#nav-reviews');
      if (navRv) navRv.hidden = false; // show the menu link once there's at least one approved review
      (expanded ? all : all.slice(0, SHOW)).forEach((r) => list.append(card(r)));
      const more = $('#rv-more');
      more.hidden = expanded || all.length <= SHOW;
      more.textContent = `Show all ${all.length} reviews`;
    }
    $('#rv-more').addEventListener('click', () => { expanded = true; render(); });

    async function loadReviews() {
      if (!ready) return;
      try {
        const q = 'select=name,role,rating,message,created_at&approved=eq.true&order=created_at.desc&limit=100';
        const res = await fetch(`${SB_URL}/rest/v1/reviews?${q}`, { headers: sbHeaders() });
        if (!res.ok) throw new Error(res.status);
        all = await res.json();
        render();
      } catch { /* keep the empty state if the database can't be reached */ }
    }
    loadReviews();

    const rvForm = $('#review-form'), rvStatus = $('#rv-status');
    rvForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(rvForm));
      const name = (d.name || '').trim(), role = (d.role || '').trim(), message = (d.message || '').trim();
      const rating = parseInt(d.rating, 10);
      rvStatus.classList.remove('err');
      const fail = (msg) => { rvStatus.classList.add('err'); rvStatus.textContent = msg; };
      if (name.length < 2) return fail('Please add your name.');
      if (!(rating >= 1 && rating <= 5)) return fail('Please pick a rating from 1 to 5 stars.');
      if (message.length < 10) return fail('Please write a few words about working together (10 characters or more).');
      if (d.website) { rvForm.reset(); rvStatus.textContent = 'Thanks! Your review was sent.'; return; } // bot trap
      if (!ready) return fail('Reviews are not connected yet. Please try again later.');
      let last = 0;
      try { last = +localStorage.getItem('rv-last') || 0; } catch {}
      if (Date.now() - last < 60000) return fail('You just sent a review. Please wait a minute before sending another.');

      const btn = $('button[type=submit]', rvForm);
      btn.disabled = true;
      rvStatus.textContent = 'Sending…';
      try {
        const res = await fetch(`${SB_URL}/rest/v1/reviews`, {
          method: 'POST',
          headers: sbHeaders({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
          body: JSON.stringify({ name, role: role || null, rating, message })
        });
        if (!res.ok) throw new Error(res.status);
        try { localStorage.setItem('rv-last', String(Date.now())); } catch {}
        if (NOTIFY) { // email heads-up so the review can be approved
          fetch(NOTIFY, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ _subject: `New review to approve: ${rating}/5 from ${name}`, name, role, rating, message })
          }).catch(() => {});
        }
        rvForm.reset();
        rvStatus.textContent = `Thanks, ${name}. Your review will show up here once I've approved it.`;
      } catch {
        fail('Something went wrong and your review was not sent. Please try again in a moment.');
      } finally {
        btn.disabled = false;
      }
    });
  }

  /* ---------- CV language menu ---------- */
  const cvDl = $('.cv-dl');
  if (cvDl) {
    const cvSum = $('summary', cvDl);
    document.addEventListener('click', (e) => { if (cvDl.open && !cvDl.contains(e.target)) cvDl.open = false; });
    cvDl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && cvDl.open) { e.stopPropagation(); cvDl.open = false; cvSum.focus(); }
    });
    cvDl.addEventListener('focusout', (e) => { if (e.relatedTarget && !cvDl.contains(e.relatedTarget)) cvDl.open = false; });
    $$('.cv-menu a', cvDl).forEach((a) => a.addEventListener('click', () => setTimeout(() => { cvDl.open = false; }, 150)));
  }

  /* ---------- Misc ---------- */
  $('#year').textContent = new Date().getFullYear();
})();

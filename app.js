(() => {
  'use strict';

  const DATA = window.OLYMPIAD_DATA;
  if (!DATA) return;

  const DAY = 86400000;
  const TZ = 5 * 3600000;
  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

  /* ---------- даты ---------- */
  function parseDate(value, endOfDay) {
    if (!value) return NaN;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return Date.parse(value + (endOfDay ? 'T23:59:59+05:00' : 'T00:00:00+05:00'));
    }
    return Date.parse(value);
  }

  function ufaParts(ts) {
    const d = new Date(ts + TZ);
    return {
      y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(),
      h: d.getUTCHours(), min: d.getUTCMinutes(), s: d.getUTCSeconds(), w: d.getUTCDay()
    };
  }

  function sameDay(a, b) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
    const A = ufaParts(a), B = ufaParts(b);
    return A.y === B.y && A.m === B.m && A.d === B.d;
  }

  function isMidnight(ts) {
    if (!Number.isFinite(ts)) return false;
    const p = ufaParts(ts);
    return p.h === 0 && p.min === 0 && p.s === 0;
  }

  function fmtDay(ts) {
    if (!Number.isFinite(ts)) return 'дата уточняется';
    const p = ufaParts(ts);
    return `${p.d} ${MONTHS[p.m]} ${p.y} (${WEEKDAYS[p.w]})`;
  }

  function fmtTime(ts) {
    if (!Number.isFinite(ts)) return '';
    const p = ufaParts(ts);
    return `${String(p.h).padStart(2, '0')}:${String(p.min).padStart(2, '0')}`;
  }

  function fmtShort(ts) {
    if (!Number.isFinite(ts)) return 'дата уточняется';
    const p = ufaParts(ts);
    return `${p.d} ${MONTHS_SHORT[p.m]}`;
  }

  function fmtShortRange(a, b) {
    if (!Number.isFinite(a)) return 'дата уточняется';
    if (!Number.isFinite(b) || sameDay(a, b)) return fmtShort(a);
    const A = ufaParts(a), B = ufaParts(b);
    if (A.y === B.y && A.m === B.m) return `${A.d}–${B.d} ${MONTHS_SHORT[A.m]}`;
    if (A.y === B.y) return `${A.d} ${MONTHS_SHORT[A.m]} – ${B.d} ${MONTHS_SHORT[B.m]}`;
    return `${A.d} ${MONTHS_SHORT[A.m]} ${A.y} – ${B.d} ${MONTHS_SHORT[B.m]} ${B.y}`;
  }

  function fmtRange(a, b) {
    if (!Number.isFinite(a)) return 'дата уточняется';
    if (!Number.isFinite(b) || sameDay(a, b)) return fmtDay(a);
    const A = ufaParts(a), B = ufaParts(b);
    if (A.y === B.y && A.m === B.m) return `${A.d} – ${B.d} ${MONTHS[A.m]} ${A.y}`;
    if (A.y === B.y) return `${A.d} ${MONTHS[A.m]} – ${B.d} ${MONTHS[B.m]} ${A.y}`;
    return `${A.d} ${MONTHS[A.m]} ${A.y} – ${B.d} ${MONTHS[B.m]} ${B.y}`;
  }

  /* Конец «по 7 декабря включительно» хранится как 8 декабря 00:00. */
  function displayEnd(ev) {
    const end = parseDate(ev.end, true);
    if (!Number.isFinite(end)) return NaN;
    const start = parseDate(ev.start);
    if (isMidnight(end) && Number.isFinite(start) && end > start) return end - 1;
    return end;
  }

  function dateText(ev) {
    if (ev.deadline) {
      const end = parseDate(ev.end, true);
      return `До ${fmtDay(end)}, ${fmtTime(end)}${ev.dateNote ? ' · ' + ev.dateNote : ''}`;
    }
    const start = parseDate(ev.start);
    const end = displayEnd(ev);
    let text;
    if (sameDay(start, end)) {
      text = fmtDay(start);
      const p = ufaParts(start);
      if (!ev.allDay && (p.h !== 0 || p.min !== 0)) text += `, ${fmtTime(start)} – ${fmtTime(end)}`;
    } else {
      text = fmtRange(start, end);
    }
    if (ev.dateNote) text += ` · ${ev.dateNote}`;
    return text;
  }

  function plural(n, one, few, many) {
    const n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return few;
    return many;
  }

  function leftText(ts) {
    const diff = ts - Date.now();
    if (!Number.isFinite(diff) || diff <= 0) return 'закрыто';
    const days = Math.floor(diff / DAY);
    if (days === 0) return 'сегодня';
    if (days === 1) return 'завтра';
    return `осталось ${days} ${plural(days, 'день', 'дня', 'дней')}`;
  }

  function fmtLeft(ms) {
    if (ms < 1000) return 'меньше секунды';
    const s = Math.floor(ms / 1000) % 60;
    if (ms < 60000) return `${s} сек`;
    const d = Math.floor(ms / DAY);
    const h = Math.floor(ms / 3600000) % 24;
    const m = Math.floor(ms / 60000) % 60;
    const p = [];
    if (d > 0) p.push(`${d} дн`);
    if (d > 0 || h > 0) p.push(`${h} ч`);
    p.push(`${m} мин`);
    p.push(`${String(s).padStart(2, '0')} сек`);
    return p.join(' ');
  }

  /* ---------- данные и состояние ---------- */
  const byId = {};
  DATA.events.forEach(ev => { byId[ev.id] = ev; });

  const seriesById = {};
  DATA.series.forEach(s => { seriesById[s.id] = s; });

  const subById = {};
  DATA.events.forEach(ev => {
    (ev.subtasks || []).forEach(st => { subById[st.id] = { st, ev }; });
  });

  const CLEAN = /^(?:1|true|yes)$/i.test(new URLSearchParams(location.search).get('clean') || '');

  const STORE_KEY = 'stepan-olymp-tracker-2026-2027';
  let manual = {};
  try { manual = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { manual = {}; }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(manual)); } catch (e) {} }

  /* done: true / false в data.js перебивает всё остальное:
     true — завершено у всех, false — принудительно в работе у всех.
     Если поля нет, статус считается сам. */
  function isSubDone(st) {
    if (st.done === true) return true;
    if (st.done === false) return false;
    if (Object.prototype.hasOwnProperty.call(manual, st.id)) return !!manual[st.id];
    return !!st.result;
  }

  function isDone(ev) {
    if (ev.done === true) return true;
    if (ev.done === false) return false;
    if (Object.prototype.hasOwnProperty.call(manual, ev.id)) return !!manual[ev.id];
    if (ev.result || (ev.results && ev.results.length)) return true;
    if (ev.subtasks && ev.subtasks.length && ev.subtasks.every(isSubDone)) return true;
    const end = parseDate(ev.end, true);
    return Number.isFinite(end) && Date.now() >= end;
  }

  /* Статус задан в data.js — галочку в браузере трогать нельзя. */
  function isLocked(item) { return item.done === true || item.done === false; }

  function eventLive(ev) {
    const now = Date.now();
    const start = parseDate(ev.start);
    const end = parseDate(ev.end, true);
    if (!Number.isFinite(end)) return false;
    if (ev.deadline) return now < end;
    return Number.isFinite(start) && now >= start && now < end;
  }

  function resultsOf(ev) {
    if (ev.results && ev.results.length) return ev.results;
    return ev.result ? [ev.result] : [];
  }

  function hasResult(ev) { return resultsOf(ev).length > 0; }

  function effectiveOn(key) {
    if (byId[key]) return isDone(byId[key]);
    if (subById[key]) return isSubDone(subById[key].st);
    return false;
  }

  function toggle(key) {
    if (byId[key] && isLocked(byId[key])) return;
    if (subById[key] && isLocked(subById[key].st)) return;
    manual[key] = !effectiveOn(key);
    save();
    refresh();
  }

  /* ---------- разметка ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  const ARROW = '<svg class="arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6"/></svg>';
  const ICON_DATE = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.25"/><path d="M8 4.75V8l2.1 1.4"/></svg>';
  const ICON_CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="tick" d="m3.2 8.6 3.1 3.1 6.5-7.3"/></svg>';
  const ICON_RESULT = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="9.5" r="3.75"/><path d="M5.6 2.5 7 5.8M10.4 2.5 9 5.8"/></svg>';
  const ICON_COMMENT = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 2.5h7a2.25 2.25 0 0 1 2.25 2.25v3.5A2.25 2.25 0 0 1 11.5 10.5H8.2l-2.6 2.5v-2.5H4.5a2.25 2.25 0 0 1-2.25-2.25v-3.5A2.25 2.25 0 0 1 4.5 2.5Z"/><path d="M5.5 5.5h5M5.5 7.75h3.2"/></svg>';

  function badgeHtml(ev) {
    if (!ev.badge) return '';
    return `<span class="badge ${ev.badge.tone || 'blue'}">${esc(ev.badge.text)}</span>`;
  }

  function stageState(st) {
    const linked = st.eventId ? byId[st.eventId] : null;
    const start = parseDate(linked ? linked.start : st.start);
    const rawEnd = parseDate(linked ? linked.end : st.end, true);
    const end = Number.isFinite(rawEnd) ? rawEnd : (Number.isFinite(start) ? start + DAY : NaN);
    const now = Date.now();
    if (linked) {
      if (isDone(linked)) return 'done';
      if (linked.done === false) return eventLive(linked) ? 'live' : 'future';
      if (eventLive(linked)) return 'live';
    }
    if (st.done === true) return 'done';
    if (Number.isFinite(end) && now > end) return 'done';
    if (Number.isFinite(start) && Number.isFinite(end) && now >= start && now <= end) return 'live';
    return 'future';
  }

  function stagesHtml(ev) {
    const series = ev.series ? seriesById[ev.series] : null;
    if (!series || series.stages.length < 2) return '';
    let nextMarked = false;
    const items = series.stages.map(st => {
      let state = stageState(st);
      if (state === 'future' && !nextMarked) { state = 'next'; nextMarked = true; }
      const linked = st.eventId ? byId[st.eventId] : null;
      const start = parseDate(linked ? linked.start : st.start);
      const end = linked ? displayEnd(linked) : parseDate(st.end, true);
      let date = 'дата уточняется';
      if (Number.isFinite(start)) {
        date = Number.isFinite(end) && !sameDay(start, end) ? fmtShortRange(start, end) : fmtShort(start);
      }
      const current = st.eventId === ev.id ? ' current' : '';
      return `<li class="stage ${state}${current}"><span class="stage-dot"></span><span class="stage-name">${esc(st.label)}</span><span class="stage-date">${date}</span></li>`;
    });
    return `<div class="stages" aria-label="Этапы: ${esc(series.name)}"><ol>${items.join('')}</ol></div>`;
  }

  function subtasksHtml(ev) {
    if (!ev.subtasks || !ev.subtasks.length) return '';
    const rows = ev.subtasks.map(st => {
      const on = isSubDone(st);
      const locked = isLocked(st);
      return `<div class="subtask${on ? ' done' : ''}${locked ? ' locked' : ''}">
        <button class="check check-sm${on ? ' on' : ''}" type="button" role="checkbox" aria-checked="${on}" data-check="${st.id}" aria-label="Отметить: ${esc(st.label)}"${locked ? ' disabled title="Статус задан в data.js"' : ''}>${ICON_CHECK}</button>
        <div class="st-text">
          <div class="st-label">${esc(st.label)}</div>
          ${st.meta ? `<div class="st-meta">${esc(st.meta)}</div>` : ''}
        </div>
      </div>`;
    }).join('');
    return `<div class="subtasks">${rows}</div>`;
  }

  function resultTone(r) {
    if (r.status === 'winner') return 'win';
    if (r.status === 'prize') return 'prize';
    if (r.status === 'failed') return 'fail';
    return 'part';
  }

  function resultLine(r) {
    const parts = [];
    if (r.label) parts.push(r.label);
    if (r.score != null) parts.push(`${r.score}${r.max != null ? '/' + r.max : ''} б.`);
    if (r.place != null) parts.push(`${r.place} место${r.of ? ' из ' + r.of : ''}`);
    return parts.join(' · ') || 'Участие';
  }

  function commentOf(r) {
    const c = r && r.comment;
    if (!c) return null;
    if (typeof c === 'string') {
      const text = c.trim();
      return text ? { text, image: '', alt: '' } : null;
    }
    if (typeof c !== 'object') return null;
    const text = c.text != null ? String(c.text).trim() : '';
    const image = !CLEAN && c.image != null ? String(c.image).trim() : '';
    if (!text && !image) return null;
    return { text, image, alt: c.alt != null ? String(c.alt) : '' };
  }

  /* Картинки комментариев лежат в папке assets рядом с index.html.
     В data.js можно писать просто имя файла или путь внутри assets. */
  function commentImageSrc(value) {
    const src = String(value == null ? '' : value).trim();
    if (!src) return '';
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(src)) return src;
    const clean = src.replace(/\\/g, '/').replace(/^(?:\.{1,2}\/|\/)+/, '');
    if (!clean) return '';
    if (/^assets\//i.test(clean)) return 'assets/' + clean.slice(7);
    return 'assets/' + clean;
  }

  function commentItemHtml(r, showSubject) {
    const c = commentOf(r);
    if (!c) return '';
    const image = commentImageSrc(c.image);
    const alt = c.alt || (c.text ? 'Изображение к комментарию' : 'Изображение к результату');
    return `<div class="comment-item">
      ${showSubject && r.subject ? `<span class="comment-subject">${esc(r.subject)}</span>` : ''}
      ${c.text ? `<p class="comment-text">${esc(c.text)}</p>` : ''}
      ${image ? `<figure class="comment-media"><img class="comment-img" src="${esc(image)}" alt="${esc(alt)}" loading="lazy" decoding="async"></figure>` : ''}
    </div>`;
  }

  let commentSeq = 0;

  function resultsHtml(ev) {
    const list = resultsOf(ev);
    if (list.length) {
      const rows = list.map(r => {
        const meta = [];
        if (r.published) meta.push(esc(fmtDay(parseDate(r.published))));
        if (r.url) meta.push(`<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">результаты</a>`);
        return `<div class="result-row">
          ${r.subject ? `<span class="result-subject">${esc(r.subject)}</span>` : ''}
          <div class="result-title">${esc(resultLine(r))}</div>
          ${meta.length ? `<div class="result-meta">${meta.join(' · ')}</div>` : ''}
        </div>`;
      }).join('');

      const blockClass = `result ${resultTone(list[0])}`;
      const comments = list.filter(r => commentOf(r));
      if (!comments.length) {
        return `<div class="${blockClass}">${ICON_RESULT}<div class="result-body">${rows}</div></div>`;
      }

      const cid = 'result-comment-' + (++commentSeq);
      const items = comments.map(r => commentItemHtml(r, list.length > 1)).join('');
      const label = comments.length > 1 ? 'Комментарии к результату' : 'Комментарий к результату';
      return `<div class="result-block">
        <div class="${blockClass}">
          ${ICON_RESULT}
          <div class="result-body">${rows}</div>
          <button class="comment-toggle" type="button" data-comment-toggle aria-expanded="false" aria-controls="${cid}" aria-label="${label}" title="${label}">${ICON_COMMENT}</button>
        </div>
        <div class="comment-panel" id="${cid}" aria-hidden="true">
          <div class="comment-panel-inner"><div class="comment-card">${items}</div></div>
        </div>
      </div>`;
    }
    const end = parseDate(ev.end, true);
    if (isDone(ev) && (ev.done === true || (Number.isFinite(end) && Date.now() >= end))) {
      return `<div class="result">${ICON_RESULT}<div class="result-body">
        <div class="result-title">Результат ожидается</div>
        <div class="result-meta">Этап отмечен завершённым — результат пока не добавлен в data.js</div>
      </div></div>`;
    }
    return '';
  }

  function linksHtml(item) {
    if (!item.links || !item.links.length) return '';
    return item.links.map(l => `<a class="btn" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ${ARROW}</a>`).join('');
  }

  function footnoteText(ev, series) {
    if (!series) return '';
    const idx = series.stages.findIndex(s => s.eventId === ev.id);
    if (idx === -1) return '';
    const next = series.stages[idx + 1];
    if (!next) return 'Финальный этап серии';
    const start = parseDate(next.start);
    if (!Number.isFinite(start)) return `Следующий этап: ${next.label} · дата уточняется`;
    const end = parseDate(next.end, true);
    const when = Number.isFinite(end) && !sameDay(start, end) ? fmtShortRange(start, end) : fmtShort(start);
    return `Следующий этап: ${next.label} · ${when}`;
  }

  function cardHtml(ev) {
    const series = ev.series ? seriesById[ev.series] : null;
    const org = ev.org || (series && series.org) || '';
    const done = isDone(ev);
    const locked = isLocked(ev);
    const live = !done && eventLive(ev);
    const liveLabel = ev.deadline ? 'окно открыто' : 'идёт сейчас';
    const foot = footnoteText(ev, series);
    const noAdvance = ev.advance === false && !!foot;
    return `<article class="card olymp${done ? ' done' : ''}" data-id="${ev.id}">
      <div class="o-head">
        <button class="check${done ? ' on' : ''}" type="button" role="checkbox" aria-checked="${done}" data-check="${ev.id}" aria-label="Отметить выполненным: ${esc(ev.title)}"${locked ? ' disabled title="Статус задан в data.js"' : ''}>${ICON_CHECK}</button>
        <h3 class="o-title">${esc(ev.title)}</h3>
        ${badgeHtml(ev)}
      </div>
      <div class="o-meta">
        <span class="datechip">${ICON_DATE}${esc(dateText(ev))}</span>
        ${org ? `<span class="org">${esc(org)}</span>` : ''}
        ${live ? `<span class="live-now"><span class="dot"></span>${liveLabel}</span>` : ''}
        ${done ? '<span class="done-now">пройдено ✓</span>' : ''}
      </div>
      ${stagesHtml(ev)}
      <div class="o-desc">${(ev.desc || []).map(p => `<p>${p}</p>`).join('')}</div>
      ${subtasksHtml(ev)}
      ${resultsHtml(ev)}
      <div class="o-foot">
        <p class="footnote${noAdvance ? ' no-advance' : ''}">${esc(foot)}${noAdvance ? '<span class="sr-only"> — не прохожу на следующий этап</span>' : ''}</p>
        <div class="foot-links">${linksHtml(ev)}</div>
      </div>
    </article>`;
  }

  const els = {
    activeCards: document.getElementById('activeCards'),
    activeCount: document.getElementById('activeCount'),
    archiveSection: document.getElementById('archiveSection'),
    archiveCards: document.getElementById('archiveCards'),
    archiveCount: document.getElementById('archiveCount'),
    deadlineList: document.getElementById('deadlineList'),
    heroStats: document.getElementById('heroStats'),
    progressLabel: document.getElementById('progressLabel'),
    progressPct: document.getElementById('progressPct'),
    progressFill: document.getElementById('progressFill'),
    progressTrack: document.getElementById('progressTrack'),
    pill: document.getElementById('livePill'),
    cdLabel: document.getElementById('cdLabel'),
    cdTime: document.getElementById('cdTime'),
    cdAlso: document.getElementById('cdAlso'),
    resetBtn: document.getElementById('resetBtn'),
    seasonLabel: document.getElementById('seasonLabel'),
    updatedLabel: document.getElementById('updatedLabel')
  };

  function nextAt(ev) {
    const now = Date.now();
    const start = parseDate(ev.start);
    const end = parseDate(ev.end, true);
    if (ev.deadline) return end;
    if (Number.isFinite(start) && now < start) return start;
    return end;
  }

  function renderCards() {
    const active = DATA.events.filter(ev => !isDone(ev)).sort((a, b) => nextAt(a) - nextAt(b));
    const archive = DATA.events.filter(isDone).sort((a, b) => parseDate(b.end, true) - parseDate(a.end, true));

    els.activeCards.innerHTML = active.length
      ? active.map(cardHtml).join('')
      : '<div class="card empty">Будущих олимпиад нет — всё отмечено.</div>';
    els.activeCount.textContent = `${active.length} в работе`;

    els.archiveCards.innerHTML = archive.map(cardHtml).join('');
    els.archiveSection.hidden = archive.length === 0;
    els.archiveCount.textContent = `${archive.length} ${plural(archive.length, 'этап', 'этапа', 'этапов')}`;
    syncNav();
  }

  function deadlineTs(d) { return parseDate(d.deadline); }

  function deadlineRank(d, now) {
    const ts = deadlineTs(d);
    if (Number.isFinite(ts) && ts > now) return 0;
    if (!Number.isFinite(ts)) return 1;
    return 2;
  }

  function deadlineHtml(d, now) {
    const ts = deadlineTs(d);
    const closed = Number.isFinite(ts) && now > ts;
    const dateLabel = Number.isFinite(ts) ? `До ${fmtDay(ts)}` : d.dateLabel;
    const chip = closed
      ? '<span class="deadline-chip closed">закрыто</span>'
      : Number.isFinite(ts)
        ? `<span class="deadline-chip${ts - now < 7 * DAY ? ' soon' : ''}">${leftText(ts)}</span>`
        : '';
    return `<div class="r-row${closed ? ' closed' : ''}">
      <div class="r-when">
        <div class="r-date">${esc(dateLabel)}</div>
        ${d.dateNote ? `<div class="r-note">${esc(d.dateNote)}</div>` : ''}
        ${chip}
      </div>
      <div class="r-main">
        <div class="r-name">${esc(d.title)}</div>
        <div class="r-desc">${esc(d.desc)}</div>
      </div>
      <div class="r-links">${linksHtml(d)}</div>
    </div>`;
  }

  function renderDeadlines() {
    const now = Date.now();
    const items = DATA.deadlines.slice().sort((a, b) => {
      const ra = deadlineRank(a, now), rb = deadlineRank(b, now);
      if (ra !== rb) return ra - rb;
      const ta = deadlineTs(a), tb = deadlineTs(b);
      if (ra === 0) return ta - tb;
      if (ra === 2) return tb - ta;
      return 0;
    });
    els.deadlineList.innerHTML = items.map(d => deadlineHtml(d, now)).join('');
  }

  function renderStats(now) {
    const all = DATA.events.flatMap(resultsOf);
    const wins = all.filter(r => r.status === 'winner').length;
    const prizes = all.filter(r => r.status === 'prize').length;
    const awaiting = DATA.events.filter(ev => {
      const end = parseDate(ev.end, true);
      const finished = ev.done === true || (Number.isFinite(end) && now >= end);
      return isDone(ev) && !hasResult(ev) && finished;
    }).length;
    const chips = [];
    if (wins) chips.push(`<span class="stat-chip win">${wins} ${plural(wins, 'победа', 'победы', 'побед')}</span>`);
    if (prizes) chips.push(`<span class="stat-chip prize">${prizes} ${plural(prizes, 'призёр', 'призёра', 'призёров')}</span>`);
    if (awaiting) chips.push(`<span class="stat-chip">${awaiting} ${plural(awaiting, 'ожидает', 'ожидают', 'ожидают')} результата</span>`);
    els.heroStats.innerHTML = chips.join('');
    els.heroStats.hidden = chips.length === 0;
  }

  function renderCandidates(now) {
    const list = [];
    DATA.events.forEach(ev => {
      if (isDone(ev)) return;
      const start = parseDate(ev.start);
      const end = parseDate(ev.end, true);
      if (!Number.isFinite(end)) return;
      if (ev.deadline) {
        if (now < end) list.push({ ev, mode: 'deadline', at: end });
        return;
      }
      if (Number.isFinite(start) && now < start) list.push({ ev, mode: 'before', at: start });
      else if (now < end) list.push({ ev, mode: 'live', at: end });
    });
    DATA.deadlines.forEach(d => {
      const ts = parseDate(d.deadline);
      if (Number.isFinite(ts) && now < ts) list.push({ deadline: d, mode: 'registration', at: ts });
    });
    list.sort((a, b) => a.at - b.at || ((a.mode === 'live') - (b.mode === 'live')));

    const primary = list[0];
    const also = list.filter(c => c !== primary && (c.mode === 'live' || c.mode === 'deadline'));
    els.cdAlso.hidden = also.length === 0;
    els.cdAlso.textContent = also.length
      ? 'Открыто сейчас: ' + also.map(c => `${c.ev.short} — до ${fmtShort(displayEnd(c.ev))}`).join(' · ')
      : '';

    if (!primary) {
      els.pill.classList.add('idle');
      els.pill.classList.remove('soon');
      const allDone = DATA.events.every(isDone);
      els.pill.title = allDone ? 'Все этапы отмечены выполненными' : 'Будущих ключевых дат нет';
      els.cdLabel.textContent = allDone ? 'Все этапы отмечены' : 'Ключевые даты сезона';
      els.cdTime.textContent = allDone ? `${DATA.events.length} из ${DATA.events.length} ✓` : 'всё закрыто ✓';
      return;
    }

    els.pill.classList.remove('idle');
    els.pill.classList.toggle('soon', primary.at - now < DAY);

    if (primary.mode === 'registration') {
      els.cdLabel.textContent = primary.deadline.cdLabel || `До регистрации · ${primary.deadline.short}`;
      els.cdTime.textContent = fmtLeft(primary.at - now);
      els.pill.title = `${primary.deadline.title} · до ${fmtDay(primary.at)}, ${fmtTime(primary.at)}`;
    } else if (primary.mode === 'before') {
      els.cdLabel.textContent = `До старта · ${primary.ev.short}`;
      els.cdTime.textContent = fmtLeft(primary.at - now);
      els.pill.title = `${primary.ev.title} · ${fmtDay(primary.at)}`;
    } else if (primary.mode === 'live') {
      els.cdLabel.textContent = `${primary.ev.short} — идёт`;
      els.cdTime.textContent = `ещё ${fmtLeft(primary.at - now)}`;
      els.pill.title = primary.ev.title;
    } else {
      els.cdLabel.textContent = `До дедлайна · ${primary.ev.short}`;
      els.cdTime.textContent = fmtLeft(primary.at - now);
      els.pill.title = primary.ev.title;
    }
  }

  function renderHeader() {
    const now = Date.now();
    const total = DATA.events.length;
    const done = DATA.events.filter(isDone).length;
    const percent = Math.round(done / total * 100);
    els.progressLabel.textContent = `Пройдено: ${done} из ${total}`;
    els.progressPct.textContent = `${percent}%`;
    els.progressFill.style.width = `${percent}%`;
    els.progressTrack.setAttribute('aria-valuenow', String(percent));
    renderCandidates(now);
  }

  function signature() {
    return DATA.events.map(ev => `${ev.id}:${isDone(ev) ? 1 : 0}:${eventLive(ev) ? 1 : 0}`).join('|');
  }

  let lastSig = '';
  let lastMinute = -1;

  function refresh() {
    renderCards();
    renderDeadlines();
    renderHeader();
    renderStats(Date.now());
    lastSig = signature();
    lastMinute = Math.floor(Date.now() / 60000);
  }

  function tick() {
    renderHeader();
    const minute = Math.floor(Date.now() / 60000);
    if (minute !== lastMinute) { lastMinute = minute; renderDeadlines(); }
    const sig = signature();
    if (sig !== lastSig) {
      lastSig = sig;
      renderCards();
      renderStats(Date.now());
    }
  }

  const BOUNDS = [];
  DATA.events.forEach(ev => {
    const s = parseDate(ev.start), e = parseDate(ev.end, true);
    if (Number.isFinite(s)) BOUNDS.push(s);
    if (Number.isFinite(e)) BOUNDS.push(e);
  });
  DATA.deadlines.forEach(d => {
    const t = parseDate(d.deadline);
    if (Number.isFinite(t)) BOUNDS.push(t);
  });
  BOUNDS.sort((a, b) => a - b);

  let timer = null;
  function schedule() {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = Date.now();
    const toSecond = 1000 - (now % 1000);
    const nextBound = BOUNDS.find(t => t > now);
    const delay = Math.min(toSecond, nextBound === undefined ? Infinity : nextBound - now + 80);
    timer = setTimeout(() => { tick(); schedule(); }, delay + 20);
  }

  /* ---------- навигация по разделам ---------- */
  const mqMobile = window.matchMedia('(max-width: 720px)');
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const NAV = [
    { key: 'active', section: document.getElementById('activeSection') },
    { key: 'archive', section: document.getElementById('archiveSection') },
    { key: 'reserve', section: document.getElementById('reserveSection') }
  ];
  const bottomNav = document.getElementById('bottomNav');
  const dotNav = document.getElementById('dotNav');
  const bottomBtns = bottomNav ? Array.from(bottomNav.querySelectorAll('.bn-item')) : [];
  const dotLinks = dotNav ? Array.from(dotNav.querySelectorAll('.dot-link')) : [];
  let mobileView = '';
  let desktopActive = '';

  function navItem(key) {
    const it = NAV.find(n => n.key === key);
    return it && it.section && !it.section.hidden ? it : null;
  }

  function scrollToSection(sec) {
    if (!sec) return;
    const top = sec.getBoundingClientRect().top + window.scrollY - 14;
    window.scrollTo({ top: Math.max(0, top), behavior: mqReduce.matches ? 'auto' : 'smooth' });
  }

  function applyMobileView(key, opts) {
    opts = opts || {};
    let item = navItem(key);
    if (!item) { key = 'active'; item = navItem(key); }
    if (!item) return;
    const root = document.documentElement;
    const changed = mobileView !== key || root.dataset.view !== key;
    mobileView = key;
    root.dataset.view = key;

    if (opts.open && item.section && !item.section.open) item.section.open = true;

    const visible = NAV.filter(n => n.section && !n.section.hidden);
    const idx = Math.max(0, visible.findIndex(n => n.key === key));
    if (bottomNav) {
      if (!opts.animate) bottomNav.classList.add('is-instant');
      bottomNav.style.setProperty('--count', String(visible.length));
      bottomNav.style.setProperty('--idx', String(idx));
      if (!opts.animate) {
        void bottomNav.offsetWidth;
        bottomNav.classList.remove('is-instant');
      }
    }
    bottomBtns.forEach(b => {
      if (b.dataset.tab === key) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });

    if (opts.scroll && item.section) scrollToSection(item.section);

    if (opts.animate && changed && item.section && !mqReduce.matches && item.section.animate) {
      item.section.animate(
        [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 340, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
    }
  }

  function applyDesktopActive(key) {
    if (!navItem(key)) {
      const first = NAV.find(n => n.section && !n.section.hidden);
      key = first ? first.key : 'active';
    }
    if (key === desktopActive) return;
    desktopActive = key;
    dotLinks.forEach(a => {
      const on = a.dataset.tab === key;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }

  function updateSpy() {
    if (mqMobile.matches) return;
    const items = NAV.filter(n => n.section && !n.section.hidden);
    if (!items.length) return;
    const probe = window.innerHeight * 0.36;
    let key = items[0].key;
    for (const it of items) {
      if (it.section.getBoundingClientRect().top <= probe) key = it.key;
    }
    const doc = document.documentElement;
    if (window.innerHeight + window.scrollY >= doc.scrollHeight - 4) key = items[items.length - 1].key;
    applyDesktopActive(key);
  }

  function keyFromHash() {
    const id = (location.hash || '').replace(/^#/, '');
    if (!id) return '';
    const it = NAV.find(n => n.section && n.section.id === id);
    return it && navItem(it.key) ? it.key : '';
  }

  function syncNav() {
    if (!bottomNav || !dotNav) return;
    NAV.forEach(it => {
      if (!it.section) return;
      const show = !it.section.hidden;
      bottomBtns.forEach(b => { if (b.dataset.tab === it.key) b.hidden = !show; });
      dotLinks.forEach(a => { if (a.dataset.tab === it.key) a.hidden = !show; });
    });
    bottomNav.hidden = false;
    dotNav.hidden = false;

    const root = document.documentElement;
    if (mqMobile.matches) {
      if (!root.dataset.view) {
        const hashKey = keyFromHash();
        applyMobileView(hashKey || 'active', { open: !!hashKey });
      } else {
        applyMobileView(mobileView, { animate: false });
      }
    } else {
      if (root.dataset.view) delete root.dataset.view;
      updateSpy();
    }
  }

  function onBreakpoint() {
    const root = document.documentElement;
    if (mqMobile.matches) {
      applyMobileView(desktopActive || keyFromHash() || 'active', { animate: false });
    } else {
      if (root.dataset.view) delete root.dataset.view;
      desktopActive = '';
      updateSpy();
    }
  }

  if (mqMobile.addEventListener) mqMobile.addEventListener('change', onBreakpoint);
  else if (mqMobile.addListener) mqMobile.addListener(onBreakpoint);

  bottomBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.tab;
      if (!navItem(key)) return;
      const same = mobileView === key && document.documentElement.dataset.view === key;
      applyMobileView(key, { animate: !same, scroll: true, open: true });
    });
  });

  dotLinks.forEach(link => {
    link.addEventListener('click', e => {
      if (mqMobile.matches) return;
      const item = navItem(link.dataset.tab);
      if (!item) { e.preventDefault(); return; }
      e.preventDefault();
      if (!item.section.open) item.section.open = true;
      applyDesktopActive(item.key);
      scrollToSection(item.section);
    });
  });

  let spyRaf = 0;
  function requestSpy() {
    if (mqMobile.matches || spyRaf) return;
    spyRaf = requestAnimationFrame(() => { spyRaf = 0; updateSpy(); });
  }
  window.addEventListener('scroll', requestSpy, { passive: true });
  window.addEventListener('resize', requestSpy, { passive: true });

  /* ---------- события ---------- */
  document.addEventListener('click', e => {
    const commentBtn = e.target.closest('[data-comment-toggle]');
    if (commentBtn) {
      const panel = document.getElementById(commentBtn.getAttribute('aria-controls'));
      if (!panel) return;
      const open = commentBtn.getAttribute('aria-expanded') !== 'true';
      commentBtn.setAttribute('aria-expanded', String(open));
      panel.classList.toggle('open', open);
      panel.setAttribute('aria-hidden', String(!open));
      return;
    }
    const row = e.target.closest('.subtask');
    if (row && !e.target.closest('.check')) {
      const b = row.querySelector('[data-check]');
      if (b) toggle(b.dataset.check);
      return;
    }
    const btn = e.target.closest('[data-check]');
    if (btn) {
      e.preventDefault();
      toggle(btn.dataset.check);
    }
  });

  document.addEventListener('error', e => {
    const img = e.target;
    if (!img || !img.classList || !img.classList.contains('comment-img')) return;
    const media = img.closest('.comment-media');
    if (media) media.hidden = true;
    const item = img.closest('.comment-item');
    if (item && !item.querySelector('.comment-text')) item.hidden = true;
    const panel = img.closest('.comment-panel');
    if (panel && !panel.querySelector('.comment-item:not([hidden])')) {
      panel.hidden = true;
      const block = panel.closest('.result-block');
      const btn = block && block.querySelector('[data-comment-toggle]');
      if (btn) btn.hidden = true;
    }
  }, true);

  els.resetBtn.addEventListener('click', () => {
    if (!confirm('Сбросить ручные отметки? Этапы, которые уже прошли, останутся отмеченными.')) return;
    manual = {};
    save();
    refresh();
  });

  window.addEventListener('storage', ev => {
    if (ev.key !== STORE_KEY) return;
    try { manual = ev.newValue ? JSON.parse(ev.newValue) : {}; } catch (e) { manual = {}; }
    refresh();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTimeout(timer);
    else { tick(); schedule(); }
  });

  /* ---------- старт ---------- */
  document.title = `План олимпиад — Степан · Сезон ${DATA.season}`;
  els.seasonLabel.textContent = DATA.season;
  els.updatedLabel.textContent = fmtDay(parseDate(DATA.updated));
  refresh();
  schedule();
})();

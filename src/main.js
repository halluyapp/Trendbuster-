import data from './data.json';
import '@fontsource-variable/manrope';
import '@fontsource-variable/space-grotesk';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import './style.css';

const app = document.querySelector('#app');
const group = data.group;
const state = {
  screen: 'intro',
  viewer: data.members.find((member) => member.name === 'darasimi ⛓️') ?? data.members[0],
  selected: data.members.find((member) => member.name === 'darasimi ⛓️') ?? data.members[0],
  slide: 0,
  search: '',
};
const totalSlides = 15;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const icon = (name) => {
  const icons = {
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5m7 7-7-7 7-7"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.3"/><path d="m16 16 4.2 4.2"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.5-4.5m-7.5 7 7.5 4.5"/></svg>',
  };
  return icons[name] ?? '';
};

const esc = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const num = (value) => new Intl.NumberFormat('en-US').format(value ?? 0);
const formatHour = (hour) => `${String(hour % 12 || 12).padStart(2, '0')}:00 ${hour < 12 ? 'AM' : 'PM'}`;
const identityCopy = (member, self, rest = '') => self ? `You${rest}` : `${esc(member.name)}${rest}`;
const findMember = (name) => data.members.find((member) => member.name === name) ?? data.members[0];

function transition(render) {
  if (!document.startViewTransition || reduceMotion) {
    app.classList.add('is-transitioning');
    window.setTimeout(() => {
      render();
      app.classList.remove('is-transitioning');
    }, reduceMotion ? 0 : 110);
    return;
  }
  document.startViewTransition(() => render());
}

function render() {
  if (state.screen === 'intro') app.innerHTML = introScreen();
  if (state.screen === 'picker') app.innerHTML = pickerScreen();
  if (state.screen === 'story') app.innerHTML = storyScreen();
  bindScreen();
  requestAnimationFrame(() => {
    app.querySelector('.screen')?.classList.add('is-visible');
    animateCounts();
    animateCharts();
  });
}

function introScreen() {
  return `
    <main class="screen intro-screen">
      <div class="ambient ambient-one"></div><div class="ambient ambient-two"></div>
      <div class="film-grain"></div>
      <header class="site-mark"><span class="mark-symbol">T<span>·</span></span><span>TRENDBUSTER <b>’26</b></span><span class="mark-rule"></span><span class="mark-season">GROUP CHAT ARCHIVE</span></header>
      <div class="intro-layout">
        <section class="intro-copy">
          <p class="eyebrow"><span class="live-dot"></span> SEPTEMBER — DECEMBER 2026 <span class="eyebrow-rule"></span> THE GROUP RECAP</p>
          <h1 class="hero-title"><span>THE YEAR</span><span>WE LOST</span><em>THE PLOT<span class="title-period">.</span></em></h1>
          <p class="hero-description">One group chat.<br><strong>81,712 messages.</strong><br>Absolutely no script.</p>
          <button class="button button-lime" id="begin-story"><span>ENTER THE STORY</span>${icon('arrow')}</button>
          <p class="hero-footnote">A living archive of the group’s loudest moments.</p>
        </section>
        <div class="intro-art" aria-hidden="true">
          <div class="art-orbit orbit-one"></div><div class="art-orbit orbit-two"></div>
          <div class="art-core"><span class="core-dot"></span><span class="core-label">PLOT<br>STATUS</span><b>?</b></div>
          <svg class="plot-line" viewBox="0 0 640 540" fill="none"><path class="plot-shadow" d="M22 360C92 349 49 209 144 215c88 6 29 153 128 134 101-20 10-220 116-203 92 15 28 214 132 184 66-19 50-96 105-118"/><path class="plot-stroke" d="M22 360C92 349 49 209 144 215c88 6 29 153 128 134 101-20 10-220 116-203 92 15 28 214 132 184 66-19 50-96 105-118"/></svg>
          <span class="art-note note-one">NOT A DRILL</span><span class="art-note note-two">09.05 — 12.16</span>
          <div class="floating-stamp stamp-one">NO<br>CONTEXT</div><div class="floating-stamp stamp-two">PLOT<br>TWIST</div>
          <span class="orbit-star star-a">✳</span><span class="orbit-star star-b">✦</span>
        </div>
      </div>
      <footer class="intro-footer"><span>AN UNOFFICIAL GROUP CHAT YEARBOOK</span><span class="footer-center-line"></span><span>SCROLL AT YOUR OWN RISK <i>↘</i></span></footer>
      <div class="edge-index">01 <span>/</span> 17</div>
    </main>`;
}

function matchingMembers(query) {
  const value = query.trim().toLocaleLowerCase();
  if (!value) return data.members.slice(0, 7);
  const digits = value.replace(/\D/g, '');
  return data.members.filter((member) => {
    const nameMatch = member.name.toLocaleLowerCase().includes(value);
    const numberMatch = member.isNumberLabel && digits.length >= 3 && member.numberTail.endsWith(digits.slice(-4));
    return nameMatch || numberMatch;
  }).slice(0, 12);
}

function pickerScreen() {
  const members = matchingMembers(state.search);
  const resultMarkup = members.length ? members.map((member, index) => `
      <button class="member-option ${state.selected?.id === member.id ? 'is-selected' : ''}" data-member="${esc(member.id)}" type="button">
        <span class="member-avatar avatar-${index % 6}">${member.isNumberLabel ? '#' : esc(member.name.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 1).toUpperCase() || 'T')}</span>
        <span class="member-option-name">${esc(member.name)}${member.isNumberLabel ? '<small>WhatsApp number label</small>' : ''}</span>
        <span class="member-check">${state.selected?.id === member.id ? '✓' : icon('chevron')}</span>
      </button>`).join('') : '<div class="no-results"><span>NO MATCH IN THE EXPORT</span><p>Try the exact WhatsApp name or the last digits of a number label.</p></div>';
  const selected = state.selected;
  return `
    <main class="screen picker-screen">
      <div class="ambient ambient-picker"></div><div class="film-grain"></div>
      <header class="subpage-header"><button class="wordmark" data-action="back-intro"><span class="mark-symbol">T<span>·</span></span>TRENDBUSTER <b>’26</b></button><span class="header-step">THE SETUP <i>01—02</i></span></header>
      <section class="picker-layout">
        <div class="picker-intro">
          <div class="step-kicker"><span>FIRST, PICK YOUR CHARACTER</span><span class="kicker-dash"></span></div>
          <h1>WHO’S IN<br><em>THE PLOT?</em></h1>
          <p>Choose the WhatsApp name or number label you want to view. The numbers and rankings stay true to the export; the narration shifts to <i>you</i>.</p>
          <div class="picker-note"><span class="note-icon">↳</span><span>Searching by number? Use the number label or its last four digits. Full phone numbers are never shown on the wrap.</span></div>
        </div>
        <div class="picker-panel">
          <div class="search-wrap">${icon('search')}<input id="member-search" type="search" value="${esc(state.search)}" placeholder="Search name or number" autocomplete="off" aria-label="Search member name or number"><kbd>⌘ K</kbd></div>
          <div class="list-heading"><span>THE CAST OF THE EXPORT</span><span>${data.members.length} LABELS</span></div>
          <div class="member-list" id="member-list">${resultMarkup}</div>
          <div class="picker-panel-footer"><span class="selected-preview"><span class="selected-mini-dot"></span>${selected ? `SELECTED · ${esc(selected.name)}` : 'CHOOSE YOUR NAME'}</span><button class="button button-lime button-continue" id="continue-view" ${selected ? '' : 'disabled'}>CONTINUE AS ${selected ? esc(selected.name.split(' ')[0].slice(0, 15)).toUpperCase() : 'YOU'}${icon('arrow')}</button></div>
        </div>
      </section>
      <footer class="picker-footer"><span>YOUR IDENTITY CHANGES THE POV, NOT THE DATA.</span><span class="picker-footer-rule"></span><span>PRIVATE LABELS STAY MASKED.</span></footer>
      <button class="back-link" data-action="back-intro">${icon('back')} BACK TO OPENING</button>
    </main>`;
}

const topMembers = group.messageLeaders;
const monthRows = Object.entries(group.monthlyMessages);
const topEmojis = Object.entries(group.emojiCounts).slice(0, 3);
const leadingTags = group.tagTargets.filter((tag) => !tag.isGroupTag).slice(0, 3);
const leadingPhrases = group.phrasePairs.slice(0, 3);
const topHandoff = group.twoMinuteHandoffs[0];
const closest = group.quietGap;
const lastFour = (dateText) => dateText.slice(5).split('-').reverse().join('.');

function progressMarkup() {
  return Array.from({ length: totalSlides }, (_, i) => `<span class="progress-segment ${i < state.slide ? 'is-complete' : ''} ${i === state.slide ? 'is-current' : ''}"><i></i></span>`).join('');
}

function slideMarkup() {
  const viewer = state.viewer;
  const isSelf = (member) => member.id === viewer.id;
  const readerName = viewer.isNumberLabel ? 'you' : viewer.name;
  const slides = [
    () => `<article class="story-card story-opening">
      <div class="card-overline"><span>THE GROUP ARCHIVE</span><span>09.05 — 12.16.26</span></div>
      <div class="opening-title-block"><p class="micro-label"><span class="live-dot"></span> A YEAR IN THE GROUP CHAT</p><h1>THE YEAR<br>WE LOST<br><em>THE PLOT.</em></h1><p class="opening-subline">No script. Just <strong>${num(group.messages)} messages.</strong></p></div>
      <div class="opening-graphic"><svg viewBox="0 0 520 300" fill="none"><path class="trace-back" d="M8 220c85-15 21-119 109-119s44 114 128 94 8-151 102-151 31 155 112 125 39-64 52-89"/><path class="trace-front" d="M8 220c85-15 21-119 109-119s44 114 128 94 8-151 102-151 31 155 112 125 39-64 52-89"/></svg><span class="graphic-caption">THE PLOT, APPROXIMATELY</span></div>
      <div class="opening-bottom"><span>READING AS <b>${esc(readerName.toUpperCase())}</b></span><span>KEEP GOING <i>↓</i></span></div>
    </article>`,
    () => `<article class="story-card metric-card"><div class="card-overline"><span>THE RECEIPTS</span><span>01 / ${totalSlides}</span></div><div class="center-reveal"><span class="eyebrow-pill">GROUP TOTAL · RECORDED MESSAGES</span><strong class="giant-counter" data-count="${group.messages}">0</strong><p class="hero-phrase">The chat did not know<br><em>when to stop.</em></p><div class="stat-footline"><span>${num(data.quality.senderLabels)} SENDER LABELS</span><span>${data.period.label.toUpperCase()}</span></div></div><div class="streak-line"></div></article>`,
    () => `<article class="story-card month-card"><div class="card-overline"><span>MONTHS IN THE PLOT</span><span>02 / ${totalSlides}</span></div><div class="card-heading"><p class="micro-label">FOUR ACTS, NO INTERMISSION</p><h2>IT GOT LOUDER<br><em>THEN LOUDER.</em></h2></div><div class="month-chart">${monthRows.map(([month, value], i) => `<div class="month-row"><span class="month-name">${monthName(month)}</span><div class="month-track"><i class="month-fill" style="--fill:${Math.max(11, value / Math.max(...monthRows.map(([, v]) => v)) * 100)}%;--delay:${i * 100}ms"></i></div><strong>${num(value)}</strong></div>`).join('')}</div><p class="chart-caption">DECEMBER THROUGH THE 16TH · SEPTEMBER FROM THE 5TH</p><div class="monthly-stamp">DEC<br><b>+LOUD</b></div></article>`,
    () => `<article class="story-card peak-day-card"><div class="card-overline"><span>THE BIGGEST PLOT TWIST</span><span>03 / ${totalSlides}</span></div><div class="peak-day-content"><div class="calendar-card"><div class="calendar-head"><span>DECEMBER ’26</span><span>↗</span></div><div class="calendar-grid">${Array.from({ length: 35 }, (_, i) => `<span class="calendar-dot ${i === 7 ? 'is-hot' : i % 5 === 0 ? 'is-active' : ''}">${i < 31 ? i + 1 : ''}</span>`).join('')}</div></div><div class="peak-day-copy"><p class="micro-label">THE ROOM WAS VERY MUCH ALIVE</p><h2>TUESDAY<br><em>8 DEC</em></h2><div class="peak-number"><b data-count="${group.busiestDay.messages}">0</b><span>MESSAGES</span></div><p class="small-caption">The busiest date in this export.</p></div></div><div class="card-scribble">✳</div></article>`,
    () => `<article class="story-card rhythm-card"><div class="card-overline"><span>WHEN THE CHAT WOKE UP</span><span>04 / ${totalSlides}</span></div><div class="rhythm-layout"><div class="clock-dial"><div class="dial-ring"><span class="dial-orbit"></span><span class="dial-center">9<span>PM</span></span><span class="dial-tick tick-a"></span><span class="dial-tick tick-b"></span><span class="dial-tick tick-c"></span></div><span class="dial-caption">PEAK HOUR · ${num(group.peakHour.messages)} MESSAGES</span></div><div class="rhythm-aside"><p class="micro-label">TUESDAY TAKES IT</p><strong>Tuesday<br><em>${num(group.peakWeekday.messages)}</em></strong><span>messages · busiest weekday</span><div class="mini-callout"><i></i><span>BUSIEST ROLLING HOUR</span><b>${num(group.rollingHour.messages)} messages</b><small>12 Dec, 11:45 PM — 13 Dec, 12:45 AM</small></div></div></div><div class="rhythm-wave">${Array.from({ length: 24 }, (_, i) => `<i style="--h:${Math.max(4, (group.hourlyMessages?.[i] ?? defaultHourHeight(i)) / 90)}%;--i:${i}"></i>`).join('')}</div><div class="hour-labels"><span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>11 PM</span></div></article>`,
    () => `<article class="story-card leaderboard-card"><div class="card-overline"><span>THE MAIN CHARACTERS</span><span>05 / ${totalSlides}</span></div><div class="leaderboard-heading"><p class="micro-label">RANKED BY RECORDED MESSAGES</p><h2>THE GROUP<br><em>HAD LEADS.</em></h2></div><div class="podium">${topMembers.slice(0, 3).map((member, i) => `<div class="podium-person place-${i + 1}"><div class="podium-halo"></div><span class="podium-rank">#${member.rank}</span><span class="podium-avatar">${initials(member.name)}</span><strong>${esc(member.name)}</strong><b>${num(member.messages)}</b><small>MESSAGES</small><div class="podium-step"></div></div>`).join('')}</div><div class="runner-list">${topMembers.slice(3, 6).map((member) => `<div><span>#${member.rank}</span><b>${esc(member.name)}</b><strong>${num(member.messages)}</strong></div>`).join('')}</div><p class="rank-caption">ONE SHARED RANKING · SAME NUMBERS FOR EVERY VIEWER</p></article>`,
    () => `<article class="story-card personal-card"><div class="card-overline"><span>YOUR POSITION IN THE PLOT</span><span>06 / ${totalSlides}</span></div><div class="personal-rank-layout"><div class="rank-orbit"><span class="orbit-ring orbit-ring-a"></span><span class="orbit-ring orbit-ring-b"></span><span class="rank-value">#<b>${viewer.rank}</b></span><span class="rank-star">✳</span></div><div class="personal-copy"><span class="viewer-tag">VIEWING AS · ${esc(readerName.toUpperCase())}</span><p class="micro-label">MOST ACTIVE MEMBER</p><h2>${isSelf(viewer) ? 'YOU’RE' : `${esc(viewer.name.toUpperCase())} IS`} <em>#${viewer.rank}</em></h2><strong class="personal-count" data-count="${viewer.messages}">0</strong><span class="count-label">RECORDED MESSAGES</span><p class="share-stat">${(viewer.messages / group.messages * 100).toFixed(1)}% of the group’s recorded messages</p></div></div><div class="personal-note">Your point of view changes.<br><b>The ranking does not.</b></div></article>`,
    () => `<article class="story-card presence-card"><div class="card-overline"><span>YOU KEPT SHOWING UP</span><span>07 / ${totalSlides}</span></div><div class="presence-content"><div class="presence-count"><span class="micro-label">${esc(readerName.toUpperCase())} · ACTIVE DATES</span><strong data-count="${viewer.activeDays}">0</strong><span>OUT OF ${data.period.activeDays} DATES</span></div><div class="calendar-matrix">${Array.from({ length: 103 }, (_, i) => `<i class="${i < viewer.activeDays ? 'is-lit' : ''}" style="--i:${i}"></i>`).join('')}</div><div class="presence-comparison"><span class="comparison-mark">01</span><p>Most active across dates</p><b>Beauty X ❤️</b><strong>96 days</strong></div></div><div class="card-bottom-note">A date counts when a message from that sender appears in the export.</div></article>`,
    () => `<article class="story-card night-card"><div class="card-overline"><span>THE PLOT AFTER DARK</span><span>08 / ${totalSlides}</span></div><div class="night-layout"><div class="moon-scene"><div class="moon-orb"></div><span class="night-star star-one">✦</span><span class="night-star star-two">✳</span><span class="night-star star-three">·</span><div class="moon-label">10 PM<br>—<br>4:59 AM</div></div><div class="night-stats"><p class="micro-label">MOST NIGHT-TIME MESSAGES</p><h2>AFTER<br><em>DARK.</em></h2><div class="night-leader"><span class="night-rank">#1</span><span><b>${esc(group.nightLeaders[0].name)}</b><small>GROUP LEADER</small></span><strong>${num(group.nightLeaders[0].count)}</strong></div><div class="night-you"><span>YOUR COUNT</span><b>${num(viewer.nightMessages)}</b><small>${isSelf(viewer) ? 'YOUR' : esc(viewer.name.toUpperCase())} · 10 PM–4:59 AM</small></div></div></div><p class="card-bottom-note">A clock-based count—not a claim about anyone’s sleep.</p></article>`,
    () => `<article class="story-card words-card"><div class="card-overline"><span>ESSAYS. ONE-LINERS. EVERYTHING.</span><span>09 / ${totalSlides}</span></div><div class="words-layout"><div class="words-left"><p class="micro-label">TEXT-ONLY MESSAGES</p><h2>SMALL TALK.<br><em>BIG LORE.</em></h2><div class="word-meter"><div class="word-giant">4</div><div><b>words</b><span>MEDIAN MESSAGE</span></div></div><div class="mean-line"><span>AVERAGE</span><b>5.6 words</b></div></div><div class="long-message-card"><span class="long-label">THE NOVELLA AWARD</span><strong>861</strong><span>WORDS IN ONE MESSAGE</span><div class="long-lines">${Array.from({ length: 10 }, (_, i) => `<i style="--w:${32 + ((i * 23) % 60)}%"></i>`).join('')}</div><small>${esc(group.textStats.longestAuthor)}</small></div></div><p class="card-bottom-note">Media placeholders, blank entries and deleted-message labels excluded.</p></article>`,
    () => `<article class="story-card language-card"><div class="card-overline"><span>THE GROUP’S REACTION</span><span>10 / ${totalSlides}</span></div><div class="emoji-layout"><div class="emoji-feature"><span class="emoji-spark">✳</span><span class="emoji-hero">${esc(topEmojis[0][0])}</span><strong>${num(topEmojis[0][1])}</strong><span class="emoji-label">TIMES USED</span></div><div class="emoji-rankings">${topEmojis.slice(1).map(([emoji, count], i) => `<div class="emoji-row"><span>${esc(emoji)}</span><b>${i + 2}</b><strong>${num(count)}</strong><div class="emoji-bar"><i style="--bar:${count / topEmojis[0][1] * 100}%"></i></div></div>`).join('')}<div class="phrase-feature"><span class="micro-label">MOST REPEATED WORD PAIR</span><strong>“${esc(leadingPhrases[0].phrase)}”</strong><span>${num(leadingPhrases[0].count)} adjacent word pairs</span></div></div></div><p class="card-bottom-note">Emoji counts are character counts. Word pairs are normalized text tokens, not exact quotes.</p></article>`,
    () => `<article class="story-card media-card"><div class="card-overline"><span>THE THINGS WE SENT</span><span>11 / ${totalSlides}</span></div><div class="media-layout"><div class="media-stack" aria-hidden="true"><div class="media-tile tile-back"><span>▧</span></div><div class="media-tile tile-mid"><span>◉</span></div><div class="media-tile tile-front"><span>✳</span></div><div class="media-orbit"></div></div><div class="media-copy"><p class="micro-label">NOT EVERYTHING MADE IT INTO TEXT</p><strong class="media-total" data-count="${data.quality.mediaMessageRows}">0</strong><span class="media-caption">MEDIA PLACEHOLDERS</span><div class="media-leader"><span>MOST MEDIA MESSAGES</span><b>${esc(group.mediaLeaders[0].name)}</b><strong>${num(group.mediaLeaders[0].count)}</strong></div></div></div><div class="mention-band"><span>@</span><div><b>${num(group.tagTargets.reduce((sum, item) => sum + item.count, 0))}</b><small>EXPLICIT @MENTIONS IN THE EXPORT</small></div><i>THE NAMES GOT CALLED.</i></div><p class="card-bottom-note">The export does not reveal the omitted media contents.</p></article>`,
    () => `<article class="story-card pause-card"><div class="card-overline"><span>WHO LEFT THE LAST WORD?</span><span>12 / ${totalSlides}</span></div><div class="pause-title"><p class="micro-label">A PAUSE = 3+ HOURS BETWEEN MESSAGES</p><h2>THE CHAT<br><em>EXHALED.</em></h2></div><div class="pause-timeline"><div class="pause-node node-close"><span class="node-type">CLOSED A PAUSE</span><b>${esc(group.threeHourPauses.closers[0].name)}</b><strong>${group.threeHourPauses.closers[0].count}<small>times</small></strong></div><div class="timeline-dash"><span>3+ HOURS</span></div><div class="pause-node node-open"><span class="node-type">REOPENED AFTER ONE</span><b>${esc(group.threeHourPauses.openers[0].name)}</b><strong>${group.threeHourPauses.openers[0].count}<small>times</small></strong></div></div><p class="pause-foot">${num(group.threeHourPauses.count)} pauses this long were recorded.</p><p class="card-bottom-note">The count describes message timing, not intent.</p></article>`,
    () => `<article class="story-card handoff-card"><div class="card-overline"><span>FASTEST HANDOFF</span><span>13 / ${totalSlides}</span></div><div class="handoff-main"><p class="micro-label">ADJACENT MESSAGES WITHIN TWO MINUTES</p><div class="handoff-people"><span class="handoff-person">${esc(topHandoff.members[0])}</span><span class="handoff-thread"><i></i><b>↗</b><i></i></span><span class="handoff-person">${esc(topHandoff.members[1])}</span></div><strong class="handoff-count" data-count="${topHandoff.count}">0</strong><span class="handoff-subtitle">QUICK HANDOFFS</span><p class="handoff-note">Timing only—not confirmed replies.</p></div><div class="handoff-spark">✳</div></article>`,
    () => `<article class="story-card silence-card"><div class="card-overline"><span>THE LONGEST SILENCE</span><span>14 / ${totalSlides}</span></div><div class="silence-center"><p class="micro-label">BETWEEN CONSECUTIVE RECORDED MESSAGES</p><strong>16<span>h</span> 49<span>m</span></strong><div class="silence-timeline"><div class="silence-stop"><i></i><span>LAST MESSAGE</span><b>${esc(closest.lastSender)}</b><small>24 OCT · 10:49 PM</small></div><div class="silence-line"><span>THE PLOT PAUSED</span></div><div class="silence-stop"><i></i><span>NEXT MESSAGE</span><b>${esc(closest.nextSender)}</b><small>25 OCT · 3:38 PM</small></div></div><p class="silence-caption">The longest gap in this export. No guess about why.</p></div></article>`,
    () => `<article class="story-card finale-card"><div class="finale-backdrop"><span class="finale-orbit orbit-a"></span><span class="finale-orbit orbit-b"></span><span class="finale-spark">✳</span></div><div class="card-overline"><span>TRENDBUSTER ’26</span><span>15 / ${totalSlides}</span></div><div class="finale-copy"><p class="micro-label">YOU MADE IT THROUGH THE PLOT</p><h2>YOU WERE<br>PART OF<br><em>THE PLOT.</em></h2><div class="finale-stats"><span><b>#${viewer.rank}</b><small>BY MESSAGES</small></span><span><b>${num(viewer.messages)}</b><small>MESSAGES</small></span><span><b>${viewer.activeDays}</b><small>ACTIVE DAYS</small></span></div><p class="finale-date">${data.period.label.toUpperCase()}</p><button class="button button-lime" id="share-wrap">SHARE YOUR WRAP ${icon('share')}</button><div class="finale-actions"><button id="replay-wrap">REPLAY THE STORY</button><span>·</span><button id="change-viewer">CHOOSE ANOTHER NAME</button></div></div></article>`,
  ];
  return slides[state.slide]();
}

function monthName(key) {
  const [year, month] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase();
}
function initials(name) {
  return name.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? '').join('').toUpperCase() || 'T';
}
function defaultHourHeight(hour) {
  if ([19, 20, 21, 22, 23].includes(hour)) return 8500 - Math.abs(21 - hour) * 1500;
  if ([9, 10, 11, 12, 17, 18].includes(hour)) return 4000;
  return 1000;
}

function storyScreen() {
  const slideNumber = state.slide + 1;
  return `
    <main class="screen story-screen">
      <div class="story-ambient"></div><div class="film-grain"></div>
      <header class="story-topbar"><button class="wordmark" data-action="back-picker"><span class="mark-symbol">T<span>·</span></span>TRENDBUSTER <b>’26</b></button><div class="story-progress" aria-label="Story progress">${progressMarkup()}</div><button class="viewer-switch" id="switch-viewer"><span class="switch-dot"></span>${esc(state.viewer.isNumberLabel ? 'YOUR VIEW' : state.viewer.name)}<span class="switch-chevron">⌄</span></button></header>
      <section class="story-stage" aria-live="polite">${slideMarkup()}</section>
      <footer class="story-controls"><button class="story-control prev-control" id="previous-slide" ${state.slide === 0 ? 'disabled' : ''} aria-label="Previous story card">${icon('back')}<span>BACK</span></button><div class="story-count"><b>${String(slideNumber).padStart(2, '0')}</b><span>/</span>${String(totalSlides).padStart(2, '0')}<i>${progressPercent(slideNumber)}% COMPLETE</i></div><button class="story-control next-control" id="next-slide" aria-label="Next story card"><span>${state.slide === totalSlides - 1 ? 'FINISH' : 'NEXT'}</span>${icon('arrow')}</button></footer>
      <button class="story-close" id="exit-story" aria-label="Exit wrap">${icon('close')}<span>EXIT STORY</span></button>
    </main>`;
}
function progressPercent(slide) { return Math.round((slide / totalSlides) * 100); }

function animateCounts() {
  const elements = app.querySelectorAll('[data-count]');
  elements.forEach((element) => {
    const target = Number(element.dataset.count);
    if (!Number.isFinite(target)) return;
    if (reduceMotion) { element.textContent = num(target); return; }
    const duration = Math.min(1500, Math.max(700, String(target).length * 90));
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 4);
      element.textContent = num(Math.round(target * eased));
      if (progress < 1 && element.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
function animateCharts() {
  app.querySelectorAll('.month-fill,.emoji-bar i').forEach((node) => node.classList.add('is-animated'));
}

function bindScreen() {
  app.querySelector('#begin-story')?.addEventListener('click', () => {
    state.screen = 'picker';
    state.search = '';
    transition(render);
  });
  app.querySelectorAll('[data-action="back-intro"]').forEach((button) => button.addEventListener('click', () => {
    state.screen = 'intro'; transition(render);
  }));
  app.querySelector('#member-search')?.addEventListener('input', (event) => {
    state.search = event.target.value;
    const cursor = event.target.selectionStart;
    renderPickerOnly();
    const nextInput = app.querySelector('#member-search');
    nextInput?.focus();
    nextInput?.setSelectionRange(cursor, cursor);
  });
  app.querySelectorAll('[data-member]').forEach((button) => button.addEventListener('click', () => {
    state.selected = data.members.find((member) => member.id === button.dataset.member);
    render();
    app.querySelector('#member-search')?.focus();
  }));
  app.querySelector('#continue-view')?.addEventListener('click', () => {
    if (!state.selected) return;
    state.viewer = state.selected;
    state.slide = 0;
    state.screen = 'story';
    transition(render);
  });
  app.querySelector('#switch-viewer')?.addEventListener('click', () => {
    state.selected = state.viewer;
    state.search = '';
    state.screen = 'picker';
    transition(render);
  });
  app.querySelectorAll('[data-action="back-picker"]').forEach((button) => button.addEventListener('click', () => {
    state.selected = state.viewer; state.screen = 'picker'; transition(render);
  }));
  app.querySelector('#previous-slide')?.addEventListener('click', () => moveSlide(-1));
  app.querySelector('#next-slide')?.addEventListener('click', () => {
    if (state.slide === totalSlides - 1) {
      state.screen = 'picker';
      state.selected = state.viewer;
      state.search = '';
      transition(render);
    } else moveSlide(1);
  });
  app.querySelector('#exit-story')?.addEventListener('click', () => { state.screen = 'picker'; transition(render); });
  app.querySelector('#change-viewer')?.addEventListener('click', () => { state.selected = state.viewer; state.search = ''; state.screen = 'picker'; transition(render); });
  app.querySelector('#replay-wrap')?.addEventListener('click', () => { state.slide = 0; transition(render); });
  app.querySelector('#share-wrap')?.addEventListener('click', shareWrap);
}
function renderPickerOnly() {
  const list = app.querySelector('#member-list');
  if (!list) return;
  list.innerHTML = matchingMembers(state.search).map((member, index) => `
    <button class="member-option ${state.selected?.id === member.id ? 'is-selected' : ''}" data-member="${esc(member.id)}" type="button">
      <span class="member-avatar avatar-${index % 6}">${member.isNumberLabel ? '#' : esc(initials(member.name).slice(0, 1))}</span>
      <span class="member-option-name">${esc(member.name)}${member.isNumberLabel ? '<small>WhatsApp number label</small>' : ''}</span>
      <span class="member-check">${state.selected?.id === member.id ? '✓' : icon('chevron')}</span>
    </button>`).join('') || '<div class="no-results"><span>NO MATCH IN THE EXPORT</span><p>Try the exact WhatsApp name or the last digits of a number label.</p></div>';
  list.querySelectorAll('[data-member]').forEach((button) => button.addEventListener('click', () => {
    state.selected = data.members.find((member) => member.id === button.dataset.member);
    renderPickerOnly();
    app.querySelector('.selected-preview').innerHTML = `<span class="selected-mini-dot"></span>SELECTED · ${esc(state.selected.name)}`;
    app.querySelector('.button-continue').innerHTML = `CONTINUE AS ${esc(state.selected.name.split(' ')[0].slice(0, 15)).toUpperCase()}${icon('arrow')}`;
    app.querySelector('.button-continue').disabled = false;
  }));
}
function moveSlide(direction) {
  const next = Math.max(0, Math.min(totalSlides - 1, state.slide + direction));
  if (next === state.slide) return;
  state.slide = next;
  transition(render);
}
async function shareWrap() {
  const message = `${state.viewer.isNumberLabel ? 'My' : `${state.viewer.name}’s`} Trendbuster 2026 wrap: #${state.viewer.rank} by messages, ${num(state.viewer.messages)} messages, ${state.viewer.activeDays} active days. The year we lost the plot.`;
  try {
    if (navigator.share) await navigator.share({ title: 'Trendbuster ’26', text: message });
    else if (navigator.clipboard) { await navigator.clipboard.writeText(message); showToast('WRAP SUMMARY COPIED'); }
    else showToast(message);
  } catch (error) {
    if (error?.name !== 'AbortError') showToast('READY TO SHARE');
  }
}
function showToast(text) {
  const toast = document.createElement('div');
  toast.className = 'toast'; toast.textContent = text; document.body.append(toast);
  requestAnimationFrame(() => toast.classList.add('is-visible'));
  setTimeout(() => { toast.classList.remove('is-visible'); setTimeout(() => toast.remove(), 300); }, 2200);
}

let touchStart = null;
app.addEventListener('touchstart', (event) => { touchStart = event.changedTouches[0]?.clientX ?? null; }, { passive: true });
app.addEventListener('touchend', (event) => {
  if (state.screen !== 'story' || touchStart === null) return;
  const delta = (event.changedTouches[0]?.clientX ?? touchStart) - touchStart;
  if (Math.abs(delta) > 70) moveSlide(delta < 0 ? 1 : -1);
  touchStart = null;
}, { passive: true });
document.addEventListener('keydown', (event) => {
  const inControl = event.target instanceof Element && Boolean(event.target.closest('button,input,textarea,[contenteditable="true"]'));
  if (state.screen === 'story' && ['ArrowRight', 'PageDown', ' '].includes(event.key) && !inControl) { event.preventDefault(); moveSlide(1); }
  if (state.screen === 'story' && ['ArrowLeft', 'PageUp'].includes(event.key) && !inControl) { event.preventDefault(); moveSlide(-1); }
  if (state.screen === 'picker' && event.key === 'Escape') { state.screen = 'intro'; transition(render); }
  if (state.screen === 'picker' && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); app.querySelector('#member-search')?.focus(); }
});

render();

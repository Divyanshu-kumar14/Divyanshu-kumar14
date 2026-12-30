// A circular calendar: one week per sector and one weekday per ring.
import { Doc, n, panel } from '../lib/doc.mjs';
import { measure } from '../lib/font.mjs';
import { C, EASE, W } from '../theme.mjs';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const LEVEL_LABELS = ['0', '1–4', '5–14', '15–29', '30+'];
const number = (value) => Number(value).toLocaleString('en-US');
const monthDay = (date) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8, 10))}`;
const monthYear = (date) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;
const level = (count) => count === 0 ? 0 : count < 5 ? 1 : count < 15 ? 2 : count < 30 ? 3 : 4;

function fit(text, options, width) {
  return { ...options, size: Math.min(options.size, options.size * width / (measure(text, options) || 1)) };
}

function orbit(doc, weeks, best, palette, levels) {
  const cx = 242;
  const cy = 259;
  const radius = 83;
  const spacing = 14;
  const outer = radius + 6 * spacing;
  const gap = 0.12;
  const step = (Math.PI * 2 - gap) / Math.max(1, weeks.length);
  const start = -Math.PI / 2 + gap / 2;
  const angle = (week) => start + (week + 0.5) * step;
  const point = (r, a) => `${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}`;
  const arc = (r, a, half) => `M${point(r, a - half)} A${r} ${r} 0 0 1 ${point(r, a + half)}`;

  doc.add(`<circle cx="${cx}" cy="${cy}" r="${radius - 14}" fill="${palette.primary}"/>`);

  const months = new Map();
  weeks.forEach((week, index) => {
    const activity = [];
    for (const day of week) {
      const month = day.date.slice(0, 7);
      const span = months.get(month) || { first: index, last: index };
      span.last = index;
      months.set(month, span);
      const r = radius + day.weekday * spacing;
      const a = angle(index);
      // Leave room for the rounded ends on smaller rings as well.
      const half = Math.min(step * 0.28, Math.max(0.001, (r * step - 9) / (2 * r)));
      const mark = `<path d="${arc(r, a, half)}" stroke-width="7" stroke-linecap="round" fill="none"`;
      doc.add(`${mark} stroke="${palette.off}"/>`);
      if (day.count > 0) activity.push(`${mark} stroke="${levels[level(day.count)]}"/>`);
      if (best && day.count > 0 && day.date === best.date) {
        activity.push(`<circle cx="${n(cx + r * Math.cos(a))}" cy="${n(cy + r * Math.sin(a))}" r="6.1" fill="none" stroke="${palette.accent}" stroke-width="1.2"/>`);
      }
    }
    if (activity.length) {
      const progress = index / Math.max(1, weeks.length - 1);
      const delay = Math.round(650 * (1 - (1 - progress) ** 1.5));
      doc.add(`<g class="calendar-week" style="animation-delay:${delay}ms">${activity.join('')}</g>`);
    }
  });

  // Month labels sit at the midpoint of their actual span. A partial month
  // at either end of the year is already identified in the range heading.
  for (const [month, span] of months) {
    if (span.last === span.first) continue;
    const boundary = start + span.first * step;
    doc.add(`<path d="M${point(outer + 6, boundary)}L${point(outer + 13, boundary)}" stroke="${palette.faint}" stroke-width="1" opacity=".65"/>`);
    const a = angle((span.first + span.last) / 2);
    const r = outer + 25;
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a) + 4;
    doc.add(doc.text(MONTHS[Number(month.slice(5, 7)) - 1], { x, y, anchor: 'middle', size: 12, fill: palette.muted }).svg);
  }
  // A small orbiting cue follows the clockwise calendar direction without
  // changing any activity colours or data values.
  if (weeks.length) {
    const cueRadius = outer + 10;
    const cueAngle = -Math.PI / 2;
    doc.add(`<g class="orbit-cue" style="transform-origin:${cx}px ${cy}px" aria-hidden="true">
      <path d="${arc(cueRadius, cueAngle, 0.105)}" fill="none" stroke="${palette.accent}" stroke-opacity=".65" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="${n(cx + cueRadius * Math.cos(cueAngle + 0.105))}" cy="${n(cy + cueRadius * Math.sin(cueAngle + 0.105))}" r="2.8" fill="${palette.accent}"/>
    </g>`);
  }
  return { cx, cy };
}

function languageMix(doc, languages, palette) {
  const x = 36;
  const y = 530;
  const width = W - 2 * x;
  const total = languages.reduce((sum, language) => sum + language.bytes, 0);
  const groups = languages.slice(0, 4);
  const other = languages.slice(4).reduce((sum, language) => sum + language.bytes, 0);
  if (other > 0) groups.push({ name: 'Other', bytes: other });
  doc.add(doc.text('Languages', { x, y, font: 'sans-600', size: 22, fill: palette.text }).svg);
  doc.add(doc.text('Public repositories · by bytes', { x: W - x, y, anchor: 'end', size: 13, fill: palette.muted }).svg);
  if (!total) {
    doc.add(doc.text('No language data yet', { x, y: y + 36, size: 15, fill: palette.muted }).svg);
    return;
  }

  doc.def(`<clipPath id="language-bar"><rect x="${x}" y="${y + 17}" width="${width}" height="12" rx="6"/></clipPath>`);
  let offset = x;
  const segments = groups.map((language, index) => {
    const segment = language.bytes / total * width;
    const svg = `<rect x="${n(offset)}" y="${y + 17}" width="${n(segment)}" height="12" fill="${palette.languages[index]}"/>`;
    offset += segment;
    return svg;
  });
  doc.add(`<rect x="${x}" y="${y + 17}" width="${width}" height="12" rx="6" fill="${palette.off}"/>`);
  doc.add(`<g clip-path="url(#language-bar)"><g class="language-fill">${segments.join('')}</g></g>`);
  groups.forEach((language, index) => {
    const column = width / groups.length;
    const left = x + index * column;
    const color = palette.languages[index];
    const options = { font: 'sans-500', size: 15 };
    doc.add(`<circle cx="${n(left + 5)}" cy="${y + 54}" r="4" fill="${color}"/>`);
    doc.add(doc.text(language.name, { ...fit(language.name, options, column - 22), x: left + 15, y: y + 59, fill: palette.text }).svg);
    doc.add(doc.text(`${(language.bytes / total * 100).toFixed(1)}%`, { x: left + 15, y: y + 80, size: 15, fill: palette.muted }).svg);
  });
}

export function signalCard(data, palette = C) {
  const levels = [palette.off, ...palette.activity];
  const H = 646;
  const days = data.weeks.flat().sort((a, b) => a.date.localeCompare(b.date));
  const best = days.reduce((peak, day) => !peak || day.count > peak.count ? day : peak, null);
  const busiest = WEEKDAYS[data.busiestWeekday] || '—';
  const doc = new Doc(W, H, {
    title: `${number(data.total)} contributions in the past year`,
    desc: `Circular contribution calendar, weeks clockwise from the top and weekdays from Sunday inside to Saturday outside. ${number(data.commits)} commits this year, ${number(data.prsTotal)} total pull requests, longest streak ${data.longestStreak} days, busiest on ${busiest}. Languages by bytes: ${data.languages.slice(0, 4).map((language) => language.name).join(', ')}.`,
  });
  doc.css(`
    .calendar-week{animation:fade .42s ${EASE} both}
    .orbit-cue{transform-box:view-box;animation:orbit-travel 16s linear 1.1s infinite,fade .45s ease-out 1.1s both}
    @keyframes orbit-travel{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
    .language-fill{animation:language-reveal .8s ${EASE} .16s both}
    @keyframes language-reveal{from{clip-path:inset(0 100% 0 0) fill-box}to{clip-path:inset(0 0 0 0) fill-box}}
    @media (prefers-reduced-motion:reduce){.orbit-cue{display:none}}
  `);
  doc.add(panel(doc, { rx: 14, palette }));

  doc.add(doc.text('GitHub activity', { x: 36, y: 49, font: 'display-600', size: 34, fill: palette.text }).svg);
  if (days.length) {
    const range = `${monthYear(days[0].date)} – ${monthYear(days.at(-1).date)}`;
    doc.add(doc.text(range, { x: W - 36, y: 47, anchor: 'end', size: 15, fill: palette.muted }).svg);
  }
  doc.add(`<path d="M36 67H${W - 36}" stroke="${palette.border}"/>`);

  const { cx, cy } = orbit(doc, data.weeks, best, palette, levels);
  const total = number(data.total);
  const totalStyle = fit(total, { font: 'display-600', size: 44 }, 116);
  doc.add(doc.text(total, { ...totalStyle, x: cx, y: cy + 6, anchor: 'middle', fill: palette.onPrimary }).svg);
  doc.add(doc.text('contributions', { x: cx, y: cy + 27, anchor: 'middle', size: 13, fill: palette.onPrimaryMuted }).svg);

  // The legend uses explicit count ranges so a colour has the same meaning
  // every time the card redraws, even when a new record is set.
  const legendX = 95;
  LEVEL_LABELS.forEach((label, index) => {
    const x = legendX + index * 67;
    doc.add(`<circle cx="${x}" cy="468" r="4.5" fill="${levels[index]}"/>`);
    doc.add(doc.text(label, { x: x + 10, y: 472, size: 12, fill: palette.muted }).svg);
  });
  doc.add(doc.text('Weeks clockwise · Sun inside, Sat outside', { x: cx, y: 488, anchor: 'middle', size: 12, fill: palette.muted }).svg);

  const sx = 482;
  doc.add(`<path d="M458 96V462" stroke="${palette.border}"/>`);
  const metrics = [
    [number(data.commits), 'Commits this year'],
    [number(data.prsTotal), 'Pull requests (all time)'],
    [`${data.longestStreak} days`, 'Longest streak'],
    [busiest, 'Busiest weekday'],
  ];
  metrics.forEach(([value, label], index) => {
    const x = sx + (index % 2) * 166;
    const y = 137 + Math.floor(index / 2) * 93;
    const options = { font: 'sans-600', size: 32 };
    doc.add(doc.text(value, { ...fit(value, options, 154), x, y, fill: palette.text }).svg);
    doc.add(doc.text(label, { x, y: y + 23, size: 13, fill: palette.muted }).svg);
  });
  doc.add(`<path d="M${sx} 177H${W - 36} M${sx} 271H${W - 36}" stroke="${palette.border}"/>`);

  if (best && best.count > 0) {
    doc.add(`<rect x="${sx}" y="290" width="3" height="68" rx="1.5" fill="${palette.accent}"/>`);
    doc.add(doc.text('Peak day', { x: sx + 16, y: 311, size: 14, fill: palette.muted }).svg);
    doc.add(doc.text(`${number(best.count)} on ${monthDay(best.date)}`, { x: sx + 16, y: 340, font: 'sans-600', size: 24, fill: palette.accent }).svg);
  }
  if (data.latest) {
    doc.add(doc.text('Latest push', { x: sx, y: 394, size: 14, fill: palette.muted }).svg);
    const name = data.latest.name;
    const options = { font: 'sans-500', size: 22 };
    doc.add(doc.text(name, { ...fit(name, options, W - sx - 36), x: sx, y: 421, fill: palette.text }).svg);
    doc.add(doc.text(`${monthDay(data.latest.pushedAt)} ${data.latest.pushedAt.slice(0, 4)}`, { x: sx, y: 444, size: 14, fill: palette.muted }).svg);
  }

  doc.add(`<path d="M36 497H${W - 36}" stroke="${palette.border}"/>`);
  languageMix(doc, data.languages, palette);
  const stamp = `Updated ${data.generatedAt.slice(0, 16).replace('T', ' ')} UTC`;
  doc.add(doc.text(stamp, { x: W - 36, y: H - 16, anchor: 'end', size: 11, fill: palette.muted }).svg);
  return doc.toString();
}

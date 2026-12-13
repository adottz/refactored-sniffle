// Season Wrapped: a season of the career as story cards, one at a time, full screen. The right of a
// card (the right arrow key, a swipe to the left) goes on, the left goes back, Escape or a swipe
// down closes. A card can be saved as a picture to share (wrapped-picture.js). The cards come from
// engine/wrapped.js.
import { esc } from '../util.js';
import { trophyArt } from '../pictures.js';
import { trophyShape } from './cabinet.js';
import { emptyState } from './common.js';

// The parts of a card, the same for every kind; a card has only the parts it needs.
export function cardBody(c) {
  const max = c.bars ? Math.max(...c.bars.map((x) => x.n)) : 0;
  const bars = c.bars?.length ? `<ul class="st-bars-chart" aria-label="How the goals went in">${c.bars.map((x) => `<li><span>${esc(x.label)}</span><i style="width:${Math.max(6, (x.n / max) * 100).toFixed(0)}%" aria-hidden="true"></i><b>${x.n}</b></li>`).join('')}</ul>` : '';
  const item = (x) => {
    const pic = x.trophy ? `<span class="st-li-art" aria-hidden="true">${trophyArt(trophyShape(x.trophy), 30)}</span>` : x.icon ? `<span class="st-li-i" aria-hidden="true">${x.icon}</span>` : '';
    return `<li${pic ? '' : ' class="plain"'}>${pic}<div><b>${esc(x.text)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</div></li>`;
  };
  return `<p class="st-kicker">${esc(c.kicker)}</p>
    ${c.big != null ? `<p class="st-big${String(c.big).length > 9 ? ' long' : ''}">${esc(c.big)}${c.unit ? `<span>${esc(c.unit)}</span>` : ''}</p>` : ''}
    ${c.line ? `<p class="st-line">${esc(c.line)}</p>` : ''}
    ${bars}
    ${c.list?.length ? `<ul class="st-list">${c.list.map(item).join('')}</ul>` : ''}
    ${c.icons?.length ? `<p class="st-icons" aria-hidden="true">${c.icons.map((x) => `<span>${x}</span>`).join('')}</p>` : ''}
    ${c.quote ? `<blockquote class="st-quote${c.quote.lines ? ' lyric' : ''}"><p>${c.quote.lines ? c.quote.lines.map(esc).join('<br>') : `“${esc(c.quote.text)}”`}</p><span class="tag sim">${esc(c.quote.label)}</span></blockquote>` : ''}
    ${c.sub ? `<p class="st-sub">${esc(c.sub)}</p>` : ''}
    ${c.note ? `<p class="st-note">${esc(c.note)}</p>` : ''}`;
}

export function wrappedView(app) {
  const w = app.wrapped?.(app.ui.wrapSeason);
  if (!w) {
    return `<section class="band narrow"><h1 class="page">Season wrapped</h1>${emptyState('Nothing to wrap yet', 'Once you have played a game in a season, its story starts here.', '<button class="btn" data-act="wrap-close">Back</button>')}</section>`;
  }
  const n = w.cards.length;
  const i = Math.max(0, Math.min(n - 1, app.ui.wrapCard || 0));
  const c = w.cards[i];
  const seg = w.cards.map((x, k) => `<i class="${k < i ? 'done' : k === i ? 'on' : ''}"></i>`).join('');
  const go = c.bundleId ? `<button class="st-btn" id="st-go" data-act="wrap-bundle" data-id="${esc(c.bundleId)}">${c.kind === 'media' ? 'See that game' : 'Relive it'}</button>` : '';
  const save = app.caps?.downloads !== false ? `<button class="st-btn" id="st-save" data-act="wrap-save">Save picture</button>` : '';
  return `<div class="wrap-story" id="wrap-story" role="dialog" aria-modal="true" aria-label="${esc(w.season)} wrapped"><div class="st-frame t-${esc(c.tone)}">
  <div class="st-seg" aria-hidden="true">${seg}</div>
  <div class="st-head"><span>${esc(w.season)} wrapped</span><button class="st-x" id="st-x" data-act="wrap-close" aria-label="Close">×</button></div>
  <div class="st-stage">
    <section class="st-card sc-${esc(c.kind)}" id="st-card"><p class="vh">Card ${i + 1} of ${n}.</p>${cardBody(c)}</section>
    <button class="st-prev" id="st-prev" data-act="wrap-prev" aria-label="Previous card" aria-describedby="st-card"${i === 0 ? ' disabled' : ''}></button>
    <button class="st-next" id="st-next" data-act="wrap-next" aria-label="${i === n - 1 ? 'Close' : 'Next card'}" aria-describedby="st-card"></button>
  </div>
  <div class="st-foot">${go}${save}<span class="st-count" aria-hidden="true">${i + 1} / ${n}</span></div>
</div></div>`;
}

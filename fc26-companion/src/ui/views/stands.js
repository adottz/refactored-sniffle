// The fans' chants (engine/chant.js) as a card: on Home the one sung at the player's club now,
// on Matchday at the game where it was first sung. Simulated: the fans are fictional and the words
// are the companion's own.
import { esc, shortDate } from '../util.js';

const fans = (ch) => (ch.team === 'nation' ? 'national team fans' : `${ch.teamShort} fans`);
const lyric = (ch) => `<p class="lyric">${ch.lines.map(esc).join('<br>')}</p>`;

// The chant to show on Home: the one at the club the player is at now, else the newest.
export function homeChant(chants, clubName) {
  if (!chants?.length) return null;
  return [...chants].reverse().find((x) => x.team === 'club' && x.teamName === clubName) || chants[chants.length - 1];
}

export function chantCard(ch, { born = false, more = [], open = false } = {}) {
  if (!ch) return '';
  const where = born ? `The ${fans(ch)} started singing it after this game. ${ch.why}.` : `Sung by the ${fans(ch)} since ${shortDate(ch.date)}. ${ch.why}.`;
  const others = more.length ? `<details class="tview in chants-more" data-id="chants-more"${open ? ' open' : ''}><summary>${more.length === 1 ? 'Your other chant' : `Your other ${more.length} chants`}</summary>
    ${more.map((x) => `<div class="chant-more">${lyric(x)}<p class="muted small">The ${esc(fans(x))}, since ${esc(shortDate(x.date))}. ${esc(x.why)}.</p></div>`).join('')}</details>` : '';
  return `<section class="chant${born ? ' born' : ''}" aria-label="${born ? 'A new chant' : 'Your chant'}">
  <div class="chant-head"><p class="kicker"><span aria-hidden="true">🎶</span> ${born ? 'A new chant in the stands' : 'Your chant'}</p><span class="tag sim">Simulated chant</span></div>
  ${lyric(ch)}
  <p class="muted small">${esc(where)} The fans are fictional and the words are the companion's own.</p>
  ${others}
</section>`;
}

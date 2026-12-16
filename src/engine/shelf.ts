// The card shelf: "Surprise me" (R27) and the one Home suggestion (R26). Deterministic.
import { CARDS } from '../data/protocol';
import type { CardDef } from '../data/protocol.types';
import type { CardType, Store } from '../storage/schema';
import { addDays, dateOf, ms, type LocalDate } from './dates';
import { cardType } from './actions';

export function notForMeTypes(s: Store, t: LocalDate): CardType[] {
  return s.shelf.notForMe.filter((x) => addDays(dateOf(x.at), 14) > t).map((x) => x.type);
}

export function surprise(s: Store, t: LocalDate): CardDef | null {
  const unopened = CARDS.filter((c) => !s.cards[c.id]);
  // Unopened cards first (options passed over in CH first, most recent first, then shelf order),
  // then opened cards from the least recently opened. The type rules apply to the whole list,
  // so a type repeats only when nothing else is left.
  // Moments in time, not text: offsets differ after travel or a clock change (review round 3, unknown 16, Sonnet 6).
  const passed = [...s.shelf.passedOver].sort((a, b) => ms(b.at) - ms(a.at))
    .map((p) => unopened.find((c) => c.id === p.cardId)).filter((c): c is CardDef => !!c);
  const seen = new Set(passed.map((c) => c.id));
  const opened = CARDS.filter((c) => s.cards[c.id]).sort((a, b) => {
    const la = s.cards[a.id].lastOpenedAt, lb = s.cards[b.id].lastOpenedAt;
    return ms(la) - ms(lb) || CARDS.indexOf(a) - CARDS.indexOf(b);
  });
  const candidates: CardDef[] = [...passed, ...unopened.filter((c) => !seen.has(c.id)), ...opened];
  const last = s.shelf.lastCardType;
  const nfm = notForMeTypes(s, t);
  const typeOf = (c: CardDef) => cardType(c.id, s);
  const exclusions: ((c: CardDef) => boolean)[] = [(c) => typeOf(c) !== last, (c) => !nfm.includes(typeOf(c))];
  // Drop the exclusions in reverse order until something is left.
  for (let k = exclusions.length; k >= 0; k--) {
    const ok = candidates.filter((c) => exclusions.slice(0, k).every((f) => f(c)));
    if (ok.length) return ok[0];
  }
  return candidates[0] ?? null;
}

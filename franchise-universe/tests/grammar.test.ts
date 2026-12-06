import { describe, expect, it } from "vitest";
import { articleFor, capitalizeSentences, fixArticles, polishProse, polishText, stripVerbatim, verbatim } from "@/lib/util/grammar";

describe("articleFor", () => {
  it.each([
    ["11-1", "an"],
    ["8-2", "an"],
    ["18-3", "an"],
    ["80-win", "an"],
    ["1-0", "a"],
    ["100-loss", "a"],
    ["1800s", "an"],
    ["2.45", "a"],
    [".500", "a"],
    [".800", "an"],
    ["eight-game", "an"],
    ["eleven-game", "an"],
    ["one-run", "a"],
    ["unanimous", "a"],
    ["utility", "a"],
    ["upset", "an"],
    ["hour", "an"],
    ["historic", "a"],
    ["RBI", "an"],
    ["ERA", "an"],
    ["MVP-caliber", "an"],
    ["K", "a"],
    ["A", "an"],
    ["B+", "a"],
    ["Okafor", "an"],
    ["Yankees", "a"],
    ['"Where', "a"],
  ])("%s -> %s", (token, want) => {
    expect(articleFor(token)).toBe(want);
  });
});

describe("fixArticles", () => {
  it("fixes articles before numbers and number words", () => {
    expect(fixArticles("The Red Sox dropped a 11-1 decision.")).toBe("The Red Sox dropped an 11-1 decision.");
    expect(fixArticles("It ended a eight-game losing streak.")).toBe("It ended an eight-game losing streak.");
    expect(fixArticles("an 3-2 win")).toBe("a 3-2 win");
  });

  it("fixes a capital article only at a sentence start", () => {
    expect(fixArticles("A 8-run lead disappeared.")).toBe("An 8-run lead disappeared.");
    expect(fixArticles("Done. A 11-game streak.")).toBe("Done. An 11-game streak.");
    expect(fixArticles("He earned a Grade A evaluation.")).toBe("He earned a Grade A evaluation.");
  });

  it("does not touch words containing a or an", () => {
    expect(fixArticles("Ana and Dana had a ace day")).toBe("Ana and Dana had an ace day");
    expect(fixArticles("banana an")).toBe("banana an");
  });

  it("leaves quoted speech alone", () => {
    const quote = 'Hale said: "We had a awesome night and a 8-run inning."';
    expect(fixArticles(quote)).toBe(quote);
    expect(fixArticles('Before: a 11-1 loss. "Keep a eye on it," Hale said.')).toBe('Before: an 11-1 loss. "Keep a eye on it," Hale said.');
  });

  it("leaves the user's own words alone and strips the marks when polished", () => {
    const text = `Notes: ${verbatim("we had a awesome rally")}. It was a 8-run inning.`;
    expect(polishText(text)).toBe("Notes: we had a awesome rally. It was an 8-run inning.");
    expect(stripVerbatim(verbatim("x"))).toBe("x");
  });

  it("is idempotent", () => {
    const once = fixArticles("a 11-1 loss and an 3-2 win and a RBI double");
    expect(fixArticles(once)).toBe(once);
    expect(once).toBe("an 11-1 loss and a 3-2 win and an RBI double");
  });
});

describe("capitalizeSentences", () => {
  it("capitalizes generated sentence starts", () => {
    expect(capitalizeSentences("ace Owen Delgado has been placed on the injured list.")).toBe("Ace Owen Delgado has been placed on the injured list.");
    expect(capitalizeSentences("It was close. rookie Elena Ashford hit a home run! then it rained.")).toBe("It was close. Rookie Elena Ashford hit a home run! Then it rained.");
    expect(capitalizeSentences("Since then:\napr 8: a setback\n• a clean return")).toBe("Since then:\nApr 8: a setback\n• A clean return");
  });

  it("leaves abbreviations, numbers and colons alone", () => {
    expect(capitalizeSentences("They beat the Rays 5-3 vs. the odds and hit .300 over the stretch.")).toBe("They beat the Rays 5-3 vs. the odds and hit .300 over the stretch.");
    expect(capitalizeSentences("Ownership's expectation: make the playoffs.")).toBe("Ownership's expectation: make the playoffs.");
    expect(capitalizeSentences("Ruiz went 2-for-4. 3 hits came late.")).toBe("Ruiz went 2-for-4. 3 hits came late.");
  });

  it("never changes the user's words or quoted speech", () => {
    const note = verbatim("threw 25 pitches, felt fine");
    expect(polishProse(`${note}`)).toBe("threw 25 pitches, felt fine");
    expect(polishProse(`The club said: "we'll see." more to come.`)).toBe(`The club said: "we'll see." More to come.`);
    expect(polishProse(`left fielder Ana Ruiz was sent down. ${verbatim("needs at-bats")}`)).toBe("Left fielder Ana Ruiz was sent down. needs at-bats");
  });
});

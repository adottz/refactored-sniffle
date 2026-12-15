# Write-up style (owner, Dec 15, 2026)

The owner wants long, data-dense write-ups for **YES and NO alike**: every claim a number with its sample size, the
reasoning chained from role to matchup to form, and nothing that doesn't move the call. Below are the two examples the
owner gave as the target, then how to build one from `python -m pickcheck "<pick>" --live --insights`.

## The owner's examples (verbatim)

> Henderson has been a lock for three rebounds whenever Portland's backcourt is this thin. With Jrue Holiday out, he is
> a perfect 3 for 3 over this line, grabbing exactly 3 against Memphis, Dallas and Atlanta. Without Lillard, he is a
> perfect 7 for 7, with at least 3 in every game and 6 and 5 in two of them. Lillard looks like he sits again. He is
> doubtful with a right calf injury, he has missed the last seven games and has never been upgraded from doubtful, and
> Portland has been careful with the 36 year old in his first season back from an Achilles injury that cost him all of
> last year. With Holiday also out, Morant and Henderson absorb the point guard minutes, which means more time for
> Henderson to stay on the floor and in the rebounding mix. The team is also missing Krejci, Sharpe and Yang Hansen,
> with Camara questionable, so every available body is needed.
>
> Denver gives up rebounds to guards, as simple as that.. The Nuggets rank 24th defending his position in rebounds and
> 22nd in offensive rebounds allowed, and they are 25th in paint points allowed and 25th against shots inside ten feet,
> which means plenty of missed shots coming off the rim. They also rank 27th defending above the break threes, 23rd in
> three point attempts allowed and 29th against catch and shoot, so a lot of long rebounds are bouncing out toward the
> perimeter, which is where a guard like Henderson picks them up. Denver's defensive rating ranks 23rd as well, so
> Portland should get plenty of shots off.
>
> Similar guards have also found boards against Denver as well. Podziemski finished with 7 on a 4.5 line, Isaiah Joe
> finished with 8 on a 3.5 line, and even Jamal Shead finished with 3 on a 1.5 line. There has been a total of 10 out of
> 15 similar players grabbing at least 3 rebounds against the Nuggets, which is the number Henderson needs. Lillard is
> likely out again, Holiday is out, Henderson has cleared this in 7 straight with Lillard out and the Nuggets are a soft
> rebounding matchup for guards, let's not overthink this.

> No Fox and wouldn't be surprised if Harper is ruled out as well for this one. Vassell gets a nice outside matchup so
> rolling with him in this one.
> - Vassell is over this line in 13/25 games this year averaging 11.9 PPG. In games without Fox this year he is over in
>   3/4 averaging 13 PPG on 13 FGA and 17% usage.
> - Good matchup against the Cavs who over the L10 games are allowing the 2nd most PPG, Transition PPG, C&S FGM, and the
>   5th highest C&S Frequency. Vassell scores 24% of his points in transition and 49% from C&S opportunities.
> - For what its worth he has some pretty funky home/away splits which date back to last year. At home this year he
>   only averages 9.9 PPG on 14.7% usage vs 14.5 PPG on 16.8% usage on the road.

## How to build one (every NBA prop: `--live --insights`)

1. **Verdict line first** (unchanged rule): YES/NO, the system's chance, the market's no-vig chance.
2. **Open with the thesis**: the single strongest fact, in plain words ("7 for 7 without Lillard").
3. **Role and injuries**: who is out/doubtful/questionable (reason, games missed in a row), what it does to minutes and
   usage, and the with/without splits with game-by-game numbers (this season first; "this season and last" only as
   backup).
4. **Matchup chain**: the opponent's ranks on the things that feed this stat (season and last 10, "Xth-most allowed"),
   tied to the player's own profile (e.g. he gets 22% of his points in transition; they allow the 2nd-most transition
   points). For rebounds, the opponent's own misses are the chances; a defense that lets his team shoot well means
   fewer boards. Label stand-ins honestly (spot-up jumpers ~ catch-and-shoot).
5. **Similar players vs this opponent**: how many cleared this number, named examples with their averages.
6. **Form and splits**: season / last 10 / last 5 hit rates, home/away with usage when tonight's venue matters,
   minutes trend.
7. **Model and market**: projection vs line, the model's and the market's chance, the ladder when it helps; say plainly
   when they're 10+ points apart.
8. **Bottom line** in the bettor's voice, then **Against:** (the best 2-3 facts the other way, from the AGAINST talking
   points) and **Flips if:** (one line).

Bullets are fine (the Vassell example). Leave out what doesn't move the call: no backtest table (one line at most,
only if it matters), no model internals, no stats that aren't tied to this prop. Every number comes from the system's
output; never invent a stat or a rank. Strong words ("7 for 7", "perfect") only when the sample says so, with the
sample shown. No EV, +EV or value talk. NO write-ups get the same depth, leading with why it fails.

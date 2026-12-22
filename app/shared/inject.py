"""Put the shared Ask and analytics modules (app/shared/ask.js, analytics.js and their CSS) into each app page, between the ASK-BEGIN / ASK-END markers.

    python app/shared/inject.py            # after editing ask.js; then republish each app

The first run on a page replaces its old Ask block (askView ... bindAsk) and adds the markers; later runs only swap
what's between them. Each page keeps its own sport bits above the markers (SP, STATCODES, ASK_PH, askSugs, pickDate,
rules, TOOLS)."""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
MOD = (ROOT / "app" / "shared" / "ask.js").read_text()
CSS = (ROOT / "app" / "shared" / "ask.css").read_text() + (ROOT / "app" / "shared" / "analytics.css").read_text()
AN = (ROOT / "app" / "shared" / "analytics.js").read_text()
STAGE = (ROOT / "app" / "shared" / "stage.js").read_text()             # the NBA and NFL pages only (they define STG)
STAGE_CSS = (ROOT / "app" / "shared" / "stage.css").read_text()
BETS = (ROOT / "app" / "shared" / "bets.js").read_text()                # the NBA page only (it has the BETS markers)
BETS_CSS = (ROOT / "app" / "shared" / "bets.css").read_text()
PAGES = [ROOT / "app" / p / "index.html" for p in ("pro", "nfl", "soccer")]


def inject(path):
    s = path.read_text()
    block = "/* ASK-BEGIN (app/shared/ask.js: edit there, then run app/shared/inject.py) */\n" + MOD.rstrip() + "\n/* ASK-END */\n"
    if "/* ASK-BEGIN" in s:
        s = re.sub(r"/\* ASK-BEGIN.*?/\* ASK-END \*/\n", lambda _: block, s, flags=re.S)
    else:
        a, b = s.index("\nfunction askView() {") + 1, s.index("\nasync function newsCheck(btn) {") + 1
        s = s[:a] + block + s[b:]
    an = "/* AN-BEGIN (app/shared/analytics.js: edit there, then run app/shared/inject.py) */\n" + AN.rstrip() + "\n/* AN-END */\n"
    if "/* AN-BEGIN" in s:
        s = re.sub(r"/\* AN-BEGIN.*?/\* AN-END \*/\n", lambda _: an, s, flags=re.S)
    else:
        i = s.index("/* ================= my picks (db)")
        s = s[:i] + an + s[i:]
    stage = "const STG = {" in s
    if stage:
        st = "/* STAGE-BEGIN (app/shared/stage.js: edit there, then run app/shared/inject.py) */\n" + STAGE.rstrip() + "\n/* STAGE-END */\n"
        if "/* STAGE-BEGIN" in s:
            s = re.sub(r"/\* STAGE-BEGIN.*?/\* STAGE-END \*/\n", lambda _: st, s, flags=re.S)
        else:
            i = s.index("/* ASK-END */\n") + len("/* ASK-END */\n")
            s = s[:i] + st + s[i:]
    bets = "/* BETS-BEGIN" in s
    if bets:
        bt = "/* BETS-BEGIN (app/shared/bets.js: edit there, then run app/shared/inject.py) */\n" + BETS.rstrip() + "\n/* BETS-END */\n"
        s = re.sub(r"/\* BETS-BEGIN.*?/\* BETS-END \*/\n", lambda _: bt, s, flags=re.S)
    css = "/* ASK-CSS-BEGIN */\n" + CSS.rstrip() + ("\n" + STAGE_CSS.rstrip() if stage else "") + ("\n" + BETS_CSS.rstrip() if bets else "") + "\n/* ASK-CSS-END */\n"
    if "/* ASK-CSS-BEGIN */" in s:
        s = re.sub(r"/\* ASK-CSS-BEGIN \*/.*?/\* ASK-CSS-END \*/\n", lambda _: css, s, flags=re.S)
    else:
        s = s.replace("</style>", css + "</style>", 1)
    path.write_text(s)
    print("injected", path.relative_to(ROOT))


if __name__ == "__main__":
    for p in PAGES:
        if p.exists():
            inject(p)
    sys.exit(0)

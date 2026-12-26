// The media engine from the FC 26 Career Companion (same author, branch claude/focused-hopper-khujpi), bundled by tools/build-media.sh.
// It writes the studio shows, press, posts and interviews from the matches of a career. Real presenters and outlets appear only in broadcasts and articles labelled as a career simulation.
var FCM = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // lib.js
  var lib_exports = {};
  __export(lib_exports, {
    REG: () => REG,
    applyAnswer: () => applyAnswer,
    buildWorld: () => buildWorld,
    chantsFor: () => chantsFor,
    findClubByName: () => findClubByName,
    makeClub: () => makeClub,
    newCareer: () => newCareer,
    normalizeEvent: () => normalizeEvent,
    normalizeMatch: () => normalizeMatch,
    outlet: () => outlet,
    person: () => person,
    program: () => program,
    threadOf: () => threadOf
  });

  // registry/sources.json
  var sources_default = {
    checked: "2026-12-12",
    method_note: "Sources were checked on 2026-12-10 (the 2026-27 league line-ups on 2026-12-11) through web search run from this project's environment. Direct page fetches are blocked by the environment's network policy, so each fact was confirmed from search results that summarise the cited page, not by opening it. 'single' marks a fact found in one secondary source only.",
    sources: [
      {
        id: "pplus-ucltoday",
        title: "UCL Today (show page, episodes to Dec 8, 2026)",
        publisher: "Paramount+",
        url: "https://www.paramountplus.com/shows/ucl-today/",
        published: "2026-12-08",
        kind: "official-broadcaster"
      },
      {
        id: "svg-2026-ucltoday",
        title: "CBS Sports 'UEFA Champions League Today' studio show heads to Budapest for final",
        publisher: "Sports Video Group",
        url: "https://www.sportsvideo.org/2026/05/29/increasingly-popular-cbs-sports-uefa-champions-league-today-studio-show-heads-to-budapest-for-final/",
        published: "2026-05-29",
        kind: "trade-press"
      },
      {
        id: "svg-2024-wembley",
        title: "UCL Today studio show is pitchside at Wembley",
        publisher: "Sports Video Group",
        url: "https://www.sportsvideo.org/2024/05/31/uefa-champions-league-final-2024-cbs-sports-ucl-today-studio-show-is-pitchside-at-wembley-stadium/",
        published: "2024-05-31",
        kind: "trade-press"
      },
      {
        id: "svg-2025-crossover",
        title: "CBS Sports provides one-of-a-kind production for UEFA Champions League crossover event",
        publisher: "Sports Video Group",
        url: "https://www.sportsvideo.org/2025/12/09/cbs-sports-provides-one-of-a-kind-production-for-uefa-champions-league-crossover-event/",
        published: "2025-12-09",
        kind: "trade-press"
      },
      {
        id: "wst-cbs-studio",
        title: "Behind-the-scenes look at CBS's Champions League studio",
        publisher: "World Soccer Talk",
        url: "https://worldsoccertalk.com/tv/behind-the-scenes-look-at-cbss-champions-league-studio/",
        kind: "press"
      },
      {
        id: "wiki-kate-scott",
        title: "Kate Scott (British presenter)",
        publisher: "Wikipedia",
        url: "https://en.wikipedia.org/wiki/Kate_Scott_(British_presenter)",
        kind: "encyclopedia"
      },
      {
        id: "ringer-kate-scott",
        title: "Kate Scott (formerly Abdo) and CBS's Champions League show",
        publisher: "The Ringer",
        url: "https://www.theringer.com/soccer/2024/10/1/24258871/kate-scott-abdo-cbs-champions-league-show-husband-malik-scott",
        published: "2024-10-01",
        kind: "press"
      },
      {
        id: "aa-kate-scott",
        title: "Kate Abdo becomes Kate Scott on CBS Champions League Today",
        publisher: "Awful Announcing",
        url: "https://awfulannouncing.com/cbs/kate-abdo-scott-sports-champions-league-today.html",
        published: "2024-09-17",
        kind: "press"
      },
      {
        id: "sb-richards-host",
        title: "CBS studio erupts after Micah Richards takes over from Kate Scott as host",
        publisher: "SPORTbible",
        url: "https://www.sportbible.com/football/football-news/champions-league/micah-richards-cbs-sports-kate-scott-thierry-henry-362802-20260414",
        published: "2026-04-14",
        kind: "press"
      },
      {
        id: "sb-schmeichel-anfield",
        title: "Peter Schmeichel and Jamie Carragher live from Anfield (CBS)",
        publisher: "SPORTbible",
        url: "https://www.sportbible.com/football/football-news/champions-league/peter-schmeichel-jamie-carragher-cbs-joke-368500-20260318",
        published: "2026-03-18",
        kind: "press"
      },
      {
        id: "sofa-schmeichel",
        title: "Sofascore exclusive interview: Peter Schmeichel",
        publisher: "Sofascore",
        url: "https://www.sofascore.com/news/sofascore-exclusive-interview-peter-schmeichel-part-1",
        kind: "interview"
      },
      {
        id: "ppe-cantor",
        title: "Nico Cantor, CBS Sports talent bio",
        publisher: "Paramount Press Express",
        url: "https://www.paramountpressexpress.com/cbs-sports/talent/?view=nico-cantor",
        kind: "official-broadcaster"
      },
      {
        id: "rg-cantor",
        title: "Nico Cantor opens up on hosting The Golazo Show",
        publisher: "RG",
        url: "https://rg.org/news/soccer/nico-cantor-opens-up-the-golazo-show",
        kind: "press"
      },
      {
        id: "cbs-cantor-booth",
        title: "Andres Cantor gets bucket-list broadcast with first father-son booth",
        publisher: "CBS Sports",
        url: "https://www.cbssports.com/soccer/news/legendary-andres-cantor-gets-bucket-list-broadcast-with-first-father-son-booth-in-major-u-s-sports",
        published: "2025-03",
        kind: "official-broadcaster"
      },
      {
        id: "icdb-ucltoday-jan26",
        title: "CBS UEFA Champions League Today commentators, 28/01/2026",
        publisher: "ICDb",
        url: "https://icdb.tv/match/294687-CBS-UEFA-Champions-League-Today",
        published: "2026-01-28",
        kind: "listing"
      },
      {
        id: "cbs-golazo-network",
        title: "CBS Sports Golazo Network: how to watch",
        publisher: "CBS Sports",
        url: "https://www.cbssports.com/promotions/cbs-sports-golazo-network-how-to-watch-live-stream-a-24-hour-streaming-soccer-channel-online/",
        kind: "official-broadcaster"
      },
      {
        id: "goal-cbs-panel",
        title: "Thierry Henry rubbishes suggestion CBS show is an act",
        publisher: "GOAL",
        url: "https://www.goal.com/en/lists/nobody-acting-arsenal-legend-thierry-henry-rubbishes-suggestion-cbs-sports-champions-league-show-kate-scott-micah-richards-jamie-carragher/blt09b29ed0397e1115",
        kind: "press"
      },
      {
        id: "sb-richards-fear",
        title: "Micah Richards' 'biggest fear' for the CBS show",
        publisher: "SPORTbible",
        url: "https://www.sportbible.com/football/football-news/micah-richards-jamie-carragher-thierry-henry-cbs-sports-928665-20240507",
        published: "2024-05-07",
        kind: "press"
      },
      {
        id: "uefa-ucl-regs-2627",
        title: "Regulations of the UEFA Champions League 2026/27 (reader)",
        publisher: "UEFA",
        url: "https://documents.uefa.com/r/Regulations-of-the-UEFA-Champions-League-2026/27-Online",
        published: "2026-07-29",
        kind: "regulation"
      },
      {
        id: "uefa-art79",
        title: "Article 79 Media activities on the day before the match (UCL 2026/27)",
        publisher: "UEFA",
        url: "https://documents.uefa.com/r/Regulations-of-the-UEFA-Champions-League-2026/27/Article-79-Media-activities-on-the-day-before-the-match-Online",
        kind: "regulation"
      },
      {
        id: "uefa-art80",
        title: "Article 80 Matchday media activities (UCL 2026/27)",
        publisher: "UEFA",
        url: "https://documents.uefa.com/r/Regulations-of-the-UEFA-Champions-League-2026/27/Article-80-Matchday-media-activities-Online",
        kind: "regulation"
      },
      {
        id: "uefa-art85",
        title: "Article 85 Media facilities (UCL 2026/27)",
        publisher: "UEFA",
        url: "https://documents.uefa.com/r/Regulations-of-the-UEFA-Champions-League-2026/27/Article-85-Media-facilities-Online",
        kind: "regulation"
      },
      {
        id: "uefa-regs-0910",
        title: "Regulations of the UEFA Champions League 2009/10",
        publisher: "UEFA",
        url: "https://www.uefa.com/MultimediaFiles/Download/Regulations/competitions/UCL/84/52/77/845277_DOWNLOAD.pdf",
        kind: "regulation"
      },
      {
        id: "wmlive-matchsheet",
        title: "UCL match sheet: 23 players, 15 officials, 75 minutes",
        publisher: "WMLive",
        url: "https://wmlive.net/post/klive-uefa-champions-league-match-sheet-23-players-15-officials-75-minutes/",
        kind: "press",
        single: true
      },
      {
        id: "uefa-tog",
        title: "All you need to know about the UEFA technical observers",
        publisher: "UEFA",
        url: "https://www.uefa.com/uefachampionsleague/news/029d-1ebc5919370a-12e5f6ca70df-1000--all-you-need-to-know-about-the-uefa-technical-observers-for-the-202526-champions-league-season/",
        kind: "official-competition"
      },
      {
        id: "uefa-potm-2627",
        title: "Every 2026/27 UEFA Champions League Player of the Match",
        publisher: "UEFA",
        url: "https://www.uefa.com/uefachampionsleague/news/02a9-218b8766a6ce-03f12a507d5c-1000--every-2026-27-uefa-champions-league-player-of-the-match/",
        kind: "official-competition"
      },
      {
        id: "uefa-where-to-watch",
        title: "UEFA club competitions: where to watch",
        publisher: "UEFA",
        url: "https://www.uefa.com/news/0253-0d82037aaedd-f371c464f919-1000--where-to-watch-the-games/",
        kind: "official-competition"
      },
      {
        id: "gbn-pl-access",
        title: "Clubs able to block dressing room cameras; Premier League media access details",
        publisher: "GB News",
        url: "https://www.gbnews.com/sport/football/football-clubs-block-dressing-room-camera-premier-league",
        kind: "press"
      },
      {
        id: "gbn-pl-halftime",
        title: "Premier League introduces half-time interviews",
        publisher: "GB News",
        url: "https://www.gbnews.com/sport/football/premier-league-half-time-interviews-2672454149",
        kind: "press"
      },
      {
        id: "laliga-guide-2017",
        title: "LaLiga practical guide for players (interview regulation)",
        publisher: "LaLiga",
        url: "https://assets.laliga.com/assets/201608/22154639guia-practica-jugadores-2017.pdf",
        published: "2017",
        kind: "regulation"
      },
      {
        id: "yahoo-ucl-tv-2627",
        title: "How to watch Champions League 2026/27",
        publisher: "Yahoo Sports",
        url: "https://sports.yahoo.com/articles/watch-champions-league-2026-27-070000074.html",
        kind: "press"
      },
      {
        id: "wiki-uk-rights",
        title: "Sports broadcasting contracts in the United Kingdom",
        publisher: "Wikipedia",
        url: "https://en.wikipedia.org/wiki/Sports_broadcasting_contracts_in_the_United_Kingdom",
        kind: "encyclopedia"
      },
      {
        id: "101gg-motd-2627",
        title: "BBC confirms Match of the Day line-up for 2026-27",
        publisher: "101 Great Goals",
        url: "https://www.101greatgoals.com/football/premier-league/bbc-confirms-match-of-the-day-line-up/",
        published: "2026-08",
        kind: "press"
      },
      {
        id: "lad-motd-2627",
        title: "BBC confirms Match of the Day pundit changes",
        publisher: "LADbible",
        url: "https://www.ladbible.com/entertainment/tv/match-of-the-day-pundits-bbc-new-confirmed-tv-958671-20260819",
        published: "2026-08-19",
        kind: "press"
      },
      {
        id: "goal-ff-cancelled",
        title: "BBC cancels Football Focus after 52 years",
        publisher: "GOAL",
        url: "https://www.goal.com/en-gb/lists/bbc-cancels-football-focus-after-52-years-as-decision-made-on-alex-scott-s-future/bltfc6d18c8d1469d2a",
        published: "2026-04-23",
        kind: "press"
      },
      {
        id: "gbn-ff-final",
        title: "Alex Scott determined to end Football Focus on a high",
        publisher: "GB News",
        url: "https://www.gbnews.com/sport/football/alex-scott-football-focus-determined-axing",
        published: "2026-04",
        kind: "press"
      },
      {
        id: "sky-mnf-2627",
        title: "Carragher and Neville pick the 2026/27 title winner on Monday Night Football",
        publisher: "Sky Sports",
        url: "https://www.skysports.com/football/news/11661/13576703/premier-league-season-predictions-jamie-carragher-and-gary-neville-pick-the-title-winner-and-players-to-watch-in-2026-27",
        published: "2026-08",
        kind: "official-broadcaster"
      },
      {
        id: "sb-mnf-opener",
        title: "Carragher on the first MNF of 2026/27 with Neville and host Dave Jones",
        publisher: "SPORTbible",
        url: "https://www.sportbible.com/football/football-news/jamie-carragher-liverpool-sky-sports-mnf-gary-neville-162108-20260824",
        published: "2026-08-24",
        kind: "press"
      },
      {
        id: "wiki-mnf",
        title: "Monday Night Football (British TV programme)",
        publisher: "Wikipedia",
        url: "https://en.wikipedia.org/wiki/Monday_Night_Football_(British_TV_programme)",
        kind: "encyclopedia"
      },
      {
        id: "sky-solhekol-chief",
        title: "Kaveh Solhekol appointed as new Chief Reporter at Sky Sports News",
        publisher: "Sky Sports",
        url: "https://www.skysports.com/more-sports/news/12538468/kaveh-solhekol-appointed-as-new-chief-reporter-at-sky-sports-news",
        published: "2022-02-11",
        kind: "official-broadcaster"
      },
      {
        id: "sky-wilcox-dec26",
        title: "Jason Wilcox leaves Man Utd: key questions answered",
        publisher: "Sky Sports",
        url: "https://www.skysports.com/football/news/13618720/jason-wilcox-leaves-man-utd-director-of-football-sacked-but-what-now-for-mauricio-pochettino-key-questions-answered",
        published: "2026-12-01",
        kind: "official-broadcaster"
      },
      {
        id: "888-tnt-2627",
        title: "TNT Sports presenters and pundits 2026/27",
        publisher: "888sport blog",
        url: "https://www.888sport.com/blog/football/tnt-sports-presenters-pundits",
        kind: "press"
      },
      {
        id: "fft-tnt",
        title: "TNT Sports presenters, pundits and commentators",
        publisher: "FourFourTwo",
        url: "https://www.fourfourtwo.com/features/tnt-sports-presenters-pundits-commentators",
        kind: "press"
      },
      {
        id: "yahoo-tnt-week",
        title: "Who are the commentators and pundits on TNT Sports this week?",
        publisher: "Yahoo Sports",
        url: "https://sports.yahoo.com/articles/commentators-pundits-tnt-sports-week-154214571.html",
        kind: "press",
        single: true
      },
      {
        id: "advtv-tnt-2627",
        title: "Over 700 football matches on TNT Sports in 2026/27",
        publisher: "Advanced Television",
        url: "https://www.advanced-television.com/2026/08/13/over-700-football-matches-on-tnt-sports-in-2026-27-season/",
        published: "2026-08-13",
        kind: "trade-press"
      },
      {
        id: "amazon-uk-ucl",
        title: "UEFA Champions League on Prime Video in the UK",
        publisher: "About Amazon UK",
        url: "https://www.aboutamazon.co.uk/news/entertainment/how-to-watch-the-champions-league-on-prime-video",
        kind: "official-broadcaster"
      },
      {
        id: "amazon-global-ucl",
        title: "How to watch UEFA Champions League on Prime Video, 2026-27 schedule",
        publisher: "About Amazon",
        url: "https://www.aboutamazon.com/news/entertainment/champions-league-prime-video-how-to-watch-schedule",
        kind: "official-broadcaster"
      },
      {
        id: "svg-espn-wc26",
        title: "ESPN announces English- and Spanish-language World Cup 2026 coverage",
        publisher: "Sports Video Group",
        url: "https://www.sportsvideo.org/2026/06/11/espn-announces-extensive-english-and-spanish-language-world-cup-2026-coverage/",
        published: "2026-06-11",
        kind: "trade-press"
      },
      {
        id: "espn-press-wc26",
        title: "ESPN to provide expansive news and information coverage of World Cup 2026",
        publisher: "ESPN Press Room",
        url: "https://espnpressroom.com/press-release/espn-to-provide-expansive-news-and-information-coverage-of-world-cup-2026/",
        published: "2026-06",
        kind: "official-broadcaster"
      },
      {
        id: "espn-press-jan26",
        title: "ESPN European soccer spotlight (January 2026)",
        publisher: "ESPN Press Room",
        url: "https://espnpressroom.com/us/press-releases/2026/01/espn-european-soccer-spotlight-supercopa-de-espana-fa-cup-third-round-bundesliga-return-and-laliga-action/",
        published: "2026-01",
        kind: "official-broadcaster"
      },
      {
        id: "yahoo-athletic-wc",
        title: "Laura Williamson on The Athletic's 2026 World Cup coverage",
        publisher: "Yahoo Sports / Awful Announcing",
        url: "https://sports.yahoo.com/articles/laura-williamson-athletic-comprehensive-2026-120056351.html",
        published: "2026",
        kind: "press"
      },
      {
        id: "athletic-fc-podcast",
        title: "The Athletic FC Podcast",
        publisher: "Apple Podcasts",
        url: "https://podcasts.apple.com/il/podcast/the-athletic-fc-podcast/id1488521447",
        kind: "listing"
      },
      {
        id: "ft-wilcox-ornstein",
        title: "Jason Wilcox leaves role as Man Utd director of football (Ornstein, Whitwell)",
        publisher: "FootballTransfers",
        url: "https://www.footballtransfers.com/en/transfer-news/uk-premier-league/2026/12/jason-wilcox-leaves-role-as-man-utd-director-of-football-david-ornstein",
        published: "2026-12",
        kind: "aggregator"
      },
      {
        id: "eotk-pearce-sept26",
        title: "James Pearce approves of expected Liverpool sporting director hire",
        publisher: "Empire of the Kop",
        url: "https://www.empireofthekop.com/2026/09/23/james-pearce-approves-of-expected-liverpool-sporting-director-hire/",
        published: "2026-09-23",
        kind: "aggregator"
      },
      {
        id: "fichajes-cortegana",
        title: "3 options for Real Madrid's defense (citing Mario Cortegana, The Athletic)",
        publisher: "Fichajes.net",
        url: "https://www.fichajes.net/en/news/3-options-for-real-madrids-defense-20260617.html",
        published: "2026-06-17",
        kind: "aggregator"
      },
      {
        id: "elgol-cortegana",
        title: "Real Madrid: Vinicius, Mbappe and defending (citing Mario Cortegana)",
        publisher: "El Gol Digital",
        url: "https://www.elgoldigital.com/futbol/real-madrid-cf/real-madrid-vinicius-mbappe-rivalidad-defensa-valdebebas/",
        kind: "aggregator"
      },
      {
        id: "digg-ballus",
        title: "Pol Ballus profile (FC Barcelona writer at The Athletic)",
        publisher: "Digg",
        url: "https://digg.com/u/polballus",
        kind: "aggregator",
        single: true
      },
      {
        id: "telegram-stone",
        title: "Repost of BBC Sport piece by Simon Stone",
        publisher: "r/reddevils Telegram mirror",
        url: "https://t.me/s/r_reddevils/42115",
        kind: "aggregator"
      },
      {
        id: "wiki-mcnulty",
        title: "Phil McNulty",
        publisher: "Wikipedia",
        url: "https://en.wikipedia.org/wiki/Phil_McNulty",
        kind: "encyclopedia"
      },
      {
        id: "jn-mcnulty",
        title: "Phil McNulty bylines (2026)",
        publisher: "journalist.net",
        url: "https://journalist.net/phil.mcnulty",
        kind: "listing"
      },
      {
        id: "jn-mokbel",
        title: "Sami Mokbel bylines (BBC Sport, 2026)",
        publisher: "journalist.net",
        url: "https://journalist.net/sami.mokbel",
        kind: "listing"
      },
      {
        id: "jn-steinberg",
        title: "Jacob Steinberg bylines (Guardian, 2026)",
        publisher: "journalist.net",
        url: "https://journalist.net/jacob.steinberg",
        kind: "listing"
      },
      {
        id: "jn-lowe",
        title: "Sid Lowe bylines (Guardian, 2026)",
        publisher: "journalist.net",
        url: "https://journalist.net/sid.lowe",
        kind: "listing"
      },
      {
        id: "fe-lowe",
        title: "How Sid Lowe became the voice of Spanish football in English",
        publisher: "Football España",
        url: "https://www.football-espana.net/2025/12/19/sid-lowe-interview",
        published: "2025-12-19",
        kind: "interview"
      },
      {
        id: "hachette-wilson",
        title: "Jonathan Wilson (author page)",
        publisher: "Hachette",
        url: "https://www.hachette.com.au/jonathan-wilson",
        kind: "publisher"
      },
      {
        id: "muck-wilson",
        title: "Jonathan Wilson articles",
        publisher: "Muck Rack",
        url: "https://muckrack.com/jonawils/articles",
        kind: "listing"
      },
      {
        id: "hola-pedrerol",
        title: "Josep Pedrerol signs for Mediaset: El Chiringuito changes home after 13 years",
        publisher: "Hola",
        url: "https://www.hola.com/actualidad/20260721914019/josep-pedrerol-ficha-mediaset-el-chiringuito-cambia-casa-trece-anos-en-atresmedia/",
        published: "2026-07-21",
        kind: "press"
      },
      {
        id: "eldiario-chiringuito",
        title: "Mediaset presents El Chiringuito: channels, schedule and debut",
        publisher: "elDiario.es (Vertele)",
        url: "https://www.eldiario.es/vertele/noticias/mediaset-presenta-el-chiringuito-josep-pedrerol-confirma-cadenas-emision-fija-estreno-anuncia-3-fichajes_1_13417926.html",
        published: "2026-08",
        kind: "press"
      },
      {
        id: "wiki-larguero",
        title: "El Larguero",
        publisher: "Wikipedia",
        url: "https://en.wikipedia.org/wiki/El_Larguero",
        kind: "encyclopedia"
      },
      {
        id: "que-egm-2026",
        title: "La SER and El Larguero after the first 2026 EGM wave",
        publisher: "Que!",
        url: "https://www.que.es/2026/04/16/ser-francino-futbol-cope-egm/",
        published: "2026-04-16",
        kind: "press"
      },
      {
        id: "eg-madrid-press",
        title: "El Madrid y los periodistas, una guerra interminable",
        publisher: "El Generacional",
        url: "https://elgeneracionalpost.com/deportes/2026/0924/285104/el-madrid-y-los-periodistas-una-guerra-interminable.html",
        published: "2026-09-24",
        kind: "press"
      },
      {
        id: "local-spanish-press",
        title: "A foreigner's guide to understanding the Spanish press",
        publisher: "The Local Spain",
        url: "https://www.thelocal.es/20220126/a-foreigners-guide-to-understanding-the-spanish-press-in-five-minutes",
        kind: "press"
      },
      {
        id: "wiki-marca",
        title: "Marca (newspaper)",
        publisher: "Wikipedia",
        url: "https://en.wikipedia.org/wiki/Marca_(newspaper)",
        kind: "encyclopedia"
      },
      {
        id: "dailybriefing-falk",
        title: "Christian Falk's Daily Briefing",
        publisher: "The Daily Briefing",
        url: "https://thedailybriefing.io/p/christian-falk-bayern-liverpool-chelsea-premier-league-bundesliga",
        kind: "newsletter"
      },
      {
        id: "moyens-falk",
        title: "Christian Falk (BILD head of football) report",
        publisher: "moyens.net",
        url: "https://de.moyens.net/fussball/deal-koennte-zustande-kommen-manchester-citys-sehr/",
        kind: "aggregator"
      },
      {
        id: "skyit-calciomercato",
        title: "Calciomercato, news e trattative (Calciomercato - L'Originale)",
        publisher: "Sky Sport Italia",
        url: "https://sport.sky.it/calciomercato/2026/07/04/calciomercato-news-trattative-oggi-4-luglio",
        published: "2026-07-04",
        kind: "official-broadcaster"
      },
      {
        id: "lndf-tanzi",
        title: "Avant France-Italie, posez vos questions à Loïc Tanzi (L'Équipe)",
        publisher: "Les Nouvelles du Foot",
        url: "https://lesnouvellesdufoot.fr/avant-france-italie-posez-vos-questions-a-loic-tanzi/",
        published: "2026-10-02",
        kind: "aggregator"
      },
      {
        id: "wiki-romano",
        title: "Fabrizio Romano",
        publisher: "Wikipedia",
        url: "https://en.wikipedia.org/wiki/Fabrizio_Romano",
        kind: "encyclopedia"
      },
      {
        id: "sporza-romano",
        title: "Storm rond bedenkelijke post: is transferkoning Fabrizio Romano een gevaarlijke weg ingeslagen?",
        publisher: "Sporza",
        url: "https://sporza.be/nl/2026/03/04/storm-rond-bedenkelijke-post-en-duistere-verhalen-is-transferkoning-fabrizio-romano-een-gevaarlijke-weg-ingeslagen~1772636080900/",
        published: "2026-03-04",
        kind: "press"
      },
      {
        id: "bluewin-kicker",
        title: "kicker ranking: Kobel again best Bundesliga goalkeeper",
        publisher: "blue News",
        url: "https://www.bluewin.ch/en/sport/football/gregor-kobel-best-bundesliga-goalie-again-joel-schmied-also-impresses-3038053.html",
        kind: "press"
      },
      {
        id: "sosfanta-gazzetta",
        title: "Le pagelle Gazzetta (Italy ratings)",
        publisher: "SOS Fanta",
        url: "https://www.sosfanta.com/news/italia-le-pagelle-gazzetta-dimarco-prende-piu-di-retegui-pellegrini-horror-male-bastoni/amp/",
        kind: "aggregator"
      },
      {
        id: "wiki-dr-nt",
        title: "Dominican Republic national football team",
        publisher: "Wikipedia",
        url: "https://en.wikipedia.org/wiki/Dominican_Republic_national_football_team",
        kind: "encyclopedia"
      },
      {
        id: "end-mariano-return",
        title: "Mariano regresa a la seleccion de RD luego de mas de una decada",
        publisher: "El Nuevo Diario",
        url: "https://elnuevodiario.com.do/mariano-regresa-a-la-seleccion-de-rd-luego-de-mas-de-una-decada/",
        published: "2025-03",
        kind: "press"
      },
      {
        id: "acento-pr-win",
        title: "Dominicanos ganan a Puerto Rico con goles de Mariano Diaz y Junior Firpo",
        publisher: "Acento",
        url: "https://acento.com.do/deportes/dominicanos-ganan-a-puerto-rico-con-goles-de-mariano-diaz-y-junior-firpo-9474929.html",
        published: "2025-03",
        kind: "press"
      },
      {
        id: "eldia-mariano-out",
        title: "Mariano Diaz declina convocatoria de la seleccion dominicana",
        publisher: "El Día",
        url: "https://eldia.com.do/mariano-diaz-decice-salirse-convocatoria-seleccion-rd/",
        published: "2025-06",
        kind: "press"
      },
      {
        id: "vavel-dr-cnl",
        title: "Dominican Republic results, CONCACAF Nations League 2026-27",
        publisher: "VAVEL",
        url: "https://www.vavel.com/en-us/data/dominican-republic/results/",
        published: "2026-10",
        kind: "listing"
      },
      {
        id: "listin-wc-coverage",
        title: "Pio Deportes y CDN anuncian cobertura oficial de la Copa Mundial para RD",
        publisher: "Listín Diario",
        url: "https://listindiario.com/el-deporte/futbol/20260610/pio-deportes-cdn-anuncian-cobertura-oficial-copa-mundial-fifa-rd_909324.html",
        published: "2026-06-10",
        kind: "press"
      },
      {
        id: "cdn-wc-coverage",
        title: "Pio Deportes, CDN y CDN Deportes traen el Mundial para RD",
        publisher: "CDN Deportes",
        url: "https://cdndeportes.com.do/mundial-2026-cdn-pio-deportes-transmision-rd/",
        published: "2026-06",
        kind: "press"
      },
      {
        id: "romero-jara-2024",
        title: "The more we post, the better? A comparative analysis of fan engagement on social media profiles of football leagues (Romero-Jara, Solanellas, Lopez-Carril, Kolyperas, Anagnostopoulos), International Journal of Sports Marketing and Sponsorship 25(3):578-599, doi:10.1108/IJSMS-12-2023-0252",
        publisher: "Emerald",
        url: "https://www.emerald.com/ijsms/article/25/3/578/1219856/The-more-we-post-the-better-A-comparative-analysis",
        published: "2024",
        kind: "academic"
      },
      {
        id: "romero-jara-2024-oa",
        title: "Open-access copy of Romero-Jara et al. (2024)",
        publisher: "University of Stirling",
        url: "https://dspace.stir.ac.uk/retrieve/8eebd569-4015-4207-8883-db5127c2c864/10-1108_IJSMS-12-2023-0252.pdf",
        published: "2024",
        kind: "academic"
      },
      {
        id: "sportico-yamal",
        title: "Lamine Yamal poised to be brand sensation after World Cup win",
        publisher: "Sportico",
        url: "https://www.sportico.com/leagues/soccer/2026/lamine-yamal-spain-world-cup-win-global-brand-1234939458/",
        published: "2026-07",
        kind: "press"
      },
      {
        id: "modash-yamal",
        title: "lamineyamal Instagram stats",
        publisher: "Modash",
        url: "https://www.modash.io/find-influencers/instagram/lamineyamal",
        published: "2026-10-31",
        kind: "analytics"
      },
      {
        id: "hype-yamal",
        title: "@lamineyamal Instagram stats",
        publisher: "HypeAuditor",
        url: "https://hypeauditor.com/instagram/lamineyamal/",
        published: "2026-09",
        kind: "analytics"
      },
      {
        id: "bolavip-wc-ig",
        title: "Which World Cup 2026 star has the most Instagram followers?",
        publisher: "Bolavip",
        url: "https://bolavip.com/en/world-cup/fifa-world-cup-stars-most-instagram-followers-ranking",
        published: "2026-06-08",
        kind: "press"
      },
      {
        id: "fbm-2025-players",
        title: "Players with the strongest social media follower growth in 2025",
        publisher: "Football Benchmark (X post)",
        url: "https://x.com/Football_BM/status/2008825946393223403",
        published: "2026-01",
        kind: "analytics"
      },
      {
        id: "es-bellingham-2023",
        title: "Jude Bellingham scores 1.37m follower boost after move to Real Madrid",
        publisher: "Express & Star",
        url: "https://www.expressandstar.com/news/dudley/stourbridge/stourbridges-jude-bellingham-scores-137m-follower-boost-after-move-to-real-madrid-5859209",
        published: "2023-06",
        kind: "press"
      },
      {
        id: "pulse-bellingham-2023",
        title: "Bellingham becomes most followed English footballer on Instagram",
        publisher: "Pulse Sports",
        url: "https://www.pulsesports.ng/football/story/bellingham-trumps-rashford-to-become-most-followed-english-footballer-on-instagram-2023090718050953570",
        published: "2023-09-07",
        kind: "press"
      },
      {
        id: "br-haaland-wc",
        title: "Erling Haaland gained 22 million Instagram followers during Norway's World Cup run",
        publisher: "Bleacher Report",
        url: "https://bleacherreport.com/articles/25454004-erling-haaland-gained-22-million-instagram-followers-during-norways-epic-world-cup-run",
        published: "2026-07",
        kind: "press"
      },
      {
        id: "aj-wc-social",
        title: "Five football players who rose to social media stardom at the World Cup",
        publisher: "Al Jazeera",
        url: "https://www.aljazeera.com/sports/2026/7/18/five-football-players-who-rose-to-social-media-stardom-at-the-world-cup",
        published: "2026-07-18",
        kind: "press"
      },
      {
        id: "ig-haaland-reels",
        title: "How Erling Haaland became the fastest-growing footballer on Instagram using Reels",
        publisher: "Instagram (creators blog)",
        url: "https://creators.instagram.com/blog/from-the-pitch-to-the-world-erling-haaland",
        kind: "platform"
      },
      {
        id: "iwf-tiktok-clubs",
        title: "TikTok dominates club social media growth",
        publisher: "Inside World Football",
        url: "https://www.insideworldfootball.com/2026/12/02/tiktok-dominates-club-social-media-growth-as-apps-face-content-competition/",
        published: "2026-12-02",
        kind: "press"
      },
      {
        id: "iwf-clubs-social",
        title: "Barca and Real Madrid lead world's social media, Haaland rows into contention",
        publisher: "Inside World Football",
        url: "https://www.insideworldfootball.com/2026/11/27/barca-and-real-madrid-lead-worlds-social-media-erling-haaland-rows-into-contention/",
        published: "2026-11-27",
        kind: "press"
      },
      {
        id: "fbm-roundup",
        title: "Football Benchmark social media roundup",
        publisher: "Football Benchmark",
        url: "https://footballbenchmark.com/w/football_benchmark_social_media_roundup",
        kind: "analytics"
      },
      {
        id: "wiki-ig-most",
        title: "List of most-followed Instagram accounts (updated 14 Nov 2026)",
        publisher: "Wikipedia",
        url: "https://en.wikipedia.org/wiki/List_of_most-followed_Instagram_accounts",
        published: "2026-11-14",
        kind: "encyclopedia"
      },
      {
        id: "sc-x-clubs",
        title: "Most popular football Twitter accounts for 2024/25",
        publisher: "Sportscasting",
        url: "https://www.sportscasting.com/uk/news/most-popular-football-twitter-accounts-2024-25/",
        kind: "press"
      },
      {
        id: "owlstat-er",
        title: "Instagram engagement rate by follower count: 2026 benchmarks (22,646 accounts)",
        publisher: "Owlstat",
        url: "https://owlstat.io/instagram-engagement-benchmarks/",
        published: "2026-10",
        kind: "analytics"
      },
      {
        id: "playersells-er",
        title: "Instagram engagement rate benchmarks, measured not surveyed (athletes vs publishers)",
        publisher: "PlayerSells",
        url: "https://playersells.com/learn/instagram-engagement-rate-benchmarks-measured-not-surveyed",
        kind: "analytics",
        single: true
      },
      {
        id: "ekonomista-fees",
        title: "The Economics of Football: transfer fees and social media (hedonic study)",
        publisher: "Ekonomista",
        url: "https://ekonomista.pte.pl/pdf-219919-139671?filename=The-Economics-of-Football.pdf",
        kind: "academic"
      },
      {
        id: "soulie-fake",
        title: "Online popularity, fake followers and soccer players' value (Soulie et al.)",
        publisher: "ResearchGate",
        url: "https://www.researchgate.net/profile/Nicolas-Soulie/publication/360105751_Online_Popularity_Manipulation_on_Social_Media_Short-term_Benefits_and_Long-term_Costs/links/627a3a812f9ccf58eb3d4289/Online-Popularity-Manipulation-on-Social-Media-Short-term-Benefits-and-Long-term-Costs.pdf",
        kind: "academic"
      },
      {
        id: "cuni-bundesliga",
        title: "Social media popularity and Bundesliga player values (thesis)",
        publisher: "Charles University",
        url: "https://dspace.cuni.cz/bitstream/handle/20.500.11956/126521/130303682.pdf",
        kind: "academic"
      },
      {
        id: "rsoccer-mt-wiki",
        title: "r/soccer wiki: match threads (mirror)",
        publisher: "Reddit (mirror)",
        url: "https://r.datuan.dev/r/soccer/wiki/matchthreads",
        kind: "community"
      },
      {
        id: "rsoccer-meta-2024",
        title: "r/soccer meta thread, summer 2024",
        publisher: "Reddit (mirror)",
        url: "https://pol1.lr.ggtyler.dev/r/soccer/comments/1ee379q/rsoccer_meta_thread_summer_2024/",
        published: "2024-07-28",
        kind: "community"
      },
      {
        id: "barcauniversal-reliability",
        title: "Transfer rumours/news reliability guide (fan-made)",
        publisher: "Barca Universal",
        url: "https://barcauniversal.com/reliability-guide/",
        kind: "community"
      },
      {
        id: "ea-fc26-career",
        title: "Pitch Notes: FC 26 Career deep dive",
        publisher: "EA Sports",
        url: "https://www.ea.com/en/games/ea-sports-fc/fc-26/news/pitch-notes-fc26-career-mode-deep-dive",
        published: "2025",
        kind: "official-game"
      },
      {
        id: "brit-henry",
        title: "Thierry Henry",
        publisher: "Britannica",
        url: "https://www.britannica.com/biography/Thierry-Henry",
        kind: "encyclopedia"
      },
      {
        id: "simplewiki-henry",
        title: "Thierry Henry",
        publisher: "Simple English Wikipedia",
        url: "https://simple.wikipedia.org/wiki/Thierry_Henry",
        kind: "encyclopedia"
      },
      {
        id: "pl-hof-henry",
        title: "Premier League Hall of Fame: Thierry Henry",
        publisher: "Premier League",
        url: "https://www.premierleague.com/hall-of-fame/inductees/thierry-henry",
        kind: "official-competition"
      },
      {
        id: "lfc-carragher",
        title: "Jamie Carragher in numbers",
        publisher: "Liverpool FC",
        url: "https://www.liverpoolfc.com/news/first-team/122754-jamie-carragher-in-numbers",
        kind: "official-club"
      },
      {
        id: "wiki-carragher",
        title: "Jamie Carragher",
        publisher: "Wikipedia",
        url: "https://en.wikipedia.org/wiki/Jamie_Carragher",
        kind: "encyclopedia"
      },
      {
        id: "mcfc-richards",
        title: "Man City legends: Micah Richards",
        publisher: "Manchester City",
        url: "https://www.mancity.com/mancitylegends/richards-micah",
        kind: "official-club"
      },
      {
        id: "sky-richards-debut",
        title: "What happened to Micah Richards, 10 years on from his England debut",
        publisher: "Sky Sports",
        url: "https://www.skysports.com/football/news/11065/10658367/what-happened-to-micah-richards-10-years-on-from-defenders-england-debut",
        published: "2016-11-15",
        kind: "official-broadcaster"
      },
      {
        id: "wiki-schmeichel",
        title: "Peter Schmeichel",
        publisher: "Wikipedia",
        url: "https://en.wikipedia.org/wiki/Peter_Schmeichel",
        kind: "encyclopedia"
      },
      {
        id: "lex-schmeichel",
        title: "Peter Schmeichel",
        publisher: "Lex.dk",
        url: "https://lex.dk/Peter_Schmeichel",
        kind: "encyclopedia"
      },
      {
        id: "uefa-schmeichel",
        title: "All hail Peter Schmeichel (EURO '92)",
        publisher: "UEFA",
        url: "https://www.uefa.com/uefaeuro/history/news/025d-0f6f811b9339-3bdefd2fd076-1000--all-hail-peter-schmeichel/",
        kind: "official-competition"
      },
      {
        id: "wiki-ucl-hattricks",
        title: "List of UEFA Champions League hat-tricks",
        publisher: "Wikipedia",
        url: "https://en.wikipedia.org/wiki/List_of_UEFA_Champions_League_hat-tricks",
        kind: "encyclopedia"
      },
      {
        id: "uefa-hattricks",
        title: "Champions League hat-tricks: the full lowdown",
        publisher: "UEFA",
        url: "https://www.uefa.com/uefachampionsleague/news/0257-0e99f0d0d91b-eb0f4ba7a8f7-1000--champions-league-hat-tricks-the-full-lowdown/",
        kind: "official-competition"
      },
      {
        id: "sk-young-hattricks",
        title: "Ranking the 5 youngest players to score a Champions League hat-trick",
        publisher: "Sportskeeda",
        url: "https://www.sportskeeda.com/football/ranking-5-youngest-players-score-champions-league-hat-trick-haaland-rooney",
        kind: "press"
      },
      {
        id: "bn-motd-trio",
        title: "BBC confirms Cates, Chapman and Logan as MOTD presenters (Match of the Day, Match of the Day 2 and MOTD: Champions League)",
        publisher: "Broadcast",
        url: "https://www.broadcastnow.co.uk/broadcasting/bbc-confirms-cates-chapman-and-logan-as-motd-presenters/5200805.article",
        published: "2025-01",
        kind: "trade-press"
      },
      {
        id: "pl-uk-rights-2029",
        title: "Premier League completes sales process for UK live rights and free-to-air highlights (four-year deals to 2028/29: Sky Sports, TNT Sports, BBC highlights)",
        publisher: "Premier League",
        url: "https://www.premierleague.com/en/news/3807882",
        kind: "official-competition"
      },
      {
        id: "pl-deals-2528",
        title: "Premier League broadcast deals for 2025-2028",
        publisher: "Premier League",
        url: "https://www.premierleague.com/en/news/3703577/premier-league-broadcast-deals-for-2025-2028",
        kind: "official-competition"
      },
      {
        id: "fs-pl-tv-2627",
        title: "Where to watch the Premier League in 2026-27: TV broadcasters and highlights (Sky at least 215 live matches; TNT 52 incl. Saturday 12:30 and two midweek rounds)",
        publisher: "Flashscore",
        url: "https://www.flashscore.co.uk/news/football-premier-league-where-to-watch-the-premier-league-in-2026-27-tv-broadcasters-and-highlights/Aslkj9O6/",
        published: "2026",
        kind: "press"
      },
      {
        id: "que-laliga-tv-2627",
        title: "Confirmado donde ver LaLiga y la Champions en la temporada 2026/2027: Movistar Plus+ y DAZN mantienen los derechos",
        publisher: "Que!",
        url: "https://www.que.es/2026/07/21/donde-ver-laliga-2026-2027-movistar-dazn/",
        published: "2026-07-21",
        kind: "press"
      },
      {
        id: "roams-laliga-2627",
        title: "Movistar Plus+, DAZN, Orange TV, Teledeporte: canales de LaLiga 2026-27",
        publisher: "Roams",
        url: "https://roams.es/actualidad/telefonia/movistar-plus-dazn-orange-tv-teledeporte-canales-laliga-2026-27/",
        published: "2026",
        kind: "press"
      },
      {
        id: "pl-2627-starts",
        title: "The 2026/27 Premier League season officially starts",
        publisher: "Premier League",
        url: "https://www.premierleague.com/en/news/4673099/the-202627-premier-league-season-officially-starts",
        kind: "official-competition"
      },
      {
        id: "nbcs-pl-2627",
        title: "Who is in the 2026-27 Premier League: teams, tables, storylines",
        publisher: "NBC Sports",
        url: "https://www.nbcsports.com/soccer/news/who-is-in-the-2026-27-premier-league-teams-tables-storylines",
        kind: "press"
      },
      {
        id: "fs-es-laliga-2627",
        title: "LaLiga EA Sports 2026-27: formato, participantes y equipos en Europa",
        publisher: "Flashscore",
        url: "https://www.flashscore.es/noticias/futbol-laliga-ea-sports-formato-participantes-equipos-europa/ObZst1qC/",
        kind: "press"
      },
      {
        id: "laliga-ascensos-2627",
        title: "LaLiga da la bienvenida a los siete clubes ascendidos para la temporada 2026-27",
        publisher: "LaLiga",
        url: "https://www.laliga.com/es-AR/noticias/laliga-da-la-bienvenida-a-los-siete-clubes-ascendidos-para-la-temporada-2026-27",
        kind: "official-competition"
      },
      {
        id: "fcb-malaga-2627",
        title: "Malaga confirm final 26/27 LaLiga lineup",
        publisher: "FC Barcelona",
        url: "https://www.fcbarcelona.com/en/news/4523126/malaga-confirm-final-2627-laliga-lineup",
        kind: "official-club"
      },
      {
        id: "fs-de-bl-2627",
        title: "Bundesliga 2026/27: alle Teams, Spiele, Termine, TV-Übertragungen",
        publisher: "Flashscore",
        url: "https://www.flashscore.de/news/fu-ball-bundesliga-bundesliga-2026-27-alle-teams-spiele-termine-tv-ubertragungen/tCoAgss0/",
        kind: "press"
      },
      {
        id: "bl-promoted-2627",
        title: "How will Schalke, Elversberg and Paderborn fare after promotion?",
        publisher: "Bundesliga",
        url: "https://www.bundesliga.com/en/bundesliga/news/how-will-schalke-elversberg-paderborn-fare-promotion-38278",
        kind: "official-competition"
      },
      {
        id: "bl-paderborn-2627",
        title: "Welcome back, Paderborn: promotion play-off win over Wolfsburg",
        publisher: "Bundesliga",
        url: "https://www.bundesliga.com/en/bundesliga/news/welcome-back-paderborn-promotion-play-off-win-37266",
        kind: "official-competition"
      },
      {
        id: "tmw-seriea-2627",
        title: "Monza promosso, questo il quadro delle 20 squadre che comporranno la Serie A 2026/27",
        publisher: "TuttoMercatoWeb",
        url: "https://www.tuttomercatoweb.com/serie-a/monza-promosso-questo-il-quadro-delle-20-squadre-che-comporranno-la-serie-a-2026-27-2239451",
        kind: "press"
      },
      {
        id: "yb-monza-2627",
        title: "Monza win promotion and complete Serie A line-up for 2026-27",
        publisher: "Yardbarker",
        url: "https://www.yardbarker.com/soccer/articles/monza_win_promotion_and_complete_serie_a_line_up_for_2026_27/s1_17344_43899281",
        kind: "press"
      },
      {
        id: "fs-fr-l1-2627",
        title: "Ligue 1 2026-27 : toutes les équipes, matchs, dates et diffusions TV",
        publisher: "Flashscore",
        url: "https://www.flashscore.fr/actualites/football-ligue-1-ligue-1-2026-27-toutes-les-equipes-matchs-dates-et-diffusions-tv/4xcuoKbK/",
        kind: "press"
      },
      {
        id: "l1-promoted-2627",
        title: "Promoted pair Troyes and Le Mans prepare for the Ligue 1 challenge",
        publisher: "Ligue 1",
        url: "https://ligue1.com/en/articles/l1_article_5560-promoted-pair-troyes-and-le-mans-prepare-for-the-ligue-1-challenge",
        kind: "official-competition"
      },
      {
        id: "ap-nice-stays",
        title: "Nice stays in Ligue 1 after beating Saint-Etienne in playoff",
        publisher: "Fox Sports (AP)",
        url: "https://www.foxsports.com/articles/soccer/nice-stays-in-ligue-1-after-beating-saintetienne-in-playoff",
        kind: "press"
      },
      {
        id: "goal-raya-micah",
        title: 'David Raya picks Micah Richards as his favourite CBS pundit ("Micah is always quite funny"), leaving Thierry Henry with his head in his hands',
        publisher: "GOAL",
        url: "https://www.goal.com/en/lists/micah-richards-funny-david-raya-thierry-henry-live-cbs-sports-interview-arsenal/blt76aabe63a2effd30",
        published: "2024-09-20",
        kind: "press"
      },
      {
        id: "sb-raya-favourite",
        title: "David Raya didn't hesitate when CBS Sports panel asked him to pick his favourite pundit",
        publisher: "SPORTbible",
        url: "https://www.sportbible.com/football/football-news/arsenal/champions-league-david-raya-micah-richards-thierry-henry-272557-20240920",
        published: "2024-09-20",
        kind: "press"
      },
      {
        id: "sk-tchouameni-kate",
        title: "Real Madrid superstar chooses Kate Abdo as his favourite pundit ahead of Thierry Henry and Jamie Carragher (after the 2-2 draw with Bayern Munich)",
        publisher: "Sportskeeda",
        url: "https://www.sportskeeda.com/football/news-real-madrid-superstar-chooses-kate-abdo-favourite-pundit-ahead-thierry-henry-jamie-carragher-draw-bayern-munich",
        published: "2024-05-01",
        kind: "press"
      },
      {
        id: "sb-enrique-micah",
        title: "Luis Enrique names Micah Richards as his favourite member of the CBS panel after PSG beat AC Milan",
        publisher: "SPORTbible",
        url: "https://www.sportbible.com/football/football-news/micah-richards-psg-luis-enrique-cbs-henry-carragher-381079-20231026",
        published: "2023-10-26",
        kind: "press"
      },
      {
        id: "fft-slot-kate",
        title: "Liverpool boss Arne Slot picks his favourite pundit in brilliant CBS interview",
        publisher: "FourFourTwo",
        url: "https://www.fourfourtwo.com/news/liverpool-boss-arne-slot-picks-his-favourite-pundit-in-brilliant-cbs-interview",
        kind: "press"
      },
      {
        id: "yahoo-slot-kate",
        title: "Arne Slot silences Jamie Carragher and Micah Richards with 'honest' pick after Liverpool win",
        publisher: "Yahoo Sports UK",
        url: "https://uk.sports.yahoo.com/news/arne-slot-silences-jamie-carragher-121815545.html",
        kind: "press"
      },
      {
        id: "sb-micah-walkoff",
        title: "Micah Richards leaves the CBS studio in mock silence after a joke from Denzel Dumfries, leaving the panel in stitches",
        publisher: "SPORTbible",
        url: "https://www.sportbible.com/football/football-news/champions-league/denzel-dumfries-micah-richards-inter-milan-cbs-sports-775782-20250501",
        published: "2025-05-01",
        kind: "press"
      },
      {
        id: "goal-micah-laugh-leao",
        title: "WATCH: Micah Richards cries with laughter as Rafael Leão is baffled by Jamie Carragher's Scouse accent",
        publisher: "GOAL",
        url: "https://www.goal.com/en-ae/news/watch-micah-richards-cries-laughter-rafael-leao-baffled-jamie-carragher-scouse-accent-milan-champions-league/bltaaebc975007713f6",
        kind: "press"
      },
      {
        id: "goal-micah-pronunciation",
        title: "Micah Richards' bizarre pronunciation of a football legend's name sends Thierry Henry and Kate Scott into hysterics",
        publisher: "GOAL",
        url: "https://www.goal.com/en/lists/video-micah-richards-bizarre-pronunciation-football-legend-name-sends-thierry-henry-kate-scott-hysterics-ex-man-city-star-fears-cancelled-cbs-sports/blt7525745eb7381bb1",
        kind: "press"
      },
      {
        id: "goal-cbs-chemistry",
        title: "CBS 'Avengers' assemble: Kate Scott, Micah Richards, Thierry Henry and Jamie Carragher and the on-screen chemistry behind the show",
        publisher: "GOAL",
        url: "https://www.goal.com/en/lists/cbs-avengers-assemble-micah-richards-kate-scott-style-dig-sky-sports-reunite-champions-league-dream-team-premier-league-coverage/blt8c9f2da63a074dea",
        kind: "press"
      },
      {
        id: "aa-kate-final-intro",
        title: "Kate Scott's introduction of Micah Richards before the Champions League final",
        publisher: "Awful Announcing",
        url: "https://awfulannouncing.com/cbs/kate-scott-micah-richards-champions-league-final-intro.html",
        kind: "press"
      },
      {
        id: "goal-carra-haircut",
        title: "Jamie Carragher tears apart Micah Richards over a fresh haircut ('I have not been to Turkey')",
        publisher: "GOAL",
        url: "https://www.goal.com/en-qa/lists/jamie-carragher-tears-apart-micah-richards-over-fresh-haircut-ex-man-city-star-claims-i-have-not-been-to-turkey/blt994ed87933a1cd1e",
        kind: "press"
      },
      {
        id: "sb-micah-hosts-2026",
        title: "Micah Richards briefly steps in for Kate Scott as host and the CBS studio erupts",
        publisher: "SPORTbible",
        url: "https://sportbible.com/football/football-news/champions-league/micah-richards-cbs-sports-kate-scott-thierry-henry-362802-20260414",
        published: "2026-04-14",
        kind: "press"
      }
    ]
  };

  // registry/people.json
  var people_default = {
    verified: "2026-12-12",
    rules: "Real people appear only inside clearly labelled simulations: broadcasts (TV/radio panels), interviews (asking the questions) and bylined simulated coverage. They never get simulated social-media posts. 'sim' says which of those each person may be used for; people whose 2026-27 role could not be confirmed have every sim flag off and appear only in this registry. Social handles are listed only when verified; none of the personal handles could be verified this round, so every 'social' list is empty on purpose.",
    people: [
      {
        id: "kate-scott",
        name: "Kate Scott",
        formerly: "Kate Abdo",
        category: "presenter",
        roles: [
          {
            org: "cbs-sports",
            title: "Host, UEFA Champions League Today",
            programs: [
              "ucl-today"
            ],
            status: "current",
            lastConfirmed: "2026-12-08",
            sources: [
              "pplus-ucltoday",
              "svg-2026-ucltoday"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ],
          nations: [
            "US"
          ]
        },
        country: "US",
        languages: [
          "en",
          "de"
        ],
        social: [],
        specialties: [
          "hosting",
          "moderating debate",
          "interviews"
        ],
        reliability: "presenter",
        sim: {
          broadcast: true,
          interviewer: true,
          byline: false,
          voice: "host"
        },
        background: "Born Kate Giles; known as Kate Abdo until announcing on air on 17 Sept 2024 that she would use her married name, Scott. Sports presenter at Deutsche Welle (English and German) until 2009, then Sky Sports and Fox Sports; CBS Sports' first hire to present UEFA Champions League Today; four-year exclusive CBS contract announced June 2023.",
        sources: [
          "wiki-kate-scott",
          "ringer-kate-scott",
          "aa-kate-scott",
          "pplus-ucltoday"
        ],
        onAir: {
          style: [
            "Mixes humour with professionalism and keeps the desk moving; known for playful introductions of the panel.",
            `Guests asked to name a favourite pundit have picked her: Aurélien Tchouaméni after Real Madrid's 2-2 draw at Bayern (April 2024: "I'll go with Kate, ladies first") and Arne Slot ("Kate, of course").`
          ],
          sources: [
            "goal-cbs-chemistry",
            "aa-kate-final-intro",
            "ringer-kate-scott",
            "sk-tchouameni-kate",
            "fft-slot-kate",
            "yahoo-slot-kate"
          ],
          checked: "2026-12-12"
        }
      },
      {
        id: "thierry-henry",
        name: "Thierry Henry",
        category: "analyst",
        roles: [
          {
            org: "cbs-sports",
            title: "Analyst, UEFA Champions League Today",
            programs: [
              "ucl-today"
            ],
            status: "current",
            lastConfirmed: "2026-12-08",
            sources: [
              "pplus-ucltoday"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ],
          nations: [
            "FR"
          ]
        },
        country: "US",
        languages: [
          "fr",
          "en",
          "es"
        ],
        social: [],
        specialties: [
          "attacking play",
          "movement and finishing",
          "tactics",
          "elite standards"
        ],
        reliability: "opinion",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "technician",
          played: "forward"
        },
        background: "Former forward. World Cup 1998 and Euro 2000 winner with France; Arsenal's club-record goalscorer (league titles 2002 and 2004); won the 2009 treble, including the Champions League, with Barcelona; retired December 2014. Coached Monaco, Montreal Impact, Belgium (assistant) and France U21. TV analyst since 2015.",
        sources: [
          "brit-henry",
          "simplewiki-henry",
          "pl-hof-henry",
          "pplus-ucltoday"
        ],
        onAir: {
          style: [
            "Laughs along and teases back; when David Raya picked Richards as his favourite, Henry put his head in his hands."
          ],
          sources: [
            "goal-raya-micah",
            "goal-micah-pronunciation",
            "goal-cbs-chemistry"
          ],
          checked: "2026-12-12"
        }
      },
      {
        id: "jamie-carragher",
        name: "Jamie Carragher",
        category: "analyst",
        roles: [
          {
            org: "cbs-sports",
            title: "Analyst, UEFA Champions League Today",
            programs: [
              "ucl-today"
            ],
            status: "current",
            lastConfirmed: "2026-12-08",
            sources: [
              "pplus-ucltoday"
            ]
          },
          {
            org: "sky-sports",
            title: "Pundit, Monday Night Football",
            programs: [
              "sky-mnf"
            ],
            status: "current",
            lastConfirmed: "2026-08-24",
            sources: [
              "sky-mnf-2627",
              "sb-mnf-opener"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl",
            "pl"
          ],
          clubs: [
            "liverpool"
          ],
          nations: [
            "GB-ENG"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "defending",
          "tactics",
          "direct opinions",
          "holding players to a standard"
        ],
        reliability: "opinion",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "skeptic",
          played: "defender"
        },
        background: "Former defender. 737 competitive appearances for Liverpool (1997-2013), second-most in the club's history; won the Champions League in 2005.",
        sources: [
          "lfc-carragher",
          "wiki-carragher",
          "pplus-ucltoday",
          "sky-mnf-2627"
        ],
        onAir: {
          style: [
            "Direct and competitive; trades banter with Richards (his haircut, his clubs) and gets teased about his Scouse accent."
          ],
          sources: [
            "goal-carra-haircut",
            "goal-micah-laugh-leao",
            "goal-cbs-chemistry"
          ],
          checked: "2026-12-12"
        }
      },
      {
        id: "micah-richards",
        name: "Micah Richards",
        category: "analyst",
        roles: [
          {
            org: "cbs-sports",
            title: "Analyst, UEFA Champions League Today",
            programs: [
              "ucl-today"
            ],
            status: "current",
            lastConfirmed: "2026-12-08",
            sources: [
              "pplus-ucltoday"
            ]
          },
          {
            org: "bbc-sport",
            title: "Pundit, Match of the Day",
            programs: [
              "bbc-motd"
            ],
            status: "current",
            lastConfirmed: "2026-08-19",
            sources: [
              "101gg-motd-2627",
              "lad-motd-2627"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl",
            "pl"
          ],
          clubs: [
            "man-city"
          ],
          nations: [
            "GB-ENG"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "player's view",
          "mentality and confidence",
          "young players",
          "energy and humour"
        ],
        reliability: "opinion",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "enthusiast",
          played: "defender"
        },
        background: "Manchester City academy graduate; first-team debut at 17 (Oct 2005); full England debut at 18 (Nov 2006), the youngest defender called up at the time; 2012 Premier League title with City; 13 England caps; later Fiorentina (loan) and Aston Villa.",
        sources: [
          "mcfc-richards",
          "sky-richards-debut",
          "pplus-ucltoday",
          "101gg-motd-2627"
        ],
        onAir: {
          style: [
            "The desk's joker: a big laugh, often in fits of laughter on air, and happy to be the joke himself.",
            "Asks the players and coaches who join the desk who their favourite pundit on the show is.",
            "Plays up bits: in May 2025 he walked out of the studio in mock silence after a guest's joke, and in April 2026 he briefly took over as host.",
            'Picked as favourite by David Raya (September 2024: "Micah is always quite funny") and by Luis Enrique (October 2023).'
          ],
          sources: [
            "goal-micah-laugh-leao",
            "goal-micah-pronunciation",
            "goal-raya-micah",
            "sb-raya-favourite",
            "yahoo-slot-kate",
            "sb-micah-walkoff",
            "sb-micah-hosts-2026",
            "sb-enrique-micah"
          ],
          checked: "2026-12-12"
        }
      },
      {
        id: "peter-schmeichel",
        name: "Peter Schmeichel",
        category: "analyst",
        roles: [
          {
            org: "cbs-sports",
            title: "Analyst, CBS Champions League coverage (occasional)",
            programs: [
              "ucl-today"
            ],
            status: "occasional",
            lastConfirmed: "2026-03-18",
            sources: [
              "sb-schmeichel-anfield",
              "sofa-schmeichel"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ],
          clubs: [
            "man-utd"
          ],
          nations: [
            "DK"
          ]
        },
        country: "DK",
        languages: [
          "da",
          "en"
        ],
        social: [],
        specialties: [
          "goalkeeping",
          "finishing seen from the goalkeeper's side",
          "big-game experience"
        ],
        reliability: "opinion",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "keeper",
          played: "goalkeeper"
        },
        background: "Euro 1992 winner with Denmark (129 caps); Manchester United 1991-1999, winning the 1998-99 Champions League as part of the treble; voted IFFHS World's Best Goalkeeper in 1992 and 1993. On CBS's Champions League coverage since CBS took the rights; last confirmed on air March 2026 (live from Anfield). Not on the Dec 2026 listing of the core desk, so the simulation uses him only on big knockout nights.",
        sources: [
          "wiki-schmeichel",
          "lex-schmeichel",
          "uefa-schmeichel",
          "sb-schmeichel-anfield"
        ]
      },
      {
        id: "nico-cantor",
        name: "Nico Cantor",
        category: "presenter",
        roles: [
          {
            org: "cbs-sports",
            title: "Host, The Golazo Show (live whip-around)",
            programs: [
              "golazo-show"
            ],
            status: "current",
            lastConfirmed: "2025-12",
            sources: [
              "ppe-cantor",
              "rg-cantor"
            ]
          },
          {
            org: "cbs-sports",
            title: "Reporter, Champions League coverage; analyst on Morning Footy",
            programs: [
              "ucl-today",
              "morning-footy"
            ],
            status: "current",
            lastConfirmed: "2026-01-28",
            sources: [
              "ppe-cantor",
              "icdb-ucltoday-jan26"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl",
            "uel",
            "uecl",
            "concacaf"
          ],
          nations: [
            "US"
          ]
        },
        country: "US",
        languages: [
          "en",
          "es"
        ],
        social: [],
        specialties: [
          "whip-around hosting",
          "on-location reporting",
          "CONCACAF",
          "bilingual coverage"
        ],
        reliability: "presenter",
        sim: {
          broadcast: true,
          interviewer: true,
          byline: false,
          voice: "whiparound"
        },
        background: "Joined CBS Sports in October 2020 as soccer host and analyst; hosts The Golazo Show; son of commentator Andres Cantor, with whom he called a 2025 Nations League semi-final, described by CBS as the first father-son booth in U.S. sports; NYU graduate (broadcast journalism, Romance languages); no professional playing career.",
        sources: [
          "ppe-cantor",
          "rg-cantor",
          "cbs-cantor-booth"
        ]
      },
      {
        id: "mark-chapman",
        name: "Mark Chapman",
        category: "presenter",
        roles: [
          {
            org: "bbc-sport",
            title: "Presenter, Match of the Day",
            programs: [
              "bbc-motd"
            ],
            status: "current",
            lastConfirmed: "2026-08-19",
            sources: [
              "101gg-motd-2627",
              "lad-motd-2627"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "hosting"
        ],
        reliability: "presenter",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "host"
        },
        background: "One of the three presenters who succeeded Gary Lineker on Match of the Day; confirmed for 2026-27.",
        sources: [
          "101gg-motd-2627"
        ]
      },
      {
        id: "kelly-cates",
        name: "Kelly Cates",
        category: "presenter",
        roles: [
          {
            org: "bbc-sport",
            title: "Presenter, Match of the Day",
            programs: [
              "bbc-motd"
            ],
            status: "current",
            lastConfirmed: "2026-08-19",
            sources: [
              "101gg-motd-2627",
              "lad-motd-2627"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "hosting"
        ],
        reliability: "presenter",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "host"
        },
        background: "Match of the Day presenter, confirmed for 2026-27.",
        sources: [
          "101gg-motd-2627"
        ]
      },
      {
        id: "gabby-logan",
        name: "Gabby Logan",
        category: "presenter",
        roles: [
          {
            org: "bbc-sport",
            title: "Presenter, Match of the Day",
            programs: [
              "bbc-motd"
            ],
            status: "current",
            lastConfirmed: "2026-08-19",
            sources: [
              "101gg-motd-2627"
            ]
          },
          {
            org: "amazon-prime",
            title: "Presenter, Champions League on Prime Video (UK & Ireland)",
            programs: [
              "prime-ucl"
            ],
            status: "current",
            lastConfirmed: "2026",
            sources: [
              "amazon-uk-ucl",
              "amazon-global-ucl"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ],
          competitions: [
            "ucl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "hosting"
        ],
        reliability: "presenter",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "host"
        },
        background: "Presents Match of the Day and Prime Video's Tuesday Champions League coverage in the UK and Ireland.",
        sources: [
          "101gg-motd-2627",
          "amazon-uk-ucl"
        ]
      },
      {
        id: "alan-shearer",
        name: "Alan Shearer",
        category: "analyst",
        roles: [
          {
            org: "bbc-sport",
            title: "Pundit, Match of the Day",
            programs: [
              "bbc-motd"
            ],
            status: "current",
            lastConfirmed: "2026-08-19",
            sources: [
              "101gg-motd-2627"
            ]
          },
          {
            org: "amazon-prime",
            title: "Co-commentator, Champions League on Prime Video",
            programs: [
              "prime-ucl"
            ],
            status: "current",
            lastConfirmed: "2026",
            sources: [
              "amazon-uk-ucl"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ],
          competitions: [
            "ucl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "centre-forward play",
          "finishing"
        ],
        reliability: "opinion",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "striker"
        },
        background: "Match of the Day pundit (2026-27) and co-commentator on Prime Video's Champions League coverage.",
        sources: [
          "101gg-motd-2627",
          "amazon-uk-ucl"
        ]
      },
      {
        id: "wayne-rooney",
        name: "Wayne Rooney",
        category: "analyst",
        roles: [
          {
            org: "bbc-sport",
            title: "Pundit, Match of the Day",
            programs: [
              "bbc-motd"
            ],
            status: "current",
            lastConfirmed: "2026-08-19",
            sources: [
              "101gg-motd-2627"
            ]
          },
          {
            org: "amazon-prime",
            title: "Pundit, Champions League on Prime Video",
            programs: [
              "prime-ucl"
            ],
            status: "current",
            lastConfirmed: "2026",
            sources: [
              "amazon-uk-ucl"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ],
          competitions: [
            "ucl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "forward play",
          "young players breaking through"
        ],
        reliability: "opinion",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "striker"
        },
        background: "Match of the Day and Prime Video pundit. Scored a hat-trick on his Champions League debut aged 18 years 340 days (Manchester United 6-2 Fenerbahçe, 28 Sept 2004), still the youngest debut hat-trick.",
        sources: [
          "101gg-motd-2627",
          "amazon-uk-ucl",
          "wiki-ucl-hattricks"
        ]
      },
      {
        id: "daniel-sturridge",
        name: "Daniel Sturridge",
        category: "analyst",
        roles: [
          {
            org: "amazon-prime",
            title: "Pundit, Champions League on Prime Video",
            programs: [
              "prime-ucl"
            ],
            status: "current",
            lastConfirmed: "2026",
            sources: [
              "amazon-uk-ucl"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ],
          leagues: [
            "pl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "forward play"
        ],
        reliability: "opinion",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "enthusiast"
        },
        background: "Prime Video Champions League pundit (UK & Ireland), also part of Sky's punditry roster.",
        sources: [
          "amazon-uk-ucl",
          "sky-mnf-2627"
        ]
      },
      {
        id: "jon-champion",
        name: "Jon Champion",
        category: "commentator",
        roles: [
          {
            org: "amazon-prime",
            title: "Commentator, Champions League on Prime Video",
            programs: [
              "prime-ucl"
            ],
            status: "current",
            lastConfirmed: "2026",
            sources: [
              "amazon-uk-ucl"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "play-by-play"
        ],
        reliability: "presenter",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "commentator"
        },
        background: "Lead commentator on Prime Video's Tuesday Champions League match (UK & Ireland).",
        sources: [
          "amazon-uk-ucl"
        ]
      },
      {
        id: "kelly-somers",
        name: "Kelly Somers",
        category: "presenter",
        roles: [
          {
            org: "bbc-sport",
            title: "Presenter, The Football Interview (BBC One, Saturdays 12:45 from 2026-27)",
            programs: [
              "bbc-football-interview"
            ],
            status: "current",
            lastConfirmed: "2026-04",
            sources: [
              "goal-ff-cancelled"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "long-form interviews"
        ],
        reliability: "presenter",
        sim: {
          broadcast: true,
          interviewer: true,
          byline: false,
          voice: "interviewer"
        },
        background: "Her programme The Football Interview took Football Focus's Saturday slot from the 2026-27 season.",
        sources: [
          "goal-ff-cancelled"
        ]
      },
      {
        id: "phil-mcnulty",
        name: "Phil McNulty",
        category: "correspondent",
        roles: [
          {
            org: "bbc-sport",
            title: "Chief football writer",
            programs: [],
            status: "current",
            lastConfirmed: "2026-07",
            sources: [
              "wiki-mcnulty",
              "jn-mcnulty"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ],
          competitions: [
            "ucl"
          ],
          nations: [
            "GB-ENG"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "match reports",
          "England",
          "big-game verdicts"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: false,
          interviewer: true,
          byline: true
        },
        background: "BBC Sport's chief football writer (sources give 2000 or 2005 as his start); also on BBC Radio 5 Live and Radio 4; covered England at the 2026 World Cup.",
        sources: [
          "wiki-mcnulty",
          "jn-mcnulty"
        ]
      },
      {
        id: "simon-stone",
        name: "Simon Stone",
        category: "club_reporter",
        roles: [
          {
            org: "bbc-sport",
            title: "Chief football news reporter (long-time Manchester United reporter)",
            programs: [],
            status: "current",
            lastConfirmed: "2026-01",
            sources: [
              "telegram-stone"
            ]
          }
        ],
        covers: {
          clubs: [
            "man-utd"
          ],
          leagues: [
            "pl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "Manchester United",
          "club news",
          "finances"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: false,
          interviewer: true,
          byline: true
        },
        background: "BBC Sport reporter listed as chief football news reporter on the BBC's Manchester United page (January 2026 update).",
        sources: [
          "telegram-stone"
        ]
      },
      {
        id: "sami-mokbel",
        name: "Sami Mokbel",
        category: "transfer_reporter",
        roles: [
          {
            org: "bbc-sport",
            title: "Football news and transfers reporter",
            programs: [],
            status: "current",
            lastConfirmed: "2026-08",
            sources: [
              "jn-mokbel"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "transfers",
          "club ownership"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: false,
          interviewer: false,
          byline: true
        },
        background: "BBC Sport transfer and club-news pieces in July and August 2026 (journalist.net listing).",
        sources: [
          "jn-mokbel"
        ]
      },
      {
        id: "dave-jones",
        name: "Dave Jones",
        category: "presenter",
        roles: [
          {
            org: "sky-sports",
            title: "Host, Monday Night Football and Super Sunday",
            programs: [
              "sky-mnf",
              "sky-super-sunday"
            ],
            status: "current",
            lastConfirmed: "2026-08-24",
            sources: [
              "sb-mnf-opener"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "hosting"
        ],
        reliability: "presenter",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "host"
        },
        background: "Sky's main Premier League presenter (Super Sunday, Saturday Night Football, Monday Night Football). Some sources write David Jones.",
        sources: [
          "sb-mnf-opener"
        ]
      },
      {
        id: "gary-neville",
        name: "Gary Neville",
        category: "analyst",
        roles: [
          {
            org: "sky-sports",
            title: "Pundit, Monday Night Football",
            programs: [
              "sky-mnf"
            ],
            status: "current",
            lastConfirmed: "2026-08-24",
            sources: [
              "sky-mnf-2627",
              "sb-mnf-opener"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ],
          clubs: [
            "man-utd"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "tactics",
          "club culture",
          "big opinions"
        ],
        reliability: "opinion",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "analyst"
        },
        background: "Monday Night Football pundit alongside Jamie Carragher, confirmed for 2026-27.",
        sources: [
          "sky-mnf-2627"
        ]
      },
      {
        id: "kaveh-solhekol",
        name: "Kaveh Solhekol",
        category: "correspondent",
        roles: [
          {
            org: "sky-sports",
            title: "Chief reporter, Sky Sports News",
            programs: [
              "sky-sports-news"
            ],
            status: "current",
            lastConfirmed: "2026-12-07",
            sources: [
              "sky-solhekol-chief",
              "sky-wilcox-dec26"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "club ownership",
          "transfers",
          "breaking news"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: true,
          interviewer: true,
          byline: false,
          voice: "newsreporter"
        },
        background: "Appointed Sky Sports News chief reporter in February 2022 (succeeding Bryan Swanson); reporting on Manchester United and Liverpool stories in December 2026.",
        sources: [
          "sky-solhekol-chief",
          "sky-wilcox-dec26"
        ]
      },
      {
        id: "rob-dorsett",
        name: "Rob Dorsett",
        category: "broadcast_reporter",
        roles: [
          {
            org: "sky-sports",
            title: "Reporter, Sky Sports News",
            programs: [
              "sky-sports-news"
            ],
            status: "current",
            lastConfirmed: "2026-12-01",
            sources: [
              "sky-wilcox-dec26"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ],
          clubs: [
            "man-utd"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "North West clubs",
          "press conferences"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: true,
          interviewer: true,
          byline: false,
          voice: "newsreporter"
        },
        background: "Sky Sports News reporter on the Manchester United story of 1 December 2026.",
        sources: [
          "sky-wilcox-dec26"
        ]
      },
      {
        id: "dharmesh-sheth",
        name: "Dharmesh Sheth",
        category: "transfer_reporter",
        roles: [
          {
            org: "sky-sports",
            title: "Sky Sports News, Transfer Show",
            programs: [
              "sky-sports-news"
            ],
            status: "current",
            lastConfirmed: "2026-12",
            sources: [
              "sky-wilcox-dec26"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "transfers"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "newsreporter"
        },
        background: "Appears on Sky Sports News' Transfer Show and on its December 2026 Manchester United panel.",
        sources: [
          "sky-wilcox-dec26"
        ]
      },
      {
        id: "laura-woods",
        name: "Laura Woods",
        category: "presenter",
        roles: [
          {
            org: "tnt-sports",
            title: "Presenter, Champions League coverage",
            programs: [
              "tnt-ucl"
            ],
            status: "current",
            lastConfirmed: "2026-08",
            sources: [
              "888-tnt-2627"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "hosting"
        ],
        reliability: "presenter",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "host"
        },
        background: "Named as a TNT Sports Champions League presenter for 2026-27.",
        sources: [
          "888-tnt-2627"
        ]
      },
      {
        id: "reshmin-chowdhury",
        name: "Reshmin Chowdhury",
        category: "presenter",
        roles: [
          {
            org: "tnt-sports",
            title: "Presenter, Champions League coverage",
            programs: [
              "tnt-ucl"
            ],
            status: "current",
            lastConfirmed: "2026-08",
            sources: [
              "888-tnt-2627"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "hosting"
        ],
        reliability: "presenter",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "host"
        },
        background: "Named as a TNT Sports Champions League presenter for 2026-27.",
        sources: [
          "888-tnt-2627"
        ]
      },
      {
        id: "lynsey-hipgrave",
        name: "Lynsey Hipgrave",
        category: "presenter",
        roles: [
          {
            org: "tnt-sports",
            title: "Presenter, Champions League coverage",
            programs: [
              "tnt-ucl"
            ],
            status: "current",
            lastConfirmed: "2026-08",
            sources: [
              "888-tnt-2627"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "hosting"
        ],
        reliability: "presenter",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "host"
        },
        background: "Named as a TNT Sports Champions League presenter for 2026-27.",
        sources: [
          "888-tnt-2627"
        ]
      },
      {
        id: "steven-gerrard",
        name: "Steven Gerrard",
        category: "analyst",
        roles: [
          {
            org: "tnt-sports",
            title: "Pundit and co-commentator (Premier League and Champions League)",
            programs: [
              "tnt-ucl"
            ],
            status: "current",
            lastConfirmed: "2026-08",
            sources: [
              "888-tnt-2627"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ],
          leagues: [
            "pl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "midfield",
          "leadership"
        ],
        reliability: "opinion",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "analyst"
        },
        background: "Expanded TNT Sports role for 2026-27 as pundit and co-commentator.",
        sources: [
          "888-tnt-2627"
        ]
      },
      {
        id: "olivia-buzaglo",
        name: "Olivia Buzaglo",
        category: "broadcast_reporter",
        roles: [
          {
            org: "tnt-sports",
            title: "Pitchside reporter, Champions League",
            programs: [
              "tnt-ucl"
            ],
            status: "current",
            lastConfirmed: "2026-11",
            sources: [
              "yahoo-tnt-week"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "pitchside interviews"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: true,
          interviewer: true,
          byline: false,
          voice: "pitchside"
        },
        background: "TNT Sports reporter on Club Brugge v Liverpool in the 2026-27 league phase (single source).",
        sources: [
          "yahoo-tnt-week"
        ]
      },
      {
        id: "matt-smith",
        name: "Matt Smith",
        category: "presenter",
        roles: [
          {
            org: "tnt-sports",
            title: "Presenter, Champions League Goals Show and round-ups",
            programs: [
              "tnt-ucl"
            ],
            status: "current",
            lastConfirmed: "2026-08",
            sources: [
              "888-tnt-2627"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "whip-around"
        ],
        reliability: "presenter",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "whiparound"
        },
        background: "Presents TNT Sports' Goals Show and multi-match coverage.",
        sources: [
          "888-tnt-2627"
        ]
      },
      {
        id: "dan-thomas",
        name: "Dan Thomas",
        category: "presenter",
        roles: [
          {
            org: "espn",
            title: "Host, ESPN FC",
            programs: [
              "espn-fc"
            ],
            status: "current",
            lastConfirmed: "2026-06",
            sources: [
              "svg-espn-wc26"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ],
          leagues: [
            "pl",
            "laliga"
          ]
        },
        country: "US",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "hosting"
        ],
        reliability: "presenter",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "host"
        },
        background: "ESPN FC host (named for ESPN's 2026 World Cup coverage).",
        sources: [
          "svg-espn-wc26"
        ]
      },
      {
        id: "craig-burley",
        name: "Craig Burley",
        category: "analyst",
        roles: [
          {
            org: "espn",
            title: "Analyst, ESPN FC",
            programs: [
              "espn-fc"
            ],
            status: "current",
            lastConfirmed: "2026-06",
            sources: [
              "svg-espn-wc26",
              "espn-press-jan26"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ],
          competitions: [
            "ucl"
          ]
        },
        country: "US",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "blunt verdicts"
        ],
        reliability: "opinion",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "skeptic"
        },
        background: "ESPN FC analyst (January and June 2026 ESPN releases).",
        sources: [
          "svg-espn-wc26",
          "espn-press-jan26"
        ]
      },
      {
        id: "shaka-hislop",
        name: "Shaka Hislop",
        category: "analyst",
        roles: [
          {
            org: "espn",
            title: "Analyst and host, ESPN FC",
            programs: [
              "espn-fc"
            ],
            status: "current",
            lastConfirmed: "2026-06",
            sources: [
              "svg-espn-wc26",
              "espn-press-jan26"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ],
          competitions: [
            "ucl"
          ]
        },
        country: "US",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "goalkeeping",
          "measured analysis"
        ],
        reliability: "opinion",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "keeper"
        },
        background: "Hosted ESPN FC on a January 2026 Premier League broadcast; analyst at the 2026 World Cup.",
        sources: [
          "espn-press-jan26",
          "svg-espn-wc26"
        ]
      },
      {
        id: "steve-nicol",
        name: "Steve Nicol",
        category: "analyst",
        roles: [
          {
            org: "espn",
            title: "Analyst, ESPN FC",
            programs: [
              "espn-fc"
            ],
            status: "current",
            lastConfirmed: "2026-06",
            sources: [
              "svg-espn-wc26",
              "espn-press-jan26"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ],
          competitions: [
            "ucl"
          ]
        },
        country: "US",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "direct opinions"
        ],
        reliability: "opinion",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "analyst"
        },
        background: "ESPN FC analyst (January and June 2026 ESPN releases).",
        sources: [
          "svg-espn-wc26",
          "espn-press-jan26"
        ]
      },
      {
        id: "gab-marcotti",
        name: "Gab Marcotti",
        category: "correspondent",
        roles: [
          {
            org: "espn",
            title: "Reporter/analyst, ESPN FC",
            programs: [
              "espn-fc"
            ],
            status: "current",
            lastConfirmed: "2026-06",
            sources: [
              "espn-press-wc26"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ],
          leagues: [
            "seriea",
            "laliga",
            "pl"
          ]
        },
        country: "GB",
        languages: [
          "en",
          "it"
        ],
        social: [],
        specialties: [
          "European football",
          "context"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "analyst"
        },
        background: "Part of ESPN FC's reporting team (2026 World Cup release).",
        sources: [
          "espn-press-wc26"
        ]
      },
      {
        id: "julien-laurens",
        name: "Julien Laurens",
        category: "correspondent",
        roles: [
          {
            org: "espn",
            title: "Reporter/analyst, ESPN FC",
            programs: [
              "espn-fc"
            ],
            status: "current",
            lastConfirmed: "2026-06",
            sources: [
              "espn-press-wc26"
            ]
          }
        ],
        covers: {
          leagues: [
            "ligue1"
          ],
          competitions: [
            "ucl"
          ],
          nations: [
            "FR"
          ]
        },
        country: "GB",
        languages: [
          "fr",
          "en"
        ],
        social: [],
        specialties: [
          "French football"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "enthusiast"
        },
        background: "Part of ESPN FC's reporting team (2026 World Cup release).",
        sources: [
          "espn-press-wc26"
        ]
      },
      {
        id: "mark-ogden",
        name: "Mark Ogden",
        category: "correspondent",
        roles: [
          {
            org: "espn",
            title: "Senior writer / reporter, ESPN FC",
            programs: [
              "espn-fc"
            ],
            status: "current",
            lastConfirmed: "2026-06",
            sources: [
              "espn-press-wc26"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "Premier League news"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: false,
          interviewer: true,
          byline: true
        },
        background: "Part of ESPN FC's reporting team (2026 World Cup release).",
        sources: [
          "espn-press-wc26"
        ]
      },
      {
        id: "david-ornstein",
        name: "David Ornstein",
        category: "transfer_reporter",
        roles: [
          {
            org: "the-athletic",
            title: "Football correspondent",
            programs: [],
            status: "current",
            lastConfirmed: "2026-12",
            sources: [
              "athletic-fc-podcast",
              "ft-wilcox-ornstein"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ],
          competitions: [
            "ucl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "transfers",
          "club executive news"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: false,
          interviewer: false,
          byline: true
        },
        background: "The Athletic's football correspondent; reported Jason Wilcox's Manchester United exit with Laurie Whitwell in December 2026.",
        sources: [
          "athletic-fc-podcast",
          "ft-wilcox-ornstein"
        ]
      },
      {
        id: "laurie-whitwell",
        name: "Laurie Whitwell",
        category: "club_reporter",
        roles: [
          {
            org: "the-athletic",
            title: "Manchester United correspondent",
            programs: [],
            status: "current",
            lastConfirmed: "2026-12",
            sources: [
              "ft-wilcox-ornstein"
            ]
          }
        ],
        covers: {
          clubs: [
            "man-utd"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "Manchester United",
          "ownership",
          "recruitment"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: false,
          interviewer: true,
          byline: true
        },
        background: "The Athletic's Manchester United correspondent, reporting on the club through 2026.",
        sources: [
          "ft-wilcox-ornstein"
        ]
      },
      {
        id: "james-pearce",
        name: "James Pearce",
        category: "club_reporter",
        roles: [
          {
            org: "the-athletic",
            title: "Liverpool correspondent",
            programs: [],
            status: "current",
            lastConfirmed: "2026-09",
            sources: [
              "eotk-pearce-sept26"
            ]
          }
        ],
        covers: {
          clubs: [
            "liverpool"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "Liverpool",
          "contracts",
          "squad news"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: false,
          interviewer: true,
          byline: true
        },
        background: "Liverpool correspondent for The Athletic since summer 2019 after years at the Liverpool Echo; author of a book on Arne Slot's title-winning Liverpool.",
        sources: [
          "eotk-pearce-sept26"
        ]
      },
      {
        id: "mario-cortegana",
        name: "Mario Cortegana",
        category: "club_reporter",
        roles: [
          {
            org: "the-athletic",
            title: "Real Madrid reporter",
            programs: [],
            status: "current",
            lastConfirmed: "2026-06",
            sources: [
              "fichajes-cortegana",
              "elgol-cortegana"
            ]
          }
        ],
        covers: {
          clubs: [
            "real-madrid"
          ],
          leagues: [
            "laliga"
          ]
        },
        country: "ES",
        languages: [
          "es",
          "en"
        ],
        social: [],
        specialties: [
          "Real Madrid",
          "transfers",
          "dressing room"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: false,
          interviewer: true,
          byline: true
        },
        background: "Covers Real Madrid, including its transfer market, for The Athletic (2026 reports).",
        sources: [
          "fichajes-cortegana",
          "elgol-cortegana"
        ]
      },
      {
        id: "pol-ballus",
        name: "Pol Ballus",
        category: "club_reporter",
        roles: [
          {
            org: "the-athletic",
            title: "FC Barcelona writer",
            programs: [],
            status: "current",
            lastConfirmed: "2026-02-09",
            sources: [
              "digg-ballus"
            ]
          }
        ],
        covers: {
          clubs: [
            "barcelona"
          ],
          leagues: [
            "laliga"
          ]
        },
        country: "ES",
        languages: [
          "es",
          "ca",
          "en"
        ],
        social: [],
        specialties: [
          "FC Barcelona",
          "La Masia"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: false,
          interviewer: true,
          byline: true
        },
        background: "FC Barcelona writer at The Athletic; explained a La Masia story in a Tifo Football video (Feb 2026).",
        sources: [
          "digg-ballus"
        ]
      },
      {
        id: "adam-crafton",
        name: "Adam Crafton",
        category: "correspondent",
        roles: [
          {
            org: "the-athletic",
            title: "Senior football reporter",
            programs: [],
            status: "current",
            lastConfirmed: "2026",
            sources: [
              "yahoo-athletic-wc"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ],
          leagues: [
            "pl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "investigations",
          "governance"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: false,
          interviewer: false,
          byline: false
        },
        background: "Senior football reporter at The Athletic (2026). Not used in the simulation: his beat is governance and investigations, not player coverage.",
        sources: [
          "yahoo-athletic-wc"
        ]
      },
      {
        id: "sid-lowe",
        name: "Sid Lowe",
        category: "correspondent",
        roles: [
          {
            org: "the-guardian",
            title: "Spanish football writer",
            programs: [
              "guardian-football-weekly"
            ],
            status: "current",
            lastConfirmed: "2026-06",
            sources: [
              "jn-lowe",
              "fe-lowe"
            ]
          }
        ],
        covers: {
          leagues: [
            "laliga"
          ],
          nations: [
            "ES"
          ]
        },
        country: "ES",
        languages: [
          "en",
          "es"
        ],
        social: [],
        specialties: [
          "Spanish football",
          "long-form features"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: false,
          interviewer: true,
          byline: true
        },
        background: "Has written on Spanish football for the Guardian since 2001; regular on Football Weekly.",
        sources: [
          "fe-lowe",
          "jn-lowe"
        ]
      },
      {
        id: "jacob-steinberg",
        name: "Jacob Steinberg",
        category: "correspondent",
        roles: [
          {
            org: "the-guardian",
            title: "Football writer",
            programs: [
              "guardian-football-weekly"
            ],
            status: "current",
            lastConfirmed: "2026-07",
            sources: [
              "jn-steinberg"
            ]
          }
        ],
        covers: {
          leagues: [
            "pl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "Premier League news",
          "transfers"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: false,
          interviewer: true,
          byline: true
        },
        background: "Guardian football writer (July 2026 transfer pieces); Football Weekly panellist.",
        sources: [
          "jn-steinberg"
        ]
      },
      {
        id: "jonathan-wilson",
        name: "Jonathan Wilson",
        category: "columnist",
        roles: [
          {
            org: "the-guardian",
            title: "Columnist (tactics)",
            programs: [],
            status: "current",
            lastConfirmed: "2026",
            sources: [
              "hachette-wilson",
              "muck-wilson"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ],
          leagues: [
            "pl"
          ]
        },
        country: "GB",
        languages: [
          "en"
        ],
        social: [],
        specialties: [
          "tactics",
          "football history"
        ],
        reliability: "opinion",
        sim: {
          broadcast: false,
          interviewer: false,
          byline: true
        },
        background: "Guardian columnist, editor of The Blizzard, author of Inverting the Pyramid; writes the weekly Soccer with Jonathan Wilson newsletter.",
        sources: [
          "hachette-wilson",
          "muck-wilson"
        ]
      },
      {
        id: "josep-pedrerol",
        name: "Josep Pedrerol",
        category: "presenter",
        roles: [
          {
            org: "mediaset-espana",
            title: "Host, El Chiringuito (Energy and Cuatro)",
            programs: [
              "el-chiringuito"
            ],
            status: "current",
            lastConfirmed: "2026-09-25",
            sources: [
              "hola-pedrerol",
              "eldiario-chiringuito"
            ]
          }
        ],
        covers: {
          leagues: [
            "laliga"
          ],
          clubs: [
            "real-madrid",
            "barcelona"
          ]
        },
        country: "ES",
        languages: [
          "es",
          "ca"
        ],
        social: [],
        specialties: [
          "late-night debate",
          "transfer drama"
        ],
        reliability: "opinion",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: false,
          voice: "debatehost"
        },
        background: "Took El Chiringuito from Atresmedia to Mediaset in summer 2026 after 13 seasons; it now airs Monday to Thursday on Energy and Sundays on Cuatro.",
        sources: [
          "hola-pedrerol",
          "eldiario-chiringuito"
        ]
      },
      {
        id: "manu-carreno",
        name: "Manu Carreño",
        category: "presenter",
        roles: [
          {
            org: "cadena-ser",
            title: "Host, El Larguero (Monday to Friday)",
            programs: [
              "el-larguero"
            ],
            status: "current",
            lastConfirmed: "2026",
            sources: [
              "wiki-larguero",
              "que-egm-2026"
            ]
          }
        ],
        covers: {
          leagues: [
            "laliga"
          ],
          nations: [
            "ES"
          ]
        },
        country: "ES",
        languages: [
          "es"
        ],
        social: [],
        specialties: [
          "late-night radio",
          "interviews"
        ],
        reliability: "presenter",
        sim: {
          broadcast: true,
          interviewer: true,
          byline: false,
          voice: "radiohost"
        },
        background: "Hosts Cadena SER's El Larguero on weekdays (since 2016 per a podcast directory; Yago de Vega at weekends). El Larguero led its slot in the first 2026 EGM wave.",
        sources: [
          "wiki-larguero",
          "que-egm-2026"
        ]
      },
      {
        id: "christian-falk",
        name: "Christian Falk",
        category: "transfer_reporter",
        roles: [
          {
            org: "bild",
            title: "Head of football, BILD group",
            programs: [],
            status: "current",
            lastConfirmed: "2026",
            sources: [
              "moyens-falk",
              "dailybriefing-falk"
            ]
          }
        ],
        covers: {
          leagues: [
            "bundesliga"
          ],
          clubs: [
            "bayern"
          ]
        },
        country: "DE",
        languages: [
          "de",
          "en"
        ],
        social: [],
        specialties: [
          "transfers",
          "Bayern Munich"
        ],
        reliability: "specialist_transfer",
        sim: {
          broadcast: false,
          interviewer: false,
          byline: true
        },
        background: "Described as Fussballchef (head of football) of the BILD group; writes transfer updates, also in English via the Daily Briefing.",
        sources: [
          "moyens-falk",
          "dailybriefing-falk"
        ]
      },
      {
        id: "gianluca-di-marzio",
        name: "Gianluca Di Marzio",
        category: "transfer_reporter",
        roles: [
          {
            org: "sky-sport-italia",
            title: "Transfer expert; co-host of Calciomercato - L'Originale",
            programs: [
              "calciomercato-loriginale"
            ],
            status: "current",
            lastConfirmed: "2026-08-17",
            sources: [
              "skyit-calciomercato"
            ]
          }
        ],
        covers: {
          leagues: [
            "seriea"
          ]
        },
        country: "IT",
        languages: [
          "it",
          "en"
        ],
        social: [],
        specialties: [
          "transfers",
          "Serie A"
        ],
        reliability: "specialist_transfer",
        sim: {
          broadcast: true,
          interviewer: false,
          byline: true,
          voice: "transfershow"
        },
        background: "Co-hosts Sky Sport Italia's transfer show Calciomercato - L'Originale with Alessandro Bonan and Fayna (live at 23:00 during the windows).",
        sources: [
          "skyit-calciomercato"
        ]
      },
      {
        id: "loic-tanzi",
        name: "Loïc Tanzi",
        category: "club_reporter",
        roles: [
          {
            org: "lequipe",
            title: "Football journalist (PSG, France)",
            programs: [],
            status: "current",
            lastConfirmed: "2026-10-02",
            sources: [
              "lndf-tanzi"
            ]
          }
        ],
        covers: {
          clubs: [
            "psg"
          ],
          leagues: [
            "ligue1"
          ],
          nations: [
            "FR"
          ]
        },
        country: "FR",
        languages: [
          "fr"
        ],
        social: [],
        specialties: [
          "PSG",
          "transfers"
        ],
        reliability: "staff_reporter",
        sim: {
          broadcast: false,
          interviewer: true,
          byline: true
        },
        background: "L'Équipe football journalist; L'Équipe ran a reader Q&A with him before France-Italy in October 2026.",
        sources: [
          "lndf-tanzi"
        ]
      },
      {
        id: "fabrizio-romano",
        name: "Fabrizio Romano",
        category: "transfer_reporter",
        roles: [
          {
            org: "independent",
            title: "Transfer reporter (Wikipedia lists the Guardian and CBS Sports)",
            programs: [],
            status: "current",
            lastConfirmed: "2026-03",
            sources: [
              "wiki-romano",
              "sporza-romano"
            ]
          }
        ],
        covers: {
          competitions: [
            "ucl"
          ],
          leagues: [
            "pl",
            "laliga",
            "seriea",
            "bundesliga",
            "ligue1"
          ]
        },
        country: "IT",
        languages: [
          "it",
          "en"
        ],
        social: [],
        specialties: [
          "transfers"
        ],
        reliability: "specialist_transfer",
        sim: {
          broadcast: false,
          interviewer: false,
          byline: true
        },
        background: "Milan-based transfer reporter with a very large social following. Faced heavy criticism in March 2026 over a Saudi-related video and post. The simulation never uses his catchphrase and only credits him with reports of transfers you have logged.",
        sources: [
          "wiki-romano",
          "sporza-romano"
        ]
      }
    ]
  };

  // registry/outlets.json
  var outlets_default = {
    verified: "2026-12-10",
    reliabilityCategories: {
      official: "Official statement from a club, league, federation or UEFA. Confirms facts; also a partisan voice for its own club.",
      staff_reporter: "Staff reporter at an established news organisation with editorial checks. Reports are attributed and corrected when wrong.",
      specialist_transfer: "Specialist transfer reporter. Widely cited; individual track records are debated by fans, so reports are framed as 'reported', not confirmed, until official.",
      presenter: "Presenter or commentator. Frames and hosts; does not report news of their own.",
      opinion: "Pundit, columnist or debate show. Opinion, not reporting.",
      aggregator: "Relays other outlets' reports. Never a source by itself.",
      fan_media: "Fan channel or account. Partisan; entertainment and emotion first.",
      rumour: "Unsourced 'in the know' account. Unverified by definition."
    },
    outlets: [
      {
        id: "cbs-sports",
        name: "CBS Sports",
        type: "broadcaster",
        country: "US",
        language: "en",
        reliability: "staff_reporter",
        notes: "US Champions League rights holder; UCL Today studio show (IMG Studios, London), The Golazo Show, CBS Sports Golazo Network (free 24/7 soccer channel), streams on Paramount+.",
        sources: [
          "pplus-ucltoday",
          "wst-cbs-studio",
          "cbs-golazo-network"
        ]
      },
      {
        id: "paramount-plus",
        name: "Paramount+",
        type: "platform",
        country: "US",
        language: "en",
        reliability: "official",
        notes: "Streams every CBS Champions League match and UCL Today. Holds UK Champions League rights from 2027-28 to 2030-31.",
        sources: [
          "pplus-ucltoday",
          "888-tnt-2627"
        ]
      },
      {
        id: "bbc-sport",
        name: "BBC Sport",
        type: "broadcaster",
        country: "GB",
        language: "en",
        reliability: "staff_reporter",
        notes: "Free-to-air highlights: Match of the Day, Match of the Day 2, MOTD: Champions League. Football Focus ended in 2026.",
        ratingScale: null,
        sources: [
          "101gg-motd-2627",
          "bn-motd-trio",
          "goal-ff-cancelled",
          "pl-uk-rights-2029"
        ]
      },
      {
        id: "sky-sports",
        name: "Sky Sports",
        type: "broadcaster",
        country: "GB",
        language: "en",
        reliability: "staff_reporter",
        notes: "Live Premier League (at least 215 matches in 2026-27, first pick each week): Super Sunday, Monday Night Football; Sky Sports News.",
        sources: [
          "sky-mnf-2627",
          "sky-solhekol-chief",
          "pl-uk-rights-2029",
          "fs-pl-tv-2627"
        ]
      },
      {
        id: "tnt-sports",
        name: "TNT Sports",
        type: "broadcaster",
        country: "GB",
        language: "en",
        reliability: "staff_reporter",
        notes: "Live Premier League package of 52 matches (Saturday 12:30 kick-offs and two full midweek rounds); UK Champions League rights holder to 2026-27 (via HBO Max), sharing with Prime Video.",
        sources: [
          "888-tnt-2627",
          "yahoo-ucl-tv-2627",
          "advtv-tnt-2627",
          "pl-uk-rights-2029",
          "fs-pl-tv-2627"
        ]
      },
      {
        id: "amazon-prime",
        name: "Prime Video",
        type: "broadcaster",
        country: "GB",
        language: "en",
        reliability: "staff_reporter",
        notes: "Top-pick Tuesday Champions League match in the UK and Ireland; also one match per matchday in Germany and one a week in Italy.",
        sources: [
          "amazon-uk-ucl",
          "yahoo-ucl-tv-2627"
        ]
      },
      {
        id: "espn",
        name: "ESPN",
        type: "broadcaster",
        country: "US",
        language: "en",
        reliability: "staff_reporter",
        notes: "ESPN FC studio show and reporting team. Also listed by UEFA as a Champions League broadcaster in the Dominican Republic.",
        sources: [
          "svg-espn-wc26",
          "espn-press-wc26",
          "uefa-where-to-watch"
        ]
      },
      {
        id: "the-athletic",
        name: "The Athletic",
        type: "digital",
        country: "GB",
        language: "en",
        reliability: "staff_reporter",
        notes: "Club correspondents for major clubs; Tifo Football video arm.",
        sources: [
          "yahoo-athletic-wc",
          "digg-ballus"
        ]
      },
      {
        id: "the-guardian",
        name: "The Guardian",
        type: "newspaper",
        country: "GB",
        language: "en",
        reliability: "staff_reporter",
        notes: "Football Weekly podcast; Sid Lowe on Spain; Jonathan Wilson on tactics.",
        sources: [
          "fe-lowe",
          "hachette-wilson"
        ]
      },
      {
        id: "marca",
        name: "Marca",
        type: "newspaper",
        country: "ES",
        language: "es",
        reliability: "staff_reporter",
        notes: "Madrid-based sports daily, the most-read paper in Spain. Rating scale not verified: simulated ratings use a neutral card.",
        sources: [
          "local-spanish-press",
          "wiki-marca"
        ]
      },
      {
        id: "as",
        name: "AS",
        type: "newspaper",
        country: "ES",
        language: "es",
        reliability: "staff_reporter",
        notes: "Madrid-based sports daily, second to Marca in circulation.",
        sources: [
          "local-spanish-press",
          "wiki-marca"
        ]
      },
      {
        id: "mundo-deportivo",
        name: "Mundo Deportivo",
        type: "newspaper",
        country: "ES",
        language: "es",
        reliability: "staff_reporter",
        notes: "Barcelona-based sports daily; described by The Local as Barca-leaning.",
        sources: [
          "local-spanish-press"
        ]
      },
      {
        id: "sport-es",
        name: "Sport",
        type: "newspaper",
        country: "ES",
        language: "es",
        reliability: "staff_reporter",
        notes: "Barcelona-based sports daily; described by The Local as Barca-leaning.",
        sources: [
          "local-spanish-press"
        ]
      },
      {
        id: "mediaset-espana",
        name: "Mediaset España (Energy, Cuatro)",
        type: "broadcaster",
        country: "ES",
        language: "es",
        reliability: "opinion",
        notes: "Home of El Chiringuito from August 2026.",
        sources: [
          "hola-pedrerol",
          "eldiario-chiringuito"
        ]
      },
      {
        id: "cadena-ser",
        name: "Cadena SER",
        type: "radio",
        country: "ES",
        language: "es",
        reliability: "staff_reporter",
        notes: "El Larguero, late-night sports radio.",
        sources: [
          "wiki-larguero",
          "que-egm-2026"
        ]
      },
      {
        id: "movistar-plus",
        name: "Movistar Plus+",
        type: "broadcaster",
        country: "ES",
        language: "es",
        reliability: "staff_reporter",
        notes: "Main Champions League rights holder in Spain; also five LaLiga matches per round (DAZN has the other five; a free match per round on Teledeporte). No individual reporters verified.",
        sources: [
          "yahoo-ucl-tv-2627",
          "que-laliga-tv-2627",
          "roams-laliga-2627"
        ]
      },
      {
        id: "dazn-es",
        name: "DAZN (Spain)",
        type: "broadcaster",
        country: "ES",
        language: "es",
        reliability: "staff_reporter",
        notes: "Five LaLiga matches per round in 2026-27; picks the free match shown on Teledeporte.",
        sources: [
          "que-laliga-tv-2627",
          "roams-laliga-2627"
        ]
      },
      {
        id: "realmadrid-tv",
        name: "Realmadrid TV",
        type: "club-media",
        country: "ES",
        language: "es",
        reliability: "official",
        notes: "Real Madrid's own channel; the club's relationship with parts of the Spanish press is openly tense (2026 statement aimed at a COPE presenter).",
        sources: [
          "eg-madrid-press"
        ]
      },
      {
        id: "bild",
        name: "BILD",
        type: "newspaper",
        country: "DE",
        language: "de",
        reliability: "staff_reporter",
        notes: "Tabloid with a strong transfer desk (head of football Christian Falk).",
        sources: [
          "moyens-falk"
        ]
      },
      {
        id: "kicker",
        name: "kicker",
        type: "magazine",
        country: "DE",
        language: "de",
        reliability: "staff_reporter",
        notes: "Grades every Bundesliga player after each match on the German school scale (1 best, 6 worst) and publishes half-season rankings.",
        ratingScale: "kicker",
        sources: [
          "bluewin-kicker"
        ]
      },
      {
        id: "dazn-de",
        name: "DAZN (Germany)",
        type: "broadcaster",
        country: "DE",
        language: "de",
        reliability: "staff_reporter",
        notes: "Shares German Champions League rights with Prime Video; ZDF has the final and highlights.",
        sources: [
          "yahoo-ucl-tv-2627"
        ]
      },
      {
        id: "lequipe",
        name: "L'Équipe",
        type: "newspaper",
        country: "FR",
        language: "fr",
        reliability: "staff_reporter",
        notes: "French sports daily.",
        sources: [
          "lndf-tanzi"
        ]
      },
      {
        id: "canal-plus",
        name: "Canal+",
        type: "broadcaster",
        country: "FR",
        language: "fr",
        reliability: "staff_reporter",
        notes: "Champions League rights holder in France.",
        sources: [
          "yahoo-ucl-tv-2627"
        ]
      },
      {
        id: "sky-sport-italia",
        name: "Sky Sport Italia",
        type: "broadcaster",
        country: "IT",
        language: "it",
        reliability: "staff_reporter",
        notes: "Main Champions League broadcaster in Italy (with NOW; Prime Video one match a week). Calciomercato - L'Originale in the transfer windows.",
        sources: [
          "yahoo-ucl-tv-2627",
          "skyit-calciomercato"
        ]
      },
      {
        id: "gazzetta",
        name: "La Gazzetta dello Sport",
        type: "newspaper",
        country: "IT",
        language: "it",
        reliability: "staff_reporter",
        notes: "Italian sports daily; post-match pagelle (ratings out of 10 with half marks and a written line per player).",
        ratingScale: "gazzetta",
        sources: [
          "sosfanta-gazzetta"
        ]
      },
      {
        id: "listin-diario",
        name: "Listín Diario",
        type: "newspaper",
        country: "DO",
        language: "es",
        reliability: "staff_reporter",
        notes: "Dominican daily; El Deporte section covers the national football team.",
        sources: [
          "listin-wc-coverage"
        ]
      },
      {
        id: "el-dia-do",
        name: "El Día",
        type: "newspaper",
        country: "DO",
        language: "es",
        reliability: "staff_reporter",
        notes: "Dominican daily; covered Mariano Diaz's national-team return and withdrawal.",
        sources: [
          "eldia-mariano-out"
        ]
      },
      {
        id: "el-nuevo-diario",
        name: "El Nuevo Diario",
        type: "newspaper",
        country: "DO",
        language: "es",
        reliability: "staff_reporter",
        notes: "Dominican daily; national-team coverage.",
        sources: [
          "end-mariano-return"
        ]
      },
      {
        id: "acento",
        name: "Acento",
        type: "digital",
        country: "DO",
        language: "es",
        reliability: "staff_reporter",
        notes: "Dominican digital outlet; national-team match reports.",
        sources: [
          "acento-pr-win"
        ]
      },
      {
        id: "cdn-deportes",
        name: "CDN Deportes",
        type: "broadcaster",
        country: "DO",
        language: "es",
        reliability: "staff_reporter",
        notes: "Dominican sports channel; carried the 2026 World Cup in the DR with Pio Deportes.",
        sources: [
          "cdn-wc-coverage",
          "listin-wc-coverage"
        ]
      },
      {
        id: "uefa",
        name: "UEFA",
        type: "official",
        country: "CH",
        language: "en",
        reliability: "official",
        notes: "Organiser; Player of the Match chosen by its Technical Observer panel at each game.",
        sources: [
          "uefa-tog",
          "uefa-ucl-regs-2627"
        ]
      },
      {
        id: "independent",
        name: "Independent journalist",
        type: "independent",
        country: "",
        language: "en",
        reliability: "specialist_transfer",
        notes: "Not tied to one outlet.",
        sources: []
      }
    ]
  };

  // registry/programs.json
  var programs_default = {
    verified: "2026-12-12",
    programs: [
      {
        id: "ucl-today",
        name: "UEFA Champions League Today (UCL Today)",
        network: "cbs-sports",
        status: "current",
        platforms: [
          "Paramount+",
          "CBS Sports Network",
          "CBS Sports Golazo Network"
        ],
        format: "Live studio show with pre-match, half-time and post-match coverage on Champions League nights, from IMG Studios in London; travels to the final (Wembley 2024, Budapest 2026). In its sixth year in 2025-26.",
        host: [
          "kate-scott"
        ],
        regulars: [
          "thierry-henry",
          "jamie-carragher",
          "micah-richards"
        ],
        occasional: [
          "peter-schmeichel"
        ],
        reporters: [
          "nico-cantor"
        ],
        competitions: [
          "ucl"
        ],
        audience: "US (English)",
        sources: [
          "pplus-ucltoday",
          "wst-cbs-studio",
          "svg-2026-ucltoday",
          "svg-2024-wembley",
          "sb-schmeichel-anfield",
          "icdb-ucltoday-jan26"
        ],
        guests: {
          note: "Players and coaches often join the desk live after games and the panel questions them. Light questions are part of it: Micah Richards regularly asks guests who their favourite pundit on the show is (David Raya picked Richards in September 2024, Luis Enrique picked him in October 2023, Aurélien Tchouaméni picked Kate Scott in April 2024, and Arne Slot picked Kate Scott).",
          checked: "2026-12-12",
          sources: [
            "goal-raya-micah",
            "sb-raya-favourite",
            "sb-enrique-micah",
            "sk-tchouameni-kate",
            "fft-slot-kate",
            "yahoo-slot-kate"
          ]
        }
      },
      {
        id: "golazo-show",
        name: "The Golazo Show",
        network: "cbs-sports",
        status: "current",
        platforms: [
          "Paramount+",
          "CBS Sports Network"
        ],
        format: "Live whip-around studio show that cuts between simultaneous Champions League, Europa League and Conference League matches so viewers see every goal.",
        host: [
          "nico-cantor"
        ],
        regulars: [],
        occasional: [],
        reporters: [],
        competitions: [
          "ucl",
          "uel",
          "uecl"
        ],
        audience: "US (English)",
        sources: [
          "ppe-cantor",
          "rg-cantor"
        ]
      },
      {
        id: "morning-footy",
        name: "Morning Footy",
        network: "cbs-sports",
        status: "current",
        platforms: [
          "CBS Sports Golazo Network"
        ],
        format: "Flagship weekday morning show, 7-9 a.m. ET.",
        host: [],
        regulars: [
          "nico-cantor"
        ],
        occasional: [],
        reporters: [],
        competitions: [
          "ucl",
          "pl",
          "laliga"
        ],
        audience: "US (English)",
        sources: [
          "cbs-golazo-network",
          "ppe-cantor"
        ]
      },
      {
        id: "bbc-motd",
        name: "Match of the Day",
        network: "bbc-sport",
        status: "current",
        platforms: [
          "BBC One",
          "BBC iPlayer"
        ],
        format: "Premier League highlights with studio analysis: Match of the Day on Saturday nights, Match of the Day 2 on Sundays, and MOTD: Champions League on Wednesdays during Champions League weeks. The presenter trio shares all three.",
        host: [
          "mark-chapman",
          "kelly-cates",
          "gabby-logan"
        ],
        regulars: [
          "alan-shearer",
          "wayne-rooney",
          "micah-richards"
        ],
        occasional: [],
        reporters: [],
        competitions: [
          "pl",
          "ucl"
        ],
        audience: "UK",
        sources: [
          "101gg-motd-2627",
          "lad-motd-2627",
          "bn-motd-trio"
        ],
        panelNote: "Other confirmed 2026-27 pundits: Joe Hart, Ellen White, Steph Houghton, Danny Murphy, Ashley Williams, Ashley Young, Robbie Keane, Toby Alderweireld, Thomas Frank."
      },
      {
        id: "bbc-football-interview",
        name: "The Football Interview",
        network: "bbc-sport",
        status: "current",
        platforms: [
          "BBC One"
        ],
        format: "Long-form interview programme, Saturdays 12:45 from 2026-27.",
        host: [
          "kelly-somers"
        ],
        regulars: [],
        occasional: [],
        reporters: [],
        competitions: [
          "pl"
        ],
        audience: "UK",
        sources: [
          "goal-ff-cancelled"
        ]
      },
      {
        id: "bbc-football-focus",
        name: "Football Focus",
        network: "bbc-sport",
        status: "ended",
        platforms: [
          "BBC One"
        ],
        format: "Saturday lunchtime preview show. The BBC announced on 23 April 2026 that it would end after 52 years; Alex Scott presented the final season. Not simulated.",
        host: [],
        regulars: [],
        occasional: [],
        reporters: [],
        competitions: [
          "pl"
        ],
        audience: "UK",
        sources: [
          "goal-ff-cancelled",
          "gbn-ff-final"
        ]
      },
      {
        id: "sky-mnf",
        name: "Monday Night Football",
        network: "sky-sports",
        status: "current",
        platforms: [
          "Sky Sports"
        ],
        format: "Live Monday Premier League match with long-form tactical analysis at the touchscreen.",
        host: [
          "dave-jones"
        ],
        regulars: [
          "gary-neville",
          "jamie-carragher"
        ],
        occasional: [],
        reporters: [],
        competitions: [
          "pl"
        ],
        audience: "UK",
        sources: [
          "sky-mnf-2627",
          "sb-mnf-opener",
          "wiki-mnf"
        ]
      },
      {
        id: "sky-super-sunday",
        name: "Super Sunday",
        network: "sky-sports",
        status: "current",
        platforms: [
          "Sky Sports"
        ],
        format: "Sky's flagship live Sunday Premier League programme.",
        host: [
          "dave-jones"
        ],
        regulars: [],
        occasional: [],
        reporters: [],
        competitions: [
          "pl"
        ],
        audience: "UK",
        sources: [
          "sb-mnf-opener"
        ]
      },
      {
        id: "sky-sports-news",
        name: "Sky Sports News",
        network: "sky-sports",
        status: "current",
        platforms: [
          "Sky Sports News"
        ],
        format: "Rolling sports news channel; includes the Transfer Show.",
        host: [],
        regulars: [
          "kaveh-solhekol",
          "dharmesh-sheth"
        ],
        occasional: [],
        reporters: [
          "rob-dorsett"
        ],
        competitions: [
          "pl"
        ],
        audience: "UK",
        sources: [
          "sky-solhekol-chief",
          "sky-wilcox-dec26"
        ]
      },
      {
        id: "tnt-ucl",
        name: "Champions League on TNT Sports",
        network: "tnt-sports",
        status: "current",
        platforms: [
          "TNT Sports",
          "HBO Max"
        ],
        format: "Live UK coverage; Goals Show and round-ups for simultaneous matches.",
        host: [
          "laura-woods",
          "reshmin-chowdhury",
          "lynsey-hipgrave"
        ],
        regulars: [
          "steven-gerrard"
        ],
        occasional: [],
        reporters: [
          "olivia-buzaglo",
          "matt-smith"
        ],
        competitions: [
          "ucl"
        ],
        audience: "UK",
        sources: [
          "888-tnt-2627",
          "yahoo-tnt-week"
        ]
      },
      {
        id: "prime-ucl",
        name: "Champions League on Prime Video (Tuesday top pick)",
        network: "amazon-prime",
        status: "current",
        platforms: [
          "Prime Video"
        ],
        format: "The top-pick Tuesday match in the UK and Ireland.",
        host: [
          "gabby-logan"
        ],
        regulars: [
          "wayne-rooney",
          "daniel-sturridge"
        ],
        occasional: [],
        reporters: [],
        commentary: [
          "jon-champion",
          "alan-shearer"
        ],
        competitions: [
          "ucl"
        ],
        audience: "UK and Ireland",
        sources: [
          "amazon-uk-ucl",
          "amazon-global-ucl"
        ]
      },
      {
        id: "espn-fc",
        name: "ESPN FC",
        network: "espn",
        status: "current",
        platforms: [
          "ESPN",
          "ESPN+"
        ],
        format: "Daily US studio show on world football.",
        host: [
          "dan-thomas"
        ],
        regulars: [
          "craig-burley",
          "shaka-hislop",
          "steve-nicol"
        ],
        occasional: [],
        reporters: [
          "gab-marcotti",
          "julien-laurens",
          "mark-ogden"
        ],
        competitions: [
          "ucl",
          "pl",
          "laliga"
        ],
        audience: "US (English)",
        sources: [
          "svg-espn-wc26",
          "espn-press-wc26",
          "espn-press-jan26"
        ]
      },
      {
        id: "el-chiringuito",
        name: "El Chiringuito",
        network: "mediaset-espana",
        status: "current",
        platforms: [
          "Energy (Mon-Thu)",
          "Cuatro (Sun)"
        ],
        format: "Late-night football debate show built on transfer 'bombshells', polemics and partisan panellists. Moved from Atresmedia to Mediaset in August 2026.",
        host: [
          "josep-pedrerol"
        ],
        regulars: [],
        occasional: [],
        reporters: [],
        competitions: [
          "laliga",
          "ucl"
        ],
        audience: "Spain",
        sources: [
          "hola-pedrerol",
          "eldiario-chiringuito"
        ],
        panelNote: "The full 2026-27 panel is not confirmed, so the simulation shows only the host by name; panellists are described by allegiance."
      },
      {
        id: "el-larguero",
        name: "El Larguero",
        network: "cadena-ser",
        status: "current",
        platforms: [
          "Cadena SER"
        ],
        format: "Late-night sports radio, Monday to Friday, with interviews.",
        host: [
          "manu-carreno"
        ],
        regulars: [],
        occasional: [],
        reporters: [],
        competitions: [
          "laliga",
          "ucl"
        ],
        audience: "Spain",
        sources: [
          "wiki-larguero",
          "que-egm-2026"
        ]
      },
      {
        id: "calciomercato-loriginale",
        name: "Calciomercato - L'Originale",
        network: "sky-sport-italia",
        status: "current",
        platforms: [
          "Sky Sport",
          "NOW"
        ],
        format: "Live transfer show at 23:00 during the transfer windows, often on tour.",
        host: [
          "gianluca-di-marzio"
        ],
        regulars: [],
        occasional: [],
        reporters: [],
        competitions: [
          "seriea"
        ],
        audience: "Italy",
        windowsOnly: true,
        sources: [
          "skyit-calciomercato"
        ],
        panelNote: "Co-hosted with Alessandro Bonan and Fayna."
      },
      {
        id: "guardian-football-weekly",
        name: "Football Weekly",
        network: "the-guardian",
        status: "current",
        platforms: [
          "Podcast"
        ],
        format: "The Guardian's football podcast.",
        host: [],
        regulars: [
          "sid-lowe",
          "jacob-steinberg"
        ],
        occasional: [],
        reporters: [],
        competitions: [
          "pl",
          "laliga"
        ],
        audience: "UK",
        sources: [
          "fe-lowe",
          "jn-steinberg"
        ]
      }
    ]
  };

  // registry/ecosystems.json
  var ecosystems_default = {
    verified: "2026-12-11",
    about: "Which real outlets, programmes and people cover a career depends on league, club, competitions, nationality and fame. Everything named here is in people.json, outlets.json or programs.json with sources. Where a fact could not be verified (a broadcaster, a handle, a reporter) the field is empty and the companion names nobody.",
    tiers: {
      giant: { label: "Global giant", exposure: 1.6, note: "Model input: clubs with worldwide audiences. Bellingham's Instagram rose from about 9.9M to 12.8M across June 2023, around his Real Madrid announcement.", sources: ["es-bellingham-2023"] },
      elite: { label: "Elite club", exposure: 1.35, note: "Model input.", sources: [] },
      big: { label: "Big club", exposure: 1.1, note: "Model input.", sources: [] },
      mid: { label: "Top-flight club", exposure: 0.85, note: "Model input.", sources: [] },
      lower: { label: "Second tier or smaller", exposure: 0.55, note: "Model input.", sources: [] }
    },
    leagues: [
      {
        id: "pl",
        name: "Premier League",
        country: "GB-ENG",
        language: "en",
        level: 1,
        live: [
          { outlet: "sky-sports", note: "At least 215 live matches in 2026-27, first pick each week; Super Sunday and Monday Night Football." },
          { outlet: "tnt-sports", note: "52 matches: Saturday 12:30 kick-offs and two full midweek rounds." }
        ],
        highlights: { outlet: "bbc-sport", program: "bbc-motd", note: "Match of the Day (Saturday), Match of the Day 2 (Sunday)." },
        programs: ["bbc-motd", "sky-mnf", "sky-super-sunday", "sky-sports-news", "bbc-football-interview", "guardian-football-weekly"],
        press: ["bbc-sport", "the-guardian", "the-athletic"],
        writers: ["phil-mcnulty", "jacob-steinberg", "jonathan-wilson", "sami-mokbel", "david-ornstein", "mark-ogden"],
        uclMain: "tnt-sports",
        uclAlt: { outlet: "amazon-prime", note: "Prime Video shows the top-pick Tuesday match in the UK and Ireland." },
        cup: "FA Cup",
        ratings: "neutral",
        access: "pl",
        sources: ["pl-uk-rights-2029", "fs-pl-tv-2627", "bn-motd-trio", "gbn-pl-access", "yahoo-ucl-tv-2627"]
      },
      {
        id: "efl-champ",
        name: "EFL Championship",
        country: "GB-ENG",
        language: "en",
        level: 2,
        live: [],
        highlights: null,
        programs: [],
        press: [],
        writers: [],
        uclMain: null,
        cup: "FA Cup",
        ratings: "neutral",
        access: "generic",
        note: "Live and highlights rights for the Championship were not verified this round, so no broadcaster is named. National outlets in this registry appear only around big moments: a strong run of form, a big-club link, a call-up, a cup tie against a top side.",
        sources: []
      },
      {
        id: "laliga",
        name: "LaLiga",
        country: "ES",
        language: "es",
        level: 1,
        live: [
          { outlet: "movistar-plus", note: "Five matches per round." },
          { outlet: "dazn-es", note: "Five matches per round; one free match per round also on Teledeporte." }
        ],
        highlights: null,
        programs: ["el-chiringuito", "el-larguero"],
        press: ["marca", "as", "mundo-deportivo", "sport-es"],
        writers: ["sid-lowe"],
        uclMain: "movistar-plus",
        cup: "Copa del Rey",
        ratings: "neutral",
        access: "laliga",
        sources: ["que-laliga-tv-2627", "roams-laliga-2627", "local-spanish-press", "yahoo-ucl-tv-2627"]
      },
      {
        id: "bundesliga",
        name: "Bundesliga",
        country: "DE",
        language: "de",
        level: 1,
        live: [],
        highlights: null,
        programs: [],
        press: ["kicker", "bild"],
        writers: ["christian-falk"],
        uclMain: "dazn-de",
        uclAlt: { outlet: "amazon-prime", note: "Prime Video has one Champions League match per matchday in Germany." },
        cup: "DFB-Pokal",
        ratings: "kicker",
        access: "generic",
        note: "Bundesliga live rights for 2026-27 were not verified this round, so no live broadcaster is named.",
        sources: ["bluewin-kicker", "moyens-falk", "yahoo-ucl-tv-2627"]
      },
      {
        id: "seriea",
        name: "Serie A",
        country: "IT",
        language: "it",
        level: 1,
        live: [],
        highlights: null,
        programs: ["calciomercato-loriginale"],
        press: ["gazzetta", "sky-sport-italia"],
        writers: ["gianluca-di-marzio"],
        uclMain: "sky-sport-italia",
        uclAlt: { outlet: "amazon-prime", note: "Prime Video has one Champions League match a week in Italy." },
        cup: "Coppa Italia",
        ratings: "gazzetta",
        access: "generic",
        note: "Serie A live rights for 2026-27 were not verified this round, so no live broadcaster is named.",
        sources: ["sosfanta-gazzetta", "skyit-calciomercato", "yahoo-ucl-tv-2627"]
      },
      {
        id: "ligue1",
        name: "Ligue 1",
        country: "FR",
        language: "fr",
        level: 1,
        live: [],
        highlights: null,
        programs: [],
        press: ["lequipe"],
        writers: ["loic-tanzi"],
        uclMain: "canal-plus",
        cup: "Coupe de France",
        ratings: "neutral",
        access: "generic",
        note: "Ligue 1 live rights for 2026-27 were not verified this round, so no live broadcaster is named.",
        sources: ["lndf-tanzi", "yahoo-ucl-tv-2627"]
      },
      {
        id: "other",
        name: "Other league",
        country: "",
        language: "en",
        level: 1,
        live: [],
        highlights: null,
        programs: [],
        press: [],
        writers: [],
        uclMain: null,
        cup: "Domestic cup",
        ratings: "neutral",
        access: "generic",
        note: "No outlets are named for leagues outside the registry. Coverage comes from your nation's media, international media once your fame grows, and fictional accounts.",
        sources: []
      }
    ],
    clubsNote: "Every club in the 2026-27 Premier League, LaLiga, Bundesliga, Serie A and Ligue 1, from each league's confirmed line-up (checked 2026-12-11). Club size is a model input, not a fact. Clubs from other leagues can be typed in.",
    clubs: [
      {
        id: "real-madrid",
        name: "Real Madrid",
        short: "Real Madrid",
        league: "laliga",
        tier: "giant",
        handles: { x: { handle: "@realmadrid", sources: ["sc-x-clubs"] }, instagram: { handle: "@realmadrid", followers: 182e6, asOf: "2026-11-14", sources: ["wiki-ig-most"] } },
        reporters: ["mario-cortegana"],
        outlets: ["marca", "as", "realmadrid-tv"],
        note: "Real Madrid's relationship with parts of the Spanish press is openly tense (a 2026 club statement criticised a COPE presenter).",
        sources: ["eg-madrid-press", "local-spanish-press", "fs-es-laliga-2627"]
      },
      {
        id: "barcelona",
        name: "FC Barcelona",
        short: "Barcelona",
        aliases: ["Barca", "Barça"],
        league: "laliga",
        tier: "giant",
        handles: { x: { handle: "@FCBarcelona", sources: ["sc-x-clubs"] }, instagram: { handle: "@fcbarcelona", followers: 149e6, asOf: "2026-11-14", sources: ["wiki-ig-most"] } },
        reporters: ["pol-ballus"],
        outlets: ["mundo-deportivo", "sport-es"],
        note: "Mundo Deportivo and Sport are Barcelona-based and described as Barca-leaning.",
        sources: ["local-spanish-press", "digg-ballus", "fs-es-laliga-2627"]
      },
      {
        id: "atletico",
        name: "Atlético de Madrid",
        short: "Atlético",
        aliases: ["Atletico", "Atletico Madrid", "Atlético Madrid", "Atleti"],
        league: "laliga",
        tier: "big",
        handles: {},
        reporters: [],
        outlets: ["marca", "as"],
        sources: ["local-spanish-press", "fs-es-laliga-2627"]
      },
      {
        id: "man-utd",
        name: "Manchester United",
        short: "Man United",
        aliases: ["Man Utd", "Manchester Utd"],
        league: "pl",
        tier: "giant",
        handles: {},
        reporters: ["simon-stone", "laurie-whitwell", "rob-dorsett"],
        outlets: ["bbc-sport", "the-athletic", "sky-sports"],
        note: "X handle not confirmed this round (sources disagree), so none is shown.",
        sources: ["telegram-stone", "ft-wilcox-ornstein", "sky-wilcox-dec26", "pl-2627-starts", "nbcs-pl-2627"]
      },
      {
        id: "man-city",
        name: "Manchester City",
        short: "Man City",
        league: "pl",
        tier: "elite",
        handles: {},
        reporters: [],
        outlets: ["bbc-sport", "the-athletic", "sky-sports"],
        sources: ["pl-2627-starts", "nbcs-pl-2627"]
      },
      {
        id: "liverpool",
        name: "Liverpool",
        short: "Liverpool",
        league: "pl",
        tier: "elite",
        handles: { x: { handle: "@LFC", sources: ["sc-x-clubs"] } },
        reporters: ["james-pearce"],
        outlets: ["bbc-sport", "the-athletic", "sky-sports"],
        sources: ["eotk-pearce-sept26", "pl-2627-starts", "nbcs-pl-2627"]
      },
      {
        id: "arsenal",
        name: "Arsenal",
        short: "Arsenal",
        league: "pl",
        tier: "elite",
        handles: {},
        reporters: [],
        outlets: ["bbc-sport", "the-athletic", "sky-sports"],
        note: "X handle not confirmed this round, so none is shown.",
        sources: ["pl-2627-starts", "nbcs-pl-2627"]
      },
      {
        id: "chelsea",
        name: "Chelsea",
        short: "Chelsea",
        league: "pl",
        tier: "elite",
        handles: { x: { handle: "@ChelseaFC", sources: ["sc-x-clubs"] } },
        reporters: [],
        outlets: ["bbc-sport", "the-athletic", "sky-sports"],
        sources: ["pl-2627-starts", "nbcs-pl-2627"]
      },
      { id: "tottenham", name: "Tottenham Hotspur", short: "Spurs", aliases: ["Tottenham"], league: "pl", tier: "big", handles: {}, reporters: [], outlets: ["bbc-sport", "the-athletic"], sources: ["pl-2627-starts", "nbcs-pl-2627"] },
      { id: "newcastle", name: "Newcastle United", short: "Newcastle", aliases: ["Newcastle Utd"], league: "pl", tier: "big", handles: {}, reporters: [], outlets: ["bbc-sport", "the-athletic"], sources: ["pl-2627-starts", "nbcs-pl-2627"] },
      { id: "aston-villa", name: "Aston Villa", short: "Villa", league: "pl", tier: "big", handles: {}, reporters: [], outlets: ["bbc-sport", "the-athletic"], sources: ["pl-2627-starts", "nbcs-pl-2627"] },
      {
        id: "bayern",
        name: "FC Bayern München",
        short: "Bayern",
        aliases: ["Bayern Munich", "Bayern München", "FC Bayern"],
        league: "bundesliga",
        tier: "elite",
        handles: {},
        reporters: ["christian-falk"],
        outlets: ["kicker", "bild"],
        sources: ["moyens-falk", "bluewin-kicker", "fs-de-bl-2627"]
      },
      {
        id: "dortmund",
        name: "Borussia Dortmund",
        short: "Dortmund",
        aliases: ["BVB"],
        league: "bundesliga",
        tier: "big",
        handles: {},
        reporters: [],
        outlets: ["kicker", "bild"],
        sources: ["bluewin-kicker", "fs-de-bl-2627"]
      },
      {
        id: "leverkusen",
        name: "Bayer 04 Leverkusen",
        short: "Leverkusen",
        aliases: ["Bayer Leverkusen"],
        league: "bundesliga",
        tier: "big",
        handles: {},
        reporters: [],
        outlets: ["kicker", "bild"],
        sources: ["bluewin-kicker", "fs-de-bl-2627"]
      },
      {
        id: "psg",
        name: "Paris Saint-Germain",
        short: "PSG",
        aliases: ["Paris SG", "Paris Saint Germain"],
        league: "ligue1",
        tier: "elite",
        handles: {},
        reporters: ["loic-tanzi"],
        outlets: ["lequipe"],
        sources: ["lndf-tanzi", "fs-fr-l1-2627"]
      },
      {
        id: "marseille",
        name: "Olympique de Marseille",
        short: "Marseille",
        league: "ligue1",
        tier: "big",
        handles: {},
        reporters: [],
        outlets: ["lequipe"],
        sources: ["fs-fr-l1-2627"]
      },
      { id: "juventus", name: "Juventus", short: "Juventus", league: "seriea", tier: "big", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["sosfanta-gazzetta", "tmw-seriea-2627"] },
      { id: "inter", name: "Inter", short: "Inter", aliases: ["Inter Milan", "Internazionale"], league: "seriea", tier: "elite", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["sosfanta-gazzetta", "tmw-seriea-2627"] },
      { id: "milan", name: "AC Milan", short: "Milan", league: "seriea", tier: "big", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["sosfanta-gazzetta", "tmw-seriea-2627"] },
      { id: "napoli", name: "Napoli", short: "Napoli", league: "seriea", tier: "big", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["sosfanta-gazzetta", "tmw-seriea-2627"] },
      { id: "bournemouth", name: "AFC Bournemouth", short: "Bournemouth", league: "pl", tier: "mid", handles: {}, reporters: [], outlets: ["bbc-sport", "the-athletic"], sources: ["pl-2627-starts", "nbcs-pl-2627"] },
      { id: "brentford", name: "Brentford", short: "Brentford", league: "pl", tier: "mid", handles: {}, reporters: [], outlets: ["bbc-sport", "the-athletic"], sources: ["pl-2627-starts", "nbcs-pl-2627"] },
      { id: "brighton", name: "Brighton & Hove Albion", short: "Brighton", aliases: ["Brighton and Hove Albion"], league: "pl", tier: "mid", handles: {}, reporters: [], outlets: ["bbc-sport", "the-athletic"], sources: ["pl-2627-starts", "nbcs-pl-2627"] },
      { id: "coventry", name: "Coventry City", short: "Coventry", league: "pl", tier: "mid", handles: {}, reporters: [], outlets: ["bbc-sport", "the-athletic"], sources: ["pl-2627-starts", "nbcs-pl-2627"] },
      { id: "crystal-palace", name: "Crystal Palace", short: "Crystal Palace", aliases: ["Palace"], league: "pl", tier: "mid", handles: {}, reporters: [], outlets: ["bbc-sport", "the-athletic"], sources: ["pl-2627-starts", "nbcs-pl-2627"] },
      { id: "everton", name: "Everton", short: "Everton", league: "pl", tier: "mid", handles: {}, reporters: [], outlets: ["bbc-sport", "the-athletic"], sources: ["pl-2627-starts", "nbcs-pl-2627"] },
      { id: "fulham", name: "Fulham", short: "Fulham", league: "pl", tier: "mid", handles: {}, reporters: [], outlets: ["bbc-sport", "the-athletic"], sources: ["pl-2627-starts", "nbcs-pl-2627"] },
      { id: "hull", name: "Hull City", short: "Hull", league: "pl", tier: "mid", handles: {}, reporters: [], outlets: ["bbc-sport", "the-athletic"], sources: ["pl-2627-starts", "nbcs-pl-2627"] },
      { id: "ipswich", name: "Ipswich Town", short: "Ipswich", league: "pl", tier: "mid", handles: {}, reporters: [], outlets: ["bbc-sport", "the-athletic"], sources: ["pl-2627-starts", "nbcs-pl-2627"] },
      { id: "leeds", name: "Leeds United", short: "Leeds", aliases: ["Leeds Utd"], league: "pl", tier: "mid", handles: {}, reporters: [], outlets: ["bbc-sport", "the-athletic"], sources: ["pl-2627-starts", "nbcs-pl-2627"] },
      { id: "nottingham-forest", name: "Nottingham Forest", short: "Nottingham Forest", aliases: ["Forest", "Nott'm Forest"], league: "pl", tier: "mid", handles: {}, reporters: [], outlets: ["bbc-sport", "the-athletic"], sources: ["pl-2627-starts", "nbcs-pl-2627"] },
      { id: "sunderland", name: "Sunderland", short: "Sunderland", league: "pl", tier: "mid", handles: {}, reporters: [], outlets: ["bbc-sport", "the-athletic"], sources: ["pl-2627-starts", "nbcs-pl-2627"] },
      { id: "athletic", name: "Athletic Club", short: "Athletic", aliases: ["Athletic Bilbao", "Athletic Club de Bilbao"], league: "laliga", tier: "big", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627"] },
      { id: "alaves", name: "Deportivo Alavés", short: "Alavés", league: "laliga", tier: "mid", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627"] },
      { id: "osasuna", name: "CA Osasuna", short: "Osasuna", league: "laliga", tier: "mid", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627"] },
      { id: "betis", name: "Real Betis", short: "Betis", aliases: ["Real Betis Balompié"], league: "laliga", tier: "big", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627"] },
      { id: "sevilla", name: "Sevilla FC", short: "Sevilla", league: "laliga", tier: "big", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627"] },
      { id: "valencia", name: "Valencia CF", short: "Valencia", league: "laliga", tier: "big", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627"] },
      { id: "villarreal", name: "Villarreal CF", short: "Villarreal", league: "laliga", tier: "big", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627"] },
      { id: "real-sociedad", name: "Real Sociedad", short: "Real Sociedad", aliases: ["La Real"], league: "laliga", tier: "big", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627"] },
      { id: "celta", name: "RC Celta", short: "Celta", aliases: ["Celta Vigo", "Celta de Vigo", "RC Celta de Vigo"], league: "laliga", tier: "mid", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627"] },
      { id: "getafe", name: "Getafe CF", short: "Getafe", league: "laliga", tier: "mid", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627"] },
      { id: "rayo", name: "Rayo Vallecano", short: "Rayo Vallecano", aliases: ["Rayo"], league: "laliga", tier: "mid", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627"] },
      { id: "espanyol", name: "RCD Espanyol", short: "Espanyol", aliases: ["Espanyol de Barcelona", "RCD Espanyol de Barcelona"], league: "laliga", tier: "mid", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627"] },
      { id: "levante", name: "Levante UD", short: "Levante", league: "laliga", tier: "mid", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627"] },
      { id: "elche", name: "Elche CF", short: "Elche", league: "laliga", tier: "mid", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627"] },
      { id: "racing", name: "Real Racing Club de Santander", short: "Racing Santander", aliases: ["Racing de Santander", "Racing Club de Santander", "Racing"], league: "laliga", tier: "mid", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627", "laliga-ascensos-2627"] },
      { id: "deportivo", name: "RC Deportivo de La Coruña", short: "Deportivo", aliases: ["Deportivo de La Coruña", "Deportivo La Coruña", "Depor"], league: "laliga", tier: "mid", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627", "laliga-ascensos-2627"] },
      { id: "malaga", name: "Málaga CF", short: "Málaga", league: "laliga", tier: "mid", handles: {}, reporters: [], outlets: ["marca", "as"], sources: ["fs-es-laliga-2627", "laliga-ascensos-2627", "fcb-malaga-2627"] },
      { id: "leipzig", name: "RB Leipzig", short: "Leipzig", league: "bundesliga", tier: "big", handles: {}, reporters: [], outlets: ["kicker", "bild"], sources: ["fs-de-bl-2627"] },
      { id: "frankfurt", name: "Eintracht Frankfurt", short: "Frankfurt", aliases: ["Eintracht"], league: "bundesliga", tier: "big", handles: {}, reporters: [], outlets: ["kicker", "bild"], sources: ["fs-de-bl-2627"] },
      { id: "stuttgart", name: "VfB Stuttgart", short: "Stuttgart", league: "bundesliga", tier: "big", handles: {}, reporters: [], outlets: ["kicker", "bild"], sources: ["fs-de-bl-2627"] },
      { id: "freiburg", name: "SC Freiburg", short: "Freiburg", league: "bundesliga", tier: "mid", handles: {}, reporters: [], outlets: ["kicker", "bild"], sources: ["fs-de-bl-2627"] },
      { id: "union-berlin", name: "1. FC Union Berlin", short: "Union Berlin", aliases: ["Union", "FC Union Berlin"], league: "bundesliga", tier: "mid", handles: {}, reporters: [], outlets: ["kicker", "bild"], sources: ["fs-de-bl-2627"] },
      { id: "werder", name: "SV Werder Bremen", short: "Werder Bremen", aliases: ["Werder", "Bremen"], league: "bundesliga", tier: "mid", handles: {}, reporters: [], outlets: ["kicker", "bild"], sources: ["fs-de-bl-2627"] },
      { id: "gladbach", name: "Borussia Mönchengladbach", short: "Gladbach", aliases: ["Mönchengladbach", "Moenchengladbach", "Borussia Moenchengladbach"], league: "bundesliga", tier: "mid", handles: {}, reporters: [], outlets: ["kicker", "bild"], sources: ["fs-de-bl-2627"] },
      { id: "mainz", name: "1. FSV Mainz 05", short: "Mainz", aliases: ["Mainz 05", "FSV Mainz"], league: "bundesliga", tier: "mid", handles: {}, reporters: [], outlets: ["kicker", "bild"], sources: ["fs-de-bl-2627"] },
      { id: "augsburg", name: "FC Augsburg", short: "Augsburg", league: "bundesliga", tier: "mid", handles: {}, reporters: [], outlets: ["kicker", "bild"], sources: ["fs-de-bl-2627"] },
      { id: "hoffenheim", name: "TSG Hoffenheim", short: "Hoffenheim", aliases: ["TSG 1899 Hoffenheim"], league: "bundesliga", tier: "mid", handles: {}, reporters: [], outlets: ["kicker", "bild"], sources: ["fs-de-bl-2627"] },
      { id: "hamburg", name: "Hamburger SV", short: "Hamburg", aliases: ["HSV"], league: "bundesliga", tier: "mid", handles: {}, reporters: [], outlets: ["kicker", "bild"], sources: ["fs-de-bl-2627"] },
      { id: "koln", name: "1. FC Köln", short: "Köln", aliases: ["FC Köln", "Cologne", "FC Cologne", "Koeln"], league: "bundesliga", tier: "mid", handles: {}, reporters: [], outlets: ["kicker", "bild"], sources: ["fs-de-bl-2627"] },
      { id: "schalke", name: "FC Schalke 04", short: "Schalke", aliases: ["Schalke 04"], league: "bundesliga", tier: "mid", handles: {}, reporters: [], outlets: ["kicker", "bild"], sources: ["fs-de-bl-2627", "bl-promoted-2627"] },
      { id: "elversberg", name: "SV Elversberg", short: "Elversberg", aliases: ["SV 07 Elversberg"], league: "bundesliga", tier: "mid", handles: {}, reporters: [], outlets: ["kicker", "bild"], sources: ["fs-de-bl-2627", "bl-promoted-2627"] },
      { id: "paderborn", name: "SC Paderborn 07", short: "Paderborn", aliases: ["SC Paderborn"], league: "bundesliga", tier: "mid", handles: {}, reporters: [], outlets: ["kicker", "bild"], sources: ["fs-de-bl-2627", "bl-promoted-2627", "bl-paderborn-2627"] },
      { id: "atalanta", name: "Atalanta", short: "Atalanta", league: "seriea", tier: "big", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627"] },
      { id: "bologna", name: "Bologna", short: "Bologna", league: "seriea", tier: "mid", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627"] },
      { id: "cagliari", name: "Cagliari", short: "Cagliari", league: "seriea", tier: "mid", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627"] },
      { id: "como", name: "Como 1907", short: "Como", league: "seriea", tier: "mid", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627"] },
      { id: "fiorentina", name: "Fiorentina", short: "Fiorentina", aliases: ["ACF Fiorentina"], league: "seriea", tier: "big", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627"] },
      { id: "frosinone", name: "Frosinone", short: "Frosinone", league: "seriea", tier: "mid", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627", "yb-monza-2627"] },
      { id: "genoa", name: "Genoa", short: "Genoa", league: "seriea", tier: "mid", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627"] },
      { id: "lazio", name: "Lazio", short: "Lazio", aliases: ["SS Lazio"], league: "seriea", tier: "big", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627"] },
      { id: "lecce", name: "Lecce", short: "Lecce", league: "seriea", tier: "mid", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627"] },
      { id: "monza", name: "Monza", short: "Monza", aliases: ["AC Monza"], league: "seriea", tier: "mid", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627", "yb-monza-2627"] },
      { id: "parma", name: "Parma", short: "Parma", league: "seriea", tier: "mid", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627"] },
      { id: "roma", name: "AS Roma", short: "Roma", league: "seriea", tier: "big", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627"] },
      { id: "sassuolo", name: "Sassuolo", short: "Sassuolo", league: "seriea", tier: "mid", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627"] },
      { id: "torino", name: "Torino", short: "Torino", aliases: ["Torino FC"], league: "seriea", tier: "mid", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627"] },
      { id: "udinese", name: "Udinese", short: "Udinese", league: "seriea", tier: "mid", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627"] },
      { id: "venezia", name: "Venezia", short: "Venezia", aliases: ["Venezia FC", "Venice"], league: "seriea", tier: "mid", handles: {}, reporters: [], outlets: ["gazzetta", "sky-sport-italia"], sources: ["tmw-seriea-2627", "yb-monza-2627"] },
      { id: "lyon", name: "Olympique Lyonnais", short: "Lyon", aliases: ["OL", "Olympique Lyon"], league: "ligue1", tier: "big", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627"] },
      { id: "monaco", name: "AS Monaco", short: "Monaco", league: "ligue1", tier: "big", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627"] },
      { id: "lille", name: "LOSC Lille", short: "Lille", aliases: ["LOSC"], league: "ligue1", tier: "big", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627"] },
      { id: "brest", name: "Stade Brestois 29", short: "Brest", aliases: ["Stade Brestois"], league: "ligue1", tier: "mid", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627"] },
      { id: "nice", name: "OGC Nice", short: "Nice", league: "ligue1", tier: "mid", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627", "ap-nice-stays"] },
      { id: "rennes", name: "Stade Rennais", short: "Rennes", aliases: ["Stade Rennais FC"], league: "ligue1", tier: "mid", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627"] },
      { id: "lens", name: "RC Lens", short: "Lens", league: "ligue1", tier: "mid", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627"] },
      { id: "toulouse", name: "Toulouse FC", short: "Toulouse", league: "ligue1", tier: "mid", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627"] },
      { id: "strasbourg", name: "RC Strasbourg Alsace", short: "Strasbourg", aliases: ["RC Strasbourg", "Racing Strasbourg"], league: "ligue1", tier: "mid", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627"] },
      { id: "auxerre", name: "AJ Auxerre", short: "Auxerre", league: "ligue1", tier: "mid", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627"] },
      { id: "angers", name: "Angers SCO", short: "Angers", aliases: ["SCO Angers"], league: "ligue1", tier: "mid", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627"] },
      { id: "le-havre", name: "Le Havre AC", short: "Le Havre", league: "ligue1", tier: "mid", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627"] },
      { id: "paris-fc", name: "Paris FC", short: "Paris FC", league: "ligue1", tier: "mid", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627"] },
      { id: "lorient", name: "FC Lorient", short: "Lorient", league: "ligue1", tier: "mid", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627"] },
      { id: "le-mans", name: "Le Mans FC", short: "Le Mans", league: "ligue1", tier: "mid", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627", "l1-promoted-2627"] },
      { id: "troyes", name: "ES Troyes AC", short: "Troyes", aliases: ["ESTAC", "ESTAC Troyes"], league: "ligue1", tier: "mid", handles: {}, reporters: [], outlets: ["lequipe"], sources: ["fs-fr-l1-2627", "l1-promoted-2627"] }
    ],
    derbies: {
      note: "Widely known rivalries used only to raise the stakes of a fixture in the simulation's writing. Not separately sourced.",
      pairs: [["real-madrid", "barcelona", "El Clásico"], ["real-madrid", "atletico", "the Madrid derby"], ["man-utd", "man-city", "the Manchester derby"], ["man-utd", "liverpool", "Liverpool v Manchester United"], ["bayern", "dortmund", "Der Klassiker"], ["inter", "milan", "the Milan derby"], ["juventus", "inter", "the Derby d'Italia"], ["arsenal", "tottenham", "the north London derby"], ["psg", "marseille", "Le Classique"], ["liverpool", "everton", "the Merseyside derby"], ["newcastle", "sunderland", "the Tyne-Wear derby"], ["brighton", "crystal-palace", "the M23 derby"], ["sevilla", "betis", "the Seville derby"], ["athletic", "real-sociedad", "the Basque derby"], ["barcelona", "espanyol", "the Barcelona derby"], ["celta", "deportivo", "the Galician derby"], ["dortmund", "schalke", "the Revierderby"], ["koln", "gladbach", "the Rhine derby"], ["werder", "hamburg", "the Nordderby"], ["roma", "lazio", "the Rome derby"], ["juventus", "torino", "the Turin derby"], ["lille", "lens", "the Derby du Nord"], ["marseille", "lyon", "the Olympico"], ["nice", "monaco", "the Côte d'Azur derby"], ["psg", "paris-fc", "the Paris derby"], ["rennes", "brest", "the Breton derby"], ["rennes", "lorient", "the Breton derby"], ["brest", "lorient", "the Breton derby"]]
    },
    competitions: [
      {
        id: "ucl",
        name: "UEFA Champions League",
        short: "Champions League",
        org: "uefa",
        handles: { instagram: { handle: "@championsleague", followers: 12e7, asOf: "2026-11-14", sources: ["wiki-ig-most"] } },
        stages: ["League phase", "Knockout play-offs", "Round of 16", "Quarter-finals", "Semi-finals", "Final"],
        sources: ["uefa-ucl-regs-2627"]
      },
      { id: "uel", name: "UEFA Europa League", short: "Europa League", org: "uefa", handles: {}, stages: ["League phase", "Knockout play-offs", "Round of 16", "Quarter-finals", "Semi-finals", "Final"], sources: [] },
      { id: "uecl", name: "UEFA Conference League", short: "Conference League", org: "uefa", handles: {}, stages: ["League phase", "Knockout play-offs", "Round of 16", "Quarter-finals", "Semi-finals", "Final"], sources: [] }
    ],
    uclRightsByCountry: {
      "GB-ENG": { main: "tnt-sports", alt: "amazon-prime", sources: ["yahoo-ucl-tv-2627", "amazon-uk-ucl"] },
      ES: { main: "movistar-plus", sources: ["yahoo-ucl-tv-2627"] },
      DE: { main: "dazn-de", alt: "amazon-prime", sources: ["yahoo-ucl-tv-2627"] },
      FR: { main: "canal-plus", sources: ["yahoo-ucl-tv-2627"] },
      IT: { main: "sky-sport-italia", alt: "amazon-prime", sources: ["yahoo-ucl-tv-2627"] },
      US: { main: "cbs-sports", sources: ["pplus-ucltoday", "yahoo-ucl-tv-2627"] },
      DO: { mainNames: ["Televideo", "ESPN", "CPSL", "S&T"], sources: ["uefa-where-to-watch"] }
    },
    nations: [
      { id: "GB-ENG", name: "England", demonym: "English", language: "en", depth: 0.1, outlets: ["bbc-sport", "sky-sports", "the-guardian", "the-athletic"], writers: ["phil-mcnulty"], confederation: "UEFA", sources: [] },
      { id: "ES", name: "Spain", demonym: "Spanish", language: "es", depth: 0.1, outlets: ["marca", "as", "cadena-ser"], writers: ["sid-lowe"], confederation: "UEFA", sources: ["local-spanish-press"] },
      { id: "DE", name: "Germany", demonym: "German", language: "de", depth: 0.15, outlets: ["kicker", "bild"], writers: ["christian-falk"], confederation: "UEFA", sources: [] },
      { id: "FR", name: "France", demonym: "French", language: "fr", depth: 0.15, outlets: ["lequipe"], writers: ["loic-tanzi"], confederation: "UEFA", sources: [] },
      { id: "IT", name: "Italy", demonym: "Italian", language: "it", depth: 0.15, outlets: ["gazzetta", "sky-sport-italia"], writers: [], confederation: "UEFA", sources: [] },
      { id: "US", name: "United States", demonym: "American", language: "en", depth: 0.5, outlets: ["cbs-sports", "espn"], writers: [], confederation: "CONCACAF", sources: [] },
      {
        id: "DO",
        name: "Dominican Republic",
        demonym: "Dominican",
        language: "es",
        depth: 0.95,
        outlets: ["listin-diario", "el-dia-do", "el-nuevo-diario", "acento", "cdn-deportes"],
        writers: [],
        federation: "Federación Dominicana de Fútbol (FEDOFUTBOL)",
        confederation: "CONCACAF",
        realWorld: "Real-world context (2026): coached by Marcelo Neveleff since 2023; recent squads include European-based players such as Junior Firpo; in the 2026-27 CONCACAF Nations League the team had 9 points from 4 games by October 2026. Individual Dominican football reporters were not verified, so none are named.",
        sources: ["wiki-dr-nt", "vavel-dr-cnl", "listin-wc-coverage", "cdn-wc-coverage", "end-mariano-return", "acento-pr-win", "eldia-mariano-out", "uefa-where-to-watch"]
      }
    ],
    depthChoices: [
      { value: 0.1, label: "Many: my country has lots of players at top clubs" },
      { value: 0.5, label: "Some" },
      { value: 0.9, label: "Few: a player at a top European club is national news" }
    ]
  };

  // registry/procedures.json
  var procedures_default = {
    verified: "2026-12-10",
    basis: {
      regulation: "Written in the competition's regulations (source linked).",
      reported: "From a secondary source; not confirmed in the regulations themselves.",
      practice: "How coverage usually runs. Not a written rule.",
      simulation: "A convention of this companion, not a claim about real procedure."
    },
    note: "Times are minutes from kick-off (negative = before). 'FT' steps are minutes after the final whistle. The UEFA regulations set obligations, not an exact running order: the layout (pitch-side, then between pitch and dressing rooms, then studio, then press room, then the mixed zone on the way out) gives the natural order used here.",
    sets: {
      ucl: {
        name: "UEFA Champions League (Regulations 2026/27, in force from 29 July 2026)",
        sources: [
          "uefa-ucl-regs-2627",
          "uefa-art79",
          "uefa-art80"
        ],
        steps: [
          {
            id: "d1-training",
            phase: "before",
            at: -1500,
            title: "Training open to the media",
            detail: "At least 15 minutes of training (or of preparation, if there is no full session) is open to the media on a schedule agreed with UEFA. The visiting club normally trains at the match stadium the day before.",
            basis: "regulation",
            sources: [
              "uefa-art79"
            ]
          },
          {
            id: "d1-presser",
            phase: "before",
            at: -1440,
            title: "Pre-match press conference",
            detail: "Mandatory the day before the match. Each club also makes its head coach and one player available for interviews that day. Extra activities may supplement the press conference but not replace it.",
            basis: "regulation",
            sources: [
              "uefa-art79"
            ]
          },
          {
            id: "md-sheet",
            phase: "before",
            at: -75,
            title: "Team sheet",
            detail: "The match sheet (23 players, up to 15 officials) is handed in about 75 minutes before kick-off.",
            basis: "reported",
            sources: [
              "wmlive-matchsheet"
            ]
          },
          {
            id: "md-pre-interview",
            phase: "before",
            at: -45,
            title: "Pre-match interview",
            detail: "A short interview limited to the match, given by the head coach and a player on the match sheet to the main rights holder in the club's country. The regulation sets no minute; 45 minutes before kick-off is this companion's placeholder.",
            basis: "regulation",
            sources: [
              "uefa-art80"
            ]
          },
          {
            id: "md-ko",
            phase: "during",
            at: 0,
            title: "Kick-off",
            detail: "The match starts. The live lines narrate only what you logged.",
            basis: "simulation",
            sources: []
          },
          {
            id: "md-ht",
            phase: "during",
            at: 47,
            title: "Half-time",
            detail: "Half-time interviews are optional: head coach, assistant or players, only if they agree.",
            basis: "regulation",
            sources: [
              "uefa-art80"
            ]
          },
          {
            id: "ft-superflash",
            phase: "after",
            at: 2,
            rel: "ft",
            title: "Super-flash interview (pitch-side)",
            detail: "In a designated area next to the pitch. A player with a decisive influence on the result gives at least one super-flash interview to the main rights holder of the club's country.",
            basis: "regulation",
            sources: [
              "uefa-art80"
            ]
          },
          {
            id: "ft-potm",
            phase: "after",
            at: 5,
            rel: "ft",
            title: "UEFA Player of the Match",
            detail: "Chosen at every game by the UEFA Technical Observer panel; the trophy is presented after full time. The Player of the Match gives at least four interviews.",
            basis: "regulation",
            sources: [
              "uefa-tog",
              "uefa-potm-2627",
              "uefa-art80"
            ]
          },
          {
            id: "ft-flash",
            phase: "after",
            at: 8,
            rel: "ft",
            title: "Flash and studio interviews",
            detail: "Mandatory. Each club gives three interviews to the main rights holder of its country, two to each other unilateral rights holder and one to each multilateral flash position. The head coach gives at least five if asked.",
            basis: "regulation",
            sources: [
              "uefa-art80"
            ]
          },
          {
            id: "ft-available",
            phase: "after",
            at: 15,
            rel: "ft",
            title: "Interview availability",
            detail: "Head coach and players available within 15 minutes of the final whistle (from a search summary of Article 80; not read in the text itself).",
            basis: "reported",
            sources: [
              "uefa-art80"
            ]
          },
          {
            id: "ft-presser",
            phase: "after",
            at: 20,
            rel: "ft",
            title: "Post-match press conference",
            detail: "Starts no later than 20 minutes after the final whistle.",
            basis: "regulation",
            sources: [
              "uefa-art80"
            ]
          },
          {
            id: "ft-mixed",
            phase: "after",
            at: 40,
            rel: "ft",
            title: "Mixed zone",
            detail: "Several players from each team who played must walk the whole mixed zone, and at least one per team gives interviews in each section. The first section is for audiovisual rights holders, UEFA and official club platforms; the written press comes after. Clubs use best efforts so that every squad member does this at least once a season.",
            basis: "regulation",
            sources: [
              "uefa-art80",
              "uefa-regs-0910"
            ]
          },
          {
            id: "ft-tv",
            phase: "after",
            at: 30,
            rel: "ft",
            title: "Studio analysis",
            detail: "Rights holders' post-match shows.",
            basis: "practice",
            sources: [
              "pplus-ucltoday"
            ]
          },
          {
            id: "next-day",
            phase: "next",
            at: 600,
            rel: "ft",
            title: "Next day",
            detail: "Newspapers, ratings, columns, tactical breakdowns, follow-ups.",
            basis: "practice",
            sources: []
          }
        ]
      },
      pl: {
        name: "Premier League (media access changes reported for 2025/26, the latest found)",
        sources: [
          "gbn-pl-access",
          "gbn-pl-halftime"
        ],
        steps: [
          {
            id: "pre-presser",
            phase: "before",
            at: -2880,
            title: "Manager's press conference",
            detail: "Managers speak to TV and written media before the match; the club sets the day and time.",
            basis: "practice",
            sources: [
              "gbn-pl-access"
            ]
          },
          {
            id: "pre-consensus",
            phase: "before",
            at: -1440,
            title: "Interview requests agreed",
            detail: "Interviewees agreed by consensus 24 hours before the match.",
            basis: "reported",
            sources: [
              "gbn-pl-access"
            ]
          },
          {
            id: "md-ko",
            phase: "during",
            at: 0,
            title: "Kick-off",
            detail: "The match starts. The live lines narrate only what you logged.",
            basis: "simulation",
            sources: []
          },
          {
            id: "md-shortlist",
            phase: "during",
            at: 40,
            title: "Interview shortlist",
            detail: "Broadcasters name a shortlist of five possible interviewees by the 40th minute.",
            basis: "reported",
            sources: [
              "gbn-pl-access"
            ]
          },
          {
            id: "md-ht",
            phase: "during",
            at: 47,
            title: "Half-time",
            detail: "Half-time interviews are part of the access rules.",
            basis: "reported",
            sources: [
              "gbn-pl-halftime"
            ]
          },
          {
            id: "md-inmatch",
            phase: "during",
            at: 70,
            title: "In-match interviews",
            detail: "Brief conversations with managers or substituted players are allowed before the 85th minute, two questions at most.",
            basis: "reported",
            sources: [
              "gbn-pl-access"
            ]
          },
          {
            id: "ft-flash",
            phase: "after",
            at: 5,
            rel: "ft",
            title: "Post-match interviews with the live broadcaster",
            detail: "The broadcaster showing the game interviews one or two players in front of a sponsor board soon after the final whistle.",
            basis: "practice",
            sources: []
          },
          {
            id: "ft-presser",
            phase: "after",
            at: 25,
            rel: "ft",
            title: "Manager's post-match press conference",
            detail: "The coaches face the media in the press room.",
            basis: "practice",
            sources: []
          },
          {
            id: "ft-mixed",
            phase: "after",
            at: 40,
            rel: "ft",
            title: "Mixed zone",
            detail: "Players pass through the mixed zone but are not guaranteed to speak to the written press. Dressing-room cameras are allowed, never during team talks.",
            basis: "reported",
            sources: [
              "gbn-pl-access"
            ]
          },
          {
            id: "ft-highlights",
            phase: "after",
            at: 300,
            rel: "ft",
            title: "Highlights",
            detail: "Match of the Day on Saturday night, Match of the Day 2 on Sunday.",
            basis: "practice",
            sources: [
              "bn-motd-trio"
            ]
          },
          {
            id: "next-day",
            phase: "next",
            at: 600,
            rel: "ft",
            title: "Next day",
            detail: "Papers, ratings, columns.",
            basis: "practice",
            sources: []
          }
        ]
      },
      laliga: {
        name: "LaLiga",
        sources: [
          "laliga-guide-2017"
        ],
        steps: [
          {
            id: "pre-presser",
            phase: "before",
            at: -1440,
            title: "Coach's press conference",
            detail: "The club sets the day and time.",
            basis: "practice",
            sources: []
          },
          {
            id: "md-ko",
            phase: "during",
            at: 0,
            title: "Kick-off",
            detail: "The match starts. The live lines narrate only what you logged.",
            basis: "simulation",
            sources: []
          },
          {
            id: "md-request",
            phase: "during",
            at: 80,
            title: "Interview request",
            detail: "Under LaLiga's 2017 players' guide, the broadcaster asks each club's press officer for one relevant player about 10 minutes before the end. The guide may be out of date.",
            basis: "reported",
            sources: [
              "laliga-guide-2017"
            ]
          },
          {
            id: "ft-flash",
            phase: "after",
            at: 3,
            rel: "ft",
            title: "Post-match interview with the broadcaster",
            detail: "The broadcaster showing the game interviews one or two players in front of a sponsor board soon after the final whistle.",
            basis: "practice",
            sources: []
          },
          {
            id: "ft-presser",
            phase: "after",
            at: 25,
            rel: "ft",
            title: "Coach's post-match press conference",
            detail: "The coaches face the media in the press room.",
            basis: "practice",
            sources: []
          },
          {
            id: "ft-mixed",
            phase: "after",
            at: 40,
            rel: "ft",
            title: "Mixed zone",
            detail: "Players walk through the mixed zone on the way to the team bus. Stopping to talk is their choice.",
            basis: "practice",
            sources: []
          },
          {
            id: "ft-latenight",
            phase: "after",
            at: 120,
            rel: "ft",
            title: "Late-night debate shows",
            detail: "El Chiringuito (Energy, Cuatro); El Larguero (Cadena SER).",
            basis: "practice",
            sources: [
              "eldiario-chiringuito",
              "wiki-larguero"
            ]
          },
          {
            id: "next-day",
            phase: "next",
            at: 600,
            rel: "ft",
            title: "Next day",
            detail: "Marca, AS, Mundo Deportivo, Sport.",
            basis: "practice",
            sources: [
              "local-spanish-press"
            ]
          }
        ]
      },
      generic: {
        name: "General (no competition-specific rules verified)",
        sources: [],
        steps: [
          {
            id: "pre-presser",
            phase: "before",
            at: -1440,
            title: "Coach's press conference",
            detail: "Clubs usually hold a press conference before a game, normally with the coach.",
            basis: "practice",
            sources: []
          },
          {
            id: "md-ko",
            phase: "during",
            at: 0,
            title: "Kick-off",
            detail: "The match starts. The live lines narrate only what you logged.",
            basis: "simulation",
            sources: []
          },
          {
            id: "md-ht",
            phase: "during",
            at: 47,
            title: "Half-time",
            detail: "The break. Studio shows run their half-time segments.",
            basis: "simulation",
            sources: []
          },
          {
            id: "ft-flash",
            phase: "after",
            at: 5,
            rel: "ft",
            title: "Post-match interviews",
            detail: "The broadcaster showing the game interviews one or two players in front of a sponsor board soon after the final whistle.",
            basis: "practice",
            sources: []
          },
          {
            id: "ft-presser",
            phase: "after",
            at: 25,
            rel: "ft",
            title: "Coach's post-match press conference",
            detail: "The coaches face the media in the press room.",
            basis: "practice",
            sources: []
          },
          {
            id: "ft-mixed",
            phase: "after",
            at: 40,
            rel: "ft",
            title: "Mixed zone",
            detail: "Players walk through the mixed zone on the way to the team bus. Stopping to talk is their choice.",
            basis: "practice",
            sources: []
          },
          {
            id: "next-day",
            phase: "next",
            at: 600,
            rel: "ft",
            title: "Next day",
            detail: "Reaction continues the next morning: newspapers, ratings and columns.",
            basis: "practice",
            sources: []
          }
        ]
      }
    }
  };

  // registry/benchmarks.json
  var benchmarks_default = {
    verified: "2026-12-10",
    about: "Real-world facts the simulation may compare a career against. Pundits and graphics in the simulation cite only these, never other claims about real players.",
    uclHatTricks: [
      {
        id: "raul",
        name: "Raúl",
        years: 18,
        days: 113,
        club: "Real Madrid",
        opponent: "Ferencváros",
        date: "1995-10",
        fact: "Youngest scorer of a Champions League hat-trick: Raúl, 18 years 113 days (UEFA's figure; Wikipedia gives 114 days), for Real Madrid against Ferencváros in October 1995.",
        sources: ["uefa-hattricks", "wiki-ucl-hattricks"]
      },
      {
        id: "rodrygo",
        name: "Rodrygo",
        years: 18,
        days: 301,
        club: "Real Madrid",
        opponent: "Galatasaray",
        date: "2019-11",
        fact: "Rodrygo scored a Champions League hat-trick for Real Madrid against Galatasaray in November 2019, aged 18 years 301 days.",
        sources: ["wiki-ucl-hattricks", "sk-young-hattricks"]
      },
      {
        id: "rooney",
        name: "Wayne Rooney",
        years: 18,
        days: 340,
        club: "Manchester United",
        opponent: "Fenerbahçe",
        date: "2004-09-28",
        debut: true,
        fact: "Wayne Rooney scored a hat-trick on his Champions League debut, aged 18 years 340 days: Manchester United 6-2 Fenerbahçe, 28 September 2004.",
        sources: ["wiki-ucl-hattricks", "sk-young-hattricks", "uefa-hattricks"]
      },
      {
        id: "haaland",
        name: "Erling Haaland",
        years: 19,
        days: null,
        club: "RB Salzburg",
        opponent: "Genk",
        date: "2019-09",
        debut: true,
        fact: "Erling Haaland scored a hat-trick on his Champions League debut, for RB Salzburg against Genk in September 2019, aged 19.",
        sources: ["sk-young-hattricks", "wiki-ucl-hattricks"]
      },
      {
        id: "yakubu",
        name: "Yakubu",
        years: 19,
        days: 306,
        club: null,
        opponent: null,
        date: null,
        fact: "Yakubu is among the youngest Champions League hat-trick scorers, aged 19 years 306 days.",
        sources: ["sk-young-hattricks"]
      }
    ],
    panellistFacts: [
      { person: "micah-richards", fact: "Made his full England debut in November 2006, aged 18.", sources: ["sky-richards-debut", "mcfc-richards"] },
      { person: "micah-richards", fact: "Won the Premier League with Manchester City in 2012.", sources: ["mcfc-richards"] },
      { person: "jamie-carragher", fact: "Made 737 competitive appearances for Liverpool (1997-2013) and won the Champions League in 2005.", sources: ["lfc-carragher", "wiki-carragher"] },
      { person: "thierry-henry", fact: "Won the 1998 World Cup and Euro 2000 with France and the 2009 Champions League with Barcelona; Arsenal's record scorer.", sources: ["brit-henry", "pl-hof-henry"] },
      { person: "peter-schmeichel", fact: "Won Euro 1992 with Denmark and the 1999 Champions League with Manchester United.", sources: ["wiki-schmeichel", "uefa-schmeichel"] },
      { person: "nico-cantor", fact: "Has hosted The Golazo Show, CBS's live whip-around, since joining CBS Sports in October 2020.", sources: ["ppe-cantor", "rg-cantor"] }
    ],
    deskFacts: [
      { fact: "UCL Today's four-person desk is credited in the press with the show's popularity; the panel's on-air chemistry and banter are a big part of it.", sources: ["svg-2026-ucltoday", "sb-richards-fear"] },
      { fact: "Thierry Henry has said the show isn't an act: the panel just talks about the game.", sources: ["goal-cbs-panel"] },
      { fact: "In April 2026 Micah Richards briefly took over the host's introduction from Kate Scott on air.", sources: ["sb-richards-host"] },
      { fact: "Peter Schmeichel and Jamie Carragher broadcast live from Anfield before Liverpool v Galatasaray in March 2026.", sources: ["sb-schmeichel-anfield"] }
    ],
    followers: [
      {
        id: "yamal-2026",
        subject: "Lamine Yamal (born July 2007)",
        platform: "instagram",
        points: [{ date: "2026-06-08", value: 432e5, source: "bolavip-wc-ig" }, { date: "2026-10-31", value: 599e5, source: "modash-yamal" }],
        fact: "Lamine Yamal's Instagram went from 43.2M (8 June 2026) to 59.9M (31 October 2026), with about 8M gained during the 2026 World Cup; growth slowed to roughly 0.4% a month after the tournament.",
        sources: ["bolavip-wc-ig", "modash-yamal", "hype-yamal", "sportico-yamal"]
      },
      {
        id: "bellingham-2023",
        subject: "Jude Bellingham",
        platform: "instagram",
        points: [{ date: "2023-06-01", value: 99e5, source: "es-bellingham-2023" }, { date: "2023-06-27", value: 128e5, source: "es-bellingham-2023" }, { date: "2023-09-07", value: 168e5, source: "pulse-bellingham-2023" }],
        fact: "Jude Bellingham's Instagram rose from about 9.9M to 12.8M in June 2023, around his move to Real Madrid, and reached 16.8M by September 2023.",
        sources: ["es-bellingham-2023", "pulse-bellingham-2023"]
      },
      {
        id: "haaland-wc26",
        subject: "Erling Haaland",
        platform: "instagram",
        fact: "Erling Haaland gained about 22M Instagram followers during Norway's 2026 World Cup run, the biggest gain of the tournament; Instagram's creators blog credits Reels for his growth.",
        sources: ["br-haaland-wc", "aj-wc-social", "ig-haaland-reels"]
      },
      {
        id: "yamal-2025",
        subject: "Lamine Yamal",
        platform: "all",
        fact: "In 2025 Lamine Yamal added about 38.6M followers across platforms (+58%), the biggest gain among players.",
        sources: ["fbm-2025-players"]
      },
      {
        id: "clubs-tiktok-2026",
        subject: "Clubs",
        platform: "tiktok",
        fact: "In 2026 TikTok supplied about 80% of the net Instagram and TikTok gains of the ten fastest-growing clubs (Barcelona +16.4M, 12.1M of it on TikTok; Real Madrid +12.8M, 10.4M on TikTok).",
        sources: ["iwf-tiktok-clubs", "iwf-clubs-social", "fbm-roundup"]
      }
    ],
    engagement: {
      owlstat: { fact: "Median Instagram engagement falls with account size: 4.69% at 100-1K followers, 1.38% at 1K-10K, 0.68% at 10K-50K, then 0.52-0.62% from 50K up (22,646 accounts, Aug-Oct 2026).", sources: ["owlstat-er"] },
      athletes: { fact: "Athletes with 1M-10M followers had a 5.56% median engagement rate, against 0.17% for publishers (small vendor sample of 69 athlete accounts).", sources: ["playersells-er"] },
      caveat: "Engagement formulas differ between studies, so the companion uses these as shape, not exact values."
    },
    research: [
      { id: "quality-over-frequency", fact: "A study of 10,772 posts by eight football leagues on Facebook, Twitter and Instagram (Romero-Jara et al., 2024) found that content quality matters more than posting frequency for engagement.", sources: ["romero-jara-2024", "romero-jara-2024-oa"] },
      { id: "followers-and-fees", fact: "Studies link Instagram followers to higher transfer fees; one finds fake followers associated with about 6% higher fees, but only when a transfer happens; in a Bundesliga study only Instagram popularity was significant.", sources: ["ekonomista-fees", "soulie-fake", "cuni-bundesliga"] },
      { id: "rsoccer-threads", fact: "On r/soccer, match threads open no earlier than 60 minutes before kick-off (a bot also creates them); post-match threads carry line-ups, stats and scorers; goal clips posted instantly draw one-word top comments.", sources: ["rsoccer-mt-wiki", "rsoccer-meta-2024"] },
      { id: "itk-reliability", fact: "Fan-made reliability tiers for transfer reporters are dated and contradict each other, so the companion rates sources by process (official, staff reporter, aggregator, fan account), never by individual.", sources: ["barcauniversal-reliability"] }
    ]
  };

  // registry/fame.json
  var fame_default = {
    verified: "2026-12-10",
    about: "Parameters of the companion's fame model. 'anchored' values are set so the model's outputs land near the real benchmarks in benchmarks.json; 'model' values are the companion's own assumptions and are labelled as such in the app.",
    stages: [
      {
        id: 1,
        name: "Unknown prospect",
        min: 0
      },
      {
        id: 2,
        name: "Promising young player",
        min: 15
      },
      {
        id: 3,
        name: "Breakout star",
        min: 35
      },
      {
        id: 4,
        name: "Established international player",
        min: 55
      },
      {
        id: 5,
        name: "Global superstar",
        min: 75
      }
    ],
    followerCurve: {
      basis: "anchored",
      formula: "instagram target = 10^(3.2 + 0.046 * fame): about 1.6K at fame 0, 8K at 15, 64K at 35, 535K at 55, 4.4M at 75, 12.6M at 85, 63M at 100. A teenage star at a giant club around fame 85 lands near Bellingham's 10-13M of 2023; a World Cup-winning global star near 100 lands in Yamal's range.",
      base: 3.2,
      slope: 0.046,
      lagShare: 0.35,
      sources: [
        "es-bellingham-2023",
        "modash-yamal"
      ]
    },
    platformShares: {
      basis: "model",
      x: 0.2,
      tiktok: 0.3,
      note: "X and TikTok start as a share of Instagram. TikTok then moves with viral moments (TikTok drove about 80% of club growth in 2026), X with news and debate."
    },
    engagement: {
      basis: "anchored",
      bands: [
        [
          1e4,
          0.09
        ],
        [
          1e5,
          0.07
        ],
        [
          1e6,
          0.06
        ],
        [
          1e7,
          0.055
        ],
        [
          1e12,
          0.035
        ]
      ],
      note: "Athletes engage far above general accounts (5.56% median at 1M-10M); rates fall as accounts grow (Owlstat). Exact formulas differ between studies.",
      sources: [
        "playersells-er",
        "owlstat-er"
      ]
    },
    postRepeatPenalty: {
      basis: "anchored",
      second: 0.6,
      third: 0.35,
      note: "Quality over frequency (Romero-Jara et al., 2024).",
      sources: [
        "romero-jara-2024"
      ]
    },
    competitionWeight: {
      basis: "model",
      league1: 1,
      league2: 0.55,
      cup: 0.7,
      cupFinal: 1.3,
      uclLeague: 1.5,
      uclKnockout: 1.8,
      uclSemi: 2.2,
      uclFinal: 3,
      uel: 1.1,
      uecl: 0.9,
      intlFriendly: 0.8,
      intlCompetitive: 1.2,
      intlTournament: 2,
      worldCup: 3,
      friendly: 0.2,
      note: "International tournaments are the biggest single stage (Haaland +22M at the 2026 World Cup; Yamal about +8M)."
    },
    events: {
      basis: "anchored",
      transferUp: 0.3,
      note: "A move to a bigger club lifts followers quickly: Bellingham about +29% in June 2023 around his Real Madrid move. 'transferUp' is the follower jump for a move up two club tiers, scaled down for smaller steps.",
      sources: [
        "es-bellingham-2023",
        "iwf-tiktok-clubs"
      ]
    },
    age: {
      basis: "model",
      bands: [
        [
          19,
          1.35
        ],
        [
          21,
          1.2
        ],
        [
          27,
          1
        ],
        [
          31,
          0.85
        ],
        [
          99,
          0.7
        ]
      ],
      note: "Young players with big numbers draw more hype (potential, comparisons); older players are judged on keeping a level."
    },
    virality: {
      basis: "model",
      note: "Most posts and moments do not go viral. Virality is drawn from a heavy-tailed distribution and is independent of football reputation: a meme of a miss can travel further than a good game.",
      moments: {
        celebration: {
          label: "New celebration",
          pull: 0.55,
          tone: "positive"
        },
        skill: {
          label: "Skill move",
          pull: 0.6,
          tone: "positive"
        },
        screamer: {
          label: "Long-range screamer",
          pull: 0.7,
          tone: "positive"
        },
        bicycle: {
          label: "Overhead kick",
          pull: 0.85,
          tone: "positive"
        },
        miss: {
          label: "Big miss",
          pull: 0.65,
          tone: "negative"
        },
        blunder: {
          label: "Error that led to a goal",
          pull: 0.6,
          tone: "negative"
        },
        touchline: {
          label: "Heated moment",
          pull: 0.5,
          tone: "mixed"
        },
        fans: {
          label: "Moment with fans",
          pull: 0.5,
          tone: "positive"
        },
        injury: {
          label: "Went off injured",
          pull: 0.15,
          tone: "concern"
        }
      }
    }
  };

  // src/engine/registry.js
  var byId = (arr) => new Map(arr.map((x) => [x.id, x]));
  var REG = {
    sources: byId(sources_default.sources),
    people: byId(people_default.people),
    outlets: byId(outlets_default.outlets),
    programs: byId(programs_default.programs),
    leagues: byId(ecosystems_default.leagues),
    clubs: byId(ecosystems_default.clubs),
    nations: byId(ecosystems_default.nations),
    competitions: byId(ecosystems_default.competitions),
    tiers: ecosystems_default.tiers,
    derbies: ecosystems_default.derbies,
    uclRights: ecosystems_default.uclRightsByCountry,
    depthChoices: ecosystems_default.depthChoices,
    procedures: procedures_default,
    benchmarks: benchmarks_default,
    fame: fame_default,
    meta: {
      sourcesChecked: sources_default.checked,
      methodNote: sources_default.method_note,
      peopleVerified: people_default.verified,
      clubsNote: ecosystems_default.clubsNote,
      peopleRules: people_default.rules,
      reliability: outlets_default.reliabilityCategories
    },
    raw: { sourcesData: sources_default, peopleData: people_default, outletsData: outlets_default, programsData: programs_default, ecoData: ecosystems_default, proceduresData: procedures_default, benchmarksData: benchmarks_default, fameData: fame_default }
  };
  var person = (id) => REG.people.get(id) || null;
  var outlet = (id) => REG.outlets.get(id) || null;
  var program = (id) => REG.programs.get(id) || null;
  var club = (id) => REG.clubs.get(id) || null;
  var league = (id) => REG.leagues.get(id) || REG.leagues.get("other");
  function firstName(personId) {
    const p = person(personId);
    return p ? p.name.split(" ")[0] : "";
  }
  function canAppear(personId, role) {
    const p = person(personId);
    if (!p || !p.sim || !p.sim[role]) return false;
    return p.roles.some((r) => r.status === "current" || r.status === "occasional");
  }
  function derbyName(clubA, clubB) {
    if (!clubA || !clubB) return null;
    const hit = REG.derbies.pairs.find(([a, b]) => a === clubA && b === clubB || a === clubB && b === clubA);
    return hit ? hit[2] : null;
  }
  var fold = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  function findClubByName(name) {
    if (!name) return null;
    const n = fold(name);
    if (!n) return null;
    for (const c of REG.clubs.values()) {
      if ([c.name, c.short, c.id, ...c.aliases || []].some((x) => fold(x) === n)) return c;
    }
    return null;
  }

  // src/engine/util.js
  var clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  var round = (x, d = 0) => {
    const m = 10 ** d;
    return Math.round(x * m) / m;
  };
  function ordinal(n) {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }
  function listJoin(items, word = "and") {
    const a = items.filter(Boolean);
    if (a.length <= 1) return a.join("");
    return `${a.slice(0, -1).join(", ")} ${word} ${a[a.length - 1]}`;
  }
  var cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
  function parseDate(d) {
    const [y, m, day] = String(d).split("-").map(Number);
    return new Date(Date.UTC(y, (m || 1) - 1, day || 1));
  }
  function isoDate(dt) {
    return dt.toISOString().slice(0, 10);
  }
  function addDays(d, n) {
    const dt = parseDate(d);
    dt.setUTCDate(dt.getUTCDate() + n);
    return isoDate(dt);
  }
  function daysBetween(a, b) {
    return Math.round((parseDate(b) - parseDate(a)) / 864e5);
  }
  function weekday(d) {
    return parseDate(d).getUTCDay();
  }
  function ageOn(birth, on) {
    if (!birth) return null;
    const b = parseDate(birth);
    const o = parseDate(on);
    let years = o.getUTCFullYear() - b.getUTCFullYear();
    const bday = new Date(Date.UTC(o.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate()));
    if (bday > o) years -= 1;
    const last = new Date(Date.UTC(b.getUTCFullYear() + years, b.getUTCMonth(), b.getUTCDate()));
    const days = Math.round((o - last) / 864e5);
    return { years, days };
  }
  function ageCompare(a, b) {
    if (a.years !== b.years) return a.years - b.years;
    if (b.days == null) return 0;
    return a.days - b.days;
  }
  function fill(template, vars) {
    const out = String(template).replace(/\{(\w+)\}/g, (m, k) => vars[k] !== void 0 && vars[k] !== null ? String(vars[k]) : m);
    return vars && vars.he === "they" ? theyAgree(out) : out;
  }
  var THEY_IRREGULAR = { is: "are", was: "were", has: "have", does: "do", "doesn't": "don't", "isn't": "aren't", "wasn't": "weren't", "hasn't": "haven't", goes: "go" };
  var THEY_VERBS = /* @__PURE__ */ new Set([
    "plays",
    "wants",
    "waits",
    "looks",
    "knows",
    "needs",
    "gets",
    "makes",
    "takes",
    "keeps",
    "comes",
    "scores",
    "decides",
    "receives",
    "arrives",
    "reads",
    "slows",
    "picks",
    "deserves",
    "loves",
    "likes",
    "seems",
    "starts",
    "finishes",
    "sees",
    "drifts",
    "hides",
    "moves",
    "thinks",
    "works",
    "joins",
    "leaves",
    "signs",
    "plays",
    "turns",
    "responds",
    "handles",
    "copes",
    "belongs",
    "stays",
    "ends",
    "cares",
    "says",
    "tells",
    "feels",
    "gives",
    "runs",
    "shoots",
    "passes",
    "misses",
    "enjoys",
    "answers",
    "learns",
    "grows",
    "becomes"
  ]);
  function theyAgree(text) {
    const inverted = text.replace(/\b(is|was|has|does|isn't|wasn't|hasn't|doesn't|Is|Was|Has|Does) they\b/g, (m, w) => {
      const fixed = THEY_IRREGULAR[w.toLowerCase()];
      return `${w[0] === w[0].toUpperCase() ? fixed[0].toUpperCase() + fixed.slice(1) : fixed} they`;
    });
    return inverted.replace(/\b([Tt]hey) ([a-z']+)\b/g, (m, t, w) => {
      if (THEY_IRREGULAR[w]) return `${t} ${THEY_IRREGULAR[w]}`;
      if (THEY_VERBS.has(w)) return `${t} ${w.endsWith("sses") || w.endsWith("shes") || w.endsWith("ches") ? w.slice(0, -2) : w.slice(0, -1)}`;
      return m;
    });
  }
  var DAY_SWAPS = [
    [/\b([Nn])ot (his|her|their|your|my) night\b/g, "$1ot $2 day"],
    [/\b([Ww])hat a night\b/g, "$1hat a day"],
    [/\b([Bb])ig night\b/g, "$1ig day"],
    [/\ball night\b/g, "all game"],
    [/\b([Gg])rey night\b/g, "$1rey afternoon"],
    [/\b([Hh])istoric night\b/g, "$1istoric afternoon"],
    [/\b([Tt]ough|[Qq]uiet|[Qq]uieter|[Ll]ong|[Oo]ff|[Bb]lack|[Bb]itter|[Dd]ifficult) night\b/g, "$1 day"],
    [/\b([Aa]) night like (this|that)\b/g, "$1 day like $2"],
    [/\bnights like this\b/g, "days like this"],
    [/\bof the night\b/g, "of the day"],
    [/\bone of those nights\b/g, "one of those days"],
    [/\bbe (your|his|her|their) night\b/g, "be $1 day"],
    [/\bthe night meant\b/g, "the day meant"],
    [/\b([Aa]) night to forget\b/g, "$1 day to forget"],
    [/\bthe kind of night that\b/g, "the kind of game that"],
    [/'s night against\b/g, "'s game against"],
    [/\bquite a night\b/g, "quite a day"],
    [/\b([Dd])ifficult evening\b/g, "$1ifficult day"],
    [/\bNoche (gris|histórica)/g, "Tarde $1"],
    [/\buna noche así/g, "una tarde así"],
    [/\b([Qq])ué noche\b/g, "$1ué tarde"],
    [/\bGebrauchter Abend\b/g, "Gebrauchter Tag"],
    // BILD prints its front page in capitals.
    [/\bGEBRAUCHTER ABEND\b/g, "GEBRAUCHTER TAG"],
    [/\bSoirée compliquée/g, "Journée compliquée"],
    [/\bSerata (no|da dimenticare)\b/g, "Giornata $1"]
  ];
  var EVENING_WORD = /night|noche|abend|soirée|serata|evening/i;
  function todayWords(text) {
    return text.replace(new RegExp("(?<!\\bback )\\bTonight\\b", "g"), "Today").replace(new RegExp("(?<!\\bback )\\btonight\\b", "g"), "today");
  }
  function dayWords(text) {
    let t = todayWords(text);
    if (EVENING_WORD.test(t)) for (const [re, to] of DAY_SWAPS) t = t.replace(re, to);
    return t;
  }
  function aOrAn(numOrWord) {
    const s = String(numOrWord);
    return /^8/.test(s) || /^(11|18)(\D|$)/.test(s) || /^[aeiou]/i.test(s) ? "an" : "a";
  }
  function pickLine(rng, bank, used, key, memory = 6) {
    if (!bank || !bank.length) return null;
    const recent = used ? used.get(key) || [] : [];
    const fresh = bank.map((_, i) => i).filter((i) => !recent.includes(i));
    const pool = fresh.length ? fresh : bank.map((_, i) => i);
    const idx = pool[Math.floor(rng.next() * pool.length)];
    if (used) {
      const next = [...recent, idx].slice(-Math.min(memory, Math.max(1, bank.length - 1)));
      used.set(key, next);
    }
    return bank[idx];
  }
  function pickWhere(rng, bank, used, key, ok, memory = 6) {
    if (!bank || !bank.length) return null;
    const allowed = bank.map((_, i) => i).filter((i) => ok(bank[i]));
    if (!allowed.length) return null;
    const recent = used ? used.get(key) || [] : [];
    const fresh = allowed.filter((i) => !recent.includes(i));
    const idx = fresh.length ? fresh[Math.floor(rng.next() * fresh.length)] : allowed.slice().sort((a, b) => recent.lastIndexOf(a) - recent.lastIndexOf(b))[0];
    if (used) used.set(key, [...recent.filter((i) => i !== idx), idx].slice(-Math.min(memory, Math.max(1, bank.length - 1))));
    return bank[idx];
  }
  function slug(s) {
    return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function uid(prefix = "id") {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }
  function sum(arr, f = (x) => x) {
    return arr.reduce((s, x) => s + (f(x) || 0), 0);
  }
  function mean(arr, f = (x) => x) {
    return arr.length ? sum(arr, f) / arr.length : 0;
  }
  function sentenceCase(text) {
    if (typeof text !== "string") return text;
    return text.replace(/(^|[.!?]["”’)]?\s+)([a-zà-ÿ])/g, (m0, pre, c) => pre + c.toUpperCase());
  }

  // src/engine/stats.js
  var PLAYER_STATS = [
    { id: "shotsOnTarget", label: "Shots on target", kind: "int", max: 40 },
    { id: "xg", label: "Expected goals (xG)", kind: "dec", max: 10 },
    { id: "passes", label: "Passes", kind: "int", max: 300 },
    { id: "passAccuracy", label: "Pass accuracy (%)", kind: "pct" },
    { id: "keyPasses", label: "Key passes", kind: "int", max: 40 },
    { id: "dribbles", label: "Dribbles completed", kind: "int", max: 60 },
    { id: "dribbleSuccess", label: "Dribble success (%)", kind: "pct" },
    { id: "tackles", label: "Tackles won", kind: "int", max: 40 },
    { id: "tackleSuccess", label: "Tackle success (%)", kind: "pct" },
    { id: "interceptions", label: "Interceptions", kind: "int", max: 40 },
    { id: "possWon", label: "Possession won", kind: "int", max: 80 },
    { id: "possLost", label: "Possession lost", kind: "int", max: 100 },
    { id: "distance", label: "Distance covered (km)", kind: "km", max: 20 },
    { id: "sprint", label: "Distance sprinted (km)", kind: "km", max: 10 },
    { id: "fouls", label: "Fouls committed", kind: "int", max: 20 },
    { id: "offsides", label: "Offsides", kind: "int", max: 20 }
  ];
  var TEAM_STATS = [
    { id: "possession", label: "Possession (%)", kind: "pct" },
    { id: "shots", label: "Shots", kind: "int", max: 60 },
    { id: "shotsOnTarget", label: "Shots on target", kind: "int", max: 40 },
    { id: "xg", label: "Expected goals (xG)", kind: "dec", max: 10 },
    { id: "passes", label: "Passes", kind: "int", max: 1500 },
    { id: "passAccuracy", label: "Pass accuracy (%)", kind: "pct" },
    { id: "tackles", label: "Tackles", kind: "int", max: 100 },
    { id: "corners", label: "Corners", kind: "int", max: 30 },
    { id: "fouls", label: "Fouls", kind: "int", max: 40 },
    { id: "offsides", label: "Offsides", kind: "int", max: 20 }
  ];
  var PS = new Map(PLAYER_STATS.map((s) => [s.id, s]));
  var TS = new Map(TEAM_STATS.map((s) => [s.id, s]));
  function statValue(def, x) {
    if (x === "" || x == null || typeof x === "boolean") return null;
    const s = String(x).trim().replace(",", ".").replace(/[^0-9.\-]/g, "");
    if (!s || s === "." || s === "-") return null;
    const n = Number(s);
    if (!Number.isFinite(n) || n < 0) return null;
    if (def.kind === "pct") return n > 100 ? null : Math.round(n);
    if (def.kind === "dec") return n > def.max ? null : round(n, 2);
    if (def.kind === "km") return n > def.max ? null : round(n, 1);
    return n > def.max ? null : Math.round(n);
  }
  function normalizeStats(raw) {
    if (!raw || typeof raw !== "object") return null;
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
      const def = PS.get(k);
      if (!def) continue;
      const n = statValue(def, v);
      if (n != null) out[k] = n;
    }
    return Object.keys(out).length ? out : null;
  }
  function normalizeTeam(raw) {
    if (!raw || typeof raw !== "object") return null;
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
      const def = TS.get(k);
      if (!def || !Array.isArray(v)) continue;
      const a = statValue(def, v[0]);
      const b = statValue(def, v[1]);
      if (a == null && b == null) continue;
      out[k] = [a, b];
    }
    return Object.keys(out).length ? out : null;
  }
  function normalizeExtra(raw) {
    if (!Array.isArray(raw)) return null;
    const out = [];
    for (const x of raw) {
      const label = String(x?.label ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
      const value = String(x?.value ?? "").replace(/\s+/g, " ").trim().slice(0, 24);
      if (label && value && !out.some((o) => o.label.toLowerCase() === label.toLowerCase())) out.push({ label, value });
      if (out.length >= 12) break;
    }
    return out.length ? out : null;
  }
  function statFacts(m, v, max = 2) {
    const st = m.stats || {};
    const out = [];
    if (st.passes != null && st.passAccuracy != null && st.passes >= 15) {
      const kp = st.keyPasses >= 2 ? `, with ${st.keyPasses} key passes` : "";
      out.push({ w: st.passAccuracy >= 90 ? 3 : 2, t: `completed ${st.passAccuracy}% of ${st.passes} passes${kp}.` });
    } else if (st.keyPasses >= 3) out.push({ w: 2, t: `made ${st.keyPasses} key passes.` });
    if (st.dribbles >= 3) out.push({ w: st.dribbles >= 5 ? 3 : 2, t: `completed ${st.dribbles} dribbles${st.dribbleSuccess != null ? ` (${st.dribbleSuccess}% success)` : ""}.` });
    const def = (st.tackles || 0) + (st.interceptions || 0);
    if (def >= 4) {
      const parts = [st.tackles ? `won ${st.tackles} ${st.tackles === 1 ? "tackle" : "tackles"}` : "", st.interceptions ? `made ${st.interceptions} ${st.interceptions === 1 ? "interception" : "interceptions"}` : ""].filter(Boolean);
      out.push({ w: def >= 7 ? 3 : 2, t: `${parts.join(" and ")}.` });
    } else if (st.possWon >= 6) out.push({ w: 2, t: `won the ball back ${st.possWon} times.` });
    if (st.distance >= 11) out.push({ w: st.distance >= 12 ? 2 : 1, t: `covered ${st.distance} km${st.sprint ? `, ${st.sprint} km of it at a sprint` : ""}.` });
    if (st.xg != null && m.goals?.length && st.xg < 0.5 * m.goals.length) out.push({ w: 2, t: `scored from chances worth ${st.xg} expected goals.` });
    return out.sort((a, b) => b.w - a.w).slice(0, max).map((x, i) => `${i === 0 ? v.surname : v.He || v.surname} ${x.t}`);
  }
  var GRAPHIC_ORDER = {
    att: ["shotsOnTarget", "xg", "dribbles", "keyPasses", "passes"],
    mid: ["passes", "keyPasses", "dribbles", "possWon", "tackles"],
    def: ["tackles", "interceptions", "possWon", "passes"],
    gk: ["passes"]
  };
  function graphicRows(m, max = 3) {
    const st = m.stats || {};
    const rows = [];
    for (const id of GRAPHIC_ORDER[roleGroup(m.position)] || GRAPHIC_ORDER.att) {
      if (rows.length >= max || st[id] == null) continue;
      const def = PS.get(id);
      if (id === "passes") rows.push(["Passes", st.passAccuracy != null ? `${st.passes} (${st.passAccuracy}%)` : String(st.passes)]);
      else if (id === "dribbles") rows.push(["Dribbles", String(st.dribbles)]);
      else if (id === "xg") rows.push(["xG", st.xg.toFixed(2)]);
      else rows.push([def.label, String(st[id])]);
    }
    if (rows.length < max && st.distance != null) rows.push(["Distance", `${st.distance} km`]);
    return rows;
  }
  function teamLine(m, ourName, theirName) {
    const t = m.team || {};
    const bits = [];
    if (t.possession?.[0] != null) bits.push(`${t.possession[0]}% of the ball`);
    if (t.shots?.[0] != null && t.shots?.[1] != null) bits.push(`${t.shots[0]} shots to ${t.shots[1]}`);
    if (t.xg?.[0] != null && t.xg?.[1] != null) bits.push(`an expected-goals count of ${t.xg[0]} to ${t.xg[1]}`);
    if (!bits.length) return null;
    const last = bits.pop();
    return `${ourName} had ${bits.length ? `${bits.join(", ")} and ${last}` : last} against ${theirName}.`;
  }

  // src/engine/vocab.js
  var TOPICS = ["game", "self", "team", "coach", "teammates", "referee", "opponent", "rival", "fans", "club", "transfer", "media", "pundits", "silly", "other"];
  var REPLY_TONES = ["kind", "calm", "banter", "confident", "defensive", "rude", "abusive"];
  var REPLY_MAX = 280;
  function normalizeReply(r) {
    if (!r || typeof r !== "object" || !r.id || !r.ref || !r.post) return null;
    const s = (x, n) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, n);
    const out = {
      id: s(r.id, 80),
      ref: s(r.ref, 80),
      post: s(r.post, 200),
      to: r.to ? s(r.to, 220) : null,
      toUser: s(r.toUser, 80),
      toText: s(r.toText, 240),
      text: s(r.text, REPLY_MAX),
      at: s(r.at, 40),
      platform: s(r.platform, 20) || "x",
      tone: REPLY_TONES.includes(r.tone) ? r.tone : "calm",
      heat: Math.max(0, Math.min(3, Math.round(Number(r.heat) || 0))),
      topic: TOPICS.includes(r.topic) ? r.topic : "other",
      funny: !!r.funny,
      apology: !!r.apology,
      quote: s(r.quote, REPLY_MAX),
      by: r.by === "claude" ? "claude" : "quick"
    };
    if (typeof r.back === "string" && r.back.trim()) out.back = s(r.back, 160);
    if (Array.isArray(r.fans)) out.fans = r.fans.filter((x) => typeof x === "string" && x.trim()).slice(0, 4).map((x) => s(x, 160));
    if (r.deleted) out.deleted = true;
    return out;
  }

  // src/engine/career.js
  var SCHEMA_VERSION = 1;
  var POSITIONS = [
    ["ST", "Striker", "att"],
    ["CF", "Centre-forward", "att"],
    ["LW", "Left winger", "att"],
    ["RW", "Right winger", "att"],
    ["CAM", "Attacking midfielder", "mid"],
    ["LM", "Left midfielder", "mid"],
    ["RM", "Right midfielder", "mid"],
    ["CM", "Central midfielder", "mid"],
    ["CDM", "Defensive midfielder", "mid"],
    ["LB", "Left-back", "def"],
    ["RB", "Right-back", "def"],
    ["LWB", "Left wing-back", "def"],
    ["RWB", "Right wing-back", "def"],
    ["CB", "Centre-back", "def"],
    ["GK", "Goalkeeper", "gk"]
  ].map(([id, label, group]) => ({ id, label, group }));
  function roleGroup(pos) {
    const p = POSITIONS.find((x) => x.id === pos);
    return p ? p.group : "att";
  }
  function positionLabel(pos) {
    const p = POSITIONS.find((x) => x.id === pos);
    return p ? p.label : pos;
  }
  var COMPETITIONS = [
    { id: "league", label: "League" },
    { id: "cup", label: "Domestic cup" },
    { id: "ucl", label: "Champions League" },
    { id: "uel", label: "Europa League" },
    { id: "uecl", label: "Conference League" },
    { id: "intl-friendly", label: "International friendly" },
    { id: "intl-comp", label: "International: qualifier or Nations League" },
    { id: "intl-tournament", label: "International tournament" },
    { id: "world-cup", label: "World Cup" },
    { id: "friendly", label: "Club friendly" }
  ];
  var GOAL_TYPES = [
    ["tap-in", "Tap-in"],
    ["header", "Header"],
    ["one-on-one", "One-on-one"],
    ["long-range", "Long-range"],
    ["volley", "Volley"],
    ["solo", "Solo run"],
    ["chip", "Chip"],
    ["free-kick", "Free kick"],
    ["penalty", "Penalty"],
    ["rebound", "Rebound"],
    ["bicycle", "Overhead kick"],
    ["other", "Other"]
  ].map(([id, label]) => ({ id, label }));
  var OPP_LEVELS = [
    { id: "top", label: "Top side", tier: "elite" },
    { id: "strong", label: "Strong", tier: "big" },
    { id: "average", label: "Average", tier: "mid" },
    { id: "weak", label: "Weak", tier: "lower" }
  ];
  var START_STATUS = [
    { id: "academy", label: "Academy prospect", fame: 6 },
    { id: "young", label: "Young first-team player", fame: 13 },
    { id: "pro", label: "Established professional", fame: 26 },
    { id: "intl", label: "International regular", fame: 42 }
  ];
  function makeClub(input) {
    if (!input) return null;
    if (input.id && !String(input.id).startsWith("custom:")) {
      const c = club(input.id);
      if (c) return { id: c.id, name: c.name, short: c.short, league: c.league, tier: c.tier, custom: false };
    }
    const name = String(input.name || "My Club").trim();
    return {
      id: input.id && String(input.id).startsWith("custom:") ? input.id : `custom:${slug(name)}`,
      name,
      short: String(input.short || name).trim(),
      league: REG.leagues.has(input.league) ? input.league : "other",
      tier: REG.tiers[input.tier] ? input.tier : "mid",
      country: input.country || "",
      custom: true
    };
  }
  function newCareer(input = {}) {
    const p = input.player || {};
    return {
      version: SCHEMA_VERSION,
      seed: input.seed ?? Math.floor(Math.random() * 2 ** 31),
      createdAt: input.createdAt || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
      player: {
        name: String(p.name || "Alex Moreno").trim(),
        mediaName: String(p.mediaName || "").trim(),
        birthDate: p.birthDate || "2007-03-14",
        nation: p.nation || "DO",
        nationName: p.nationName || "",
        depth: p.depth ?? null,
        position: p.position || "ST",
        foot: p.foot || "Right",
        number: p.number ?? 9,
        pronoun: ["he", "she", "they"].includes(p.pronoun) ? p.pronoun : "he",
        startStatus: START_STATUS.some((s) => s.id === p.startStatus) ? p.startStatus : "young",
        startFame: Number.isFinite(p.startFame) ? p.startFame : null
      },
      club: makeClub(input.club || { id: "dortmund" }),
      matches: [],
      events: [],
      choices: {},
      posts: [],
      fixtures: [],
      settings: { officialPosts: true, ...input.settings || {} }
    };
  }
  var num = (x, d = 0) => x === "" || x == null || Number.isNaN(Number(x)) ? d : Number(x);
  var optNum = (x) => x === "" || x == null || Number.isNaN(Number(x)) ? null : Number(x);
  function parseMinute(x) {
    if (x === "" || x == null) return null;
    if (typeof x === "number") return Number.isFinite(x) && x >= 0 && x <= 130 ? { min: Math.max(1, Math.round(x)), added: 0 } : null;
    const s = String(x).trim().replace(/['’′]/g, "");
    const plus = s.match(/^(\d{1,3})\s*\+\s*(\d{1,2})$/);
    if (plus) {
      const base = Number(plus[1]);
      const added = Number(plus[2]);
      if (base < 1 || base > 120 || base + added > 130) return null;
      return { min: base + added, added };
    }
    if (!/^\d{1,3}(\.\d+)?$/.test(s)) return null;
    const n = Number(s);
    return n <= 130 ? { min: Math.max(1, Math.round(n)), added: 0 } : null;
  }
  var minuteLabel = (x) => x?.min == null ? "" : x.added ? `${x.min - x.added}+${x.added}` : String(x.min);
  var baseMinute = (x) => x?.min == null ? null : x.min - (x.added || 0);
  function canGoToExtraTime(m) {
    const stage = m.stage || "";
    if (m.comp === "cup") return true;
    if (m.comp === "ucl" || m.comp === "uel" || m.comp === "uecl") return !!stage && stage !== "League phase";
    if (m.comp === "intl-tournament" || m.comp === "world-cup") return !!stage && stage !== "Group stage";
    return false;
  }
  var wentToExtraTime = (m) => canGoToExtraTime(m) && ((m.minutes ?? 0) > 95 || [...m.goals, ...m.assists].some((x) => !x.added && x.min > 100));
  function minuteOf(x) {
    const pm = parseMinute(x.min);
    if (!pm) return { min: null };
    const kept = Number(x.added);
    const added = pm.added || (Number.isInteger(kept) && kept > 0 && pm.min - kept >= 1 ? Math.min(kept, 30) : 0);
    return added ? { min: pm.min, added } : { min: pm.min };
  }
  function shootOut(raw, score) {
    const p = raw.pens;
    if (!Array.isArray(p) || p.length !== 2 || score[0] !== score[1]) return null;
    const [a, b] = p.map(Number);
    if (![a, b].every((x) => Number.isInteger(x) && x >= 0 && x <= 30) || a === b) return null;
    return canGoToExtraTime({ comp: raw.comp, stage: raw.stage || "" }) ? [a, b] : null;
  }
  function normalizeMatch(raw = {}) {
    const goals = (raw.goals || []).map((g) => ({
      ...minuteOf(g),
      type: GOAL_TYPES.some((t) => t.id === g.type) ? g.type : "other",
      assist: g.assist ? String(g.assist).trim() : ""
    }));
    const assists = (raw.assists || []).map((a) => ({ ...minuteOf(a), scorer: a.scorer ? String(a.scorer).trim() : "" }));
    const played = raw.played !== false;
    const started = played && raw.started !== false;
    const minutes = played ? clamp(num(raw.minutes, started ? 90 : 20), 1, 120) : 0;
    const score = [num(raw.score?.[0]), num(raw.score?.[1])];
    return {
      id: raw.id || uid("m"),
      date: raw.date,
      comp: COMPETITIONS.some((c) => c.id === raw.comp) ? raw.comp : "league",
      stage: raw.stage || "",
      home: raw.home !== false,
      opponent: String(raw.opponent || "Opponent").trim(),
      oppLevel: OPP_LEVELS.some((o) => o.id === raw.oppLevel) ? raw.oppLevel : null,
      score,
      ht: raw.ht && raw.ht[0] !== "" && raw.ht[0] != null ? [num(raw.ht[0]), num(raw.ht[1])] : null,
      pens: shootOut(raw, score),
      played,
      started,
      minutes,
      position: raw.position || "",
      goals: played ? goals : [],
      assists: played ? assists : [],
      rating: played ? optNum(raw.rating) : null,
      shots: optNum(raw.shots),
      saves: optNum(raw.saves),
      yellow: played ? num(raw.yellow) : 0,
      red: played ? !!raw.red : false,
      redMin: optNum(raw.redMin),
      penMissed: played ? num(raw.penMissed) : 0,
      motm: played ? !!raw.motm : false,
      moments: played ? (raw.moments || []).filter((m) => REG.fame.virality.moments[m]) : [],
      broadcaster: raw.broadcaster || "",
      kickoff: raw.kickoff || "",
      note: raw.note ? String(raw.note).slice(0, 280) : "",
      // Numbers from the game's post-match screens, only when some were logged.
      ...numbersOf(raw, played)
    };
  }
  function numbersOf(raw, played) {
    const stats = played ? normalizeStats(raw.stats) : null;
    const team = normalizeTeam(raw.team);
    const extra = normalizeExtra(raw.extra);
    return { ...stats ? { stats } : {}, ...team ? { team } : {}, ...extra ? { extra } : {} };
  }
  function normalizeEvent(raw = {}) {
    const e = { id: raw.id || uid("e"), date: raw.date, type: raw.type, note: raw.note ? String(raw.note).slice(0, 280) : "" };
    switch (raw.type) {
      case "transfer":
        e.to = makeClub(raw.to || {});
        e.loan = !!raw.loan;
        e.fee = raw.fee ? String(raw.fee).slice(0, 40) : "";
        break;
      case "bid":
        e.club = raw.club ? makeClub(raw.club) : null;
        e.status = ["interest", "bid", "rejected", "accepted"].includes(raw.status) ? raw.status : "interest";
        e.fee = raw.fee ? String(raw.fee).slice(0, 40) : "";
        break;
      case "callup":
        e.team = raw.team === "u21" ? "u21" : "senior";
        e.competition = raw.competition ? String(raw.competition).slice(0, 60) : "";
        break;
      case "award":
        e.name = String(raw.name || "Player of the Month").slice(0, 60);
        break;
      case "trophy":
        e.name = String(raw.name || "League title").trim().slice(0, 60) || "League title";
        break;
      case "injury":
        e.weeks = clamp(num(raw.weeks, 2), 0, 52);
        e.detail = raw.detail ? String(raw.detail).slice(0, 60) : "";
        break;
      case "contract":
        e.years = clamp(num(raw.years, 4), 1, 6);
        break;
      case "sponsor":
        e.brand = String(raw.brand || "").slice(0, 40);
        break;
      default:
        break;
    }
    return e;
  }
  function kickoffMinutes(m) {
    if (m.kickoff && /^\d{1,2}:\d{2}$/.test(m.kickoff)) {
      const [h, mi] = m.kickoff.split(":").map(Number);
      return h * 60 + mi;
    }
    const ci = compInfo(m);
    if (ci.isEuro || ci.isIntl) return 20 * 60;
    const wd = (/* @__PURE__ */ new Date(`${m.date}T12:00:00Z`)).getUTCDay();
    return wd >= 1 && wd <= 5 ? 20 * 60 : 16 * 60;
  }
  var isEvening = (m) => compInfo(m).isEuro || kickoffMinutes(m) >= 17 * 60;
  function result(m) {
    if (m.score[0] > m.score[1]) return "W";
    if (m.score[0] < m.score[1]) return "L";
    if (m.pens) return m.pens[0] > m.pens[1] ? "W" : "L";
    return "D";
  }
  function compInfo(m) {
    const c = m.comp;
    const stage = m.stage || "";
    const isEuro = c === "ucl" || c === "uel" || c === "uecl";
    const isIntl = c.startsWith("intl") || c === "world-cup";
    const knockout = isEuro && stage && stage !== "League phase" || c === "cup" && stage !== "Early round" && !!stage || (c === "intl-tournament" || c === "world-cup") && stage && stage !== "Group stage";
    const final = stage === "Final";
    const semi = stage === "Semi-finals";
    let weightKey = "league1";
    if (c === "league") weightKey = "league1";
    else if (c === "cup") weightKey = final ? "cupFinal" : "cup";
    else if (c === "ucl") weightKey = final ? "uclFinal" : semi ? "uclSemi" : knockout ? "uclKnockout" : "uclLeague";
    else if (c === "uel") weightKey = "uel";
    else if (c === "uecl") weightKey = "uecl";
    else if (c === "intl-friendly") weightKey = "intlFriendly";
    else if (c === "intl-comp") weightKey = "intlCompetitive";
    else if (c === "intl-tournament") weightKey = "intlTournament";
    else if (c === "world-cup") weightKey = "worldCup";
    else if (c === "friendly") weightKey = "friendly";
    const comp = REG.competitions.get(c);
    return {
      type: c,
      stage,
      isEuro,
      isIntl,
      isUCL: c === "ucl",
      knockout: !!knockout,
      final,
      semi,
      isLeague: c === "league",
      isCup: c === "cup",
      weightKey,
      name: comp ? comp.name : null,
      short: comp ? comp.short : null
    };
  }
  function opponentTier(m) {
    const lvl = OPP_LEVELS.find((o) => o.id === m.oppLevel);
    if (lvl) return lvl.tier;
    const c = findClubByName(m.opponent);
    if (c) return c.tier;
    return m.comp === "ucl" ? "big" : "mid";
  }
  var isTopOpponent = (m) => ["giant", "elite"].includes(opponentTier(m));
  function sortedEntries(state) {
    const es = state.events.map((e, i) => ({ kind: "event", date: e.date, item: e, order: i }));
    const ms = state.matches.map((m, i) => ({ kind: "match", date: m.date, item: m, order: i }));
    return [...es, ...ms].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.kind === b.kind ? a.order - b.order : a.kind === "event" ? -1 : 1);
  }
  function clubAt(state, date) {
    let c = state.club;
    const moves = state.events.filter((e) => e.type === "transfer" && e.date <= date).sort((a, b) => a.date < b.date ? -1 : 1);
    for (const mv of moves) c = mv.to;
    return c;
  }
  function seasonOf(date) {
    const [y, m] = date.split("-").map(Number);
    const start = m >= 7 ? y : y - 1;
    return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
  }
  function mediaName(state) {
    const p = state.player;
    if (p.mediaName) return p.mediaName;
    const parts = p.name.split(/\s+/);
    return parts.length > 1 ? parts.slice(1).join(" ") : parts[0];
  }
  function firstNameOf(state) {
    return state.player.name.split(/\s+/)[0];
  }
  function pronouns(state) {
    const p = state.player.pronoun;
    if (p === "she") return { he: "she", him: "her", his: "her", He: "She", His: "Her", hes: "she's", Hes: "She's", is: "is", has: "has", was: "was", does: "does", himself: "herself", es: "a", esDemonymArticle: "la" };
    if (p === "they") return { he: "they", him: "them", his: "their", He: "They", His: "Their", hes: "they're", Hes: "They're", is: "are", has: "have", was: "were", does: "do", himself: "themself", es: "o", esDemonymArticle: "el" };
    return { he: "he", him: "him", his: "his", He: "He", His: "His", hes: "he's", Hes: "He's", is: "is", has: "has", was: "was", does: "does", himself: "himself", es: "o", esDemonymArticle: "el" };
  }
  function ageAt(state, date) {
    return ageOn(state.player.birthDate, date);
  }
  function nationInfo(state) {
    const n = REG.nations.get(state.player.nation);
    if (n) return { ...n, depth: state.player.depth ?? n.depth, known: true };
    const name = state.player.nationName || state.player.nation || "your country";
    return { id: state.player.nation, name, demonym: name, language: "en", depth: state.player.depth ?? 0.5, outlets: [], writers: [], known: false, sources: [] };
  }
  function isPointsGame(m) {
    const ci = compInfo(m);
    if (ci.isLeague) return true;
    if (ci.isEuro) return !ci.knockout;
    if (ci.type === "intl-comp") return true;
    if (ci.type === "intl-tournament" || ci.type === "world-cup") return !ci.knockout;
    return false;
  }
  function isCleanSheet(m) {
    return m.played && m.score[1] === 0 && m.minutes >= 60;
  }
  function isDecisive(m) {
    if (!m.played) return false;
    const r = result(m);
    const g = m.goals.length;
    const a = m.assists.length;
    const margin = m.score[0] - m.score[1];
    if (r === "W" && g > 0 && g >= margin) return true;
    if (r === "W" && g + a >= 2) return true;
    if (r === "D" && g > 0) return true;
    if (roleGroup(m.position) === "gk" && r !== "L" && (m.saves || 0) >= 5) return true;
    return false;
  }
  function winnerGoal(m) {
    if (result(m) !== "W" || !m.goals.length) return null;
    if (m.score[0] - m.score[1] !== 1) return null;
    if (m.goals.length !== m.score[0]) return null;
    const withMin = m.goals.filter((g) => g.min != null);
    if (withMin.length !== m.goals.length) return m.score[0] === 1 ? m.goals[0] : null;
    return withMin.slice().sort((a, b) => a.min - b.min).at(-1);
  }
  function computeStats(matches) {
    const played = matches.filter((m) => m.played);
    const rated = played.filter((m) => m.rating != null);
    const s = {
      apps: played.length,
      starts: played.filter((m) => m.started).length,
      minutes: played.reduce((t, m) => t + m.minutes, 0),
      goals: played.reduce((t, m) => t + m.goals.length, 0),
      assists: played.reduce((t, m) => t + m.assists.length, 0),
      avgRating: rated.length ? rated.reduce((t, m) => t + m.rating, 0) / rated.length : null,
      motm: played.filter((m) => m.motm).length,
      hatTricks: played.filter((m) => m.goals.length >= 3).length,
      cleanSheets: played.filter(isCleanSheet).length,
      // Games the team kept a clean sheet in but the player was on for under an hour: they do not
      // count, so "no clean sheets" would read wrong right after one of them.
      shortCleanSheets: played.filter((m) => m.score[1] === 0 && m.minutes < 60).length,
      saves: played.reduce((t, m) => t + (m.saves || 0), 0),
      yellows: played.reduce((t, m) => t + m.yellow, 0),
      reds: played.filter((m) => m.red).length,
      wins: played.filter((m) => result(m) === "W").length
    };
    s.minutesPerGoal = s.goals ? Math.round(s.minutes / s.goals) : null;
    return s;
  }
  function goalDrought(matches) {
    let n = 0;
    for (let i = matches.length - 1; i >= 0; i--) {
      const m = matches[i];
      if (!m.played) continue;
      if (m.goals.length) break;
      n += 1;
    }
    return n;
  }
  function migrate(state) {
    if (!state) return state;
    const s = { ...state };
    s.version = SCHEMA_VERSION;
    s.matches = (s.matches || []).map(normalizeMatch).map((m) => m.position ? m : { ...m, position: s.player?.position || "ST" });
    s.events = (s.events || []).map(normalizeEvent);
    s.choices = s.choices || {};
    s.posts = s.posts || [];
    s.replies = (Array.isArray(s.replies) ? s.replies : []).map(normalizeReply).filter(Boolean);
    s.fixtures = fixturesOf(s);
    delete s.upcoming;
    s.settings = { officialPosts: true, ...s.settings || {} };
    s.club = makeClub(s.club);
    return s;
  }
  function normalizeFixture(raw) {
    if (!raw || typeof raw !== "object") return null;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.date || "")) ? String(raw.date) : "";
    const opponent = String(raw.opponent ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
    if (!date || !opponent) return null;
    const k = String(raw.kickoff || "").trim();
    return {
      id: String(raw.id || uid("m")).slice(0, 80),
      date,
      comp: COMPETITIONS.some((c) => c.id === raw.comp) ? raw.comp : "league",
      stage: typeof raw.stage === "string" ? raw.stage.slice(0, 40) : "",
      opponent,
      home: raw.home !== false,
      kickoff: /^([01]\d|2[0-3]):[0-5]\d$/.test(k) ? k : "",
      from: raw.from === "picture" ? "picture" : "hand"
    };
  }
  var fixtureOrder = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.kickoff || "").localeCompare(b.kickoff || "");
  function fixturesOf(s) {
    const list = (Array.isArray(s.fixtures) ? s.fixtures : []).map(normalizeFixture).filter(Boolean);
    const old = s.upcoming ? normalizeFixture({ ...s.upcoming, id: s.upcoming.id || "next" }) : null;
    if (old && !list.some((f) => f.id === old.id)) list.push(old);
    const logged = new Set(s.matches.map((m) => m.id));
    const seen = /* @__PURE__ */ new Set();
    return list.filter((f) => !logged.has(f.id) && !seen.has(f.id) && seen.add(f.id)).sort(fixtureOrder);
  }

  // src/engine/rng.js
  function hashString(str) {
    let h = 2166136261;
    const s = String(str);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function next() {
      a |= 0;
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function makeRng(seed) {
    const next = mulberry32(typeof seed === "number" ? seed >>> 0 : hashString(seed));
    const rng = {
      next,
      float(a = 0, b = 1) {
        return a + (b - a) * next();
      },
      int(a, b) {
        return a + Math.floor(next() * (b - a + 1));
      },
      chance(p) {
        return next() < p;
      },
      pick(arr) {
        return arr.length ? arr[Math.floor(next() * arr.length)] : void 0;
      },
      shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(next() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      },
      sample(arr, n) {
        return rng.shuffle(arr).slice(0, Math.max(0, n));
      },
      weighted(items, weightOf) {
        const ws = items.map((x) => Math.max(0, weightOf(x)));
        const total = ws.reduce((s, w) => s + w, 0);
        if (!total) return void 0;
        let r = next() * total;
        for (let i = 0; i < items.length; i++) {
          r -= ws[i];
          if (r <= 0) return items[i];
        }
        return items[items.length - 1];
      },
      // Standard normal (Box-Muller)
      normal() {
        let u = 0;
        let v = 0;
        while (u === 0) u = next();
        while (v === 0) v = next();
        return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      },
      // Heavy-tailed multiplier with median 1: most draws are ordinary, a few are huge.
      lognormal(sigma = 1) {
        return Math.exp(sigma * rng.normal());
      }
    };
    return rng;
  }
  function rngFor(...parts) {
    return makeRng(hashString(parts.map((p) => String(p)).join("|")));
  }

  // src/engine/fame.js
  var F = REG.fame;
  var TIER_RANK = { lower: 0, mid: 1, big: 2, elite: 3, giant: 4 };
  function stageOf(fame) {
    const s = [...F.stages].reverse().find((x) => fame >= x.min) || F.stages[0];
    return s;
  }
  function followerTarget(fame) {
    return 10 ** (F.followerCurve.base + F.followerCurve.slope * fame);
  }
  function engagementRate(followers) {
    for (const [limit, rate] of F.engagement.bands) if (followers < limit) return rate;
    return F.engagement.bands.at(-1)[1];
  }
  function ageFactor(years) {
    for (const [limit, f] of F.age.bands) if (years <= limit) return f;
    return 0.7;
  }
  function tierExposure(tier) {
    return (REG.tiers[tier] || REG.tiers.mid).exposure;
  }
  function compWeight(m, clubLeagueLevel = 1) {
    const ci = compInfo(m);
    if (ci.isLeague && clubLeagueLevel >= 2) return F.competitionWeight.league2;
    return F.competitionWeight[ci.weightKey] ?? 1;
  }
  function performance(m) {
    if (!m.played) return 0;
    const group = roleGroup(m.position);
    const g = m.goals.length;
    const a = m.assists.length;
    const r = m.rating ?? clamp(6.4 + 0.8 * g + 0.45 * a + (isCleanSheet(m) && group !== "att" ? 0.4 : 0), 4, 10);
    let p = (r - 6.6) / 1.6;
    p += g * (group === "att" ? 0.35 : 0.5) + a * 0.2;
    if (isCleanSheet(m) && (group === "def" || group === "gk")) p += 0.25;
    if (m.motm) p += 0.2;
    if (m.red) p -= 0.6;
    if (m.penMissed) p -= 0.25 * m.penMissed;
    const mf = clamp(m.minutes / 90, 0.25, 1);
    return clamp(p * mf, -1.5, 2.5);
  }
  function initialFame(state) {
    const st = START_STATUS.find((s) => s.id === state.player.startStatus) || START_STATUS[1];
    const tierBonus = { giant: 5, elite: 3, big: 1, mid: 0, lower: -3 }[state.club.tier] ?? 0;
    const fame = state.player.startFame != null ? clamp(state.player.startFame, 0, 98) : clamp(st.fame + tierBonus, 0, 60);
    const ig = Math.round(followerTarget(fame) * 0.9);
    return {
      fame: round(fame, 2),
      rep: round(clamp(28 + fame * 0.7, 0, 100), 2),
      sentiment: 0.2,
      followers: {
        instagram: ig,
        x: Math.round(ig * F.platformShares.x),
        tiktok: Math.round(ig * F.platformShares.tiktok)
      },
      peakFame: fame,
      controversy: 0,
      viral: [],
      history: []
    };
  }
  function clone(fs) {
    return { ...fs, followers: { ...fs.followers }, viral: fs.viral.slice(), history: fs.history.slice() };
  }
  function moveFollowers(fs, gainSpike = 0) {
    const target = followerTarget(fs.fame);
    const f = fs.followers;
    const lag = F.followerCurve.lagShare;
    if (target > f.instagram) f.instagram += (target - f.instagram) * lag;
    else f.instagram *= 0.998;
    if (gainSpike > 0) f.instagram *= 1 + gainSpike;
    const xTarget = f.instagram * F.platformShares.x * (1 + fs.controversy * 0.3);
    f.x += (xTarget - f.x) * (xTarget > f.x ? lag : 0.01);
    const tTarget = f.instagram * F.platformShares.tiktok;
    if (tTarget > f.tiktok) f.tiktok += (tTarget - f.tiktok) * lag * 0.6;
    f.instagram = Math.round(f.instagram);
    f.x = Math.round(f.x);
    f.tiktok = Math.round(f.tiktok);
  }
  function applyMatch(prev, m, ctx) {
    const fs = clone(prev);
    const before = { fame: fs.fame, ...prev.followers, rep: fs.rep, sentiment: fs.sentiment };
    const ci = compInfo(m);
    const perf = performance(m);
    const notes = [];
    const w = compWeight(m, ctx.leagueLevel);
    const opp = opponentTier(m);
    const oppF = { giant: 1.3, elite: 1.25, big: 1.1, mid: 1, lower: 0.85 }[opp] ?? 1;
    const exposure = w * (ci.isIntl ? 1 + (ctx.nationDepth || 0.5) * 0.3 : tierExposure(ctx.clubTier)) * oppF;
    const ageF = ageFactor(ctx.years ?? 22);
    let gain = 0;
    let loss = 0;
    let decay = 0;
    if (!m.played) {
      decay = 0.3 * (fs.fame / 50);
    } else {
      gain = exposure * ageF * Math.max(0, perf) ** 1.3 * 1.6 * (1 - fs.fame / 115);
      loss = exposure * Math.max(0, -perf) * 0.5;
      if (perf < 0.4 && fs.fame > fs.rep * 0.6) decay = 0.15;
    }
    let viralGain = 0;
    let spike = 0;
    for (const key of m.moments || []) {
      const mo = F.virality.moments[key];
      if (!mo) continue;
      const v = mo.pull * ctx.rng.lognormal(0.9) * (0.6 + fs.fame / 120) * Math.min(1.4, exposure);
      const isViral = v > 1.6;
      if (isViral) {
        viralGain += Math.min(4, v * 0.8);
        spike += Math.min(0.08, v * 0.012);
        fs.followers.tiktok = Math.round(fs.followers.tiktok * (1 + Math.min(0.35, v * 0.05)) + 2e3 * v);
        if (mo.tone === "negative") fs.sentiment -= 0.08;
        if (mo.tone === "mixed") fs.controversy = clamp(fs.controversy + 0.15, 0, 1);
        fs.viral.push({ matchId: m.id, moment: key, score: round(v, 2) });
        notes.push(`viral:${key}`);
      }
    }
    fs.fame = clamp(fs.fame + gain - loss - decay + viralGain, 0, 100);
    fs.peakFame = Math.max(fs.peakFame, fs.fame);
    if (gain > 4) spike += Math.min(0.25, gain * 0.012);
    moveFollowers(fs, spike);
    if (m.played) {
      let level = 0;
      if (ci.isUCL) level += ci.knockout ? 12 : 8;
      else if (ci.isEuro) level += 3;
      if (ci.type === "intl-comp" || ci.type === "intl-tournament" || ci.type === "world-cup") level += 4;
      if (ci.isLeague && ctx.leagueLevel >= 2) level -= 10;
      if (ci.type === "friendly") level -= 15;
      if (["giant", "elite"].includes(ctx.clubTier)) level += 4;
      if (ctx.clubTier === "lower") level -= 8;
      const perfLevel = clamp(50 + 22 * perf + level, 0, 100);
      const alpha = 0.15 + (ci.isUCL ? 0.05 : 0);
      fs.rep = clamp(fs.rep + alpha * (perfLevel - fs.rep), 0, 100);
      const res = result(m);
      const resScore = res === "W" ? 1 : res === "D" ? 0 : -1;
      fs.sentiment = clamp(fs.sentiment + 0.18 * (clamp(perf, -1, 1) * 0.7 + resScore * 0.3 - fs.sentiment), -1, 1);
    }
    fs.controversy = clamp(fs.controversy * 0.9 + (m.red ? 0.2 : 0), 0, 1);
    fs.fame = round(fs.fame, 2);
    fs.rep = round(fs.rep, 2);
    fs.sentiment = round(fs.sentiment, 3);
    const delta = {
      fame: round(fs.fame - before.fame, 2),
      instagram: fs.followers.instagram - before.instagram,
      x: fs.followers.x - before.x,
      tiktok: fs.followers.tiktok - before.tiktok,
      rep: round(fs.rep - before.rep, 2),
      sentiment: round(fs.sentiment - before.sentiment, 3)
    };
    fs.history.push({ date: m.date, ref: m.id, fame: fs.fame, rep: fs.rep, sentiment: fs.sentiment, ...fs.followers });
    return { fs, delta, perf: round(perf, 3), exposure: round(exposure, 3), notes };
  }
  function applyEvent(prev, e, ctx) {
    const fs = clone(prev);
    const before = { fame: fs.fame, ...prev.followers };
    let spike = 0;
    switch (e.type) {
      case "transfer": {
        const step = (TIER_RANK[e.to.tier] ?? 1) - (TIER_RANK[ctx.fromTier] ?? 1);
        if (step > 0) {
          spike = Math.min(0.45, F.events.transferUp * (step / 2));
          fs.fame = clamp(fs.fame + 3 * step, 0, 100);
          fs.rep = clamp(fs.rep + 2 * step, 0, 100);
        } else if (step < 0) {
          fs.fame = clamp(fs.fame - 1.5 * -step, 0, 100);
        }
        fs.sentiment = 0.25;
        break;
      }
      case "bid":
        fs.fame = clamp(fs.fame + (e.status === "bid" || e.status === "accepted" ? 2 : 1), 0, 100);
        fs.followers.x = Math.round(fs.followers.x * 1.03);
        break;
      case "callup": {
        const d = ctx.nationDepth ?? 0.5;
        if (e.team === "senior") {
          fs.fame = clamp(fs.fame + 2 + 4.5 * d, 0, 100);
          spike = 0.03 + 0.1 * d;
        } else fs.fame = clamp(fs.fame + 1, 0, 100);
        break;
      }
      case "award":
        fs.fame = clamp(fs.fame + 4, 0, 100);
        fs.rep = clamp(fs.rep + 3, 0, 100);
        spike = 0.03;
        break;
      case "trophy":
        fs.fame = clamp(fs.fame + 3, 0, 100);
        fs.rep = clamp(fs.rep + 2, 0, 100);
        fs.sentiment = clamp(fs.sentiment + 0.1, -1, 1);
        spike = 0.03;
        break;
      case "injury":
        fs.fame = clamp(fs.fame - 0.4 * (e.weeks || 1) * (fs.fame / 50), 0, 100);
        fs.sentiment = clamp(fs.sentiment + 0.05, -1, 1);
        break;
      case "return":
        fs.fame = clamp(fs.fame + 0.5, 0, 100);
        break;
      case "contract":
        fs.fame = clamp(fs.fame + 0.5, 0, 100);
        fs.sentiment = clamp(fs.sentiment + 0.08, -1, 1);
        break;
      case "sponsor":
        fs.fame = clamp(fs.fame + 1, 0, 100);
        spike = 0.01;
        break;
      case "captain":
        fs.rep = clamp(fs.rep + 3, 0, 100);
        fs.fame = clamp(fs.fame + 2, 0, 100);
        fs.sentiment = clamp(fs.sentiment + 0.1, -1, 1);
        break;
      default:
        break;
    }
    fs.peakFame = Math.max(fs.peakFame, fs.fame);
    moveFollowers(fs, spike);
    fs.fame = round(fs.fame, 2);
    const delta = {
      fame: round(fs.fame - before.fame, 2),
      instagram: fs.followers.instagram - before.instagram,
      x: fs.followers.x - before.x,
      tiktok: fs.followers.tiktok - before.tiktok
    };
    fs.history.push({ date: e.date, ref: e.id, fame: fs.fame, rep: fs.rep, sentiment: fs.sentiment, ...fs.followers });
    return { fs, delta };
  }
  function applyEffects(prev, eff = {}) {
    const fs = clone(prev);
    if (eff.sentiment) fs.sentiment = clamp(fs.sentiment + eff.sentiment, -1, 1);
    if (eff.rep) fs.rep = clamp(fs.rep + eff.rep, 0, 100);
    if (eff.fame) fs.fame = clamp(fs.fame + eff.fame, 0, 100);
    if (eff.controversy) fs.controversy = clamp(fs.controversy + eff.controversy, 0, 1);
    if (eff.followers) {
      for (const k of Object.keys(eff.followers)) fs.followers[k] = Math.max(0, Math.round(fs.followers[k] + eff.followers[k]));
    }
    fs.fame = round(fs.fame, 2);
    fs.rep = round(fs.rep, 2);
    fs.sentiment = round(fs.sentiment, 3);
    return fs;
  }
  function hypeGap(fs) {
    return round(fs.fame - (fs.rep - 25) * 1.2, 2);
  }

  // src/engine/context.js
  var INTERNATIONAL_OUTLETS = ["the-guardian", "the-athletic", "espn"];
  var INTERNATIONAL_WRITERS = ["jonathan-wilson", "david-ornstein"];
  var TRANSFER_REPORTERS = ["david-ornstein", "christian-falk", "gianluca-di-marzio", "fabrizio-romano", "sami-mokbel"];
  function ecosystem(state, date, fs, opts = {}) {
    const club2 = clubAt(state, date);
    const lg = league(club2.league);
    const reg = club2.custom ? null : REG.clubs.get(club2.id);
    const nat = nationInfo(state);
    const stage = stageOf(fs.fame).id;
    const giant = club2.tier === "giant";
    const outlets = /* @__PURE__ */ new Set();
    const programs = /* @__PURE__ */ new Set();
    const writers = /* @__PURE__ */ new Set();
    const reporters = /* @__PURE__ */ new Set();
    const reasons = [];
    const names = (ids) => listJoin(ids.map((i) => outlet(i)?.name).filter(Boolean));
    if (reg) {
      if (giant || stage >= 2) {
        reg.outlets.forEach((o) => outlets.add(o));
        if (reg.outlets.length) reasons.push(`${names(reg.outlets)} follow ${club2.short} closely.`);
      }
      if (giant || stage >= 2) reg.reporters.forEach((p) => reporters.add(p));
    }
    if (lg.id !== "other" && (stage >= 2 || giant)) {
      lg.press.forEach((o) => outlets.add(o));
      lg.programs.forEach((p) => programs.add(p));
      lg.writers.forEach((p) => writers.add(p));
      if (lg.press.length || lg.programs.length) reasons.push(`${lg.name} media now cover you.`);
    } else if (lg.id !== "other" && stage < 2) {
      reasons.push(`${lg.name} national media mention you only on big days until you're better known.`);
    }
    if (lg.note) reasons.push(lg.note);
    const natThreshold = nat.depth >= 0.85 ? 1 : nat.depth >= 0.45 ? 2 : 3;
    const natActive = stage >= natThreshold || opts.international;
    if (natActive && nat.outlets?.length) {
      nat.outlets.forEach((o) => outlets.add(o));
      (nat.writers || []).forEach((p) => writers.add(p));
      reasons.push(nat.depth >= 0.85 ? `${names(nat.outlets)}: few ${nat.demonym} players reach this level, so your games are news at home.` : `${names(nat.outlets)} cover you as a ${nat.demonym} player.`);
    } else if (natActive && !nat.outlets?.length) {
      reasons.push(`Media in ${nat.name} follow you, but no outlet there is verified in the registry, so none is named.`);
    }
    if (stage >= 3) {
      INTERNATIONAL_OUTLETS.forEach((o) => outlets.add(o));
      INTERNATIONAL_WRITERS.forEach((p) => writers.add(p));
      programs.add("espn-fc");
      reasons.push("International English-language media (The Guardian, The Athletic, ESPN FC) have followed you since your breakout.");
    }
    if (stage >= 5) {
      for (const l of REG.leagues.values()) l.press.forEach((o) => outlets.add(o));
      reasons.push("As a global superstar you make news in every major football country.");
    }
    const country = lg.country || club2.country || "";
    const rights = REG.uclRights[country] || null;
    if (opts.ucl) {
      outlets.add("cbs-sports");
      programs.add("ucl-today");
      programs.add("golazo-show");
      reasons.push("CBS Sports holds the Champions League in the US: UCL Today covers every matchday.");
      if (rights?.main) {
        outlets.add(rights.main);
        reasons.push(`${outlet(rights.main).name} is the main Champions League rights holder in your club's country, so it gets your pitch-side interviews.`);
      }
    }
    if (nat.id === "US" && stage >= 2) {
      outlets.add("cbs-sports");
      outlets.add("espn");
      programs.add("espn-fc");
    }
    const people = {
      writers: [...writers].filter((p) => canAppear(p, "byline")),
      reporters: [...reporters].filter((p) => canAppear(p, "byline") || canAppear(p, "interviewer")),
      transfer: TRANSFER_REPORTERS.filter((p) => canAppear(p, "byline"))
    };
    return {
      date,
      club: club2,
      league: lg,
      nation: nat,
      stage,
      widening: ["local", "local", "league", "international", "international", "global"][stage],
      outlets: [...outlets].filter((o) => outlet(o)),
      programs: [...programs],
      people,
      uclRights: rights,
      reasons
    };
  }
  function mainRightsHolder(eco) {
    const r = eco.uclRights;
    if (r?.main) return { outlet: outlet(r.main), name: outlet(r.main).name };
    return { outlet: null, name: "the main rights holder in your club's country" };
  }
  function interviewersFor(outletId) {
    const out = [];
    for (const p of REG.people.values()) {
      if (!canAppear(p.id, "interviewer")) continue;
      if (p.roles.some((r) => r.org === outletId && r.status !== "unconfirmed")) out.push(p.id);
    }
    return out;
  }

  // src/engine/storylines.js
  var STORY_TITLES = {
    "hat-trick": "Hat-trick",
    "record-age": "Record watch",
    "first-goal": "First goal",
    "first-ucl-goal": "First Champions League goal",
    "breakout": "Breakout",
    "elite-young": "Elite young player?",
    "overhyped": "Overhyped?",
    "big-game": "Big-game player",
    "drought": "Goal drought",
    "slump": "Loss of form",
    "hot-streak": "Hot streak",
    "new-club": "New club",
    "transfer-saga": "Transfer talk",
    "national-wave": "National pride",
    "comeback": "Back from injury",
    "derby": "Derby day",
    "red-card": "Red card"
  };
  function matchStorylines(state, m, history, fsBefore, fsAfter, eventsSoFar) {
    const out = [];
    const add2 = (type, intensity, facts = {}) => out.push({ type, title: STORY_TITLES[type], intensity: Math.min(1, intensity), facts });
    const age = ageAt(state, m.date);
    const ci = compInfo(m);
    const group = roleGroup(m.position);
    const g = m.goals.length;
    const res = result(m);
    const prev = history.slice(0, -1).filter((x) => x.played);
    const prevStats = computeStats(prev);
    const recent = history.filter((x) => x.played).slice(-5);
    const recentAvg = mean(recent.filter((x) => x.rating != null), (x) => x.rating);
    const stageB = stageOf(fsBefore.fame).id;
    const stageA = stageOf(fsAfter.fame).id;
    if (g >= 3) add2("hat-trick", 1, { goals: g });
    if (g >= 3 && ci.isUCL && age) {
      const younger = REG.benchmarks.uclHatTricks.filter((b) => ageCompare(age, b) < 0);
      const youngest = REG.benchmarks.uclHatTricks.find((b) => b.id === "raul");
      add2("record-age", younger.length ? 1 : 0.6, {
        age,
        beats: younger.map((b) => b.id),
        youngest: ageCompare(age, youngest) < 0,
        debut: !prev.some((x) => x.comp === "ucl")
      });
    }
    if (g > 0 && prevStats.goals === 0) add2("first-goal", 0.9, {});
    if (g > 0 && ci.isUCL && !prev.some((x) => x.comp === "ucl" && x.goals.length)) add2("first-ucl-goal", 0.85, {});
    const big = isTopOpponent(m) && (g > 0 || m.assists.length > 0 || (m.rating ?? 0) >= 8);
    if (big) {
      const priorBig = prev.filter((x) => isTopOpponent(x) && (x.goals.length || x.assists.length)).length;
      add2("big-game", 0.5 + Math.min(0.4, priorBig * 0.15), { priorBig });
    }
    if (age && age.years <= 21 && stageA > stageB && stageA >= 3) add2("breakout", 0.9, { stage: stageA });
    else if (age && age.years <= 21 && stageA === 3 && history.filter((x) => x.played).length <= 25) add2("breakout", 0.5, { stage: stageA });
    const spectacular = (g >= 2 || g >= 1 && m.assists.length >= 1 || (m.rating ?? 0) >= 8.8) && (ci.isUCL || isTopOpponent(m) || ci.knockout);
    if (age && age.years <= 21 && spectacular) add2("elite-young", 0.85, { age });
    const gap = hypeGap(fsBefore);
    const poor = m.rating != null && m.rating < 6.3 || m.played && group === "att" && g === 0 && m.assists.length === 0 && (m.rating ?? 6.5) < 6.6;
    if (poor && stageB >= 3 && (gap > 8 || ci.isUCL && stageB >= 3)) add2("overhyped", 0.6 + Math.min(0.4, gap / 40), { gap });
    if (group === "att") {
      const d = goalDrought(history);
      if (d >= 5) add2("drought", Math.min(1, d / 10), { matches: d });
    }
    if (recent.length >= 4 && recentAvg && recentAvg < 6.3) add2("slump", 0.6, { avg: recentAvg });
    const streak = (() => {
      let n = 0;
      for (let i = history.length - 1; i >= 0; i--) {
        const x = history[i];
        if (!x.played) continue;
        if (x.goals.length || x.assists.length) n += 1;
        else break;
      }
      return n;
    })();
    if (streak >= 4) add2("hot-streak", Math.min(1, streak / 7), { matches: streak });
    const club2 = clubAt(state, m.date);
    const lastMove = [...eventsSoFar].reverse().find((e) => e.type === "transfer");
    if (lastMove && !compInfo(m).isIntl) {
      const sinceMove = history.filter((x) => x.date >= lastMove.date && x.played && !compInfo(x).isIntl).length;
      if (sinceMove <= 5) add2("new-club", 0.7, { club: club2.short, games: sinceMove, from: lastMove.fromShort || "" });
    }
    const recentBid = [...eventsSoFar].reverse().find((e) => e.type === "bid" && daysBetween(e.date, m.date) <= 45 && !(lastMove && lastMove.date >= e.date));
    if (recentBid) add2("transfer-saga", recentBid.status === "bid" ? 0.8 : 0.5, { club: recentBid.club?.short || "another club", status: recentBid.status });
    const lastInjury = [...eventsSoFar].reverse().find((e) => e.type === "injury" || e.type === "return");
    if (lastInjury && daysBetween(lastInjury.date, m.date) <= 30 && history.filter((x) => x.date > lastInjury.date && x.played).length <= 2) add2("comeback", 0.6, {});
    if (ci.isIntl && state.player.depth !== 0.1) {
      const nat = REG.nations.get(state.player.nation);
      const depth = state.player.depth ?? nat?.depth ?? 0.5;
      if (depth >= 0.85 && (g || m.assists.length || stageA >= 3)) add2("national-wave", 0.9, {});
    }
    const oppClub = findClubByName(m.opponent);
    const derby = oppClub ? derbyName(club2.id, oppClub.id) : null;
    if (derby) add2("derby", 0.7, { name: derby });
    if (m.red) add2("red-card", 0.8, {});
    return out.sort((a, b) => b.intensity - a.intensity);
  }
  function preMatchStorylines(state, m, prevHistory, fsBefore, eventsSoFar) {
    const out = [];
    const add2 = (type, intensity, facts = {}) => out.push({ type, title: STORY_TITLES[type], intensity: Math.min(1, intensity), facts });
    const age = ageAt(state, m.date);
    const ci = compInfo(m);
    const played = prevHistory.filter((x) => x.played);
    const stage = stageOf(fsBefore.fame).id;
    let streak = 0;
    for (let i = played.length - 1; i >= 0; i--) {
      if (played[i].goals.length || played[i].assists.length) streak += 1;
      else break;
    }
    if (streak >= 4) add2("hot-streak", Math.min(1, streak / 7), { matches: streak });
    if (roleGroup(m.position) === "att") {
      const d = goalDrought(played);
      if (d >= 5) add2("drought", Math.min(1, d / 10), { matches: d });
    }
    if (age && age.years <= 21 && stage >= 3) add2("breakout", 0.6, { stage });
    const club2 = clubAt(state, m.date);
    const lastMove = [...eventsSoFar].reverse().find((e) => e.type === "transfer");
    if (lastMove && !ci.isIntl) {
      const sinceMove = played.filter((x) => x.date >= lastMove.date && !compInfo(x).isIntl).length;
      if (sinceMove < 5) add2("new-club", 0.7, { club: club2.short, games: sinceMove, from: lastMove.fromShort || "" });
    }
    const recentBid = [...eventsSoFar].reverse().find((e) => e.type === "bid" && daysBetween(e.date, m.date) <= 45 && !(lastMove && lastMove.date >= e.date));
    if (recentBid) add2("transfer-saga", recentBid.status === "bid" ? 0.8 : 0.5, { club: recentBid.club?.short || "another club", status: recentBid.status });
    const lastInjury = [...eventsSoFar].reverse().find((e) => e.type === "injury" || e.type === "return");
    if (lastInjury && daysBetween(lastInjury.date, m.date) <= 30 && played.filter((x) => x.date > lastInjury.date).length < 2) add2("comeback", 0.6, {});
    if (ci.isIntl) {
      const nat = REG.nations.get(state.player.nation);
      const depth = state.player.depth ?? nat?.depth ?? 0.5;
      if (depth >= 0.85) add2("national-wave", 0.7, {});
    }
    const oppClub = findClubByName(m.opponent);
    const derby = oppClub ? derbyName(club2.id, oppClub.id) : null;
    if (derby) add2("derby", 0.7, { name: derby });
    return out.sort((a, b) => b.intensity - a.intensity);
  }
  function preMatchView(m) {
    return { ...m, goals: [], assists: [], score: [0, 0], ht: null, pens: null, rating: null, motm: false, red: false, redMin: null, yellow: 0, penMissed: 0, moments: [], shots: null, saves: null, stats: void 0, team: void 0, extra: void 0 };
  }

  // src/engine/memory.js
  function newMemory() {
    return { claims: [], seq: 0 };
  }
  function addClaim(mem, claim) {
    mem.seq += 1;
    const c = { id: `c${mem.seq}`, status: "open", checked: 0, seen: [], ...claim };
    mem.claims.push(c);
    return c;
  }
  function involvement(m) {
    return m.goals.length + m.assists.length;
  }
  function resolveClaims(mem, m) {
    const resolved = [];
    for (const c of mem.claims) {
      if (c.status !== "open") continue;
      if (c.target === "this" ? c.matchId !== m.id : c.matchId === m.id) continue;
      const t = c.test;
      let outcome = null;
      if (c.target === "this" && !m.played && t.type !== "win-next") {
        c.status = "void";
        c.resolvedBy = m.id;
        continue;
      }
      if (t.type === "score-next") {
        if (!m.played) continue;
        const hit = t.involved ? involvement(m) > 0 : m.goals.length > 0;
        outcome = (t.negate ? !hit : hit) ? "right" : "wrong";
      } else if (t.type === "clean-sheet") {
        if (!m.played) continue;
        outcome = (t.negate ? m.score[1] > 0 : isCleanSheet(m)) ? "right" : "wrong";
      } else if (t.type === "win-next") {
        const r = result(m);
        const want = t.expect || "W";
        outcome = r === want ? "right" : "wrong";
      } else if (t.type === "bounce-back") {
        if (!m.played) continue;
        outcome = (m.rating ?? (involvement(m) ? 7.2 : 6.5)) >= 7 ? "right" : "wrong";
      } else if (t.type === "goal-vs-top") {
        if (!m.played) continue;
        if (isTopOpponent(m)) {
          c.checked += 1;
          if (m.goals.length > 0 || t.involved && involvement(m) > 0) outcome = t.polarity === "doubt" ? "wrong" : "right";
          else if (c.checked >= (t.window || 2)) outcome = t.polarity === "doubt" ? "right" : "wrong";
        }
      } else if (t.type === "consistency") {
        if (!m.played || m.comp !== "league") continue;
        c.seen.push({ rating: m.rating, inv: involvement(m) });
        if (c.seen.length >= (t.window || 3)) {
          const rated = c.seen.filter((x) => x.rating != null);
          const avg = rated.length ? rated.reduce((s, x) => s + x.rating, 0) / rated.length : 0;
          const inv = c.seen.reduce((s, x) => s + x.inv, 0);
          const good = avg >= 7 || inv >= 3;
          outcome = t.polarity === "doubt" ? good ? "wrong" : "right" : good ? "right" : "wrong";
        }
      } else if (t.type === "ucl-level") {
        if (!m.played || !compInfo(m).isUCL) continue;
        const good = (m.rating ?? 0) >= 7.5 || involvement(m) > 0;
        outcome = t.polarity === "doubt" ? good ? "wrong" : "right" : good ? "right" : "wrong";
      }
      if (outcome) {
        c.status = outcome;
        c.resolvedBy = m.id;
        c.resolvedOn = m.date;
        resolved.push(c);
      }
    }
    return resolved;
  }
  function markRevisited(c, where) {
    c.revisited = where;
  }

  // src/engine/phrases.js
  var NUM = ["no", "one", "two", "three", "four", "five", "six"];
  var numWord = (n) => NUM[n] ?? String(n);
  var TYPE_PHRASE = {
    "tap-in": "a tap-in",
    header: "a header",
    "one-on-one": "a one-on-one finish",
    "long-range": "a long-range strike",
    volley: "a volley",
    solo: "a solo goal",
    chip: "a chip",
    "free-kick": "a free kick",
    penalty: "a penalty",
    rebound: "a rebound",
    bicycle: "an overhead kick",
    other: "a goal"
  };
  var typePhrase = (t) => TYPE_PHRASE[t] || "a goal";
  function goalsWord(n) {
    if (n === 0) return "no goals";
    if (n === 1) return "a goal";
    if (n === 3) return "a hat-trick";
    return `${numWord(n)} goals`;
  }
  function compName(m, club2) {
    const ci = compInfo(m);
    if (ci.isEuro) return ci.short;
    if (ci.isLeague) return league(club2.league).name === "Other league" ? "the league" : league(club2.league).name;
    if (ci.isCup) return league(club2.league).cup;
    if (m.comp === "intl-friendly") return "an international friendly";
    if (m.comp === "intl-comp") return "a competitive international";
    if (m.comp === "intl-tournament") return "the tournament";
    if (m.comp === "world-cup") return "the World Cup";
    return "a friendly";
  }
  var TITLE = { "intl-friendly": "International Friendly", "intl-comp": "International", "intl-tournament": "International Tournament", "world-cup": "FIFA World Cup", friendly: "Club Friendly" };
  function compTitle(m, club2) {
    const ci = compInfo(m);
    if (ci.name) return ci.name;
    const lg = league(club2.league);
    if (ci.isLeague) return lg.id === "other" ? "League" : lg.name;
    if (ci.isCup) return lg.id === "other" ? "Cup" : lg.cup;
    return TITLE[m.comp] || "Friendly";
  }
  var NO_THE = /* @__PURE__ */ new Set(["LaLiga", "Serie A", "Ligue 1"]);
  function compIn(m, club2) {
    const name = compName(m, club2);
    if (/^(the|a|an) /.test(name)) return name;
    if (name === "EFL Championship") return "the Championship";
    if (name === "Domestic cup") return "the cup";
    return NO_THE.has(name) ? name : `the ${name}`;
  }
  function perfLine(m) {
    const g = m.goals.length;
    const a = m.assists.length;
    const group = roleGroup(m.position);
    const parts = [];
    const cs = isCleanSheet(m);
    const saves = (n) => n === 1 ? "one save" : `${numWord(n)} saves`;
    if (group === "gk" && cs) parts.push(!g && !a && m.saves ? `a clean sheet and ${saves(m.saves)}` : "a clean sheet");
    const win = winnerGoal(m);
    if (g === 1 && win && m.score[0] - m.score[1] === 1) {
      const p = minutePhase(win, wentToExtraTime(m));
      parts.push(p === "stoppage" ? "the winner in stoppage time" : p === "extra" ? "the winner in extra time" : p === "ht-stoppage" ? "the winner just before half-time" : win.min != null ? `the winner in the ${ordinal(win.min)} minute` : "the winner");
    } else if (g) parts.push(goalsWord(g));
    if (a) parts.push(a === 1 ? "an assist" : `${numWord(a)} assists`);
    if (group === "gk" && !cs && !g && !a && m.saves) parts.push(saves(m.saves));
    if (group === "def" && cs) parts.push("a clean sheet");
    if (!parts.length && m.rating != null) parts.push(`${aOrAn(m.rating.toFixed(1))} ${m.rating.toFixed(1)} match rating`);
    if (!parts.length) parts.push(`${m.minutes} minutes`);
    let s = listJoin(parts);
    if (m.motm) s += ", and Player of the Match";
    return s;
  }
  function statLine(m) {
    const bits = [];
    const group = roleGroup(m.position);
    if (m.rating != null) bits.push(`${aOrAn(m.rating.toFixed(1))} ${m.rating.toFixed(1)} rating`);
    bits.push(`${m.minutes} minutes`);
    if (group === "gk") {
      if (m.saves != null) bits.push(`${numWord(m.saves)} save${m.saves === 1 ? "" : "s"}`);
      if (isCleanSheet(m)) bits.push("a clean sheet");
    } else if (m.shots != null) bits.push(`${numWord(m.shots)} shot${m.shots === 1 ? "" : "s"}`);
    const g = m.goals.length;
    const a = m.assists.length;
    if (g) bits.push(goalsWord(g));
    if (a) bits.push(a === 1 ? "one assist" : `${numWord(a)} assists`);
    if (!g && !a && group !== "gk") bits.push(group === "def" && isCleanSheet(m) ? "a clean sheet" : "no goal or assist");
    return listJoin(bits);
  }
  function typesLine(m) {
    return listJoin(m.goals.map((g) => typePhrase(g.type)));
  }
  function scoreText(m) {
    return `${m.score[0]}-${m.score[1]}`;
  }
  function pensText(m) {
    return m.pens ? `${Math.max(m.pens[0], m.pens[1])}-${Math.min(m.pens[0], m.pens[1])} on penalties` : "";
  }
  function resultPhraseOf(m) {
    const [a, b] = m.score;
    if (m.pens && a === b) return `${m.pens[0] > m.pens[1] ? "won" : "lost"} ${pensText(m)} after a ${a}-${b} draw`;
    return a > b ? `won ${a}-${b}` : a < b ? `lost ${b}-${a}` : `drew ${a}-${b}`;
  }
  function resultVsOf(m) {
    const [a, b] = m.score;
    if (m.pens && a === b) return `${resultPhraseOf(m)} with`;
    return a > b ? `${resultPhraseOf(m)} against` : a < b ? `${resultPhraseOf(m)} to` : `${resultPhraseOf(m)} with`;
  }
  function homeAway(m, clubShort) {
    const pens = m.pens ? m.home ? [m.pens[0], m.pens[1]] : [m.pens[1], m.pens[0]] : null;
    return m.home ? { home: clubShort, away: m.opponent, hs: m.score[0], as: m.score[1], pens } : { home: m.opponent, away: clubShort, hs: m.score[1], as: m.score[0], pens };
  }
  function fixtureText(m, clubShort) {
    const h = homeAway(m, clubShort);
    return `${h.home} ${h.hs}-${h.as} ${h.away}${h.pens ? ` (${h.pens[0]}-${h.pens[1]} on penalties)` : ""}`;
  }
  function minutePhase(x, extraTime = false) {
    const min = x != null && typeof x === "object" ? x.min : x;
    const added = x != null && typeof x === "object" ? x.added || 0 : 0;
    if (min == null) return null;
    if (added) {
      const base = min - added;
      return base <= 45 ? "ht-stoppage" : base <= 90 ? "stoppage" : "extra";
    }
    if (min > 90) return extraTime ? "extra" : "stoppage";
    return min <= 1 ? "first" : "normal";
  }
  function minuteText(x, extraTime = false) {
    const min = x != null && typeof x === "object" ? x.min : x;
    switch (minutePhase(x, extraTime)) {
      case null:
        return "in this game";
      case "stoppage":
        return "in stoppage time";
      case "ht-stoppage":
        return "just before half-time";
      case "extra":
        return "in extra time";
      case "first":
        return "inside the first minute";
      default:
        return `${min} minutes in`;
    }
  }
  function ageYD(age) {
    if (!age) return "";
    return `${age.years} years and ${age.days} day${age.days === 1 ? "" : "s"}`;
  }
  var THE_NATIONS = /* @__PURE__ */ new Set(["Dominican Republic", "United States", "Netherlands", "Czech Republic", "Ivory Coast", "Republic of Ireland", "Central African Republic", "Gambia", "Philippines", "United Arab Emirates", "Democratic Republic of the Congo"]);
  var nationThe = (name) => THE_NATIONS.has(name) ? `the ${name}` : name;
  function nationalTeam(nation) {
    return { id: `nt-${nation.id}`, name: nation.name, short: nation.name, league: "intl", tier: "mid", national: true, custom: true };
  }
  var minutesText = (n) => `${n} minute${n === 1 ? "" : "s"}`;
  function seasonNumbers(st, group = "att") {
    const n = (k, one, many) => st[k] === 0 ? `no ${many}` : `${st[k]} ${st[k] === 1 ? one : many}`;
    const games = `in ${st.apps} game${st.apps === 1 ? "" : "s"}`;
    const cs = !st.cleanSheets && st.shortCleanSheets ? minutesText(st.minutes) : n("cleanSheets", "clean sheet", "clean sheets");
    if (group === "gk") return `${listJoin([cs, st.goals ? n("goals", "goal", "goals") : "", st.assists ? n("assists", "assist", "assists") : ""])} ${games}`;
    if (!st.goals && !st.assists) return group === "def" ? `${cs} ${games}` : `no goals or assists ${games}`;
    return `${n("goals", "goal", "goals")} and ${n("assists", "assist", "assists")} ${games}`;
  }
  var SAGA_VERB = { interest: "are interested in", bid: "have made a bid for", rejected: "have had a bid turned down for", accepted: "have had a bid accepted for" };
  function matchVars(state, m, x) {
    const { club: club2, history, seasonMatches, age, nation, stories = [], eco } = x;
    const pr = pronouns(state);
    const res = result(m);
    const st = computeStats(seasonMatches.filter((s) => s.played));
    const lgMatches = seasonMatches.filter((s) => s.played && s.comp === "league");
    const lgStats = computeStats(lgMatches);
    const recent = history.filter((h) => h.played).slice(-5);
    const recentG = recent.reduce((t, h) => t + h.goals.length, 0);
    const recentA = recent.reduce((t, h) => t + h.assists.length, 0);
    const recentCS = recent.filter(isCleanSheet).length;
    const recentShortCS = recent.filter((h) => h.score[1] === 0 && h.minutes < 60).length;
    const recentMinutes = recent.reduce((t, h) => t + (h.minutes || 0), 0);
    const group = roleGroup(m.position || state.player.position);
    const sn = seasonNumbers(st, group);
    const surname = mediaName(state);
    const pl = perfLine(m);
    const sl = statLine(m);
    const story = (t) => stories.find((s) => s.type === t);
    const drought = story("drought");
    const newClub = story("new-club");
    const saga = story("transfer-saga");
    const rec = story("record-age");
    const ci = compInfo(m);
    const callups = x.callups || 0;
    const v = {
      ...pr,
      name: state.player.name,
      surname,
      first: firstNameOf(state),
      // At internationals {club} is the national team, in running text ("the Dominican Republic").
      club: club2.national ? nationThe(club2.name) : club2.short,
      Club: cap(club2.national ? nationThe(club2.name) : club2.short),
      clubFull: club2.name,
      // The team as a plain name before a noun, with no article: "the {side} fans" reads
      // "the Dominican Republic fans", where {club} would double the article.
      side: club2.national ? club2.name : club2.short,
      opp: m.opponent,
      comp: compIn(m, club2),
      stage: m.stage || "",
      score: scoreText(m),
      fixture: fixtureText(m, club2.short),
      resultPhrase: resultPhraseOf(m),
      resultVs: resultVsOf(m),
      pens: pensText(m),
      resultWord: res === "W" ? "won" : res === "D" ? "drew" : "lost",
      goals: m.goals.length,
      goalsWord: goalsWord(m.goals.length),
      GoalsWord: cap(goalsWord(m.goals.length)),
      assists: m.assists.length,
      minutes: m.minutes,
      rating: m.rating != null ? m.rating.toFixed(1) : "",
      perfLine: pl,
      PerfLine: cap(pl),
      statLine: sl,
      StatLine: cap(sl),
      typesLine: typesLine(m),
      age: age ? age.years : "",
      ageYears: age ? age.years : "",
      ageYD: ageYD(age),
      seasonGoals: st.goals,
      seasonAssists: st.assists,
      seasonApps: st.apps,
      seasonGoalsText: st.goals === 0 ? "no goals" : `${st.goals} goal${st.goals === 1 ? "" : "s"}`,
      seasonAppsText: `${st.apps} game${st.apps === 1 ? "" : "s"}`,
      seasonLine: `${sn} this season`,
      SeasonLine: cap(`${sn} this season`),
      seasonNumbers: sn,
      seasonCleanSheets: st.cleanSheets,
      seasonSaves: st.saves,
      group,
      aAge: age ? `${aOrAn(age.years)} ${age.years}-year-old` : "a young player",
      leagueLine: lgStats.apps ? `In the league ${surname} has ${lgStats.goals} goal${lgStats.goals === 1 ? "" : "s"} in ${lgStats.apps} game${lgStats.apps === 1 ? "" : "s"}` : `${surname} has barely played in the league`,
      formLine: (() => {
        const games = `in ${recent.length} game${recent.length === 1 ? "" : "s"}`;
        const cs = !recentCS && recentShortCS ? minutesText(recentMinutes) : `${recentCS ? recentCS : "no"} clean sheet${recentCS === 1 ? "" : "s"}`;
        if (group === "gk" || group === "def" && !recentG && !recentA) return `${cs} ${games}`;
        if (!recentG && !recentA) return `no goals or assists ${games}`;
        return `${recentG ? recentG : "no"} goal${recentG === 1 ? "" : "s"} and ${recentA ? recentA : "no"} assist${recentA === 1 ? "" : "s"} ${games}`;
      })(),
      nation: nation.name,
      demonym: nation.demonym,
      nationLine: callups ? `a ${nation.demonym} international` : `from ${nationThe(nation.name)}`,
      position: positionLabel(m.position || state.player.position).toLowerCase(),
      droughtN: drought ? drought.facts.matches : "",
      newClubGames: newClub ? newClub.facts.games : "",
      newClubGamesText: newClub ? `${numWord(newClub.facts.games)} game${newClub.facts.games === 1 ? "" : "s"}` : "",
      NewClubGamesText: newClub ? cap(`${numWord(newClub.facts.games)} game${newClub.facts.games === 1 ? "" : "s"}`) : "",
      transferLine: saga ? `${saga.facts.club} ${SAGA_VERB[saga.facts.status] || SAGA_VERB.interest} ${surname}` : "",
      recordLine: rec ? recordLine(rec, surname, pr) : "",
      nextHint: "next time out",
      seasonStart: "a name few people knew",
      matchName: `${homeAway(m, club2.short).home} v ${homeAway(m, club2.short).away}`,
      htScore: m.ht ? (() => {
        const h = homeAway(m, club2.short);
        return m.home ? `${h.home} ${m.ht[0]}-${m.ht[1]} ${h.away}` : `${h.home} ${m.ht[1]}-${m.ht[0]} ${h.away}`;
      })() : "",
      fixtureDe: (() => {
        const h = homeAway(m, club2.short);
        return `${h.home} - ${h.away} ${h.hs}:${h.as}`;
      })(),
      fixtureIt: (() => {
        const h = homeAway(m, club2.short);
        return `${h.home}-${h.away} ${h.hs}-${h.as}`;
      })(),
      nationThe: nationThe(nation.name),
      NationThe: cap(nationThe(nation.name)),
      playerClub: x.playerClub ? x.playerClub.short : club2.short,
      htPhrase: m.ht ? m.ht[0] > m.ht[1] ? `lead ${m.ht[0]}-${m.ht[1]}` : m.ht[0] < m.ht[1] ? `trail ${m.ht[0]}-${m.ht[1]}` : `are level at ${m.ht[0]}-${m.ht[1]}` : "at the break",
      competition: compTitle(m, club2),
      league: league(club2.league).name,
      stageName: eco ? eco.stage : ""
    };
    return v;
  }
  function recordLine(rec, surname, pr) {
    const age = rec.facts.age;
    const raul = REG.benchmarks.uclHatTricks.find((b) => b.id === "raul");
    const rooney = REG.benchmarks.uclHatTricks.find((b) => b.id === "rooney");
    const you = `${surname} is ${ageYD(age)} old.`;
    if (rec.facts.youngest) {
      return `The youngest Champions League hat-trick in the record books belonged to Raúl: 18 years and 113 days, in 1995. ${you} In this career, that record has just gone.`;
    }
    if (rec.facts.beats.length) {
      const names = rec.facts.beats.map((id) => REG.benchmarks.uclHatTricks.find((b) => b.id === id)).filter(Boolean);
      const list = listJoin(names.map((b) => `${b.name} (${b.days != null ? `${b.years} years ${b.days} days` : `aged ${b.years}`})`));
      return `${you} That is younger than ${list} were for their Champions League hat-tricks. Raúl still holds the record at 18 years and 113 days.`;
    }
    if (rec.facts.debut) return `${you} A hat-trick on Champions League debut puts ${pr.him} alongside Wayne Rooney (18 years 340 days, 2004) and Erling Haaland (19, 2019), who both did it.`;
    return `${you} The youngest Champions League hat-trick is still Raúl's: 18 years and 113 days, in 1995.`;
  }

  // src/engine/labels.js
  var FACT = "REAL-WORLD FACT";
  var SIM = "CAREER SIMULATION";
  var RUMOR = "UNVERIFIED RUMOR";
  var ACCOUNT_FICTIONAL = "Fictional account";
  var ACCOUNT_SIM_POST = "Simulated post";
  var ACCOUNT_PLAYER = "Your account";
  var ACCOUNT_SIM_THREAD = "Simulated thread";
  var SIM_BROADCAST_NOTE = "Simulated broadcast. Real presenters and pundits appear in a fictional episode built from your career; nothing here was said on air.";
  var SIM_INTERVIEW_NOTE = "Simulated interview. The interviewer is real; the questions are written for your career and were never asked.";
  var SIM_INTERVIEW_NOTE_UNNAMED = "Simulated interview. The questions are written for your career; no real reporter is named.";
  var SIM_LIVE_NOTE = "Simulated interview. Claude wrote the questions live from your career, and the answers are your own words. No real reporter asked these questions.";
  var SIM_PANEL_NOTE = "Simulated broadcast. The UCL Today desk is real; this conversation was written for your career and never happened on air.";
  var SIM_PANEL_LIVE_NOTE = "Simulated broadcast. Claude wrote the desk's questions live from your career, and the answers are your own words. Nothing here was said on air.";
  var SIM_ARTICLE_NOTE = "Simulated article. Not written or published by the outlet or the named journalist.";
  var ILLUSTRATIVE_NOTE = "Illustrative graphic: not match footage or tracking data.";

  // src/engine/interviews.js
  var TONES = {
    humble: { label: "Humble", effects: { sentiment: 0.02, rep: 0.2 } },
    team: { label: "Team first", effects: { sentiment: 0.015 } },
    confident: { label: "Confident", effects: { fame: 0.25, sentiment: 5e-3, controversy: 0.02 } },
    honest: { label: "Honest", effects: { rep: 0.25, sentiment: 0.01 } },
    deflect: { label: "Keep it short", effects: {} },
    fiery: { label: "Fire back", effects: { fame: 0.6, controversy: 0.12, rep: -0.2, sentiment: -0.01 } },
    walk: { label: "Walk through without stopping", effects: { sentiment: -0.02 } },
    // Naming a favourite on the UCL Today desk: a bit of fun, no effect.
    pick: { label: "Your pick", effects: {} }
  };
  var NIGHT_CAP = { sentiment: [-0.05, 0.04], fame: [-0.5, 0.8], rep: [-0.5, 0.5], controversy: [-0.1, 0.2] };
  var LIVE_TONES = ["humble", "team", "confident", "honest", "deflect", "fiery"];
  var WALK_RATED = ["fair", "provocative", "silly"];
  var END_HOW = ["natural", "player", "walkout", "officer"];
  var TAG = /^[A-Z]{3,8}$/;
  var LIVE_MAX_TURNS = 16;
  var DESK_TAGS = { KATE: "kate-scott", THIERRY: "thierry-henry", JAMIE: "jamie-carragher", MICAH: "micah-richards", PETER: "peter-schmeichel" };
  var PANEL_PICKS = [...Object.keys(DESK_TAGS), "ALL"];
  function opt(id, tone, text) {
    return { id, tone, text, effects: TONES[tone].effects };
  }
  var Q = {
    bigWin: [
      ["What does a night like this mean to you?", [
        ["humble", "It means a lot, but it is for the whole team. My teammates made it easy for me tonight."],
        ["confident", "I knew before the game I would get chances. When they come, I take them.", "scored"],
        ["confident", "I felt sharp from the warm-up. I knew they would test me, and I was ready.", "gk"],
        ["confident", "I wanted the ball in every big moment tonight. That is the player I want to be.", ["notgk", "nogoal"]],
        ["honest", "Honestly, I am still taking it in. I have dreamed about nights like this since I was a kid."],
        ["deflect", "I am happy we won. Now we go again.", "win"],
        ["deflect", "I am happy with my own game. The result could have been better.", "notwin"]
      ]],
      ["Talk us through the goals.", [
        ["humble", "The movement was the team's work. I was just at the end of it."],
        ["confident", "I watched how their centre-backs stepped up. I knew the space would be there behind them.", "attacking"],
        ["confident", "I knew I could win the ball in the air at set pieces. Tonight they went in.", "back"],
        ["honest", "The first one I meant. The second one, I will be honest, I just hit it and hoped."],
        ["deflect", "I will watch them back tonight. Right now I just want to enjoy it with the team."]
      ], "goals2"],
      ["Talk us through the goal.", [
        ["humble", "The move was the team's work. I was just at the end of it."],
        ["confident", "I had seen the space earlier in the game. When it opened again, I knew where to be."],
        ["honest", "I just hit it and hoped, if I am honest. Sometimes that is football."],
        ["deflect", "I will watch it back tonight. Right now I just want to enjoy it with the team."]
      ], ["goal1", "notpen"]],
      ["You took the penalty. What goes through your mind?", [
        ["confident", "Nothing. I picked my spot before I put the ball down."],
        ["honest", "Nerves, if I am honest. You never feel completely calm."],
        ["humble", "The team won the penalty. I just had to finish the job."],
        ["deflect", "It went in. That is what matters."]
      ], ["goal1", "pen"]],
      ["When did you feel it was going to be your night?", [
        ["honest", "After the first one, everything felt a bit easier. That does not happen often.", "scored"],
        ["honest", "After my first save. When the first one goes well, the game comes to you.", "gk"],
        ["honest", "After my first few touches. Everything felt easy, and that does not happen often.", ["notgk", "nogoal"]],
        ["humble", "I never think like that. You can play well for an hour and still lose."],
        ["confident", "From the warm-up. I felt sharp."]
      ], "good"],
      ["How much of tonight comes from the work nobody sees?", [
        ["humble", "All of it. The staff do so much that people never see."],
        ["honest", "A lot. I stayed behind after training this week to work on my finishing.", "scored"],
        ["honest", "A lot. I stayed behind after training this week with the goalkeeping coach.", "gk"],
        ["honest", "A lot. I stayed behind after training this week to work on the details.", ["notgk", "nogoal"]],
        ["deflect", "We work every day. Tonight it showed."]
      ]],
      ["Talk us through the big save.", [
        ["humble", "The defenders did the hard work. I just had to stay big and stay on my feet."],
        ["confident", "I had studied where their forwards like to finish. I trusted it."],
        ["honest", "There was a bit of luck in it too. You need that as a goalkeeper."],
        ["deflect", "It is my job. I will watch it back tomorrow."]
      ], ["gk", "saves3"]],
      ["What does a clean sheet on a night like this mean to you?", [
        ["team", "It belongs to the whole team. Everyone defended, from the front to the back."],
        ["confident", "That is what I am here for. I want one every game."],
        ["honest", "People notice the goals, but for me a clean sheet is the best part of the night."],
        ["deflect", "Good for the team. Next game."]
      ], ["back", "cs"]],
      ["What will you do with the match ball?", [
        ["honest", "It is going to my mum. She has been waiting for this longer than me."],
        ["humble", "I will get the boys to sign it. It belongs to them too."],
        ["deflect", "I have not thought about it yet."]
      ], "hat"],
      ["You were involved in almost everything tonight. Where does that come from?", [
        ["humble", "The team found me in good positions. I tried to give the ball back in better ones."],
        ["confident", "I want the ball in the big moments. Tonight it went my way."],
        ["honest", "It was one of those nights when everything feels easy. They do not happen often."]
      ], ["nogoal", "notgk"]]
    ],
    win: [
      ["A good result. How did you feel out there?", [
        ["team", "We were together from the first minute. That is what I am proudest of."],
        ["honest", "I felt good, but I know I can do more. I want more from myself."],
        ["deflect", "Three points, that is what matters.", "points"],
        ["deflect", "We won. That is what matters.", "notpoints"]
      ]]
    ],
    loss: [
      ["A tough night. What went wrong?", [
        ["honest", "We were not good enough, and I include myself in that. I have to do more."],
        ["team", "We win together and we lose together. We will look at it and come back stronger."],
        ["deflect", "It is too early to say. We need to look at it calmly."],
        ["fiery", "I am angry. That cannot happen again, and I will say it inside the dressing room too."]
      ]]
    ],
    lossScored: [
      ["You scored, but it was not enough. How do you feel?", [
        ["team", "The goal means nothing if we lose. I would swap it for a point."],
        ["honest", "Mixed. Happy to score, but we gave them too much."],
        ["deflect", "Disappointed. That is all."]
      ]]
    ],
    draw: [
      ["Do you see that as a point gained or two dropped?", [
        ["honest", "Two dropped. We had the chances to win it."],
        ["team", "We showed character. A point away from home is not nothing.", "away"],
        ["team", "We showed character and kept going until the end.", "home"],
        ["deflect", "We take the point and move on."]
      ], "points"],
      ["It is level. How do you see the tie now?", [
        ["honest", "It is open. We had the chances to take a lead into the next game."],
        ["team", "We showed character. There is still everything to play for."],
        ["deflect", "Nothing is decided. We go again."]
      ], "tie"],
      ["A draw tonight. What did you take from the game?", [
        ["honest", "Useful minutes. We know what we need to work on."],
        ["team", "Good work from everyone. That is what these games are for."],
        ["deflect", "It was a good test."]
      ], "friendly"]
    ],
    pundits: [
      ["Some of the pundits have questioned whether you are ready for this level. What do you say to that?", [
        ["humble", "They are entitled to their opinion. I just try to improve every day."],
        ["confident", "I think tonight answered that.", "good"],
        ["confident", "One game does not change what I can do. Judge me at the end of the season.", "poor"],
        ["honest", "It is fair to ask questions. I am young, I still have a lot to learn.", "young"],
        ["honest", "It is fair to ask questions. I know what I can do, and I keep working.", "notyoung"],
        ["fiery", "Some of them have made up their minds already. I play for my coach and my teammates, not for them."]
      ]]
    ],
    hype: [
      ["There is a lot of attention on you right now. How do you handle it?", [
        ["humble", "I try not to read too much. My family keeps me grounded."],
        ["honest", "It is new for me, I will not lie. Sometimes it is a lot."],
        ["confident", "I enjoy it. Pressure means people expect things from you, and I expect things from myself."],
        ["deflect", "I focus on football. The rest is noise."]
      ]]
    ],
    record: [
      ["Your age has come up a lot tonight. Do records matter to you?", [
        ["humble", "It is nice, but records are for later. I want to win things with this club."],
        ["confident", "Of course they matter. I want to break as many as I can."],
        ["honest", "I did not even know until someone told me after the game. It is a bit surreal."]
      ]]
    ],
    transfer: [
      ["There has been a lot of talk about your future. Are you staying?", [
        ["deflect", "I have a contract here and I am focused on this season."],
        ["honest", "It is flattering when big clubs talk about you. But right now I am here and happy."],
        ["confident", "I want to play at the very top. That is no secret."],
        ["team", "My head is here, with my teammates. My agent deals with everything else."]
      ]]
    ],
    nation: [
      ["People back home are following every game. What does that mean to you?", [
        ["humble", "It means everything. I hope young kids back home see that it is possible."],
        ["honest", "I feel it. Every message from home gives me energy."],
        ["confident", "I want to put my country on the map in this sport."]
      ]]
    ],
    // A short run off the bench with no goal or assist.
    cameo: [
      ["You came on late. What did you want to bring to the game?", [
        ["team", "Energy and pressing. The coach wanted fresh legs, and I tried to give that."],
        ["honest", "I wanted to make an impact and I did not manage it. I will keep pushing for minutes."],
        ["deflect", "Whatever the coach asks for. I am ready whenever I am needed."]
      ]],
      ["How hard is it to come into a game with so little time left?", [
        ["honest", "It is hard, you have to be switched on from the first touch. But it is part of the job."],
        ["humble", "Every minute is a chance. I just want to help whenever the coach calls on me."],
        ["confident", "I want to play more, and I think I showed in those minutes that I can."]
      ]]
    ],
    quiet: [
      ["It was a quieter night for you. How do you assess your own game?", [
        ["honest", "Not my best. I know it, and I will work to change it."],
        ["team", "My job tonight was to help the team in different ways. I tried to do that."],
        ["deflect", "Some games are like that. Next one."]
      ]]
    ],
    newClub: [
      ["How are you settling in at your new club?", [
        ["humble", "Everyone has been welcoming. I am still learning how we play."],
        ["confident", "I feel at home already. I came here to win."],
        ["honest", "It is a big change, a new city, a new language at times. But I am enjoying it."]
      ]]
    ],
    preview: [
      ["How are you feeling ahead of tomorrow?", [
        ["confident", "Good. These are the games you want to play in."],
        ["humble", "We respect them a lot. We have prepared well and we are ready."],
        ["deflect", "Like any other game. We prepare the same way."]
      ]],
      ["What do you expect from their defence?", [
        ["honest", "They are very organised. We will need patience, and I will need to be clinical when the chance comes."],
        ["confident", "Every defence has spaces. We have studied where theirs are."],
        ["deflect", "You will see tomorrow."]
      ], "att"],
      ["What do you expect from their attack?", [
        ["honest", "They have players who can hurt you in one moment. We have to stay concentrated for the whole game."],
        ["confident", "We know their patterns. If we do our jobs, they will not get much."],
        ["deflect", "You will see tomorrow."]
      ], "notatt"]
    ],
    // Written-press fallbacks, for when the night's main questions were already asked on TV.
    press: [
      ["What did the coach tell you before the game?", [
        ["team", "To be brave and keep it simple. We did that for long spells."],
        ["honest", "To be patient. I was not always patient, but I tried."],
        ["deflect", "That stays in the dressing room."]
      ]],
      ["What is next for you and the team?", [
        ["team", "The next game. That is how we think here."],
        ["confident", "Winning things. That is why we are all here."],
        ["deflect", "Rest, recover, go again."]
      ]],
      ["How is your relationship with the fans here?", [
        ["humble", "They have been incredible with me from day one. I want to give them more nights like this.", "good"],
        ["humble", "They have been patient with me. I owe them better than tonight.", "poor"],
        ["honest", "They are demanding, and that is fair. It pushes me."],
        ["deflect", "I just want to make them happy."]
      ]]
    ],
    // After a walk-out or answers that made headlines at a recent game (engine/fallout.js).
    falloutWalk: [
      ["You walked out of an interview after your last game. What happened?", [
        ["honest", "I was frustrated and I let it show. I should have stayed and answered."],
        ["humble", "I owe the reporters an apology. It was not my best moment."],
        ["fiery", "I did not like the question. I would do the same again."],
        ["deflect", "That is in the past. I am here to talk about this game."]
      ]]
    ],
    falloutReply: [
      ["Your reply to a fan online made a lot of headlines. Do you regret it?", [
        ["honest", "I should not have replied like that. The frustration was real, but the words were wrong."],
        ["humble", "Yes. I reacted when I should have put the phone down. Lesson learned."],
        ["fiery", "No. People say what they want to me every day. Sometimes I answer."],
        ["deflect", "I am staying off my phone for a while. My football can do the talking."]
      ]]
    ],
    falloutQuote: [
      ["What you said after your last game made a lot of headlines. Do you regret it?", [
        ["honest", "Maybe the words were wrong, but the feeling was real."],
        ["humble", "Yes. I said things in the heat of the moment that should have stayed inside the dressing room."],
        ["fiery", "No. I meant every word."],
        ["deflect", "I said what I had to say. Now I let my football do the talking."]
      ]]
    ],
    // UCL Today: the desk talks to the player after a big night (panelChat below). Each bank is
    // one panellist's kind of question: the host's welcome and goodbye, the technician's detail,
    // the sceptic's challenge. Light and professional, as the real desk is with its guests.
    panelOpen: [
      ["Welcome to the desk. What a night. How are you feeling?", [
        ["humble", "Tired, happy and a bit overwhelmed. Thank you for having me."],
        ["confident", "Like I could play another ninety minutes. Nights like this are why I play."],
        ["honest", "Honestly, my legs are gone. But it is the best kind of tired."],
        ["deflect", "Good, good. Happy with the win.", "win"],
        ["deflect", "Good. Happy with my own game, less with the result.", "notwin"]
      ]],
      ["You have come straight from the pitch to join us. Have you had a chance to take it in?", [
        ["honest", "Not really. My phone has not stopped buzzing and I have not dared to look at it."],
        ["humble", "Not yet. I just want to get back in there and celebrate with the boys.", "win"],
        ["humble", "Not yet. Right now I am thinking about what we could have done better as a team.", "notwin"],
        ["confident", "I took it in out there. That is where I enjoy it most."]
      ]]
    ],
    panelTech: [
      ["Talk me through the goal. What did you see before you shot?", [
        ["confident", "I saw the keeper shift his weight early, so I went the other way."],
        ["honest", "Not much, honestly. I just knew I had to hit the target."],
        ["humble", "I saw my teammate's run first. The defender followed him and the space opened for me."]
      ], ["goal1", "notpen"]],
      ["The penalty: did you know where it was going before you put the ball down?", [
        ["confident", "Before I even picked the ball up. I never change my mind."],
        ["honest", "I changed my mind twice on the walk up. Do not tell the keeper."],
        ["deflect", "I will keep that one to myself. I might need it again."]
      ], ["goal1", "pen"]],
      ["You scored more than once tonight. Which one did you enjoy most?", [
        ["honest", "The first, because it settled my nerves."],
        ["confident", "The last one. I had pictured that one before the game."],
        ["humble", "None of them on their own. The win is what I will remember.", "win"],
        ["humble", "None of them, honestly. I would swap them all for a better result.", "notwin"]
      ], "goals2"],
      ["What were you looking for when you dropped into those pockets between the lines?", [
        ["confident", "Their midfielders were slow to turn. Every time I got there, I knew I could face forward."],
        ["honest", "Time on the ball. When I get it there, I can hurt teams."],
        ["team", "The coach asked me to link the play. That is where the team needed me."]
      ], ["attacking", "nogoal"]],
      ["You read the game so well tonight. What were you watching for?", [
        ["confident", "Their striker likes to drift onto the shoulder. I stayed a step ahead of him all night."],
        ["honest", "The runners from midfield, mostly. They are the ones who hurt you."],
        ["team", "We defended as a unit. My job was easy with the players around me."]
      ], "def"],
      ["Talk me through your best save. Were you guessing?", [
        ["confident", "No guessing. I had studied where he likes to finish."],
        ["honest", "A little bit, yes. Sometimes a goalkeeper needs the luck."],
        ["humble", "The defenders made him shoot from a hard angle. I just had to stay big."]
      ], "gk"]
    ],
    panelChallenge: [
      ["Where can you still get better? Be honest with us.", [
        ["honest", "My decisions in the final third. I still rush things.", "attacking"],
        ["honest", "My passing out from the back. I still play it safe too often.", "back"],
        ["humble", "Everywhere. I am a long way from where I want to be."],
        ["confident", "Doing this every week. If I do, nobody will stop us."],
        ["deflect", "I will leave that to the coach."]
      ]],
      ["I was not sure about you at the start of the season. Have I got it wrong?", [
        ["confident", "You have. But I like proving people wrong."],
        ["humble", "You were right to wait. One night does not make a season."],
        ["honest", "Maybe you were right back then. I have worked hard since."],
        ["fiery", "You should watch more of our games."]
      ]],
      ["There was a spell in the second half when you went quiet. What happened there?", [
        ["honest", "I ran out of legs for ten minutes. It happens."],
        ["team", "We changed shape and I had a different job for a while."],
        ["fiery", "Quiet? I was still the best player on the pitch."],
        ["deflect", "We won the game. That is what matters.", "win"]
      ], "notgk"]
    ],
    panelClose: [
      ["Before we let you go, a message for the fans who travelled tonight?", [
        ["humble", "Thank you. We heard you the whole game."],
        ["confident", "Keep coming. There are more nights like this ahead."],
        ["team", "This one is for you. We felt you behind us.", "win"],
        ["team", "We owe you one. We will make it up to you.", "notwin"]
      ], "away"],
      ["Before we let you go, what do you want to say to the fans tonight?", [
        ["humble", "Thank you. The noise in there tonight was something else."],
        ["confident", "Get used to it. There are more nights like this ahead."],
        ["team", "This one is for you. We felt you behind us.", "win"],
        ["team", "We owe you one. We will make it up to you.", "notwin"]
      ], "home"]
    ],
    featureBackground: [
      ["Take us back to the beginning. When did you first believe you could play at this level?", [
        ["honest", "Honestly? Not until quite recently. There were years I was not sure it would happen."],
        ["humble", "I never thought about levels. I just loved playing, and the people around me pushed me."],
        ["confident", "Since I was a kid. I always believed. Maybe I was the only one."]
      ]],
      ["What is the hardest part of the life you have now?", [
        ["honest", "Being away from family. People see the games, not the quiet evenings."],
        ["humble", "Nothing is hard compared to what my family did for me to get here."],
        ["deflect", "Football is a privilege. I do not complain."]
      ]]
    ]
  };
  var TOPIC_KEYS = /* @__PURE__ */ new Set(["pundits", "nation", "hype", "transfer", "newClub", "record", "falloutWalk", "falloutQuote", "falloutReply"]);
  function fits(when, cx) {
    if (!when || !cx) return true;
    if (Array.isArray(when)) return when.every((w) => fits(w, cx));
    switch (when) {
      case "goals2":
        return cx.goals >= 2;
      case "hat":
        return cx.goals >= 3;
      case "goal1":
        return cx.goals === 1;
      case "scored":
        return cx.goals >= 1;
      case "nogoal":
        return cx.goals === 0;
      case "pen":
        return !!cx.pen;
      case "notpen":
        return !cx.pen;
      case "good":
        return cx.good;
      case "poor":
        return !cx.good;
      case "att":
        return cx.att;
      case "notatt":
        return !cx.att;
      case "attacking":
        return !!cx.attacking;
      case "gk":
        return !!cx.gk;
      case "notgk":
        return !cx.gk;
      case "def":
        return !!cx.def;
      case "back":
        return !!(cx.gk || cx.def);
      case "cs":
        return !!cx.cs;
      case "saves3":
        return (cx.saves || 0) >= 3;
      case "win":
        return cx.res === "W";
      case "notwin":
        return cx.res !== "W";
      case "points":
        return !!cx.points;
      case "notpoints":
        return !cx.points;
      case "tie":
        return !cx.points && !cx.friendly;
      case "friendly":
        return !!cx.friendly;
      case "home":
        return !!cx.home;
      case "away":
        return !cx.home;
      case "young":
        return !!cx.young;
      case "notyoung":
        return !cx.young;
      default:
        return true;
    }
  }
  function nightCx(state, m, extra = {}) {
    const group = roleGroup(m.position || state.player.position);
    const ci = compInfo(m);
    const age = ageAt(state, m.date)?.years;
    return {
      goals: m.goals.length,
      assists: m.assists.length,
      good: true,
      att: group === "att",
      attacking: group === "att" || group === "mid",
      gk: group === "gk",
      def: group === "def",
      cs: isCleanSheet(m),
      saves: m.saves ?? 0,
      pen: m.goals.length > 0 && m.goals.every((g) => g.type === "penalty"),
      res: m.played ? result(m) : null,
      points: isPointsGame(m),
      friendly: ci.type === "friendly" || ci.type === "intl-friendly",
      home: !!m.home,
      young: age != null && age <= 23,
      ...extra
    };
  }
  function buildQuestions(key, rng, n = 2, cx = null, asked = null) {
    const bank = (Q[key] || []).filter(([text, , when]) => fits(when, cx) && !(asked && asked.has(`${key}-${hashQ(text)}`)));
    return rng.sample(bank, Math.min(n, bank.length)).map(([text, answers]) => ({
      id: `${key}-${hashQ(text)}`,
      text,
      options: answers.filter(([, , when]) => fits(when, cx)).map(([tone, t]) => opt(`${tone}-${hashQ(t)}`, tone, t))
    }));
  }
  function hashQ(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) >>> 0;
    return h.toString(36).slice(0, 5);
  }
  function pickInterviewer(rng, ids) {
    const ok = ids.filter((id) => canAppear(id, "interviewer"));
    return ok.length ? rng.pick(ok) : null;
  }
  function matchInterviews(ctx) {
    const { state, m, eco, stories, fsAfter, bundleId } = ctx;
    const out = [];
    if (!m.played) return out;
    const ci = compInfo(m);
    const res = result(m);
    const decisive = isDecisive(m);
    const stage = stageOf(fsAfter.fame).id;
    const g = m.goals.length;
    const has = (t) => stories.some((s) => s.type === t);
    const goodNight = g >= 2 || g >= 1 && m.assists.length >= 1 || (m.rating ?? 0) >= 8.3 || m.motm;
    const cameo = !m.started && (m.minutes || 0) < 30 && !g && !m.assists.length;
    const contextKeys = () => {
      if (cameo) return res === "L" ? ["cameo", "loss"] : ["cameo"];
      if (res === "L") return g ? ["lossScored", "loss"] : ["loss"];
      if (goodNight) return ["bigWin"];
      if (res === "D") return ["draw"];
      if ((m.rating ?? 6.5) < 6.4 && !g && !m.assists.length) return ["quiet"];
      return ["win"];
    };
    const extraKeys = () => {
      const ks = [];
      if (has("record-age")) ks.push("record");
      if (has("overhyped") || ctx.openDoubts > 0) ks.push("pundits");
      if (has("transfer-saga")) ks.push("transfer");
      if (has("new-club")) ks.push("newClub");
      if (has("national-wave") || eco.nation.depth >= 0.85 && stage >= 2) ks.push("nation");
      if (stage >= 3 && has("breakout")) ks.push("hype");
      return ks;
    };
    const cx = nightCx(state, m, { good: goodNight || res === "W" });
    const asked = new Set(ctx.recentAsked || []);
    const assemble = (kind, base, pre = []) => {
      const id = `${bundleId}:${kind}`;
      const qr = rngFor(state.seed, id, "questions");
      const keys = [...contextKeys(), ...extraKeys()];
      const max = kind === "mixed" ? 3 : 2;
      const qs = [];
      const take = (k, n) => {
        const got = buildQuestions(k, qr, n, cx, asked);
        got.forEach((q) => asked.add(q.id));
        qs.push(...got);
      };
      const fb = falloutKey(ctx.recentFallout);
      take(keys[0], keys[0] === "bigWin" && !fb ? 2 : 1);
      if (fb) take(fb, 1);
      for (const k of keys.slice(1)) {
        if (qs.length >= max) break;
        take(k, 1);
      }
      if (qs.length < 2 && keys[0] === "bigWin") take("bigWin", 2 - qs.length);
      if (qs.length < 2 && res === "W" && keys[0] !== "bigWin" && keys[0] !== "cameo") take("win", 1);
      if (!qs.length) take(keys[0], 1);
      if (!qs.length) take("press", 1);
      return finalize(state, { id, matchId: m.id, kind, questions: [...pre, ...qs.slice(0, max)], ...base });
    };
    if (ci.isUCL && (decisive || m.motm)) {
      const rh = mainRightsHolder(eco);
      let interviewer = null;
      let outletId = rh.outlet ? rh.outlet.id : null;
      let outletName = rh.name;
      if (outletId === "tnt-sports" && m.broadcaster === "amazon-prime") {
        outletId = "amazon-prime";
        outletName = outlet("amazon-prime").name;
      }
      if (outletId) interviewer = pickInterviewer(rngFor(state.seed, bundleId, "superflash-who"), interviewersFor(outletId).filter((p) => person(p).sim.voice === "pitchside" || person(p).category === "broadcast_reporter"));
      out.push(assemble("superflash", {
        title: "Super-flash interview, pitch-side",
        outlet: outletId,
        outletName,
        interviewer,
        interviewerLabel: interviewer ? null : `${outletName} pitch-side reporter (no individual reporter verified, so unnamed)`,
        phase: "after",
        at: 2,
        rel: "ft",
        access: "UEFA rules: a player with a decisive influence on the result gives at least one super-flash interview to the main rights holder of the club's country.",
        sources: ["uefa-art80", "yahoo-ucl-tv-2627"]
      }));
    }
    if (ci.isUCL && (m.motm || decisive && stage >= 2 || has("record-age"))) {
      const cbs = pickInterviewer(rngFor(state.seed, bundleId, "cbs-who"), ["nico-cantor"]);
      out.push(assemble("flash", {
        title: "Flash interview for CBS Sports (UCL Today)",
        outlet: "cbs-sports",
        outletName: "CBS Sports",
        interviewer: cbs,
        interviewerLabel: cbs ? null : "CBS Sports reporter",
        phase: "after",
        at: 9,
        rel: "ft",
        access: m.motm ? "UEFA rules: the Player of the Match gives at least four interviews; each club also gives two to every other unilateral rights holder, such as CBS in the US." : "UEFA rules: each club gives two interviews to every other unilateral rights holder; CBS asked for you.",
        sources: ["uefa-art80", "pplus-ucltoday"]
      }));
    }
    if (!ci.isEuro && !ci.isIntl && (decisive || m.motm) && stage >= 2) {
      const lg = eco.league;
      const live = m.broadcaster && outlet(m.broadcaster) ? outlet(m.broadcaster) : null;
      const name = live ? live.name : lg.live?.length ? "the live broadcaster" : "the broadcaster";
      out.push(assemble("flash", {
        title: `Post-match interview${live ? `, ${live.name}` : ""}`,
        outlet: live ? live.id : null,
        outletName: name,
        interviewer: null,
        interviewerLabel: `${live ? live.name : "Broadcaster"} reporter (no individual reporter verified, so unnamed)`,
        phase: "after",
        at: 4,
        rel: "ft",
        access: lg.id === "pl" ? "Premier League broadcasters agree interviewees in advance and name a shortlist of five by the 40th minute." : lg.id === "laliga" ? "Under LaLiga's 2017 players' guide, the broadcaster asks for one relevant player per team about 10 minutes before the end." : "Post-match interview with the broadcaster.",
        sources: lg.id === "pl" ? ["gbn-pl-access"] : lg.id === "laliga" ? ["laliga-guide-2017"] : []
      }));
    }
    const pc = panelChat(ctx);
    if (pc) out.push(pc);
    if (!ctx.mediaBan) {
      const pool = (ci.isIntl ? eco.nation.writers || [] : [...eco.people.reporters, ...eco.people.writers]).filter((p) => canAppear(p, "interviewer"));
      const interviewer = pool.length ? rngFor(state.seed, bundleId, "mixed-who").pick(pool) : null;
      const mz = assemble("mixed", {
        title: "Mixed zone",
        outlet: interviewer ? person(interviewer).roles[0].org : null,
        outletName: interviewer ? outlet(person(interviewer).roles[0].org)?.name : "Written press",
        interviewer,
        interviewerLabel: interviewer ? null : `Reporters from the written press (none in the registry covers this ${ci.isIntl ? "national team" : "club"}, so unnamed)`,
        phase: "after",
        at: 40,
        rel: "ft",
        access: ci.isUCL ? "UEFA rules: several players who played walk the whole mixed zone; the first section is for broadcasters and club media, then the written press." : "Players pass through the mixed zone; nobody is obliged to stop for the written press.",
        sources: ci.isUCL ? ["uefa-art80"] : !ci.isIntl && !ci.isEuro && eco.league.id === "pl" ? ["gbn-pl-access"] : [],
        canWalk: true
      }, [{
        id: "mz-stop",
        text: "Reporters call your name as you come through. Do you stop?",
        options: [opt("stop-0", "team", "Stop and talk."), opt("walk-0", "walk", "Keep walking, headphones on.")],
        gate: true
      }]);
      out.push(mz);
    }
    return out;
  }
  function featureInterview(ctx, kind) {
    const { state, m, bundleId } = ctx;
    const rng = rngFor(state.seed, bundleId, kind);
    const cx = nightCx(state, m);
    if (kind === "football-interview") {
      const who = canAppear("kelly-somers", "interviewer") ? "kelly-somers" : null;
      return finalize(state, {
        id: `${bundleId}:feature`,
        matchId: m.id,
        kind: "feature",
        title: "The Football Interview (BBC One)",
        outlet: "bbc-sport",
        outletName: "BBC Sport",
        interviewer: who,
        interviewerLabel: who ? null : "BBC presenter",
        phase: "next",
        at: 1500,
        rel: "ft",
        access: "A long-form sit-down interview, arranged with the club.",
        sources: ["goal-ff-cancelled"],
        questions: buildQuestions("featureBackground", rng, 2, cx).concat(buildQuestions("hype", rng, 1, cx))
      });
    }
    if (kind === "larguero") {
      const who = canAppear("manu-carreno", "interviewer") ? "manu-carreno" : null;
      return finalize(state, {
        id: `${bundleId}:radio`,
        matchId: m.id,
        kind: "radio",
        title: "El Larguero (Cadena SER): phone interview",
        outlet: "cadena-ser",
        outletName: "Cadena SER",
        interviewer: who,
        interviewerLabel: who ? null : "Cadena SER presenter",
        phase: "after",
        at: 180,
        rel: "ft",
        access: "Late-night radio; players sometimes call in after big nights. Translated from Spanish.",
        sources: ["wiki-larguero"],
        questions: buildQuestions("bigWin", rng, 1, cx).concat(buildQuestions("featureBackground", rng, 1, cx))
      });
    }
    return null;
  }
  var FAV_QUESTIONS = [
    "Most important question of the night: who is your favourite on this desk?",
    "Before you go, I have to ask. Who is your favourite pundit up here? Be honest."
  ];
  var FAV_ANSWERS = [
    ["KATE", "Kate. Somebody has to keep you lot in line."],
    ["THIERRY", "Thierry. I grew up trying to copy him in the garden."],
    ["JAMIE", "Jamie, just to see the look on your face, Micah."],
    ["MICAH", "Micah. You asked the question, so I trust you."],
    ["PETER", "Peter. Goalkeepers have to stick together.", "gk"],
    ["PETER", "Peter. I would not dare say anyone else with him sitting there.", "notgk"],
    ["ALL", "All of you. I am not getting into trouble tonight."]
  ];
  function panelTags(ci) {
    return Object.entries(DESK_TAGS).filter(([t, id]) => (t !== "PETER" || ci.knockout) && canAppear(id, "broadcast")).map(([t]) => t);
  }
  function panelChat(ctx) {
    const { state, m, bundleId, fsAfter } = ctx;
    const ci = compInfo(m);
    if (!ci.isUCL || !m.played) return null;
    const g = m.goals.length;
    const goodNight = g >= 2 || g >= 1 && m.assists.length >= 1 || (m.rating ?? 0) >= 8.3 || m.motm;
    const stage = stageOf(fsAfter.fame).id;
    if (!(m.motm || g >= 2 || goodNight && (stage >= 3 || ci.final))) return null;
    const tags = panelTags(ci);
    if (!tags.includes("KATE")) return null;
    const id = `${bundleId}:panel`;
    const rng = rngFor(state.seed, id, "questions");
    const cx = nightCx(state, m, { good: true });
    const qs = [];
    const add2 = (key, by) => {
      if (tags.includes(by)) qs.push(...buildQuestions(key, rng, 1, cx).map((q) => ({ ...q, by })));
    };
    add2("panelOpen", "KATE");
    add2("panelTech", "THIERRY");
    add2("panelChallenge", "JAMIE");
    if (tags.includes("MICAH")) {
      const text = rng.pick(FAV_QUESTIONS);
      const options = FAV_ANSWERS.filter(([t, , when]) => (t === "ALL" || tags.includes(t)) && fits(when, cx)).map(([t, a]) => ({ id: `pick-${hashQ(a)}`, tone: "pick", text: a, effects: {}, pick: t }));
      qs.push({ id: `panelFav-${hashQ(text)}`, text, options, by: "MICAH" });
    }
    add2("panelClose", "KATE");
    return finalize(state, {
      id,
      matchId: m.id,
      kind: "panel",
      title: "UCL Today: on the desk with the panel",
      outlet: "cbs-sports",
      outletName: "CBS Sports",
      interviewer: null,
      panel: tags.map((t) => DESK_TAGS[t]),
      interviewerLabel: "The UCL Today desk",
      phase: "after",
      at: 32,
      rel: "ft",
      access: "Players and coaches often join the UCL Today desk live after games, and the panel asks the questions. Micah Richards likes to ask guests who their favourite pundit is.",
      sources: ["pplus-ucltoday", "goal-raya-micah", "sb-raya-favourite", "sk-tchouameni-kate"],
      questions: qs
    });
  }
  function falloutKey(recent) {
    const fb = recent || [];
    if (fb.some((x) => x.kind === "walkout")) return "falloutWalk";
    if (fb.some((x) => x.heat >= 2 && x.kind !== "reply")) return "falloutQuote";
    return fb.some((x) => x.heat >= 2) ? "falloutReply" : null;
  }
  function falloutQuestion(recent, rng, cx) {
    const key = falloutKey(recent);
    return key ? buildQuestions(key, rng, 1, cx) : [];
  }
  function pressConference(ctx) {
    const { state, m, bundleId } = ctx;
    const rng = rngFor(state.seed, bundleId, "presser");
    const ci = compInfo(m);
    const cx = nightCx(state, m, { goals: 0, assists: 0, cs: false, saves: 0, pen: false, res: null });
    return finalize(state, {
      id: `${bundleId}:presser`,
      matchId: m.id,
      kind: "presser",
      title: ci.isUCL ? "Pre-match press conference (day before)" : "Pre-match press conference",
      outlet: null,
      outletName: "Press room",
      interviewer: null,
      interviewerLabel: "Reporters in the press room (unnamed)",
      phase: "before",
      at: -1440,
      access: ci.isUCL ? "UEFA rules: each club holds a press conference the day before, with the head coach and one player. The club chose you." : "The club put you up for the press conference.",
      sources: ci.isUCL ? ["uefa-art79"] : [],
      // Something the player said or did recently comes up first (engine/fallout.js).
      questions: [...falloutQuestion(ctx.recentFallout, rng, cx), ...buildQuestions("preview", rng, 2, cx)]
    });
  }
  function finalize(state, iv) {
    const choice = state.choices?.[iv.id] || null;
    const live = normalizeLive(choice?.live);
    if (live) return finalizeLive(iv, live);
    const answers = choice?.answers || {};
    const walked = iv.questions.some((q) => q.gate && answers[q.id] && answers[q.id].startsWith("walk"));
    const sum2 = {};
    const picked = [];
    for (const q of iv.questions) {
      const a = answers[q.id];
      if (!a) continue;
      const o = q.options.find((x) => x.id === a);
      if (!o) continue;
      picked.push({ q: q.text, a: o.text, tone: o.tone, gate: !!q.gate, ...q.by ? { by: q.by } : {}, ...o.pick ? { pick: o.pick } : {} });
      if (q.gate && o.tone !== "walk") continue;
      if (o.tone === "pick") continue;
      for (const [k, v] of Object.entries(o.effects)) sum2[k] = (sum2[k] || 0) + v;
      if (q.gate && o.tone === "walk") break;
    }
    const counted = picked.filter((p) => (!p.gate || p.tone === "walk") && p.tone !== "pick").length;
    const effects = {};
    for (const [k, v] of Object.entries(sum2)) effects[k] = Math.round(v / counted * 1e4) / 1e4;
    const stopped = picked.some((p) => !p.gate);
    const answeredAll = iv.questions.every((q) => answers[q.id] || walked && !q.gate || q.gate && stopped);
    const quotes = picked.filter((p) => !p.gate && p.tone !== "pick").map((p) => p.a);
    const tones = picked.filter((p) => !p.gate && p.tone !== "pick").map((p) => p.tone);
    return {
      ...iv,
      labels: [SIM],
      note: iv.kind === "panel" ? SIM_PANEL_NOTE : iv.interviewer ? SIM_INTERVIEW_NOTE : SIM_INTERVIEW_NOTE_UNNAMED,
      status: walked ? "walked" : answeredAll ? "answered" : picked.length ? "partial" : "pending",
      picked,
      quotes,
      tones,
      effects,
      mainTone: dominantTone(tones),
      pick: picked.find((p) => p.pick)?.pick || null,
      walkout: null
    };
  }
  function finalizeLive(iv, live) {
    const picked = live.turns.filter((t) => t.quote).map((t) => ({ q: t.q, a: t.quote, tone: t.tone, gate: false, live: true, ...t.by ? { by: t.by } : {}, ...t.heat != null ? { heat: t.heat } : {} }));
    const toned = picked.filter((p) => p.tone);
    const sum2 = {};
    for (const p of toned) for (const [k, v] of Object.entries(TONES[p.tone].effects)) sum2[k] = (sum2[k] || 0) + v;
    const effects = {};
    for (const [k, v] of Object.entries(sum2)) effects[k] = Math.round(v / toned.length * 1e4) / 1e4;
    const tones = toned.map((p) => p.tone);
    const walked = live.end?.how === "walkout";
    return {
      ...iv,
      labels: [SIM],
      note: iv.kind === "panel" ? SIM_PANEL_LIVE_NOTE : SIM_LIVE_NOTE,
      // Walking out before answering anything is not an answered interview.
      status: walked && !live.turns.length ? "walked" : "answered",
      live: { at: live.at, turns: live.turns, ...live.end ? { end: live.end } : {} },
      walkout: walked ? { q: live.end.q || "", by: live.end.by || null, rated: live.end.rated || null, after: live.turns.length } : null,
      picked,
      quotes: picked.map((p) => p.a),
      tones,
      effects,
      mainTone: dominantTone(tones),
      pick: live.pick || null
    };
  }
  var clip = (x, n) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, n);
  function normalizeLive(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.turns)) return null;
    const turns = raw.turns.slice(0, LIVE_MAX_TURNS).map((t) => {
      const out = {
        q: clip(t?.q, 300),
        a: clip(t?.a, 600),
        tone: LIVE_TONES.includes(t?.tone) ? t.tone : null,
        quote: typeof t?.quote === "string" ? clip(t.quote, 400) : clip(t?.a, 400)
      };
      if (typeof t?.by === "string" && TAG.test(t.by)) out.by = t.by;
      if (Number.isInteger(t?.heat) && t.heat >= 0 && t.heat <= 3) out.heat = t.heat;
      const topics = Array.isArray(t?.topics) ? [...new Set(t.topics.filter((x) => TOPICS.includes(x)))].slice(0, 3) : [];
      if (topics.length) out.topics = topics;
      if (t?.funny === true) out.funny = true;
      return out;
    }).filter((t) => t.q && t.a);
    const e = raw.end && typeof raw.end === "object" && END_HOW.includes(raw.end.how) ? raw.end : null;
    const end = e ? {
      how: e.how,
      ...e.line ? { line: clip(e.line, 200) } : {},
      ...typeof e.by === "string" && TAG.test(e.by) ? { by: e.by } : {},
      ...e.how === "walkout" && e.q ? { q: clip(e.q, 300) } : {},
      ...e.how === "walkout" && WALK_RATED.includes(e.rated) ? { rated: e.rated } : {}
    } : null;
    if (!turns.length && end?.how !== "walkout") return null;
    const pick2 = PANEL_PICKS.includes(raw.pick) ? raw.pick : null;
    return { at: clip(raw.at, 30), turns, ...end ? { end } : {}, ...pick2 ? { pick: pick2 } : {} };
  }
  function dominantTone(tones) {
    if (!tones.length) return null;
    const c = {};
    tones.forEach((t) => c[t] = (c[t] || 0) + 1);
    return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
  }
  function applyAnswer(state, interviewId, questionId, optionId) {
    const choices = { ...state.choices || {} };
    const cur = choices[interviewId] || { answers: {} };
    choices[interviewId] = { ...cur, answers: { ...cur.answers || {}, [questionId]: optionId } };
    return { ...state, choices };
  }

  // src/engine/voices.js
  var BANK = {
    host: {
      // A final has its own openings: the trophy won or lost comes first.
      openBig: [
        { t: "Welcome back. {club} {resultVs} {opp}, and there is only one place to start: {name}. {PerfLine}.", when: (f) => !f.final },
        { t: "We will get to the rest of tonight, but we have to begin with {surname}. {PerfLine} against {opp}.", when: (f) => !f.final },
        { t: "{age} years old, {perfLine}, on a Champions League night against {opp}. That is where we begin.", when: (f) => f.ucl && !f.final },
        { t: "{fixture}, and the conversation in this studio during the second half was about one player. {surname}: {perfLine}.", when: (f) => f.prog !== "sky-mnf" && !f.final },
        { t: "{club} have won {comp}, and there is only one place to start: {name}. {PerfLine} in the final against {opp}.", when: (f) => f.final && f.win },
        { t: "Champions of Europe. {fixture} in the final, and {surname} was at the heart of it: {perfLine}.", when: (f) => f.final && f.win && f.ucl },
        // A level final with no shoot-out logged (an older entry): say the score, not who won.
        { t: "{fixture} in the final, and there is only one place to start: {name}. {PerfLine}.", when: (f) => f.final && f.draw }
      ],
      openGood: [
        { t: "Welcome back. {club} {resultVs} {opp}, and {surname} was in the middle of it: {perfLine}.", when: (f) => !f.final },
        { t: "{club} get the job done against {opp}, {score}. {surname} played {his} part: {perfLine}.", when: (f) => f.win && !f.shootout && !f.final },
        { t: "A good night for {club}, {score} against {opp}, and a good one for {surname} too: {perfLine}.", when: (f) => f.win && !f.shootout && !f.final },
        { t: "{fixture}, and a point that {surname} had a big part in: {perfLine}.", when: (f) => f.draw && f.points && f.involved },
        { t: "{club} {resultVs} {opp}. {surname} was one of the bright spots: {perfLine}.", when: (f) => (f.draw || f.loss) && !f.final },
        { t: "{club} are through on penalties against {opp}, and {surname} had a big say in it: {perfLine}.", when: (f) => f.shootout && f.win && f.involved && !f.final },
        { t: "{club} have won {comp}: {fixture}. {surname} played {his} part in the final: {perfLine}.", when: (f) => f.final && f.win },
        { t: "{club} {resultVs} {opp} in the final. {surname} was one of the bright spots: {perfLine}.", when: (f) => f.final && f.loss },
        { t: "{fixture} in the final, and {surname} was in the middle of it: {perfLine}.", when: (f) => f.final && f.draw }
      ],
      openPoor: [
        { t: "{club} {resultVs} {opp}, and for the first time in a while the questions are about {surname}.", when: (f) => f.goodRun && !f.final },
        { t: "A quiet night for {surname} against {opp}: {statLine}. After everything that has been said about {him} this season, the desk has views.", when: (f) => f.stage >= 3 && !f.final },
        { t: "{fixture}. {surname} did not get going tonight: {statLine}. We will get into it.", when: (f) => !f.final },
        { t: "{club} {resultVs} {opp}, and it was a difficult night for {surname}: {statLine}.", when: (f) => !f.final },
        { t: "{club} have won {comp}, {fixture}, even if the final was not one {surname} will remember for {his} own game: {statLine}.", when: (f) => f.final && f.win },
        { t: "{club} {resultVs} {opp} in the final, and it was a difficult day for {surname} too: {statLine}.", when: (f) => f.final && f.loss },
        { t: "{fixture} in the final, and a difficult day for {surname}: {statLine}.", when: (f) => f.final && f.draw }
      ],
      openNeutral: [
        { t: "{club} {resultVs} {opp}. {surname} played {minutes} minutes, and we will come to {him} shortly.", when: (f) => !f.final },
        { t: "Plenty to talk about from {fixture}. We will start with the result and come to {surname} after.", when: (f) => !f.final },
        { t: "Welcome back. {fixture} is our first stop.", when: (f) => !f.final },
        { t: "{club} have won {comp}: {fixture}. {surname} played {minutes} minutes in the final, and we will come to {him} shortly.", when: (f) => f.final && f.win },
        { t: "{club} {resultVs} {opp} in the final. We will start with the result and come to {surname} after.", when: (f) => f.final && f.loss },
        { t: "{fixture} in the final. We will start with the result and come to {surname} after.", when: (f) => f.final && f.draw }
      ],
      openLossGood: [
        { t: "{club} {resultVs} {opp}, but {surname} did {his} part: {perfLine}. Small consolation tonight.", when: (f) => !f.final },
        { t: "A defeat for {club} against {opp}, on a night when {surname} did more than most: {perfLine}.", when: (f) => !f.shootout && !f.final },
        { t: "Out on penalties against {opp}, and hard on {surname}: {perfLine}.", when: (f) => f.shootout && !f.final },
        { t: "Beaten on penalties in the final, and hard on {surname}: {perfLine}.", when: (f) => f.shootout && f.final },
        { t: "Beaten in the final by {opp}, and hard on {surname}: {perfLine}.", when: (f) => f.final && !f.shootout }
      ],
      // Match of the Day introduces each game before its highlights. No time of day: weekend games
      // kick off at different times.
      motd: [
        { t: "{fixture} next, and a game {surname} will remember: {perfLine}.", when: (f) => f.big },
        { t: "Next, {fixture}. {surname} was the one everybody was talking about afterwards: {perfLine}.", when: (f) => f.big },
        { t: "{fixture} next. {surname} played {his} part: {perfLine}.", when: (f) => f.good && (f.win || f.draw) && !f.big },
        { t: "Next, {fixture}, and a good game for {surname}: {perfLine}.", when: (f) => f.good && (f.win || f.draw) && !f.big },
        { t: "{fixture} next. A defeat for {club}, but not much of it was down to {surname}: {perfLine}.", when: (f) => f.loss && f.good },
        { t: "{fixture} next, and a difficult one for {surname}: {statLine}.", when: (f) => f.poor },
        { t: "Next, {fixture}. Not {surname}'s day: {statLine}.", when: (f) => f.poor },
        { t: "{fixture} next. {surname} played {minutes} minutes.", when: (f) => f.q === "neutral" }
      ],
      askEnthusiast: [
        "{p}, start us off. What did you make of {him} tonight?",
        { t: "{p}, I saw you on your feet during that second half. Go on.", when: (f) => f.secondHalf && f.good && !f.loss && !f.modest },
        { t: "{p}, a hard result. What did you make of {him}?", when: (f) => f.loss },
        { t: "{p}, you have been talking about this player for weeks. Is this the night you were waiting for?", when: (f) => f.toWeeks && f.big },
        { t: "{p}, you are the one who always backs {him}. Still backing {him}?", when: (f) => f.toBefore && f.poor }
      ],
      // After the player's interview: the desk reacts to how it sounded.
      ivBold: [
        { t: "{p}, that sounded like it was aimed at somebody on this desk.", when: (f) => f.toDoubted },
        "{p}, a confident answer. What did you make of it?",
        { t: "{p}, no shortage of belief there.", when: (f) => f.good }
      ],
      ivCalm: [
        { t: "Very measured.", when: (f) => !f.loss },
        { t: "Honest words, after a hard result.", when: (f) => f.loss },
        "Calm and clear. No fuss."
      ],
      askSkeptic: [
        { t: "{p}, you have been the one holding back. Still holding back?", when: (f) => f.toDoubted && f.good && !f.loss },
        { t: "{p}, somebody has to be the voice of caution. Is it you again?", when: (f) => f.toBefore && f.good && !f.loss },
        { t: "{p}, a good performance in a defeat. How do you see it?", when: (f) => f.good && f.loss },
        "{p}, what did you see that the rest of us might be missing?",
        { t: "{p}, a difficult one for {him}. What did you see?", when: (f) => f.poor }
      ],
      askTechnician: [
        "{p}, take us through it. What is {he} actually doing?",
        { t: "{p}, you watch the movement more than the finish. What did you see?", when: (f) => f.outfield && f.scored },
        { t: "{p}, from a forward's point of view, what stands out?", when: (f) => f.toPos === "forward" && f.outfield },
        { t: "{p}, what did you see from {him}?", when: (f) => f.def || f.gk }
      ],
      askTechnicianPoor: [
        "{p}, what went wrong for {him} tonight?",
        { t: "{p}, how do you read a night like that for a young forward?", when: (f) => f.att },
        { t: "{p}, how do you read a night like that for a young player?", when: (f) => f.mid || f.def || f.gk },
        "{p}, where did it go wrong?"
      ],
      askKeeper: [
        { t: "{p}, you spent a career trying to stop finishes like these. Where do they rank?", when: (f) => f.scored && f.toPos === "goalkeeper" },
        "{p}, from the goalkeeper's side of it, what did you see?",
        { t: "{p}, one goalkeeper watching another. How did {he} do?", when: (f) => f.gk && f.toPos === "goalkeeper" }
      ],
      revisitIntro: [
        "Before we move on, a bit of housekeeping. {p}, on this desk you said {claim}.",
        "We keep the receipts on this show. {p}, a while back you said {claim}.",
        "{p}, I have to bring this up. You told us {claim}."
      ],
      predictionsIntro: [
        "Quick predictions before kick-off. {p}?",
        "Let us get everyone on the record. {p}, how does tonight go?",
        { t: "Before we go to the stadium: does {surname} score tonight? {p}?", when: (f) => f.predMode === "goal" },
        { t: "Before we go to the stadium: do {club} keep a clean sheet tonight? {p}?", when: (f) => f.predMode === "clean" },
        "On the record, please. {p}, {surname} tonight?"
      ],
      predictionsAsk: [
        "{p}?",
        "And you, {p}?",
        "{p}, your call?"
      ],
      predictionsCheck: [
        "Before kick-off we put everyone on the record. Let us see how that went.",
        "Time to look back at what this desk said before kick-off.",
        "Predictions check. Some of you will want to skip this part."
      ],
      debate: {
        overhyped: [
          "Here is the question people are asking at home: is {surname} overhyped? {sk}, you first.",
          "The noise around {surname} has been loud for a while. After tonight, is it too loud? {sk}?"
        ],
        "elite-young": [
          "Big question, then. Is {surname}, at {age}, already one of the elite young players in Europe? {en}?",
          "Elite young player, yes or no? {en}, I know which way you are going."
        ],
        breakout: [
          "Where has this come from? A year ago most people watching this could not have picked {surname} out. {te}?",
          "Let us talk about the rise. {surname} has gone from {seasonStart} to this. {te}, how?"
        ],
        "transfer-saga": [
          "And there is the other conversation around {surname}: {transferLine}. Does all that noise affect a young player? {kp}?",
          "And there is the other conversation around {surname}: {transferLine}. How much does that noise get to a player? {kp}?",
          { t: "We cannot ignore the transfer talk: {transferLine}. Should {he} stay where {hes} playing every week? {sk}?", when: (f) => f.regular },
          "We cannot ignore the transfer talk: {transferLine}. Stay or go, {sk}?"
        ],
        "record-age": [
          "Let us put the age in context, because the record books make it remarkable.",
          "Some context on the age, from the record books."
        ],
        "big-game": [
          { t: "This is now a pattern: {surname} turns up against the best sides. {te}, is that something you can teach?", when: (f) => f.priorBig >= 1 },
          { t: "Big opponent, big performance, again. {te}, what is it about these nights and {surname}?", when: (f) => f.priorBig >= 1 },
          { t: "A top side, and {surname} did not look out of place. If anything, the opposite. {te}, what does a night like this tell you?", when: (f) => f.priorBig === 0 },
          { t: "The first time {surname} has really done it against one of the best sides. {te}, what does a night like this tell you?", when: (f) => f.priorBig === 0 && f.involved }
        ],
        drought: [
          "{surname} has now gone {droughtN} games without a goal. {sk}, how worried should {club} be?",
          "{droughtN} games now without a goal for {surname}. {sk}, is it the player or the team around {him}?"
        ],
        "new-club": [
          "New club, new expectations. {surname} is {newClubGamesText} into life at {club}. {te}, how is {he} settling?",
          "{NewClubGamesText} in at {club} for {surname}. {te}, how long should a move like that take to settle?"
        ],
        "national-wave": [
          "There is a whole country watching this one. {surname} is {demonym}, and at home this is big news. {en}?",
          "Not many {demonym} players get nights like this. {en}, what does it mean back home?"
        ]
      },
      close: [
        { t: "That is where we will leave it. {surname} is back in action {nextHint}, and we will be watching.", when: (f) => !f.final },
        { t: "Plenty to come back to. Thanks to all of you. We will see you on the next matchday.", when: (f) => !f.final },
        { t: "We will pick that argument up next time, I am sure. Thanks for watching.", when: (f) => f.argued && !f.final },
        { t: "That is the Champions League season over. Thanks for watching, and we will see you when it is back.", when: (f) => f.final && f.ucl },
        { t: "And that is the final. Thanks to all of you for watching this season.", when: (f) => f.final }
      ],
      htOpen: [
        { t: "Half-time. {club} {htPhrase}, and {surname} has already {htLine}.", when: (f) => f.htKnown },
        { t: "Into the break. {club} {htPhrase}, and once again it is {surname} who has {htLine}.", when: (f) => f.htKnown && (f.scored ? f.scoredBefore : f.assistedBefore) },
        { t: "That is the break. {htScore}. Let us talk about {surname}.", when: (f) => f.htKnown },
        { t: "Half-time, and {surname} has already {htLine}. Let us talk about it.", when: (f) => f.htKnown === false }
      ],
      // A final is the only game that night and a semi-final has one tie a night; the league phase
      // and the early knockout rounds have several.
      preOpen: [
        { t: "Welcome to UCL Today. {club} face {opp} tonight, and plenty of the build-up has been about {surname}.", when: (f) => !f.final },
        { t: "Good to have you with us. {club} against {opp} is our main game, and {surname} is a big part of the story.", when: (f) => f.manyGames },
        { t: "Welcome in. {club} play {opp} tonight, and we will start with {surname}.", when: (f) => !f.final },
        { t: "Welcome to UCL Today, on the day of the Champions League final. {club} against {opp}, and plenty of the build-up has been about {surname}.", when: (f) => f.final },
        { t: "Welcome to the final. {club} against {opp} for the trophy, and {surname} is a big part of the story.", when: (f) => f.final },
        { t: "Welcome to UCL Today. A semi-final tonight, {club} against {opp}, and we will start with {surname}.", when: (f) => f.semi }
      ],
      // Only when no spotlight follows: the spotlight gives the numbers itself.
      preOpenForm: [
        { t: "Welcome in. {club} play {opp} tonight. A lot to get through, starting with the form of {surname}: {formLine}.", when: (f) => !f.final },
        "Welcome in. {club} against {opp} tonight, and {surname} comes into it with {formLine}.",
        { t: "Welcome to the Champions League final. {club} against {opp}, and {surname} comes into it with {formLine}.", when: (f) => f.final }
      ],
      preOpenQuiet: [
        { t: "Welcome to UCL Today. {club} take on {opp} tonight; we will look at both teams after this.", when: (f) => !f.final },
        { t: "Hello and welcome. {club} against {opp} is one of tonight's games, and we will get to it shortly.", when: (f) => !f.final && !f.semi },
        { t: "Welcome in. Plenty of games tonight, {club} against {opp} among them.", when: (f) => f.manyGames },
        { t: "Welcome to UCL Today on the day of the final: {club} against {opp}, with the trophy waiting at the end of it.", when: (f) => f.final },
        { t: "Welcome to UCL Today. One semi-final tonight, {club} against {opp}, and a place in the final for the winners.", when: (f) => f.semi }
      ],
      spotlightIntro: [
        "Let us take a closer look at {surname}. {SeasonLine}.",
        "The numbers first, then the debate. {surname}: {seasonLine}.",
        "Our player spotlight tonight: {name}, {age}, {nationLine}. {SeasonLine}."
      ],
      youngTalentIntro: [
        "Every season someone young forces their way into the conversation. This season, one of those names is {surname}.",
        { t: "A name that keeps coming up on this show: {surname}, {age} years old. Let us look at why.", when: (f) => f.whoBefore },
        { t: "{surname} was barely mentioned at the start of the season. That has changed quickly.", when: (f) => f.month >= 10 || f.month <= 6 }
      ]
    },
    technician: {
      att: {
        header: [
          { t: "Look at the timing. {surname} does not arrive early; {he} waits for the cross to be committed and then attacks the space in front of the defender. Young strikers usually go too soon and end up standing still.", when: (f) => f.att },
          { t: "It is not the header that impresses me, it is the run before it. A step towards the back post to take the defender with {him}, then across. That is a striker's movement.", when: (f) => f.att || f.mid },
          { t: "Defenders who attack the ball like that at set pieces are worth goals every season. Look at the starting position: {he} {is} moving before the delivery, and nobody picks {him} up.", when: (f) => f.def || f.gk },
          "Watch the eyes. On the ball all the way, and still steering it at the last moment. That is very difficult to do."
        ],
        "tap-in": [
          "People will say it was a tap-in. Fine. Ask yourself why nobody else was there. {surname} read the rebound before the shot was even taken.",
          "Being in the right place is a skill. Watch {him} slow down when everyone else speeds up, and the ball comes to {him}."
        ],
        "long-range": [
          "The technique is the thing: head over the ball, ankle locked, almost no backlift to give the keeper a clue. That does not happen by accident.",
          "Everybody sees the strike. I see the touch before it: out of {his} feet, half a yard, and now the shot is on."
        ],
        penalty: [
          "In that moment, with that noise, you need a clear head. {surname} picked a side and did not change {his} mind. That is maturity.",
          "People think penalties are simple. Walk up there in a game like this and tell me it is simple. Composed."
        ],
        "free-kick": [
          "Over the wall and down again. You practise that a thousand times to score it once in a game like this.",
          "The free kick is about repetition and nerve. The repetition you can see in the technique; the nerve you can see in the run-up."
        ],
        solo: [
          "What I like is the decision at the end. A lot of players beat three men and then shoot from anywhere. {surname} kept going until the angle was right.",
          "The first touch takes {him} past one, the change of pace takes {him} past the second, and then calm. That is the hardest part: calm after the sprint."
        ],
        volley: [
          "Watch the body shape before the ball arrives. Already open, already balanced. The volley is easy when the preparation is right.",
          "To hit it first time like that you have to decide before the ball comes. No hesitation."
        ],
        chip: [
          "To chip a keeper you need to know where the keeper is before the ball arrives. One look, and {surname} knew.",
          "Cheeky? No. It is the right finish. The keeper came, so you go over. Simple, if you have the touch."
        ],
        "one-on-one": [
          "One on one, the keeper wants you to decide early. {surname} waited and made the keeper decide first.",
          "Look at the head. Up, up, then down at the last moment. That is how you finish one on one."
        ],
        rebound: [
          { t: "Strikers follow in. Always. It is the most boring advice in football and it got {club} a goal tonight.", when: (f) => f.att },
          "The first shot is saved, and {surname} is the only one still moving. That is not luck. That is a habit."
        ],
        bicycle: [
          "You cannot coach that. What you can coach is the bravery to try it, and {he} had it.",
          "Most players would not even think of it. With the ball behind you, you need total belief in your technique to try that in a game like this."
        ],
        other: [
          { t: "Different goals, same thing underneath: {he} {is} always ready. The ball arrives and {he} {has} already decided.", when: (f) => f.goals >= 2 },
          "Look at how calm {he} {is} when the chance arrives. No rush, no panic, and the finish is the easy part.",
          "The finish looks simple. Getting into that position is the hard part, and {he} made it look easy."
        ],
        assist: [
          "The assist is the part I would show young players. {He} {has} seen the pass before receiving the ball. One touch to set, one to play.",
          { t: "Everybody will talk about the goal. I want to talk about the pass. That is a striker thinking like a playmaker.", when: (f) => f.att },
          { t: "Everybody will talk about the goal. I want to talk about the pass: the weight, the timing, all of it right.", when: (f) => f.mid || f.def || f.gk }
        ],
        noGoalGood: [
          "No goal, but watch {him} without the ball. {He} pulled the centre-back out again and again, and the space {he} left is where {club} did damage.",
          "Sometimes the best thing a forward does is not on the stats sheet. This was one of those games."
        ],
        // An ordinary game: no goal, nothing much either way.
        neutral: [
          "Quiet. {opp} gave {him} nothing to run into, and {he} never really found a way round it.",
          "Not {his} game in front of goal. The movement was there; the service was not.",
          "For a forward, some games are about patience. This was one of them, and the chance never came."
        ],
        poor: [
          "It was a difficult night and I am not going to pretend otherwise. The decisions in the final third were not there: shooting when the pass was on, passing when the shot was on.",
          "When it is not going for you, do the simple things. {surname} kept looking for the difficult one.",
          "The body language worried me more than the numbers. At this level you cannot let the last mistake decide the next action."
        ],
        hatTrick: [
          { t: "Three goals, three different ways: {typesLine}. That is what I look at. It tells you {he} can hurt you in many ways.", when: (f) => f.goals === 3 && f.types === 3 },
          { t: "A hat-trick is not luck. One goal can be luck. Three means you kept getting into the right places.", when: (f) => f.goals === 3 },
          { t: "{GoalsWord} in one game. One goal can be luck. That many means you kept getting into the right places, again and again.", when: (f) => f.goals >= 4 }
        ]
      },
      mid: {
        good: [
          { t: "Watch where {he} receives the ball: half-turned, already facing forward. That buys {club} a second every time, and a second is everything at this level.", when: (f) => !f.modest },
          { t: "The numbers will say {statLine}. What I saw was a player who decides the tempo. When {he} wanted it quick, it was quick.", when: (f) => !f.modest },
          // A goal or an assist on an otherwise ordinary night.
          { t: "The pass for the goal was the moment: {he} saw it before anybody else. The rest of the game, {opp} gave {him} very little time on the ball.", when: (f) => f.modest && f.assisted },
          { t: "The goal was the moment. Apart from that, {opp} kept {him} at arm's length, and {he} will want more of the ball next time.", when: (f) => f.modest && f.scored }
        ],
        neutral: [
          "A quiet one for {him}. {opp} closed the space between the lines, and {he} had to work for every touch.",
          "Not much went through {him}. That happens; the good ones keep it simple on days like that, and {he} did.",
          "Tidy, without really hurting {opp}. I want to see {him} take more risks in the final third."
        ],
        poor: [
          { t: "Too many touches tonight. In midfield, against a side like {opp}, the extra touch is the one that gets you caught.", when: (f) => f.top },
          "It happens. But a midfielder has to keep showing for the ball, and on a bad night that matters even more.",
          "Not {his} night. A second late on the ball, again and again, and in midfield a second is everything."
        ]
      },
      def: {
        good: [
          { t: "I spent my career trying to get past defenders like this. The positioning is the thing: {he} is never square, always half a step ahead of the runner.", when: (f) => f.whoPos === "forward" && !f.modest },
          "What I like is what {he} does with the ball. Defenders who can pass a line change how you attack them.",
          { t: "Look at how often {he} {is} first to the ball. That is reading the game, not pace.", when: (f) => !f.modest },
          { t: "Not a lot to do, and {he} did it without fuss. A clean sheet is a clean sheet.", when: (f) => f.modest && f.cs }
        ],
        neutral: [
          { t: "A steady game. Nothing spectacular, no big mistakes, and for a defender that is not nothing.", when: (f) => f.conceded <= 1 },
          { t: "{opp} scored, and {he} will look at the goals again. Most of the time, though, the positions were right.", when: (f) => f.conceded >= 1 },
          "Not {his} busiest game. The hard part for a defender is staying switched on when there is little to do."
        ],
        poor: [
          "Defending is concentration, ninety minutes of it. There were moments in this game where the concentration went.",
          "Not {his} best game. The positioning was a fraction off, and at this level a fraction is enough.",
          { t: "When you are a defender, one lapse is what people remember. This time there were a couple, and {opp} punished one.", when: (f) => f.conceded > 0 }
        ]
      },
      gk: {
        good: [
          { t: "As a forward I hated keepers who stayed big and waited. That is what {he} did all night.", when: (f) => f.whoPos === "forward" && !f.modest && f.saves >= 2 },
          "The saves you see. What I watch is the starting position: always set, always square to the ball. That makes the striker's job very hard.",
          { t: "{opp} had their chances, and every time the shot came, {surname} was set. Nothing got past {him}.", when: (f) => f.cs && f.saves >= 2 },
          { t: "A quiet game for {him}, and the clean sheet is what counts. Nothing came that {he} could not handle.", when: (f) => f.cs && f.saves <= 2 }
        ],
        neutral: [
          { t: "Hard to blame {him} for the goals. The question is whether {he} could have got closer to one of them.", when: (f) => f.conceded >= 1 },
          "Not much to do, and what came {his} way, {he} dealt with. That is a goalkeeper's game sometimes."
        ],
        poor: [
          "Keepers are judged on one moment. This time one moment went wrong. It happens to everybody; what matters is the next game.",
          "It was not {his} night. A couple of decisions coming off the line were not right, and at this level you get punished."
        ]
      },
      ivCalm: [
        { t: "That is the right attitude. The talking is done on the pitch.", when: (f) => !f.loss },
        { t: "You can hear how much it hurts. That is a good sign: {he} cares.", when: (f) => f.loss },
        "No drama, just football. I like that."
      ],
      comparisonCaution: [
        "I do not like comparisons. Let {him} be {surname}. The day you compare {aAge} to a legend, you put weight on {his} shoulders that {he} did not ask for.",
        "Everybody will reach for a name from the past. Do not. Let {him} build {his} own name."
      ],
      standard: [
        { t: "The talent is obvious. The next level is doing this in February, away from home, when nobody is talking about you.", when: (f) => f.good && f.month !== 2 },
        "I want to see what {he} {does} next week. One night is a moment. A season is a career."
      ],
      // Answers to the debate questions, one bank per question.
      breakoutTake: [
        "It has not come from nowhere. You can see the work in {his} game: the decisions, the habits. Now everybody else can see it too.",
        "From the outside it looks sudden. It never is. {He} {has} been doing the right things for a long time, and now the stage is big enough for people to notice."
      ],
      bigGameTake: [
        { t: "You cannot teach it, but you can prepare for it. The best players want these nights, and {he} wants them.", when: (f) => f.priorBig >= 1 },
        { t: "Some of it is character. On nights like this you either grow or you shrink, and {he} grows.", when: (f) => f.priorBig >= 1 },
        { t: "That {he} {is} not afraid of the stage. One night is one night, but you cannot fake that.", when: (f) => f.priorBig === 0 },
        { t: "That {he} belongs at this level. The next step is doing it again, and then again.", when: (f) => f.priorBig === 0 }
      ],
      newClubTake: [
        { t: "A move takes time: new teammates, new demands from the coach. From what I see, {he} {is} settling quicker than most.", when: (f) => f.good },
        { t: "It takes time. New teammates, new ideas, a new way of playing. A night like this is part of it, and {he} will be better for it.", when: (f) => f.poor || f.q === "neutral" },
        "Give it time. The first weeks at a new club are about learning what the coach wants, and the football follows."
      ],
      sagaTake: [
        { t: "The noise is part of it now. The best answer is the one {he} gave tonight: play.", when: (f) => f.good },
        "It can affect you. You read things, people talk to you. The best players learn to switch it off on the pitch."
      ],
      droughtTake: [
        "Strikers go through this. The worry is when you stop getting the chances, not when you stop scoring them.",
        "I have seen this so many times. One goes in off {his} knee, and suddenly {he} {is} scoring every week again."
      ],
      overhypedTake: [
        "Overhyped is the wrong word. Expectations moved faster than {he} did. That is not the same thing.",
        "You do not become a bad player in one night. But {he} has to understand that now people will judge every game."
      ],
      eliteYoungTake: [
        "For me the quality is elite. The consistency is not there yet, and that is normal at {ageYears}.",
        "Elite? The ability, yes. The habits, we will see. Habits are what keep you there."
      ],
      preview: [
        "What I want to see from {surname} tonight is the movement in the box early on. If {he} gets the centre-backs turning, {club} will have chances.",
        "Against {opp} the space will be small. {surname} has to be patient. Young players want the ball every minute; sometimes the best thing is to wait.",
        "Watch where {surname} starts {his} runs tonight. Out wide, one against one with a full-back, is where {opp} will have to change something.",
        "The first twenty minutes will tell us a lot. If {surname} gets touches in the box early, {his} confidence does the rest.",
        "{opp} will try to deny {him} the ball between the lines. The question is whether {he} has the patience to come and find it."
      ],
      // The same preview for a midfielder, a defender and a goalkeeper.
      previewMid: [
        "What I want to see from {surname} tonight is how {he} receives under pressure. {opp} will press, and the midfielder who can turn out of it changes the game.",
        "Watch {surname} between the lines. If {he} can take the ball on the half-turn, {club} can play through {opp} instead of around them.",
        "In midfield, nights like this are about tempo. {surname} has to decide when to speed it up and when to slow it down."
      ],
      previewDef: [
        { t: "As a forward, the defenders I hated were the ones who never let you turn. That is the test for {surname} tonight.", when: (f) => f.whoPos === "forward" },
        "For {surname} it starts with the starting position. Get that right against {opp} and you rarely have to sprint.",
        "Watch {surname} when the ball goes wide. A defender who stays half-turned sees the ball and the runner at the same time."
      ],
      previewGk: [
        { t: "As a forward, I always tested a young goalkeeper early: a shot from distance, a cross under pressure. Expect {opp} to do the same to {surname}.", when: (f) => f.whoPos === "forward" },
        "With a goalkeeper I watch the first cross. Come and claim it cleanly, and the whole back line relaxes.",
        "{surname} could have long spells with nothing to do tonight. The hard part for a goalkeeper is staying switched on for the one moment that matters."
      ],
      // Revisits depend on what was claimed: praise that came true or not, doubt that came true or not.
      praiseRight: [
        { t: "I said it and I will say it again: the details were there. This was the proof.", when: (f) => !f.loss && !f.modest },
        { t: "I am happy to be right, but I am happier for {him}.", when: (f) => !f.loss },
        { t: "The quality was there, as I thought. It was not enough for {club} tonight.", when: (f) => f.loss },
        { t: "I was right about {him}. Nobody here is celebrating that result, though.", when: (f) => f.loss }
      ],
      praiseWrong: [
        "Not tonight. I said the next step, not the last one. I still believe it.",
        "I got that one wrong. It does not change what I see in {him}."
      ],
      praiseWrongTonight: [
        "Not tonight. I would make the same call again.",
        "I got that one wrong. It does not change what I see in {him}."
      ],
      doubtRight: [
        "I said it with respect, and tonight showed why. {He} will learn from it.",
        "It was not a criticism. It was a reading of the game, and it was right."
      ],
      // A doubt about tonight that came true, when the player still had a good game.
      doubtRightTonight: [
        { t: "I said it with respect, and tonight showed why. {He} will learn from it.", when: (f) => !f.good },
        { t: "It was not a criticism. It was a reading of the game, and it was right.", when: (f) => !f.good },
        { t: "No goal, as I thought. But the rest of {his} game was excellent, and that matters more.", when: (f) => f.good && !f.scored && f.claimType === "score-next" },
        { t: "Right on that one, but {he} played well. I will not pretend otherwise.", when: (f) => f.good },
        "A reading of the game, nothing more."
      ],
      doubtWrong: [
        "I was wrong. Good. I like being wrong about young players in that direction.",
        "I was wrong, and happily so. {He} answered it on the pitch.",
        "That one is on me. {He} did it and I did not think {he} would yet."
      ],
      predictYes: [
        "{He} scores. The chances will come.",
        "One goal for {surname}, at least.",
        "{He} scores. {He} {is} getting into the right places too often not to.",
        "A goal for {surname}. The service has been too good lately."
      ],
      predictNo: [
        "I think {opp} will keep {him} off the scoresheet tonight. That is no criticism, it is respect for {opp}.",
        "No goal for {surname}, I think. {opp} defend well as a unit.",
        "No goal tonight. {opp} will put two players on {him} whenever {he} turns."
      ],
      // A midfielder: a goal or an assist. A defender or goalkeeper: a clean sheet.
      predictInvolvedYes: [
        "{surname} gets a goal or an assist tonight. {He} {is} arriving in the box more and more.",
        "An assist for {surname}, at least. The passes {he} {has} been playing between the lines will find somebody tonight."
      ],
      predictInvolvedNo: [
        "I do not see {surname} deciding this one in the final third. {His} job tonight is to control the game.",
        "Nothing in front of goal for {surname}, I think. It will be a game for the players at either end."
      ],
      predictCleanYes: [
        "Clean sheet tonight. {club} have been well organised at the back, and {surname} is a big part of that.",
        "I think {club} keep {opp} out. The way {surname} reads the game, I do not see many clear chances."
      ],
      predictCleanNo: [
        "{opp} will score. They have too much quality in the final third to be kept out for ninety minutes.",
        "Not a clean sheet, no. {opp} will find a way through at some point. The question is how often."
      ]
    },
    skeptic: {
      // After a good game: the voice of caution.
      ivBold: [
        { t: "Good. I like a player with a bit of edge. Now do it again.", when: (f) => f.win && (f.scored || f.big) },
        { t: "Confidence is great. Results are better.", when: (f) => !f.win },
        { t: "Fair enough. Play like that and you can say what you like.", when: (f) => f.good && f.win },
        { t: "Bold. I hope the football keeps up with the words.", when: (f) => !f.good }
      ],
      ivCalm: [
        { t: "Good answer. No excuses, no noise.", when: (f) => !f.loss },
        { t: "The right answer. Now the reaction has to come on the pitch.", when: (f) => f.loss }
      ],
      doubt: [
        { t: "I am not getting carried away. One night. I want to see {him} do it against a side that defends properly.", when: (f) => (f.att || f.mid) && !f.strong && !f.loss },
        { t: "Great finish, great night. But I want to see the work without the ball too, because at this level that is what gets found out.", when: (f) => f.scored && f.outfield },
        { t: "I would want to see that against a back four that is organised. {opp} made it easy at times.", when: (f) => (f.att || f.mid) && !f.strong },
        { t: "The league form tells you more than one Champions League night. {leagueLine}.", when: (f) => f.ucl && f.att },
        { t: "Nice on the ball, I will give {him} that. I want to see {him} do the other half of the job too: winning it back, tracking runners.", when: (f) => f.mid },
        { t: "A clean sheet is a team effort. I want to see {him} do it when {club} are under pressure for ninety minutes.", when: (f) => (f.def || f.gk) && f.cs },
        { t: "Good, fine. But at the back you are judged over a season, not one game. Ask me again in a couple of months.", when: (f) => f.def || f.gk },
        { t: "Good saves. But I want to see {him} command the box when the crosses come in, because that is where keepers get found out.", when: (f) => f.gk },
        "Good. Now do it again. That is the bit that tells you something."
      ],
      doubtAgainstTop: [
        "I will judge {him} when {he} {has} done it against a top side. That is the test, and {he} {has} not passed it yet.",
        "Do it against one of the big sides and I will be the first to say so."
      ],
      grudging: [
        { t: "I have been hard on {him}, so I will say it: against {opp}, on this stage, that is a serious performance.", when: (f) => f.whoDoubted && f.ucl },
        { t: "You cannot argue with that. I wanted to see it against a top side, and {he} {has} done it.", when: (f) => f.whoDoubted },
        { t: "Fair play. When I am wrong I am wrong. That was top level.", when: (f) => f.whoDoubted },
        "Against {opp}, that is a serious performance. No arguments from me.",
        "That is the level. Against a side like {opp}, you cannot ask for much more."
      ],
      concede: [
        "I said {claim}. {He} {has} answered that. I will take that one on the chin.",
        "Yeah, I said that. I was wrong, and I am glad to say so."
      ],
      doubleDown: [
        "I said {claim}, and tonight did not change my mind.",
        "Still waiting. I said it then and I am saying it now."
      ],
      poor: [
        { t: "This is what worries me: when it goes wrong, {he} drifts out of the game. At this level you have to affect it even when you are not at your best.", when: (f) => f.outfield },
        "{StatLine}. That is not good enough at this level, whatever {his} age.",
        "Nobody is saying {hes} a bad player. I am saying this level does not wait for anybody.",
        { t: "For a goalkeeper the margins are tiny. On a day like this, one moment is all anybody remembers.", when: (f) => f.gk && f.conceded > 0 }
      ],
      neutral: [
        "Fine. Nothing more than that, and at this level fine does not last long.",
        "Steady, nothing more. {He} will want more from a game like that."
      ],
      overhypedYes: [
        "The hype has run ahead of the player. That is not {his} fault, it is ours, but somebody has to say it.",
        { t: "There is a lot of noise around {him} for {seasonGoalsText} in {seasonAppsText}.", when: (f) => f.att || f.mid },
        { t: "A lot of noise around {him}, and then a game like this. A goalkeeper is judged on the days it goes wrong.", when: (f) => f.gk },
        { t: "A lot of noise around {him}, and then a game like this. A defender is judged on the bad days, not the good ones.", when: (f) => f.def }
      ],
      eliteYoungWait: [
        "Elite is doing it for five years. Ask me again in May.",
        "Elite young player? Good young player. Elite is a word we hand out far too easily on this show."
      ],
      breakoutTake: [
        "Let us calm down. It is a good season, not a career. Do it again next year and we will talk.",
        "I like {him}. But a breakout season is the easy bit. The second one is when defenders have worked you out."
      ],
      bigGameTake: [
        { t: "Fine, {he} turns up on the big nights. The test is turning up on the ordinary ones as well.", when: (f) => f.priorBig >= 1 },
        { t: "It is a pattern now, I will give {him} that. Big players do it in the big games.", when: (f) => f.priorBig >= 1 },
        { t: "Once is a good night. Do it again against a side like this and then we can talk about a big-game player.", when: (f) => f.priorBig === 0 },
        { t: "I enjoyed it. Now I want to see it in the next big game, and the one after that.", when: (f) => f.priorBig === 0 }
      ],
      sagaTake: [
        { t: "Stay. Play every week, get another season in the legs, then move. A young player sitting on a bench at a bigger club learns nothing.", when: (f) => f.regular },
        "I would not be in a rush. Moves go wrong when players go too early, and you do not always get a second chance."
      ],
      droughtTake: [
        "{droughtN} games is long enough for people to start asking questions, and {he} will hear them. That is the test now.",
        "Worried? Not yet. But a striker is judged on goals, and {droughtN} games without one is a run {he} needs to end soon."
      ],
      defLens: {
        good: [
          { t: "As a defender, what I liked was the body position: never square, always showing the attacker the way {he} wanted.", when: (f) => f.whoPos === "defender" },
          "That is proper defending. Not the last-ditch stuff that gets on the highlights, the positioning that means you do not need it."
        ],
        poor: [
          { t: "As a defender, I look at the goal and I look at {him}. Too far from the runner. That is a basic.", when: (f) => f.whoPos === "defender" && f.conceded > 0 },
          "You cannot switch off for a second at this level, and tonight was not {his} night.",
          "The basics were not there: the distances, the starting positions. {He} will not enjoy watching it back."
        ]
      },
      preview: [
        "This is a proper test for {surname}. {opp} will not give {him} the room {he} {has} been getting.",
        "Everyone wants to talk about {surname}. I want to see how {he} copes when the game is not going {his} way.",
        "I want to see {surname} do the ugly stuff tonight: pressing, tracking back, winning the second ball.",
        { t: "Good players have good nights. Very good players do it against sides like {opp}. Let us see.", when: (f) => f.top },
        "All the talk this week has been about {surname}. That kind of build-up can weigh on a young player."
      ],
      previewDef: [
        "I know how this goes for a young defender. One mistake on a night like this gets replayed all week. {surname} has to be switched on for ninety minutes, not eighty-five.",
        "Big test for {surname}. {opp} will run at {him} early and see if {he} can handle it.",
        "Defending at this level is concentration and communication. I want to hear {surname} talking from the first minute."
      ],
      previewGk: [
        "Big nights find goalkeepers out. I want to see {surname} dominate {his} box, not stay stuck on {his} line.",
        "It is not the saves you expect that make a goalkeeper on nights like this. It is the one you do not see coming."
      ],
      banterReply: [
        "Somebody has to keep {en} grounded.",
        "I am the only one here doing the job properly."
      ],
      // A good game in a defeat: credit, and the result.
      lossGood: [
        { t: "{He} did {his} bit. But {club} lost, and in games like this the best players drag a team over the line.", when: (f) => !f.modest },
        { t: "One good moment on a bad night for {club}. I do not think {he} will be happy with the rest of it.", when: (f) => f.modest },
        { t: "The assist was good. The rest of it, {he} will want to watch back.", when: (f) => f.modest && f.assisted && !f.scored },
        { t: "Fair play to {him} for the goal. It still ended in defeat, and that is what {he} will remember.", when: (f) => f.scored },
        "Individually, fine. But nobody in that dressing room will be talking about their own game.",
        "Credit to {him}. But a defeat is a defeat, and {he} will know that better than anyone."
      ],
      praiseRight: [
        "I can be generous too, you know.",
        "See? I do say nice things sometimes."
      ],
      praiseWrong: [
        "There you go. I gave {him} the benefit of the doubt and look what happened.",
        "That is what I get for being generous."
      ],
      praiseWrongTonight: [
        { t: "There you go. I gave {him} the benefit of the doubt and look what happened.", when: (f) => !f.good },
        { t: "That is what I get for being generous.", when: (f) => !f.good },
        { t: "No goal, so I was wrong. {He} still had a very good game.", when: (f) => f.good && !f.scored },
        "Wrong on that one. Fair enough."
      ],
      doubtRight: [
        "Told you.",
        "I said it, and I take no pleasure in it. Well, a bit."
      ],
      doubtRightTonight: [
        { t: "Told you.", when: (f) => !f.good },
        { t: "I said it, and I take no pleasure in it. Well, a bit.", when: (f) => !f.good },
        { t: "I said {he} would not score, and {he} did not. I will give {him} the assists, though.", when: (f) => f.good && f.assisted && !f.scored && f.claimType === "score-next" && !f.claimInvolved },
        { t: "Right about the goal. Wrong about the game: {he} was very good.", when: (f) => f.good && !f.scored && f.claimType === "score-next" },
        { t: "{opp} scored, as I said. Not much {he} could do about it, though.", when: (f) => f.good && f.claimType === "clean-sheet" },
        "I got that one right. It happens."
      ],
      doubtWrong: [
        { t: "Good performance. No arguments from me tonight.", when: (f) => !f.loss && !f.modest },
        "Yeah, I said that. I was wrong, and I am glad to say so.",
        { t: "Fair enough, {he} proved me wrong there. Shame about the result.", when: (f) => f.loss }
      ],
      predictYes: [
        "I will go with {surname} to score. Do not get used to it.",
        "Fine. {surname} scores. There, I said it.",
        "I think {he} scores, and I think you will all remind me of it."
      ],
      predictNo: [
        "{opp} keep {him} off the scoresheet.",
        "Not tonight. {opp} will have done their homework on {him}.",
        "No goal. This is a step up from what {he} {has} been facing.",
        "{opp} have been here before. I cannot see {him} scoring."
      ],
      predictInvolvedYes: [
        "Fine, I will say {surname} gets an assist. There, I said something nice.",
        "{surname} sets one up. I can see {him} finding a pass or two tonight."
      ],
      predictInvolvedNo: [
        "Nothing from {surname} in the final third tonight. This is a step up.",
        "{opp} will take {him} out of the game. No goal, no assist."
      ],
      predictCleanYes: [
        "I will say clean sheet. Do not get used to me being this positive.",
        "{club} keep it tight tonight. I can see them keeping {opp} out."
      ],
      predictCleanNo: [
        "{opp} score. Teams at this level always get a chance or two, and they will take one.",
        "No clean sheet. {opp} will have done their homework on {surname}."
      ]
    },
    enthusiast: {
      good: [
        "I love watching {him} play. {He} plays with no fear, and you cannot teach that.",
        { t: "At {ageYears}, doing that on this stage? Come on. That is special.", when: (f) => f.ucl && f.youngish },
        { t: "I have been saying it for weeks. Now everybody can see it.", when: (f) => f.whoWeeks && !f.loss && !f.modest },
        { t: "What I like most is the freedom. When young players play without fear, you get nights like this.", when: (f) => f.outfield && !f.loss && !f.modest },
        { t: "Gutted for {him}. {He} did everything {he} could, and on another day that is enough.", when: (f) => f.loss },
        { t: "Nobody in that dressing room will be pointing at {surname}. {He} gave everything.", when: (f) => f.loss },
        { t: "That is a goalkeeper who wants the big moments. Some of those saves were outstanding.", when: (f) => f.gk && f.saves >= 3 },
        { t: "Nobody got past {him}. When a defender plays like that, the whole team grows.", when: (f) => f.def && f.cs },
        { t: "That is why I get so excited about {him}. You saw it. Everybody saw it.", when: (f) => !f.modest },
        { t: "Not {his} best game, but look at the moment. When it mattered, {he} made the difference.", when: (f) => f.modest && f.involved && f.win },
        { t: "Not a perfect night for {him}, but {he} still produced something. Good players find a way.", when: (f) => f.modest && f.involved }
      ],
      ivBold: [
        "I love it. Let {him} talk.",
        "That is what you want: a player who believes in {himself}."
      ],
      // A quiet game: the enthusiast is not worried.
      quiet: [
        "Not {his} day, but I am not worried. Players like {him} have quiet games.",
        { t: "A short run-out. Give {him} more minutes and you will see more.", when: (f) => f.mins < 30 && !f.started }
      ],
      defend: [
        { t: "Hold on. {Hes} {ageYears}. One bad game and we are writing {him} off? Not on my watch.", when: (f) => f.youngish },
        "Hold on. One bad game and we are writing {him} off? Not on my watch.",
        "Everybody has an opinion when it goes wrong. I want to see how {he} responds next time out.",
        "Even the very best have nights like this. What matters is the reaction."
      ],
      banter: [
        "{sk} would find something wrong with a clean sheet.",
        "{sk}, you are allowed to enjoy football, you know.",
        "Look at {sk}'s face. You know I am right."
      ],
      eliteYoungYes: [
        "For me, yes. Elite young player. I am not waiting until May.",
        "Yes. Easy. Look at the games {he} {has} turned up in."
      ],
      overhypedNo: [
        { t: "Overhyped? {Hes} {ageYears}, with {seasonGoalsText} this season. What exactly are we expecting?", when: (f) => (f.att || f.mid) && f.youngish && f.scoredBefore },
        "No chance. Bad nights are part of it. The ceiling has not changed because of ninety minutes.",
        { t: "One bad game does not undo {seasonLine}.", when: (f) => f.involvedBefore },
        "Overhyped is a word for people who only watch the highlights. Watch {him} every week and you see the player.",
        { t: "Goalkeepers make mistakes in front of everybody. That does not make {him} overhyped, it makes {him} a goalkeeper.", when: (f) => f.gk }
      ],
      breakout: [
        "This is what this competition does: one night, and the whole of Europe knows the name.",
        { t: "I have been telling people about {him} for months. Now everybody knows.", when: (f) => f.whoMonths },
        "A year from now we will look back at this season as the start of it. I am convinced."
      ],
      sagaTake: [
        "Wherever {he} ends up, {he} will be fine. Players like this find a way.",
        { t: "Look at the way {he} played tonight. Does that look like somebody distracted by transfer talk?", when: (f) => f.good }
      ],
      droughtTake: [
        "Goals come in runs. {He} {is} still getting into the positions, and the goals will come.",
        "Strikers have spells like this. I would still want {him} in my team every week."
      ],
      preview: [
        "If {he} gets one early, watch out. That is when {he} {is} at {his} best.",
        "I cannot wait to watch {him} against {opp}. This is the kind of night that suits {him}.",
        "Give {him} the ball and get out of the way. That is my tactical analysis.",
        "I have been looking forward to this one all week, mainly because of {surname}.",
        { t: "Big crowd, big opponent, young player with no fear. I like it.", when: (f) => f.top }
      ],
      previewMid: [
        "Give {him} the ball and let {him} run the game. That is my tactical analysis.",
        "I love watching {surname} in there. Never hides, always wants the ball."
      ],
      previewDef: [
        { t: "As a defender myself, I love watching {surname}. Reads the game, never panics.", when: (f) => f.whoPos === "defender" },
        { t: "Big crowd, big opponent, young defender with no fear. I like it.", when: (f) => f.top },
        "I like {surname} on nights like this. Calm, reads it early, never panics."
      ],
      previewGk: [
        "A young goalkeeper on a night like this? I would be nervous. {surname} will not be.",
        "I have a good feeling about {surname} tonight. Big saves on big nights."
      ],
      praiseRight: [
        { t: "What did I tell you? I said it.", when: (f) => !f.loss },
        { t: "I am taking a lap of honour for that one.", when: (f) => !f.loss && !f.modest },
        { t: "I called it, but I am not celebrating. Not with that result.", when: (f) => f.loss },
        { t: "At least I got one thing right tonight. Shame about the result.", when: (f) => f.loss }
      ],
      praiseWrong: [
        "Fine, I got that one wrong. I will still back {him} next time.",
        "Not my finest prediction. I am still on the bandwagon, though."
      ],
      doubtRight: [
        "I hate being right about that one.",
        "Sometimes I wish I was wrong. That was one of those times."
      ],
      doubtRightTonight: [
        { t: "I hate being right about that one.", when: (f) => !f.good },
        { t: "Sometimes I wish I was wrong. That was one of those times.", when: (f) => !f.good },
        { t: "Right, but who cares? {He} was brilliant anyway.", when: (f) => f.good },
        "I will take being right, I suppose."
      ],
      doubtWrong: [
        "Best thing about being wrong: {he} proved me wrong. Love it.",
        "Wrong, and I have never been happier about it."
      ],
      predictYes: [
        "{surname} scores tonight.",
        "{surname} to score. I am not even thinking about it.",
        "{He} scores. Maybe two.",
        "Goal for {surname}. Write it down."
      ],
      predictNo: [
        "I will be careful tonight: no goal for {surname}. It hurts me to say it.",
        "My heart says {he} scores, my head says {opp} are too good. I am going with my head, just this once."
      ],
      predictInvolvedYes: [
        "{surname} gets an assist. Maybe a goal as well. I am feeling generous.",
        "Goal or assist for {surname}. Easy."
      ],
      predictInvolvedNo: [
        "I will be careful tonight: {opp} keep {him} quiet. It hurts me to say it.",
        "Not tonight for {surname}, I think. {opp} will be all over {him}."
      ],
      predictCleanYes: [
        "Clean sheet. I have a feeling about this one.",
        "Nobody is getting past {surname} tonight. Clean sheet, write it down."
      ],
      predictCleanNo: [
        "My heart says clean sheet, my head says {opp} score at least once. Head wins, just this once.",
        "I would love to say clean sheet. I just think {opp} will find a way at some point."
      ]
    },
    keeper: {
      // From the goalkeeper's side, by the type of the first goal the player scored.
      finish: {
        early: [
          { t: "From a goalkeeper's point of view, the one that hurts is the early strike: hit before the keeper could set the feet. Nothing you can do.", when: (f) => f.whoPos === "goalkeeper" },
          "The keeper is not set when that is hit, and that is the point. {surname} took the shot before the keeper was ready."
        ],
        wait: [
          { t: "As a keeper, the striker you fear is not the one who hits it hardest. It is the one who waits. {surname} waited.", when: (f) => f.whoPos === "goalkeeper" },
          "The keeper wants the striker to commit first. {surname} did not, and once the keeper moves, it is over."
        ],
        close: [
          "From that close, the keeper has no chance. The work was done before the ball arrived.",
          "Nothing a keeper can do from there. The only question is who gets there first, and it was {surname}."
        ],
        header: [
          "Headers like that are a keeper's nightmare: the ball changes direction late and there is no time to adjust.",
          "With a header from that close, the keeper can only react. Get the direction right, like {surname} did, and there is no chance."
        ],
        "free-kick": [
          { t: "As a keeper you set your wall and you trust it. When the ball goes over and dips like that, there is nothing left to do.", when: (f) => f.whoPos === "goalkeeper" },
          "Over the wall and dipping. The keeper has to wait to see it, and by then it is too late."
        ],
        penalty: [
          "Penalties are a guessing game for the keeper until the taker gives something away. {surname} gave nothing away.",
          "The run-up gave nothing away and the placement was right. Against a penalty like that, the keeper needs luck."
        ],
        other: [
          "For a keeper, the worst finishes are the ones you do not see coming. That was one of them.",
          "The keeper is beaten by the decision more than the strike. {surname} picked the spot early and hit it."
        ]
      },
      mentality: [
        { t: "What I look at on these nights is the mentality. Big games are won by people who want the responsibility when it matters. {surname} wanted it.", when: (f) => f.good && !f.loss },
        { t: "It hurts, but what I saw was the mentality. {He} wanted the responsibility when it mattered, and that does not go away with the result.", when: (f) => f.good && f.loss },
        { t: "I have played in nights like this. You cannot fake it. Either you want the responsibility or you hide. {He} wanted it.", when: (f) => f.good && f.whoPos }
      ],
      gkGood: [
        { t: "The saves {he} made were the ones that mattered. Set early, strong hands, no fuss.", when: (f) => f.saves >= 1 },
        { t: "Goalkeepers get remembered for mistakes. There were none, and the saves that mattered were made.", when: (f) => f.saves >= 1 && f.conceded <= 1 },
        { t: "A clean sheet, and nothing about it was lucky. {He} {was} in the right place every time.", when: (f) => f.cs },
        "Calm, all game. That spreads to the defenders in front of {him}."
      ],
      gkPoor: [
        "Every goalkeeper has had a night like that. The test is the next training session, not the next game.",
        "It was not {his} day. A goalkeeper has to forget it quickly, and the good ones do."
      ],
      sagaTake: [
        "It gets to everybody a little. The ones who last are the ones who can leave it in the dressing room.",
        { t: "The best thing {he} can do is what {he} did tonight: play, and let other people do the talking.", when: (f) => f.good }
      ],
      preview: [
        "Nights like this are about the mentality. I want to see who wants the ball when it gets difficult.",
        "From the goal you can tell who is nervous in the first five minutes. I will be watching for that.",
        "Experience matters on these nights. The young ones have to learn it on the pitch."
      ],
      previewGk: [
        { t: "As a goalkeeper I watch the young ones in the warm-up. The first catch, the first kick, the body language. It tells you how {he} {is} feeling.", when: (f) => f.whoPos === "goalkeeper" },
        "On nights like this a goalkeeper has to be loud. Organise, talk, take charge. I want to hear {surname} from up here."
      ]
    },
    whiparound: {
      scene: [
        "I am down by the pitch, and the {side} supporters are still here, still singing.",
        { t: "The atmosphere has not dropped since the final whistle. There is one name being sung, and you can guess whose it is.", when: (f) => f.big },
        "Plenty of noise still at this end of the ground. The {side} fans know what they have just seen."
      ],
      sceneLoss: [
        "A subdued end here. The {side} supporters are filing out quietly.",
        "It has gone very quiet on the {side} side of the ground."
      ],
      goalCall: [
        "Goal in {matchName}! {surname} for {club}, {minuteText}.",
        "We have to go to {matchName}: {surname} has scored, {minuteText}."
      ],
      goalCallNoMin: [
        "Goal in {matchName}! {surname} for {club}.",
        "We have to go to {matchName}: {surname} has scored."
      ],
      assistCall: [
        "Goal in {matchName} for {club}, {minuteText}, and it is {surname} who sets it up.",
        "Goal for {club} in {matchName}, {minuteText}. {surname} with the assist."
      ],
      assistCallNoMin: [
        "Goal in {matchName} for {club}, and it is {surname} who sets it up.",
        "Goal for {club} in {matchName}. {surname} with the assist."
      ],
      interviewLead: [
        "I grabbed {surname} on the way off the pitch.",
        "We managed a couple of questions with {surname} after the game."
      ]
    },
    // Former forwards on a highlights or studio panel. Not written in the first person about their
    // own careers: the registry does not record every pundit's playing position.
    striker: {
      neutral: [
        { t: "A quiet one. The movement was there at times; the end product was not.", when: (f) => f.att || f.mid },
        "Nothing much happened around {him}. That is a team thing as much as a player thing.",
        { t: "Not a lot to judge from {minutes} minutes off the bench.", when: (f) => f.mins < 30 && !f.started }
      ],
      good: [
        { t: "I love that. Proper centre-forward play: in the right place, and the finish is decided before the ball arrives.", when: (f) => f.att && f.scored },
        { t: "Movement first, finish second. The movement is what gets you the chance; most people only see the finish.", when: (f) => f.scored && f.outfield },
        { t: "That is the bit you cannot coach: wanting it more than the defender. {He} wanted it.", when: (f) => f.att || f.mid },
        { t: "What I liked was the work without the ball. {He} kept pulling defenders around, and that made room for everybody else.", when: (f) => (f.att || f.mid) && !f.scored },
        { t: "Every time {club} needed somebody to take the ball, {surname} wanted it.", when: (f) => f.mid },
        { t: "Forwards want to get at a defender and turn them. Nobody managed that against {surname}.", when: (f) => f.def },
        { t: "From a striker's point of view, that is the kind of goalkeeper you hate playing against: never goes down early, makes you beat {him}.", when: (f) => f.gk },
        "Good performance. {He} did the simple things well, and at this level that wins you games."
      ],
      poor: [
        { t: "Strikers have days like that. What you do not want is to stop getting into the positions. {He} kept getting there, which is the good news.", when: (f) => f.att },
        { t: "Too many touches in the box. In there you have to be ruthless: one touch and shoot.", when: (f) => f.att || f.mid },
        { t: "Not a good day. {He} will look at the goals and know {he} could have done better with at least one of them.", when: (f) => (f.def || f.gk) && f.conceded > 0 },
        "One to forget. The best thing {he} can do is get the next game played."
      ]
    },
    // Studio analysts (a former player or a journalist): tactics and roles, never the speaker's
    // own playing career.
    analyst: {
      good: [
        { t: "Tactically, {club} are getting {him} the ball in the areas {he} likes, and {he} {is} doing the rest.", when: (f) => (f.att || f.mid) && !f.loss },
        { t: "No consolation in the result, but {club} found {him} in the right areas all game, and {he} did {his} part.", when: (f) => (f.att || f.mid) && f.loss },
        { t: "Look at the shape when {club} win it back: {surname} is the first option every time. The whole team plays through {him} now.", when: (f) => (f.mid || f.att && f.involved) && f.regular && !f.modest },
        { t: "What strikes me is how {club} have built around {him}. That is a big statement about how they rate {him}.", when: (f) => f.outfield && f.regular && !f.intl },
        { t: "Look at how high {club} can hold the line with {him} in there. {He} reads it early, and the whole back four steps up with {him}.", when: (f) => f.def },
        { t: "The calm on the ball is what I like. {club} can build from the back because {he} does not panic under pressure.", when: (f) => f.def },
        { t: "{club} can play out from the back because {he} {is} so comfortable with the ball at {his} feet. That changes how the whole team starts its attacks.", when: (f) => f.gk },
        { t: "The clean sheet is the headline, but look at the positioning. {He} {is} set every time the shot comes, and that is why the saves look easy.", when: (f) => f.gk && f.cs }
      ],
      poor: [
        { t: "The issue was the supply as much as the player. {Club} could not get {him} the ball where {he} wanted it.", when: (f) => f.att || f.mid },
        { t: "It is a team problem first. But at this level the best players solve team problems on their own now and again.", when: (f) => f.outfield },
        { t: "Defensively it was not good enough, and {he} will know it. The distances between {him} and the next defender were too big for too long.", when: (f) => f.def },
        { t: "For a goalkeeper the decisions are everything. A couple of them were wrong, and at this level that costs you.", when: (f) => f.gk }
      ],
      // A quiet game: no praise and no inquest.
      neutral: [
        "A quiet game for {surname}: {statLine}. Some games pass you by, and this was one of them.",
        { t: "Not much of the ball for {surname}, and {club} did not play through {him} the way they usually do.", when: (f) => f.outfield && f.regular && f.mins >= 45 },
        { t: "A steady game in goal: {statLine}. Nothing to fault, not much to praise.", when: (f) => f.gk },
        { t: "Solid at the back without standing out: {statLine}.", when: (f) => f.def },
        { t: "{minutes} minutes off the bench, and not much time to change the game.", when: (f) => f.mins < 30 && !f.started }
      ],
      role: [
        { t: "On the screen you can see what we mean: the runs, the angles, and the numbers that come with them, {seasonLine}.", when: (f) => f.good && (f.att || f.mid) },
        { t: "On the screen you can see what we mean: the positions, the timing, and what it adds up to, {seasonLine}.", when: (f) => f.good && (f.def || f.gk) },
        "Put it in context: {seasonLine}."
      ]
    },
    newsreporter: {
      transfer: [
        "The news here is {transferLine}. We will keep you updated through the day.",
        "This has just come in: {transferLine}."
      ],
      transferFollowUp: [
        "There is movement on the story we have been following: {transferLine}.",
        "An update on a story we have been following: {transferLine}."
      ]
    },
    // El Chiringuito's presenter opens; the show runs late at night, sometimes the day after the game.
    debatehost: {
      open: [
        "Good evening, and welcome. There is only one subject at this table: {surname}.",
        "Good evening. {club} {resultVs} {opp}, and the debate is open: {surname}.",
        { t: "Welcome. We have been talking about {surname} for weeks, and there is more to talk about.", when: (f) => f.whoWeeks },
        { t: "Good evening. One name at this table, and everybody knows which one: {surname}.", when: (f) => f.stage >= 3 }
      ]
    },
    // El Chiringuito's panel: fictional panellists described only by allegiance (the 2026-27 panel is
    // not confirmed), so no real person says these. f.rivalOpp: the opponent is the rival panellist's
    // own club. f.panelDoubted / f.panelWeeks: the rival has been on earlier shows about this player
    // (for two weeks or more). No "tonight": the show can air the day after the game.
    chiringuito: {
      homePos: [
        { t: "This is a player for the next ten years. Write it down.", when: (f) => f.youngish && !f.loss },
        "That is a {side} player. That is what this shirt asks for.",
        { t: "What else does {he} have to do? Tell me. What else?", when: (f) => f.panelDoubted },
        { t: "You heard the stadium at the end. The people know what they are watching.", when: (f) => f.home && f.win },
        { t: "Nobody in Spain has anything like this right now. Nobody.", when: (f) => f.big },
        { t: "I want to see the people who doubted {him} come on this show and apologise.", when: (f) => f.panelDoubted && f.good && !f.loss },
        { t: "A draw, fine. But without {surname} it is a defeat.", when: (f) => f.draw && f.involved },
        { t: "The result hurts, but do not touch {surname}. {He} was the best thing about {club}.", when: (f) => f.loss },
        { t: "{GoalsWord}, and people still want to argue with me. Incredible.", when: (f) => f.goals >= 2 },
        { t: "Look at the numbers: {seasonLine}. And some people still have doubts.", when: (f) => f.panelDoubted && (f.scoredBefore || f.assistedBefore) },
        { t: "Nobody got past {him}. Nobody. That is a defender.", when: (f) => f.def && f.cs },
        { t: "Without {him} in goal, {club} do not get that result. It is that simple.", when: (f) => f.gk && f.good && !f.loss },
        { t: "I have watched football for a long time. Players like this do not come along every year.", when: (f) => f.good && !f.loss },
        { t: "Do not ask me about the result. Ask me about {surname}, and I will tell you {he} {was} the only one who turned up.", when: (f) => f.loss && f.involved }
      ],
      homeNeg: [
        "Everyone has a bad day. I am not going to burn {him} for one game.",
        { t: "The problem was not {surname}, it was the system. {He} {was} isolated all game.", when: (f) => (f.att || f.mid) && !f.win },
        { t: "Give {him} the ball where {he} wants it and you will see a different player.", when: (f) => f.att || f.mid },
        { t: "I will not hear it. {He} {has} given this club too much already this season.", when: (f) => f.involvedBefore },
        { t: "Tired. {He} {has} started nearly every game lately. Rest {him} and you will see.", when: (f) => f.regular },
        { t: "A goalkeeper can have a bad day like anyone. One bad day does not change what {he} {is}.", when: (f) => f.gk },
        { t: "Defending is the whole team. Do not put that on {surname} alone.", when: (f) => f.def },
        { t: "You want to talk about one bad game? Fine. Then we talk about the good ones too.", when: (f) => f.involvedBefore || f.goodRun }
      ],
      rivalPos: [
        { t: "One game. Let us see {him} do it in {bigGame}.", when: (f) => !f.rivalOpp && !f.provenTop },
        "Good, fine. But you are already talking about {him} like a legend. Calm down.",
        { t: "Against {opp}? Please.", when: (f) => !f.top && !f.rivalOpp && f.win },
        { t: "Every time {he} scores, this table acts like it has never seen a goal.", when: (f) => f.scored },
        { t: "Wait until {he} plays against a real defence.", when: (f) => !f.strong && !f.rivalOpp && (f.att || f.mid) && !f.loss },
        { t: "A goal in a defeat. Is that what we celebrate at this table now?", when: (f) => f.scored && f.loss && !f.rivalOpp },
        { t: "I only have one thing to say about this game, and it is the score.", when: (f) => f.rivalOpp && f.loss },
        { t: "I am not talking about {surname}. I want to talk about the referee.", when: (f) => f.rivalOpp && f.win },
        { t: "Nice goal. Shame about the result.", when: (f) => f.scored && !f.win },
        { t: "A goalkeeper making saves. That is the job. Do you want a medal for it?", when: (f) => f.gk },
        "I will say it: a good game. One good game. Let us not get carried away.",
        { t: "It hurts me to say it, but {he} was the best player on the pitch.", when: (f) => f.rivalOpp && f.big }
      ],
      rivalNeg: [
        { t: "I have been saying it for weeks: {surname} is overrated.", when: (f) => f.panelWeeks },
        { t: "Where is the great star now? Nowhere.", when: (f) => f.stage >= 3 },
        { t: "All that noise, and this is what we get.", when: (f) => f.stage >= 3 },
        { t: "Invisible. Completely invisible.", when: (f) => f.att || f.mid },
        { t: "And that is the goalkeeper {club} want to build around?", when: (f) => f.gk },
        "A bad game is a bad game. I am only saying what everybody saw.",
        { t: "Tell me one thing {he} did well. One. I am waiting.", when: (f) => f.outfield },
        { t: "I told you last time and you laughed. Who is laughing now?", when: (f) => f.panelDoubted }
      ],
      neutral: [
        "Both of you are exaggerating, as usual.",
        { t: "The truth is in the middle: a very good player who still has a lot to prove.", when: (f) => f.youngish || f.stage <= 3 },
        { t: "What I see is a young player under a lot of pressure. Be careful.", when: (f) => f.young },
        "Calm down, both of you. One game does not make a player, and one game does not finish one.",
        "The numbers say {seasonLine}. That is the only fact at this table.",
        { t: "Next week you will both say the opposite. I know you.", when: (f) => f.panelWeeks }
      ]
    }
  };
  var PERSONAL = {
    "micah-richards": [
      "I made my England debut at 18, and I remember how quickly the noise arrives. {He} looks completely at home in it."
    ],
    "jamie-carragher": [
      "I played 737 games for one club. You earn the big words over years, not nights."
    ],
    "thierry-henry": [
      "I won this competition with Barcelona in 2009, years into my career. Do not rush {him}."
    ],
    "peter-schmeichel": [
      "I won this competition in 1999. Big nights reward the players who stay calm the longest."
    ]
  };

  // src/engine/broadcast.js
  var say = (who, text, extra = {}) => text ? { who, text: sentenceCase(text), ...extra } : null;
  var seg = (title, kind, lines, extra = {}) => ({ title, kind, lines: lines.filter(Boolean), ...extra });
  function episode(base) {
    const prog = program(base.program);
    return {
      labels: [SIM],
      note: SIM_BROADCAST_NOTE,
      network: prog ? prog.network : null,
      programName: prog ? prog.name : base.program,
      sources: prog ? prog.sources : [],
      ...base,
      segments: base.segments.filter((s) => s && s.lines.length)
    };
  }
  var M_FACTS = /* @__PURE__ */ new WeakMap();
  function beforeFacts(m, ctx) {
    const v = ctx.v || {};
    const group = roleGroup(m.position);
    const ci = compInfo(m);
    const goalsBefore = (v.seasonGoals || 0) - m.goals.length;
    const assistsBefore = (v.seasonAssists || 0) - m.assists.length;
    const prev = (ctx.state?.matches || []).filter((x) => x.date < m.date && x.played).sort((a, b) => a.date < b.date ? -1 : 1);
    const club5 = prev.filter((x) => !compInfo(x).isIntl).slice(-5);
    const last3 = prev.slice(-3);
    return {
      group,
      att: group === "att",
      mid: group === "mid",
      def: group === "def",
      gk: group === "gk",
      outfield: group !== "gk",
      // A final is played at a neutral ground.
      top: isTopOpponent(m),
      league: m.comp === "league",
      points: isPointsGame(m),
      home: !!m.home && !ci.final,
      // A strong side (Atlético, Napoli...) is no "team that does not defend", even when not one of the giants.
      strong: ["giant", "elite", "big"].includes(opponentTier(m)),
      knockout: !!ci.knockout,
      final: !!ci.final,
      semi: !!ci.semi,
      month: Number(String(m.date).slice(5, 7)),
      intl: !!ci.isIntl,
      // Several games the same night: a European league phase and the early knockout rounds.
      manyGames: ci.isEuro && ["League phase", "Knockout play-offs", "Round of 16", ""].includes(m.stage || ""),
      scoredBefore: goalsBefore > 0,
      assistedBefore: assistsBefore > 0,
      involvedBefore: goalsBefore + assistsBefore > 0,
      regular: club5.length >= 4 && club5.filter((x) => x.started).length >= 4,
      // A goal or an assist against a top side before tonight: the "has not done it against a top
      // side yet" doubt is then simply untrue.
      provenTop: prev.some((x) => isTopOpponent(x) && (x.goals.length || x.assists.length)),
      goodRun: last3.length >= 3 && last3.every((x) => x.goals.length || x.assists.length || (x.rating ?? 6.8) >= 6.5)
    };
  }
  function scoringFacts(goals, assists) {
    return {
      goals: goals.length,
      assists: assists.length,
      scored: goals.length > 0,
      assisted: assists.length > 0,
      involved: goals.length + assists.length > 0,
      pen: goals.some((g) => g.type === "penalty"),
      types: new Set(goals.map((g) => g.type)).size
    };
  }
  function matchFacts(m, ctx) {
    const key = ctx.pre ? "pre" : ctx.half ? "half" : "post";
    let byM = M_FACTS.get(m);
    if (!byM) M_FACTS.set(m, byM = {});
    if (byM[key]) return byM[key];
    const f = beforeFacts(m, ctx);
    if (ctx.half) {
      Object.assign(f, scoringFacts(m.goals.filter((g) => g.min != null && baseMinute(g) <= 45), m.assists.filter((a) => a.min != null && baseMinute(a) <= 45)), { htKnown: !!m.ht });
    } else if (!ctx.pre) {
      const res = result(m);
      const q = quality(m);
      Object.assign(f, scoringFacts(m.goals, m.assists), {
        res,
        win: res === "W",
        draw: res === "D",
        loss: res === "L",
        shootout: !!m.pens,
        cs: isCleanSheet(m),
        conceded: m.score[1],
        saves: m.saves || 0,
        motm: !!m.motm,
        mins: m.minutes || 0,
        started: !!m.started,
        q,
        good: ["big", "good", "lossGood"].includes(q),
        big: q === "big",
        poor: q === "poor",
        // A goal or an assist on an otherwise ordinary night (a low match rating): praise stays measured.
        modest: ["good", "lossGood"].includes(q) && m.rating != null && m.rating < 6.8,
        secondHalf: [...m.goals, ...m.assists].some((x) => x.min != null && baseMinute(x) > 45)
      });
    }
    byM[key] = f;
    return f;
  }
  function airFacts(ctx, id) {
    const a = id && ctx.mem?.aired?.[id];
    const date = ctx.m?.date || ctx.e?.date;
    const doubted = !!id && (ctx.mem?.claims || []).some((c) => c.by === id && c.matchId !== ctx.m?.id && claimPolarity(c) === "doubt");
    return {
      pos: id && person(id)?.sim?.played || null,
      before: !!a,
      weeks: !!(a && date && a.n >= 2 && daysBetween(a.first, date) >= 14),
      months: !!(a && date && a.n >= 3 && daysBetween(a.first, date) >= 60),
      doubted
    };
  }
  function factsOf(ctx) {
    const v = ctx.v || {};
    const age = v.ageYears === "" || v.ageYears == null ? NaN : Number(v.ageYears);
    const known = Number.isFinite(age);
    const prog = ctx.programId || "";
    const who = typeof ctx.who === "string" ? ctx.who : null;
    const to = typeof ctx.to === "string" ? ctx.to : null;
    const w = airFacts(ctx, who);
    const t = airFacts(ctx, to);
    const f = {
      prog,
      ucl: !!ctx.ci?.isUCL,
      stage: ctx.stage ?? 0,
      predMode: ctx.predMode || null,
      young: known && age <= 21,
      youngish: known && age <= 23,
      older: known && age > 23,
      // An evening game (a 5pm kick-off or later; European nights when no time is logged, Monday
      // Night Football live), and a show on the day of the game rather than the day after.
      night: (ctx.m ? isEvening(ctx.m) : !!ctx.ci?.isUCL) || prog === "sky-mnf" && !ctx.later,
      today: !ctx.later,
      argued: !!ctx.flags?.ucltDebate,
      // The story being debated: a first big night against a top side is not yet "a pattern".
      priorBig: ctx.story?.priorBig ?? null,
      who,
      whoPos: w.pos,
      whoBefore: w.before,
      whoWeeks: w.weeks,
      whoMonths: w.months,
      whoDoubted: w.doubted,
      to,
      toPos: t.pos,
      toBefore: t.before,
      toWeeks: t.weeks,
      toDoubted: t.doubted,
      // A show's own facts (El Chiringuito's panel history).
      ...ctx.facts || {}
    };
    return ctx.m ? Object.assign(f, matchFacts(ctx.m, ctx)) : f;
  }
  var YOUNG = /\byoung\b|\bkid\b|\bteenager\b|\bwonderkid\b/i;
  var TONIGHT = /\btonight\b/i;
  var NIGHT = /\bnights?\b/i;
  var txt = (x) => typeof x === "string" ? x : x?.t;
  function fits2(x, f) {
    const t = txt(x);
    if (!t) return false;
    if (f.older && YOUNG.test(t)) return false;
    if (TONIGHT.test(t) && !f.today) return false;
    if (NIGHT.test(t) && !f.night) return false;
    return typeof x === "string" || !x.when || !!x.when(f);
  }
  function bankAt(voice, path) {
    let bank = BANK[voice];
    for (const k of path.split(".")) bank = bank?.[k];
    return Array.isArray(bank) && bank.length ? bank : null;
  }
  var debug = { onMiss: null };
  function pickT(ctx, voice, path) {
    const bank = bankAt(voice, path);
    if (!bank) return null;
    const f = factsOf(ctx);
    const said = ctx.spoken;
    const speaker = typeof ctx.who === "string" ? ctx.who : "";
    const fresh = (x) => !said || !said.has(`${speaker}|${txt(x)}`);
    let t = txt(pickWhere(ctx.rng, bank, ctx.used, `${voice}.${path}`, (x) => fits2(x, f) && fresh(x)));
    if (!t) t = txt(pickWhere(ctx.rng, bank, ctx.used, `${voice}.${path}`, (x) => fits2(x, f)));
    if (!t && debug.onMiss) debug.onMiss({ voice, path, facts: f });
    if (t && said) said.add(`${speaker}|${t}`);
    return t;
  }
  var US_AFTERNOON = /* @__PURE__ */ new Set(["ucl-today", "golazo-show"]);
  var local = (ctx, line2) => {
    if (!line2) return line2;
    if (ctx.m && !isEvening(ctx.m)) return dayWords(line2);
    return US_AFTERNOON.has(ctx.programId) ? todayWords(line2) : line2;
  };
  function L(ctx, voice, path, extra = {}) {
    const t = pickT(ctx, voice, path);
    return t ? local(ctx, fill(t, { ...ctx.v, ...ctx.deskNames, ...extra })) : null;
  }
  var S = (c, who, voice, path, extra = {}, to = null) => who ? say(who, L({ ...c, who, to }, voice, path, extra)) : null;
  function noteAired(mem, episodes, date) {
    const ids = /* @__PURE__ */ new Set();
    for (const ep of episodes) for (const sg of ep.segments || []) for (const l of sg.lines || []) if (typeof l.who === "string" && person(l.who)) ids.add(l.who);
    const aired = mem.aired || (mem.aired = {});
    for (const id of ids) {
      const a = aired[id] || (aired[id] = { n: 0, first: date, last: date });
      a.n += 1;
      a.last = date;
    }
  }
  var OPEN_KEY = { big: "openBig", good: "openGood", poor: "openPoor", neutral: "openNeutral", lossGood: "openLossGood" };
  var ROLE_SUFFIX = { att: "", mid: "Mid", def: "Def", gk: "Gk" };
  function byRole(voice, path, group) {
    const key = `${path}${ROLE_SUFFIX[group] || ""}`;
    return Array.isArray(BANK[voice]?.[key]) ? key : path;
  }
  function personal(ctx, personId) {
    const bank = PERSONAL[personId];
    if (!bank || ctx.usedPersonal.has(personId)) return null;
    ctx.usedPersonal.add(personId);
    return local(ctx, fill(ctx.rng.pick(bank), ctx.v));
  }
  function quality(m) {
    if (!m.played) return "absent";
    const res = result(m);
    const g = m.goals.length;
    const a = m.assists.length;
    const r = m.rating ?? (g ? 7.6 : 6.6);
    const group = roleGroup(m.position);
    const gkStar = group === "gk" && (m.saves || 0) >= 5 && res !== "L";
    if (!m.started && (m.minutes || 0) < 30 && !g && !a && !m.motm && !m.red) return "absent";
    const backLine = group === "def" || group === "gk" || m.position === "CDM";
    const cs = isCleanSheet(m) && backLine;
    if (res === "L" && (g || a || r >= 7.6)) return "lossGood";
    if (g >= 2 || g && a || r >= 8.5 || gkStar) return "big";
    if (g || a || r >= 7.4 || cs && r >= 6.5) return "good";
    if (r < 6.3 && !cs) return "poor";
    return "neutral";
  }
  function deskFor(progId, ci) {
    if (progId === "ucl-today") {
      const d = { host: "kate-scott", technician: "thierry-henry", skeptic: "jamie-carragher", enthusiast: "micah-richards", reporter: "nico-cantor" };
      if (ci.knockout && canAppear("peter-schmeichel", "broadcast")) d.keeper = "peter-schmeichel";
      for (const k of Object.keys(d)) if (!canAppear(d[k], k === "reporter" ? "interviewer" : "broadcast")) delete d[k];
      return d;
    }
    return {};
  }
  function deskNames(d) {
    return { sk: firstName(d.skeptic), en: firstName(d.enthusiast), te: firstName(d.technician), kp: firstName(d.keeper || d.technician) };
  }
  var highlightGraphic = (m, ctx) => m.goals.map((g, i) => ({
    kind: "highlight",
    goalType: g.type,
    minute: g.min,
    assist: g.assist || "",
    seed: `${ctx.bundleId}:${i}`,
    side: ["left", "right", "centre"][Math.floor(ctx.rng.next() * 3)],
    note: ILLUSTRATIVE_NOTE
  }));
  function statsGraphic(ctx) {
    const { m, v } = ctx;
    const rows = [["Minutes", m.minutes]];
    if (m.rating != null) rows.push(["Match rating", m.rating.toFixed(1)]);
    rows.push(["Goals", m.goals.length], ["Assists", m.assists.length]);
    if (m.shots != null) rows.push(["Shots", m.shots]);
    if (m.saves != null) rows.push(["Saves", m.saves]);
    rows.push(...graphicRows(m, 3));
    return { kind: "stats", title: `${v.surname} v ${v.opp}`, rows, foot: `Season: ${v.seasonLine.replace(" this season", "")}` };
  }
  function benchmarkGraphic(ctx, rec) {
    const rows = REG.benchmarks.uclHatTricks.filter((b) => b.days != null || b.id === "haaland").map((b) => ({
      name: b.name,
      age: b.days != null ? `${b.years}y ${b.days}d` : `${b.years}`,
      detail: b.club ? `${b.club} v ${b.opponent}, ${b.date?.slice(0, 4) || ""}` : "",
      label: FACT,
      sources: b.sources
    }));
    rows.push({ name: ctx.v.name, age: `${rec.facts.age.years}y ${rec.facts.age.days}d`, detail: `${ctx.v.club} v ${ctx.v.opp}`, label: SIM, you: true });
    rows.sort((a, b) => parseAge(a.age) - parseAge(b.age));
    return { kind: "benchmark", title: "Youngest Champions League hat-trick scorers", rows };
  }
  function parseAge(s) {
    const m = /^(\d+)y?\s*(\d+)?/.exec(s);
    return m ? Number(m[1]) * 365 + Number(m[2] || 182) : 99999;
  }
  function claimText(type, v) {
    switch (type) {
      case "goal-vs-top":
        return { said: `${v.surname} still had to do it against a top side`, own: `${v.he} had not done it against a top side yet` };
      case "consistency":
        return { said: `${v.surname} needed to do it in the league week in, week out`, own: `${v.he} had to prove it in the league` };
      case "ucl-level":
        return { said: `the next step for ${v.surname} was doing it again on a Champions League night`, own: "the next Champions League night would tell us more" };
      case "score-next":
        return { said: `${v.surname} would score next time out`, own: `${v.he} would score next time` };
      default:
        return { said: "", own: "" };
    }
  }
  function makeClaim(ctx, by, type, extra = {}) {
    const t = claimText(type, ctx.v);
    return addClaim(ctx.mem, {
      by,
      program: ctx.programId,
      matchId: ctx.m.id,
      date: ctx.m.date,
      target: extra.target || "next",
      said: extra.said || t.said,
      own: extra.own || t.own,
      test: { type, ...extra.test }
    });
  }
  function claimPolarity(c) {
    const t = c.test || {};
    if (t.type === "score-next" || t.type === "clean-sheet") return t.negate ? "doubt" : "praise";
    if (t.polarity) return t.polarity === "doubt" ? "doubt" : "praise";
    return t.type === "goal-vs-top" || t.type === "consistency" ? "doubt" : "praise";
  }
  function claimReply(ctx, c) {
    const voice = person(c.by)?.sim?.voice;
    const base = `${claimPolarity(c)}${c.status === "right" ? "Right" : "Wrong"}`;
    const key = c.target === "this" && BANK[voice]?.[`${base}Tonight`] ? `${base}Tonight` : base;
    const cx = { ...ctx, who: c.by, facts: { ...ctx.facts || {}, claimType: c.test?.type || null, claimInvolved: !!c.test?.involved } };
    if (voice === "skeptic" && c.target !== "this" && claimPolarity(c) === "doubt") {
      return c.status === "wrong" ? L(cx, "skeptic", "concede", { claim: c.own }) : L(cx, "skeptic", "doubleDown", { claim: c.own });
    }
    return ["skeptic", "technician", "enthusiast"].includes(voice) ? L(cx, voice, key) : null;
  }
  function revisitSegment(ctx, desk, resolvedNow) {
    const ids = Object.values(desk);
    const due = resolvedNow.filter((c) => ids.includes(c.by) && c.target !== "this" && !c.revisited);
    if (!due.length) return null;
    const lines = [];
    for (const c of due.slice(0, 2)) {
      const p = firstName(c.by);
      lines.push(S(ctx, desk.host, "host", "revisitIntro", { p, claim: c.said }, c.by));
      lines.push(say(c.by, claimReply(ctx, c)));
      markRevisited(c, ctx.bundleId);
    }
    return seg("We said it on this show", "revisit", lines, { claims: due.slice(0, 2).map((c) => ({ by: c.by, said: c.said, outcome: c.status, made: c.date })) });
  }
  function predictionsCheck(ctx, desk) {
    const preds = ctx.mem.claims.filter((c) => c.target === "this" && c.matchId === ctx.m.id && c.program === "ucl-today" && c.status !== "open");
    if (!preds.length) return null;
    const lines = [say(desk.host, L(ctx, "host", "predictionsCheck"))];
    const groups = [];
    for (const c of preds) {
      if (c.status === "void") continue;
      const g = groups.find((x) => x.said === c.said && x.status === c.status);
      if (g) g.claims.push(c);
      else groups.push({ said: c.said, status: c.status, claims: [c] });
    }
    for (const g of groups) {
      const names = g.claims.map((c) => firstName(c.by));
      const who = names.length === 1 ? `${names[0]} said` : names.length === 2 ? `${names[0]} and ${names[1]} both said` : `${listJoin(names)} all said`;
      lines.push(say(desk.host, `${who} ${g.said}. ${g.status === "right" ? "Correct." : "Not this time."}`));
      for (const c of g.claims) {
        lines.push(say(c.by, claimReply(ctx, c)));
        markRevisited(c, ctx.bundleId);
      }
    }
    return seg("Predictions check", "predictions", lines, { claims: preds.map((c) => ({ by: c.by, said: c.said, outcome: c.status })) });
  }
  function ucltPre(ctx) {
    const { m, ci, stage, stories } = ctx;
    if (!ci.isUCL) return null;
    const desk = deskFor("ucl-today", ci);
    if (!desk.host) return null;
    const c = { ...ctx, programId: "ucl-today", deskNames: deskNames(desk), pre: true };
    const big = stage >= 2 || ci.final || stories.some((s) => ["hot-streak", "breakout", "transfer-saga", "national-wave"].includes(s.type));
    const hist = ctx.mem.uclPre || (ctx.mem.uclPre = { n: 0, sinceSpot: 99 });
    const fresh = stories.some((s) => ["hot-streak", "transfer-saga", "new-club", "national-wave", "drought", "record-age"].includes(s.type));
    const spotlight = big && (hist.n === 0 || fresh || hist.sinceSpot >= 2);
    hist.n += 1;
    hist.sinceSpot = spotlight ? 0 : hist.sinceSpot + 1;
    const group = roleGroup(m.position);
    const segs = [];
    segs.push(seg("Welcome", "intro", [S(c, desk.host, "host", !big ? "preOpenQuiet" : !spotlight && c.rng.chance(0.5) ? "preOpenForm" : "preOpen")]));
    if (spotlight) {
      const age = ctx.age?.years ?? 30;
      const spot = [S(c, desk.host, "host", age <= 21 && stage <= 3 ? "youngTalentIntro" : "spotlightIntro")];
      spot.push(S(c, desk.technician, "technician", byRole("technician", "preview", group)));
      spot.push(S(c, desk.skeptic, "skeptic", byRole("skeptic", "preview", group)));
      spot.push(S(c, desk.enthusiast, "enthusiast", byRole("enthusiast", "preview", group)));
      const rows = group === "gk" ? [["Games", ctx.v.seasonApps], ["Clean sheets", ctx.v.seasonCleanSheets], ["Saves", ctx.v.seasonSaves]] : group === "def" ? [["Games", ctx.v.seasonApps], ["Clean sheets", ctx.v.seasonCleanSheets], ["Goals", ctx.v.seasonGoals], ["Assists", ctx.v.seasonAssists]] : [["Games", ctx.v.seasonApps], ["Goals", ctx.v.seasonGoals], ["Assists", ctx.v.seasonAssists]];
      segs.push(seg(age <= 21 && stage <= 3 ? "Breakout young talent" : "Player spotlight", "spotlight", spot, { graphic: { kind: "stats", title: `${ctx.v.surname} this season`, rows, foot: `Last five: ${ctx.v.formLine}` } }));
    } else if (desk.keeper) {
      segs.push(seg("The big nights", "preview", [S(c, desk.keeper, "keeper", byRole("keeper", "preview", group))]));
    }
    if (big && m.played !== void 0) {
      const lines = [];
      const streak = stories.some((s) => s.type === "hot-streak");
      const mode = group === "gk" ? "clean" : group === "att" || ctx.v.seasonGoals >= 3 ? "goal" : group === "mid" ? "involved" : "clean";
      c.predMode = mode;
      const v = ctx.v;
      const keeps = group === "gk" ? `${v.surname} would keep a clean sheet` : `${v.club} would keep a clean sheet`;
      const PRED = {
        goal: { yes: "predictYes", no: "predictNo", claim: (yes) => ["score-next", yes ? `${v.surname} would score` : `${v.surname} would not score`, { negate: !yes }] },
        involved: { yes: "predictInvolvedYes", no: "predictInvolvedNo", claim: (yes) => ["score-next", yes ? `${v.surname} would score or set one up` : `${v.opp} would keep ${v.surname} quiet`, { negate: !yes, involved: true }] },
        clean: { yes: "predictCleanYes", no: "predictCleanNo", claim: (yes) => ["clean-sheet", yes ? keeps : `${v.opp} would score`, { negate: !yes }] }
      }[mode];
      const predict = (who, chanceYes) => {
        if (!who) return;
        const yes = c.rng.chance(chanceYes);
        const voice = person(who)?.sim?.voice;
        lines.push(S(c, desk.host, "host", lines.length ? "predictionsAsk" : "predictionsIntro", { p: firstName(who) }, who));
        lines.push(S(c, who, voice, yes ? PRED.yes : PRED.no));
        const [type, said, test] = PRED.claim(yes);
        makeClaim(c, who, type, { target: "this", said, test });
      };
      if (big) {
        predict(desk.enthusiast, 0.8);
        if (spotlight || hist.n % 2 === 0) predict(desk.skeptic, streak ? 0.5 : 0.3);
        if (spotlight || hist.n % 2 === 1) predict(desk.technician, 0.5);
        segs.push(seg("Predictions", "predictions", lines));
      }
    }
    return episode({
      id: `${ctx.bundleId}:uclt-pre`,
      program: "ucl-today",
      kind: "pre",
      title: `UCL Today: ${ctx.v.matchName} preview`,
      date: m.date,
      phase: "before",
      at: -60,
      cast: Object.values(desk),
      segments: segs
    });
  }
  function ucltHalfTime(ctx) {
    const { m, ci } = ctx;
    if (!ci.isUCL || !m.played) return null;
    const firstHalf = m.goals.filter((g) => g.min != null && baseMinute(g) <= 45);
    const firstHalfA = m.assists.filter((a) => a.min != null && baseMinute(a) <= 45);
    if (!firstHalf.length && !firstHalfA.length) return null;
    const desk = deskFor("ucl-today", ci);
    if (!desk.host) return null;
    const c = { ...ctx, programId: "ucl-today", deskNames: deskNames(desk), half: true };
    const htLine = firstHalf.length ? firstHalf.length === 1 ? "scored" : `scored ${firstHalf.length === 2 ? "twice" : firstHalf.length + " times"}` : "set one up";
    const lines = [S(c, desk.host, "host", "htOpen", { htLine, htScore: ctx.v.htScore, htPhrase: ctx.v.htPhrase })];
    if (firstHalf.length) lines.push(S(c, desk.technician, "technician", `att.${firstHalf[0].type}`) || S(c, desk.technician, "technician", "att.other"));
    lines.push(S(c, desk.enthusiast, "enthusiast", "good"));
    return episode({
      id: `${ctx.bundleId}:uclt-ht`,
      program: "ucl-today",
      kind: "halftime",
      title: "UCL Today: half-time",
      date: m.date,
      phase: "during",
      at: 48,
      cast: [desk.host, desk.technician, desk.enthusiast].filter(Boolean),
      segments: [seg("Half-time", "halftime", lines)]
    });
  }
  function ucltPost(ctx) {
    const { m, ci, stage, stories, interviews, resolvedNow } = ctx;
    if (!ci.isUCL) return null;
    const desk = deskFor("ucl-today", ci);
    if (!desk.host || !m.played) return null;
    const q = quality(m);
    if (q === "absent") return null;
    const lead = stories[0];
    const notable = q !== "neutral" || stage >= 3 || lead && lead.intensity >= 0.8;
    if (!notable) return null;
    const c = { ...ctx, programId: "ucl-today", deskNames: deskNames(desk) };
    const group = roleGroup(m.position);
    const top = isTopOpponent(m);
    const f = factsOf(c);
    const segs = [];
    segs.push(seg("Top of the show", "intro", [S(c, desk.host, "host", OPEN_KEY[q])], { graphic: statsGraphic(c) }));
    const react = [];
    if (q === "big" || q === "good" || q === "lossGood") {
      if (desk.enthusiast) {
        react.push(S(c, desk.host, "host", "askEnthusiast", { p: firstName(desk.enthusiast) }, desk.enthusiast));
        react.push(S(c, desk.enthusiast, "enthusiast", "good"));
        const pl = (ctx.age?.years ?? 30) <= 21 ? personal(c, desk.enthusiast) : null;
        if (pl) react.push(say(desk.enthusiast, pl));
      }
      if (desk.skeptic) {
        react.push(S(c, desk.host, "host", "askSkeptic", { p: firstName(desk.skeptic) }, desk.skeptic));
        if (top && (m.goals.length || q === "big")) react.push(S(c, desk.skeptic, "skeptic", "grudging"));
        else if (q === "big" || q === "good") {
          react.push(S(c, desk.skeptic, "skeptic", "doubt"));
          if ((f.att || f.mid) && !top && !f.provenTop && !ctx.mem.claims.some((x) => x.by === desk.skeptic && x.status === "open" && x.test.type === "goal-vs-top")) {
            react.push(S(c, desk.skeptic, "skeptic", "doubtAgainstTop"));
            makeClaim(c, desk.skeptic, "goal-vs-top", { test: { polarity: "doubt", window: 2 } });
          }
          if (desk.enthusiast && c.rng.chance(0.6)) {
            react.push(S(c, desk.enthusiast, "enthusiast", "banter"));
            react.push(S(c, desk.skeptic, "skeptic", "banterReply"));
          }
        } else react.push(S(c, desk.skeptic, "skeptic", "lossGood"));
      }
    } else if (q === "poor") {
      if (desk.skeptic) {
        react.push(S(c, desk.host, "host", "askSkeptic", { p: firstName(desk.skeptic) }, desk.skeptic));
        react.push(S(c, desk.skeptic, "skeptic", group === "def" ? "defLens.poor" : "poor"));
      }
      if (desk.enthusiast) {
        react.push(S(c, desk.host, "host", "askEnthusiast", { p: firstName(desk.enthusiast) }, desk.enthusiast));
        react.push(S(c, desk.enthusiast, "enthusiast", "defend"));
        makeClaim(c, desk.enthusiast, "score-next", { said: `${ctx.v.surname} would bounce back next time out`, own: `${ctx.v.he} would bounce back`, test: { involved: true } });
      }
    }
    segs.push(seg("Reaction", "reaction", react));
    const tech = [];
    if (desk.technician) {
      const te = desk.technician;
      tech.push(S(c, desk.host, "host", q === "poor" ? "askTechnicianPoor" : "askTechnician", { p: firstName(te) }, te));
      if (group === "att" || m.goals.length) {
        if (m.goals.length >= 3) tech.push(S(c, te, "technician", "att.hatTrick"));
        for (const g of m.goals.slice(0, m.goals.length >= 3 ? 1 : 2)) tech.push(S(c, te, "technician", `att.${g.type}`) || S(c, te, "technician", "att.other"));
        if (m.assists.length) tech.push(S(c, te, "technician", "att.assist"));
        if (!m.goals.length && !m.assists.length) tech.push(S(c, te, "technician", q === "poor" ? "att.poor" : q === "neutral" ? "att.neutral" : "att.noGoalGood"));
      } else {
        tech.push(S(c, te, "technician", `${group}.${q === "poor" ? "poor" : q === "neutral" ? "neutral" : "good"}`));
      }
      if (group === "def" && q !== "poor" && q !== "neutral") tech.push(S(c, desk.skeptic, "skeptic", "defLens.good"));
    }
    segs.push(seg(m.goals.length ? "The goals" : "The performance", "analysis", tech, { graphics: highlightGraphic(m, c) }));
    if (desk.keeper && (m.goals.length || group === "gk")) {
      const kp = desk.keeper;
      const kl = [S(c, desk.host, "host", "askKeeper", { p: firstName(kp) }, kp)];
      if (group === "gk") kl.push(S(c, kp, "keeper", q === "poor" ? "gkPoor" : "gkGood"));
      else {
        const t = m.goals[0]?.type;
        const key = { header: "header", "free-kick": "free-kick", penalty: "penalty", "long-range": "early", volley: "early", "one-on-one": "wait", chip: "wait", solo: "wait", "tap-in": "close", rebound: "close" }[t] || "other";
        kl.push(S(c, kp, "keeper", `finish.${key}`));
      }
      if (["big", "good", "lossGood"].includes(q)) kl.push(S(c, kp, "keeper", "mentality"));
      const pk = personal(c, kp);
      if (pk && c.rng.chance(0.5)) kl.push(say(kp, pk));
      segs.push(seg("The goalkeeper's view", "keeper", kl));
    }
    const rec = stories.find((s) => s.type === "record-age");
    if (rec) segs.push(debate(c, desk, "record-age", rec));
    const debateType = ["overhyped", "elite-young", "breakout", "big-game", "transfer-saga", "drought", "new-club", "national-wave"].find((t) => stories.some((s) => s.type === t) && (t !== "overhyped" || q === "poor"));
    if (debateType) {
      const d = debate(c, desk, debateType, stories.find((s) => s.type === debateType));
      if (d) {
        segs.push(d);
        ctx.flags.ucltDebate = debateType;
      }
    }
    const cbs = interviews.find((i) => i.outlet === "cbs-sports" && i.kind === "flash");
    if (desk.reporter) {
      const loc = [say(desk.host, `Let us go down to ${firstName(desk.reporter)}.`)];
      loc.push(S(c, desk.reporter, "whiparound", result(m) === "L" ? "sceneLoss" : "scene"));
      if (cbs) {
        loc.push(S(c, desk.reporter, "whiparound", "interviewLead"));
        if (cbs.picked.length) {
          for (const pk of cbs.picked) {
            loc.push(say(desk.reporter, pk.q, { interview: true }));
            loc.push(say("player", pk.a, { interview: true }));
          }
        } else loc.push(say("system", "Your CBS interview is waiting for your answers on the Matchday screen.", { pending: cbs.id }));
      }
      segs.push(seg("On location", "location", loc));
      if (cbs && cbs.mainTone && desk.skeptic) {
        const react2 = [];
        if (cbs.mainTone === "fiery" || cbs.mainTone === "confident") {
          react2.push(S(c, desk.host, "host", "ivBold", { p: firstName(desk.skeptic) }, desk.skeptic));
          react2.push(S(c, desk.skeptic, "skeptic", "ivBold"));
          react2.push(S(c, desk.enthusiast, "enthusiast", "ivBold"));
        } else if (cbs.mainTone === "humble" || cbs.mainTone === "honest" || cbs.mainTone === "team") {
          react2.push(S(c, desk.host, "host", "ivCalm"));
          react2.push(desk.technician ? S(c, desk.technician, "technician", "ivCalm") : S(c, desk.skeptic, "skeptic", "ivCalm"));
        }
        if (react2.length) segs.push(seg("Reaction to the interview", "reaction", react2));
      }
    }
    const pnl = interviews.find((i) => i.kind === "panel");
    if (pnl) {
      const sd = deskSegment(c, desk, pnl);
      if (sd) segs.push(sd);
    }
    const rv = revisitSegment(c, desk, resolvedNow);
    if (rv) segs.push(rv);
    const pc = predictionsCheck(c, desk);
    if (pc) segs.push(pc);
    if ((q === "big" || stories.some((s) => s.type === "elite-young")) && desk.technician && !ctx.mem.claims.some((x) => x.by === desk.technician && x.status === "open")) {
      makeClaim(c, desk.technician, "ucl-level", { test: { polarity: "praise" } });
    }
    segs.push(seg("Close", "outro", [S(c, desk.host, "host", "close")]));
    return episode({
      id: `${ctx.bundleId}:uclt-post`,
      program: "ucl-today",
      kind: "post",
      title: `UCL Today: ${ctx.v.fixture}`,
      date: m.date,
      phase: "after",
      at: 30,
      rel: "ft",
      cast: Object.values(desk),
      segments: segs
    });
  }
  var FAV_REACT = {
    MICAH: [["MICAH", "act", "{n} throws both arms in the air, laughing."], ["MICAH", "say", "Correct answer! And I did not even have to pay for that one."], ["JAMIE", "say", "You only ask that question so you can win it."]],
    KATE: [["KATE", "say", "Thank you. A very sensible choice."], ["MICAH", "act", "{n} pretends to be heartbroken."], ["MICAH", "say", "I asked the question and everything!"]],
    THIERRY: [["THIERRY", "act", "{n} smiles and nods."], ["THIERRY", "say", "Clearly a player with taste."], ["MICAH", "say", "Only because you are sitting right there, Thierry!"]],
    JAMIE: [["MICAH", "act", "{n} is in fits of laughter."], ["JAMIE", "say", "Finally. Someone with a bit of sense."], ["MICAH", "say", "That has never happened before. Never!"]],
    PETER: [["PETER", "say", "Good choice. A very good choice."], ["MICAH", "act", "{n} cannot stop laughing."]],
    ALL: [["MICAH", "say", "Diplomatic! That is a politician's answer."], ["KATE", "say", "Very wise. You will go far."]]
  };
  function favReaction(desk, pick2) {
    const on = new Set(Object.values(desk));
    return (FAV_REACT[pick2] || []).map(([tag, how, text]) => {
      const id = DESK_TAGS[tag];
      if (!id || !on.has(id)) return null;
      return how === "act" ? { who: id, text: fill(text, { n: person(id).name }), act: true } : say(id, text);
    }).filter(Boolean);
  }
  function deskSegment(c, desk, iv) {
    const on = new Set(Object.values(desk));
    const who = (tag) => DESK_TAGS[tag] && on.has(DESK_TAGS[tag]) ? DESK_TAGS[tag] : desk.host;
    const lines = [say(desk.host, `${c.v.name} joins us now. Welcome to the desk.`)];
    if (iv.live) {
      const turns = iv.live.turns;
      const favAt = turns.reduce((at, t, i) => t.by === "MICAH" && /favou?rite/i.test(t.q) ? i : at, -1);
      turns.forEach((t, i) => {
        lines.push(say(who(t.by), t.q, { interview: true }));
        if (t.quote) lines.push(say("player", t.quote, { interview: true }));
        else lines.push({ who: desk.host, text: `${person(desk.host).name} moves the conversation on.`, act: true });
        if (i === favAt && iv.pick) lines.push(...favReaction(desk, iv.pick));
      });
      if (favAt < 0 && iv.pick) lines.push(...favReaction(desk, iv.pick));
      const end = iv.live.end;
      if (end?.how === "walkout") {
        if (end.q) lines.push(say(who(end.by), end.q, { interview: true }));
        lines.push({ who: desk.host, text: `${c.v.name} takes the earpiece out and leaves the desk.`, act: true }, say(desk.host, "Well. We will leave it there."));
      }
    } else if (iv.picked.length) {
      for (const pk of iv.picked) {
        lines.push(say(who(pk.by), pk.q, { interview: true }));
        lines.push(say("player", pk.a, { interview: true }));
        if (pk.pick) lines.push(...favReaction(desk, pk.pick));
      }
    } else {
      lines.push(say("system", "The desk wants a word with you: answer the panel on the Matchday screen.", { pending: iv.id }));
    }
    const walked = iv.live?.end?.how === "walkout";
    if ((iv.picked.length || iv.live) && !walked) {
      lines.push(say(desk.host, result(c.m) === "W" ? "Thank you for joining us, and congratulations." : "Thank you for joining us. Not the result you wanted, but what a performance."));
    }
    return seg("On the desk", "panel", lines);
  }
  function debate(c0, desk, type, story) {
    const lines = [];
    if (!BANK.host.debate[type]) return null;
    const c = story ? { ...c0, story: story.facts } : c0;
    const tpl = pickT({ ...c, who: desk.host }, "host", `debate.${type}`);
    if (!tpl) return null;
    lines.push(say(desk.host, local(c, fill(tpl, { ...c.v, ...c.deskNames }))));
    const addressed = /\{sk\}/.test(tpl) ? desk.skeptic : /\{en\}/.test(tpl) ? desk.enthusiast : /\{te\}/.test(tpl) ? desk.technician : /\{kp\}/.test(tpl) ? desk.keeper || desk.technician : null;
    const queue = [];
    const T2 = (who, voice, path) => who && queue.push([who, voice, path]);
    const flush = () => {
      queue.sort((a, b) => (b[0] === addressed) - (a[0] === addressed));
      for (const [who, voice, path] of queue.splice(0)) lines.push(S(c, who, voice, path));
    };
    switch (type) {
      case "overhyped":
        T2(desk.skeptic, "skeptic", "overhypedYes");
        T2(desk.enthusiast, "enthusiast", "overhypedNo");
        T2(desk.technician, "technician", "overhypedTake");
        if (desk.skeptic) makeClaim(c, desk.skeptic, "consistency", { test: { polarity: "doubt", window: 3 } });
        break;
      case "elite-young":
        T2(desk.enthusiast, "enthusiast", "eliteYoungYes");
        T2(desk.skeptic, "skeptic", "eliteYoungWait");
        T2(desk.technician, "technician", "eliteYoungTake");
        if (!(c.stories || []).some((x) => x.type === "record-age")) T2(desk.technician, "technician", "comparisonCaution");
        if (desk.skeptic && !c.mem.claims.some((x) => x.by === desk.skeptic && x.status === "open" && x.test.type === "consistency")) {
          makeClaim(c, desk.skeptic, "consistency", { test: { polarity: "doubt", window: 3 } });
        }
        break;
      case "record-age":
        lines.push(say(desk.host, c.v.recordLine, { fact: true }));
        T2(desk.technician, "technician", "comparisonCaution");
        flush();
        return seg("Record watch", "record", lines, { graphic: benchmarkGraphic(c, story) });
      // Each panellist answers the question that was asked, not a general verdict on the night.
      case "breakout":
        T2(desk.technician, "technician", "breakoutTake");
        T2(desk.enthusiast, "enthusiast", "breakout");
        T2(desk.skeptic, "skeptic", "breakoutTake");
        break;
      case "big-game":
        T2(desk.technician, "technician", "bigGameTake");
        T2(desk.skeptic, "skeptic", "bigGameTake");
        break;
      case "transfer-saga":
        T2(desk.keeper || desk.technician, desk.keeper ? "keeper" : "technician", "sagaTake");
        T2(desk.skeptic, "skeptic", "sagaTake");
        T2(desk.enthusiast, "enthusiast", "sagaTake");
        break;
      case "drought":
        T2(desk.skeptic, "skeptic", "droughtTake");
        T2(desk.enthusiast, "enthusiast", "droughtTake");
        T2(desk.technician, "technician", "droughtTake");
        break;
      case "new-club":
        T2(desk.technician, "technician", "newClubTake");
        T2(desk.enthusiast, "enthusiast", quality(c.m) === "poor" ? "defend" : "good");
        break;
      case "national-wave":
        T2(desk.enthusiast, "enthusiast", "good");
        if (!(c.stories || []).some((x) => x.type === "record-age")) T2(desk.technician, "technician", "comparisonCaution");
        break;
      default:
        break;
    }
    flush();
    return seg("The debate", "debate", lines, { motion: type });
  }
  function golazoCutIns(ctx) {
    const { m, ci } = ctx;
    if (!ci.isUCL || !m.played) return null;
    if (!canAppear("nico-cantor", "broadcast")) return null;
    const c = { ...ctx, programId: "golazo-show", deskNames: {} };
    const order = (x) => x.min == null ? Infinity : baseMinute(x) * 100 + (x.added || 0);
    const moments = [...m.goals.map((x) => ({ x, goal: true })), ...m.assists.map((x) => ({ x, goal: false }))].sort((a, b) => order(a.x) - order(b.x));
    const et = wentToExtraTime(m);
    const lines = moments.map(({ x, goal }) => {
      const bank = goal ? x.min != null ? "goalCall" : "goalCallNoMin" : x.min != null ? "assistCall" : "assistCallNoMin";
      return say("nico-cantor", L({ ...c, who: "nico-cantor" }, "whiparound", bank, { minuteText: minuteText(x, et) }), { at: x.min });
    });
    if (!lines.length) return null;
    return episode({
      id: `${ctx.bundleId}:golazo`,
      program: "golazo-show",
      kind: "live",
      title: "The Golazo Show: live whip-around",
      date: m.date,
      phase: "during",
      at: moments[0].x.min ?? 45,
      cast: ["nico-cantor"],
      segments: [seg("Live cut-ins", "live", lines)]
    });
  }
  function ukUclCoverage(ctx) {
    const { m, ci, eco, interviews } = ctx;
    if (!ci.isUCL || eco.league.country !== "GB-ENG" || !m.played) return null;
    const prime = m.broadcaster === "amazon-prime";
    const c = { ...ctx, programId: prime ? "prime-ucl" : "tnt-ucl", deskNames: {} };
    const q = quality(m);
    if (q === "absent") return null;
    const segs = [];
    const sf = interviews.find((i) => i.kind === "superflash");
    if (prime) {
      const host = canAppear("gabby-logan", "broadcast") ? "gabby-logan" : null;
      const p1 = canAppear("wayne-rooney", "broadcast") ? "wayne-rooney" : null;
      const p2 = canAppear("daniel-sturridge", "broadcast") ? "daniel-sturridge" : null;
      if (!host) return null;
      const lines = [S(c, host, "host", OPEN_KEY[q])];
      lines.push(S(c, p1, "striker", q === "poor" ? "poor" : q === "neutral" ? "neutral" : "good"));
      lines.push(S(c, p2, "enthusiast", q === "poor" ? "defend" : q === "neutral" ? "quiet" : "good"));
      segs.push(seg("Studio", "analysis", lines, { graphics: highlightGraphic(m, c) }));
    } else {
      const host = c.rng.pick(["laura-woods", "reshmin-chowdhury", "lynsey-hipgrave"].filter((p) => canAppear(p, "broadcast")));
      const pundit = canAppear("steven-gerrard", "broadcast") ? "steven-gerrard" : null;
      if (!host) return null;
      const lines = [S(c, host, "host", OPEN_KEY[q])];
      lines.push(S(c, pundit, "analyst", q === "poor" ? "poor" : q === "neutral" ? "neutral" : "good"));
      segs.push(seg("Studio", "analysis", lines, { graphics: highlightGraphic(m, c) }));
    }
    if (sf) {
      const lines = [];
      if (sf.picked.length) {
        for (const pk of sf.picked) {
          lines.push(say(sf.interviewer || "reporter", pk.q, { interview: true, label: sf.interviewerLabel }));
          lines.push(say("player", pk.a, { interview: true }));
        }
      } else lines.push(say("system", "Your pitch-side interview is waiting for your answers on the Matchday screen.", { pending: sf.id }));
      segs.unshift(seg("Pitch-side", "interview", lines));
    }
    return episode({
      id: `${ctx.bundleId}:${prime ? "prime" : "tnt"}`,
      program: prime ? "prime-ucl" : "tnt-ucl",
      kind: "post",
      title: prime ? "Champions League on Prime Video" : "Champions League on TNT Sports",
      date: m.date,
      phase: "after",
      at: 5,
      rel: "ft",
      cast: [],
      segments: segs
    });
  }
  function motd(ctx) {
    const { m, eco, stage } = ctx;
    if (eco.league.id !== "pl" || m.comp !== "league" || !m.played) return null;
    const wd = weekday(m.date);
    if (wd !== 6 && wd !== 0) return null;
    const q = quality(m);
    if (q === "neutral" && stage < 3) return null;
    if (q === "absent") return null;
    const c = { ...ctx, programId: "bbc-motd", deskNames: {} };
    const host = c.rng.pick(["mark-chapman", "kelly-cates", "gabby-logan"].filter((p) => canAppear(p, "broadcast")));
    const pundits = c.rng.sample(["alan-shearer", "wayne-rooney", "micah-richards"].filter((p) => canAppear(p, "broadcast")), 2);
    if (!host) return null;
    const lines = [S(c, host, "host", "motd")];
    for (const p of pundits) {
      const voice = person(p).sim.voice;
      if (voice === "striker") {
        if (m.goals.length) lines.push(S(c, p, "technician", `att.${m.goals[0].type}`) || S(c, p, "striker", "good"));
        else lines.push(S(c, p, "striker", q === "poor" ? "poor" : q === "neutral" ? "neutral" : "good"));
      } else lines.push(S(c, p, "enthusiast", q === "poor" ? "defend" : q === "neutral" ? "quiet" : "good"));
    }
    return episode({
      id: `${ctx.bundleId}:motd`,
      program: "bbc-motd",
      kind: "highlights",
      title: wd === 6 ? "Match of the Day" : "Match of the Day 2",
      date: m.date,
      phase: "after",
      at: 360,
      rel: "ft",
      cast: [host, ...pundits],
      segments: [seg(`${ctx.v.fixture}`, "analysis", lines, { graphics: highlightGraphic(m, c) })]
    });
  }
  function mnf(ctx) {
    const { m, eco, stage, stories } = ctx;
    if (eco.league.id !== "pl" || m.comp !== "league" || !m.played) return null;
    const wd = weekday(m.date);
    const q = quality(m);
    if (q === "absent") return null;
    const live = wd === 1 && isEvening(m);
    const weekend = wd === 5 || wd === 6 || wd === 0;
    if (!live && !(weekend && stage >= 3 && (q === "big" || q === "poor"))) return null;
    const host = canAppear("dave-jones", "broadcast") ? "dave-jones" : null;
    const nev = canAppear("gary-neville", "broadcast") ? "gary-neville" : null;
    const car = canAppear("jamie-carragher", "broadcast") ? "jamie-carragher" : null;
    if (!host || !nev && !car) return null;
    const c = { ...ctx, programId: "sky-mnf", deskNames: { sk: firstName(car), en: firstName(nev) }, later: !live };
    const names = [nev, car].filter(Boolean).map(firstName).join(" and ");
    const lines = [live ? S(c, host, "host", OPEN_KEY[q]) : say(host, `${names}, we have to talk about ${ctx.v.surname} from the weekend.`)];
    lines.push(S(c, nev, "analyst", q === "poor" ? "poor" : q === "neutral" ? "neutral" : "good"));
    lines.push(S(c, nev, "analyst", "role"));
    if (car) {
      if (q === "poor") lines.push(S(c, car, "skeptic", roleGroup(m.position) === "def" ? "defLens.poor" : "poor"));
      else if (isTopOpponent(m)) lines.push(S(c, car, "skeptic", "grudging"));
      else lines.push(S(c, car, "skeptic", q === "neutral" ? "neutral" : "doubt"));
    }
    const date = live ? m.date : addDays(m.date, (8 - wd) % 7 || 7);
    return episode({
      id: `${ctx.bundleId}:mnf`,
      program: "sky-mnf",
      kind: live ? "live" : "review",
      title: live ? "Monday Night Football" : "Monday Night Football: at the touchscreen",
      date,
      phase: live ? "after" : "next",
      at: live ? 20 : 2880,
      rel: "ft",
      cast: [host, nev, car].filter(Boolean),
      segments: [seg("At the touchscreen", "analysis", lines, { graphics: highlightGraphic(m, c), touchscreen: true })]
    });
  }
  function espnFc(ctx) {
    const { m, stage, eco, ci } = ctx;
    if (!m.played) return null;
    const q = quality(m);
    if (q === "absent") return null;
    const us = eco.nation.id === "US";
    if (ci.isIntl && !us) return null;
    if (m.comp === "friendly") return null;
    if (!(stage >= 3 && (q === "big" || q === "poor") || us && stage >= 2 && q !== "neutral")) return null;
    const host = canAppear("dan-thomas", "broadcast") ? "dan-thomas" : null;
    if (!host) return null;
    const sk = canAppear("craig-burley", "broadcast") ? "craig-burley" : null;
    const en = canAppear("julien-laurens", "broadcast") ? "julien-laurens" : null;
    const c = { ...ctx, programId: "espn-fc", deskNames: { sk: sk ? firstName(sk) : "", en: en ? firstName(en) : "" }, later: true };
    const third = roleGroup(m.position) === "gk" && canAppear("shaka-hislop", "broadcast") ? "shaka-hislop" : c.rng.pick(["steve-nicol", "gab-marcotti"].filter((p) => canAppear(p, "broadcast")));
    const lines = [say(host, q === "poor" ? `${ctx.v.surname} had a game to forget against ${ctx.v.opp}: ${ctx.v.statLine}. Is this a blip?` : `Let us talk about ${ctx.v.surname}: ${ctx.v.perfLine} against ${ctx.v.opp}.`)];
    lines.push(S(c, en, "enthusiast", q === "poor" ? "defend" : "good"));
    lines.push(S(c, sk, "skeptic", q === "poor" ? "poor" : q === "lossGood" ? "lossGood" : isTopOpponent(m) ? "grudging" : q === "neutral" ? "neutral" : "doubt"));
    if (third) {
      const voice = person(third).sim.voice;
      if (voice === "keeper") lines.push(S(c, third, "keeper", q === "poor" ? "gkPoor" : "gkGood"));
      else lines.push(S(c, third, "analyst", q === "poor" ? "poor" : "good"));
    }
    return episode({
      id: `${ctx.bundleId}:espnfc`,
      program: "espn-fc",
      kind: "review",
      title: `ESPN FC: ${ctx.v.fixture}`,
      date: addDays(m.date, 1),
      phase: "next",
      at: 1320,
      rel: "ft",
      cast: [host, en, sk, third].filter(Boolean),
      segments: [seg(`${ctx.v.surname}: the debate`, "debate", lines)]
    });
  }
  function chiringuito(ctx) {
    const { m, eco, stage, club: club2, ci } = ctx;
    if (eco.league.id !== "laliga" || ci.isIntl || !m.played) return null;
    const q = quality(m);
    if (q === "neutral" || q === "absent") return null;
    if (stage < 3 && !(club2.tier === "giant" && stage >= 2 && (q === "big" || q === "poor" || m.motm))) return null;
    if (!canAppear("josep-pedrerol", "broadcast")) return null;
    const wd = weekday(m.date);
    const date = [1, 2, 3, 4, 0].includes(wd) ? m.date : addDays(m.date, (7 - wd) % 7);
    const home = club2.id === "barcelona" ? "Barcelona" : club2.id === "real-madrid" ? "Real Madrid" : club2.short;
    const rivalId = club2.id === "real-madrid" ? "barcelona" : "real-madrid";
    const rivalName = club2.id === "real-madrid" ? "Barcelona" : "Real Madrid";
    const P1 = { fictional: `Panellist (${home} supporter)` };
    const P2 = { fictional: `Panellist (${rivalName} supporter)` };
    const P3 = { fictional: "Panellist (neutral)" };
    const bigGame = club2.id === "barcelona" || club2.id === "real-madrid" ? "a Clásico" : club2.id === "atletico" ? "a Madrid derby" : "a big game";
    const rivalOpp = findClubByName(m.opponent)?.id === rivalId;
    const hist = ctx.mem.chir && ctx.mem.chir.club === club2.id ? ctx.mem.chir : ctx.mem.chir = { club: club2.id, shows: [] };
    const panelDoubted = hist.shows.length >= 1;
    const panelWeeks = hist.shows.length >= 2 && daysBetween(hist.shows[0], date) >= 14;
    hist.shows.push(date);
    const c = { ...ctx, programId: "el-chiringuito", deskNames: {}, later: date !== m.date, facts: { rivalOpp, panelDoubted, panelWeeks } };
    const pos = q !== "poor";
    const line2 = (path) => L(c, "chiringuito", path, { bigGame });
    const lines = [
      S(c, "josep-pedrerol", "debatehost", "open"),
      say(P1, line2(pos ? "homePos" : "homeNeg")),
      say(P2, line2(pos ? "rivalPos" : "rivalNeg")),
      say(P1, line2(pos ? "homePos" : "homeNeg")),
      say(P3, line2("neutral"))
    ];
    return episode({
      id: `${ctx.bundleId}:chiringuito`,
      program: "el-chiringuito",
      kind: "debate",
      title: `El Chiringuito: ${ctx.v.fixture}`,
      date,
      phase: date === m.date ? "after" : "next",
      at: date === m.date ? 150 : 2e3,
      rel: "ft",
      cast: ["josep-pedrerol"],
      translated: "Translated from Spanish.",
      fictionalNote: "The 2026-27 panel is not confirmed, so panellists are fictional and described only by allegiance.",
      segments: [seg("El debate", "debate", lines)]
    });
  }
  function eventBroadcasts(ctx) {
    const { e, v, rng, used } = ctx;
    const out = [];
    const clubs = [e.to, e.club, ctx.fromClub].filter(Boolean);
    const touchesPL = clubs.some((c2) => c2.league === "pl");
    const touchesSerieA = clubs.some((c2) => c2.league === "seriea");
    const c = { ...ctx, deskNames: {}, used: used || /* @__PURE__ */ new Map() };
    const transferLine = e.type === "transfer" ? `${v.surname} has completed ${e.loan ? "a loan move" : "a move"} to ${e.to.name}${e.fee ? `, a deal worth ${e.fee}` : ""}` : e.type === "bid" && e.status !== "interest" && e.club ? `${e.club.name} ${e.status === "bid" ? "have made a bid for" : e.status === "rejected" ? "have had a bid rejected for" : "have had a bid accepted for"} ${v.surname}` : null;
    if (!transferLine) return out;
    const storyClub = e.type === "transfer" ? e.to : e.club;
    const followUp = (ctx.priorEvents || []).some((p) => p.type === "bid" && p.club && p.club.id === storyClub.id);
    if (touchesPL) {
      const rep = rng.pick(["kaveh-solhekol", "dharmesh-sheth", "rob-dorsett"].filter((p) => canAppear(p, "broadcast")));
      if (rep) {
        out.push(episode({
          id: `${ctx.bundleId}:ssn`,
          program: "sky-sports-news",
          kind: "news",
          title: `Sky Sports News: ${e.type === "transfer" ? "transfer news" : "transfer talk"}`,
          date: e.date,
          phase: "event",
          at: 0,
          cast: [rep],
          segments: [seg("Breaking", "news", [say(rep, L({ ...c, v: { ...v, transferLine } }, "newsreporter", followUp ? "transferFollowUp" : "transfer"))])]
        }));
      }
    }
    const month = Number(e.date.slice(5, 7));
    const inWindow = month === 7 || month === 8 || month === 1;
    if (touchesSerieA && inWindow && canAppear("gianluca-di-marzio", "broadcast")) {
      out.push(episode({
        id: `${ctx.bundleId}:calciomercato`,
        program: "calciomercato-loriginale",
        kind: "news",
        title: `Calciomercato - L'Originale: ${v.surname}`,
        date: e.date,
        phase: "event",
        at: 0,
        cast: ["gianluca-di-marzio"],
        translated: "Translated from Italian.",
        segments: [seg("Trattative", "news", [say("gianluca-di-marzio", `Tonight's news: ${transferLine}. ${e.type === "transfer" ? "The deal is done." : "We will follow every step."}`)])]
      }));
    }
    return out;
  }

  // src/engine/news.js
  var HL = {
    es: {
      youngest: [["{surname} hace historia", "{surname} makes history"]],
      hatTrick: [["Triplete de {surname}", "{surname} hat-trick"], ["{surname} firma un triplete", "{surname} signs off a hat-trick"]],
      brace: [["Doblete de {surname}", "{surname} brace"], ["{surname} marca dos", "{surname} scores two"]],
      winner: [["{surname} decide", "{surname} settles it"], ["Gol de {surname} y tres puntos", "A {surname} goal and three points"]],
      goal: [["Gol de {surname}", "{surname} scores"], ["{surname} ve puerta", "{surname} finds the net"]],
      assist: [["Asistencia de {surname}", "{surname} assist"], ["{surname} pone el pase", "{surname} provides the pass"]],
      assists: [["{surname} reparte {nLocal} asistencias", "{surname} hands out {nEn} assists"], ["{surname}, {nLocal} pases de gol", "{surname}: {nEn} assists"]],
      motm: [["{surname}, la figura", "{surname}, the star of the match"], ["{surname} brilla", "{surname} shines"]],
      poor: [["Noche gris de {surname}", "A grey night for {surname}"], ["Partido para olvidar de {surname}", "A game to forget for {surname}"]],
      lossScored: [["El gol de {surname} no basta", "{surname}'s goal is not enough"]],
      red: [["Roja a {surname}", "Red card for {surname}"]],
      debut: [["Debut de {surname}", "{surname} makes debut"]],
      derbyGoal: [["{surname} marca en {derbyLocal}", "{surname} scores in {derby}"], ["Gol de {surname} en {derbyLocal}", "{surname} goal in {derby}"]]
    },
    de: {
      youngest: [["{surname} schreibt Geschichte", "{surname} makes history"]],
      hatTrick: [["Dreierpack von {surname}", "{surname} hat-trick"]],
      brace: [["Doppelpack von {surname}", "{surname} brace"]],
      winner: [["{surname} schießt {club} zum Sieg", "{surname} fires {club} to victory"]],
      goal: [["{surname} trifft", "{surname} scores"]],
      assist: [["{surname} bereitet vor", "{surname} sets it up"]],
      assists: [["{surname} legt {nLocal} Tore auf", "{surname} sets up {nEn} goals"]],
      motm: [["{surname} glänzt", "{surname} shines"]],
      poor: [["Gebrauchter Abend für {surname}", "An off night for {surname}"]],
      lossScored: [["{surname} trifft, {club} verliert", "{surname} scores, {club} lose"]],
      red: [["Rot für {surname}", "Red for {surname}"]],
      debut: [["Debüt für {surname}", "Debut for {surname}"]],
      derbyGoal: [["{surname} trifft im {derbyLocal}", "{surname} scores in {derby}"]]
    },
    fr: {
      youngest: [["{surname} entre dans l'histoire", "{surname} enters history"]],
      hatTrick: [["Triplé de {surname}", "{surname} hat-trick"]],
      brace: [["Doublé de {surname}", "{surname} brace"]],
      winner: [["{surname} offre la victoire", "{surname} delivers the win"]],
      goal: [["{surname} marque", "{surname} scores"]],
      assist: [["Passe décisive de {surname}", "{surname} assist"]],
      assists: [["{surname}, {nLocal} passes décisives", "{surname}: {nEn} assists"]],
      motm: [["{surname} rayonne", "{surname} shines"]],
      poor: [["Soirée compliquée pour {surname}", "A difficult evening for {surname}"]],
      lossScored: [["Le but de {surname} ne suffit pas", "{surname}'s goal is not enough"]],
      red: [["Carton rouge pour {surname}", "Red card for {surname}"]],
      debut: [["Premiers pas pour {surname}", "First steps for {surname}"]],
      derbyGoal: [["{surname} marque dans {derbyLocal}", "{surname} scores in {derby}"]]
    },
    it: {
      youngest: [["{surname} nella storia", "{surname} in the history books"]],
      hatTrick: [["Tripletta di {surname}", "{surname} hat-trick"]],
      brace: [["Doppietta di {surname}", "{surname} brace"]],
      winner: [["{surname} decide la partita", "{surname} decides the game"]],
      goal: [["Gol di {surname}", "Goal for {surname}"]],
      assist: [["Assist di {surname}", "{surname} assist"]],
      assists: [["{surname}, {nLocal} assist", "{surname}: {nEn} assists"]],
      motm: [["{surname} incanta", "{surname} dazzles"]],
      poor: [["Serata no per {surname}", "An off night for {surname}"]],
      lossScored: [["Non basta il gol di {surname}", "{surname}'s goal is not enough"]],
      red: [["Rosso per {surname}", "Red for {surname}"]],
      debut: [["Esordio per {surname}", "Debut for {surname}"]],
      derbyGoal: [["{surname} segna nel {derbyLocal}", "{surname} scores in {derby}"]]
    }
  };
  var HL_EN = {
    youngest: ["{surname} becomes youngest Champions League hat-trick scorer", "Record-breaker {surname} hits hat-trick"],
    hatTrick: ["{surname} hat-trick sends {club} past {opp}", "{surname} hits hat-trick against {opp}"],
    brace: ["{surname} double gives {club} win over {opp}", "{surname} scores twice as {club} beat {opp}"],
    braceDraw: ["{surname} scores twice but {club} held by {opp}"],
    winner: ["{surname} winner lifts {club}", "{surname} strikes to settle it against {opp}"],
    lateWinner: ["{surname} strikes late to beat {opp}"],
    goalWin: ["{surname} on target as {club} beat {opp}"],
    goalDraw: ["{surname} scores in {club} draw with {opp}"],
    lossScored: ["{surname} goal not enough as {club} lose to {opp}"],
    assist: ["{surname} creates as {club} beat {opp}", "{surname} sets up {club} win over {opp}"],
    cleanSheet: ["{club} keep {opp} out with {surname} outstanding"],
    poorLoss: ["{club} beaten by {opp} as {surname} struggles"],
    red: ["{surname} sent off as {club} {resultVerb} {opp}"],
    neutral: ["{club} {score} {opp}"]
  };
  var DR_HL = {
    callup: [["La selección dominicana convoca a {name}", "Dominican Republic call up {name}"], ["{name}, en la lista de la selección dominicana", "{name} named in the Dominican Republic squad"]],
    goalUcl: [["{Art} {name} marca en la Champions League", "Dominican {name} scores in the Champions League"], ["Gol de {name} en la Champions con {elClub}", "{name} scores in the Champions League for {club}"]],
    hatTrick: [["¡Triplete! {Art} {name} brilla en Europa", "Hat-trick! Dominican {name} shines in Europe"], ["Noche histórica: triplete de {name} con {elClub}", "A historic night: {name} hat-trick for {club}"]],
    firstGoal: [["Primer gol de {name} con {elClub}", "{name}'s first goal for {club}"], ["{Art} {name} estrena su cuenta goleadora con {elClub}", "Dominican {name} opens {his} account for {club}"]],
    derbyGoal: [["¡Gol de {name} en {derbyLocal}!", "Goal for {name} in {derby}!"], ["{Art} {name} marca en {derbyLocal}", "Dominican {name} scores in {derby}"]],
    goal: [["Gol de {name} con {elClub}", "{name} scores for {club}"], ["{Art} {name} marca con {elClub}", "Dominican {name} scores for {club}"]],
    goalAgain: [["{Art} {name} vuelve a marcar con {elClub}", "Dominican {name} scores again for {club}"], ["Otro gol de {name} con {elClub}", "Another goal for {name} with {club}"]],
    debut: [["{name}, {art} que debuta con {elClub}", "{name}, the Dominican making a debut for {club}"], ["Debut de {name} con {elClub}", "{name} makes debut for {club}"]],
    assist: [["Asistencia de {name} con {elClub}", "{name} assist for {club}"], ["{name} da una asistencia con {elClub}", "{name} provides an assist for {club}"]],
    assists: [["{name} reparte {nLocal} asistencias con {elClub}", "{name} hands out {nEn} assists for {club}"], ["{Art} {name}, {nLocal} asistencias con {elClub}", "Dominican {name}: {nEn} assists for {club}"]],
    motm: [["{name}, figura del partido", "{name}, star of the match"], ["{name} brilla con {elClub}", "{name} shines for {club}"]],
    general: [["{name} suma minutos con {elClub}", "{name} adds minutes for {club}"], ["{Art} {name} juega con {elClub}", "Dominican {name} plays for {club}"]],
    intlGoal: [["¡Gol de {name} con la selección!", "Goal for {name} with the national team!"], ["{name} marca con la selección dominicana", "{name} scores for the Dominican Republic"]],
    intlHatTrick: [["¡Triplete de {name} con la selección!", "Hat-trick for {name} with the national team!"]],
    intlAssist: [["Asistencia de {name} con la selección", "{name} assist for the national team"]],
    intlAssists: [["{name} reparte {nLocal} asistencias con la selección", "{name} hands out {nEn} assists for the national team"]],
    intlGeneral: [["{name} juega con la selección dominicana", "{name} plays for the Dominican Republic"]]
  };
  var ES_FEMININE = /* @__PURE__ */ new Set(["juventus", "roma", "lazio", "fiorentina", "real-sociedad"]);
  var esClub = (club2) => `${ES_FEMININE.has(club2.id) ? "la" : "el"} ${club2.short}`;
  var esDe = (club2) => ES_FEMININE.has(club2.id) ? `de la ${club2.short}` : `del ${club2.short}`;
  var esA = (club2) => ES_FEMININE.has(club2.id) ? `a la ${club2.short}` : `al ${club2.short}`;
  var OPP_HL = {
    it: {
      hatTrick: [["{opp}, notte da incubo: tripletta di {surname}", "{opp}: a nightmare night, {surname} hat-trick"]],
      brace: [["{opp}, la doppietta di {surname} fa male", "{opp}: the {surname} brace hurts"]],
      winner: [["{opp}, decide {surname}", "{opp}: {surname} settles it"]]
    },
    fr: {
      hatTrick: [["{opp} : la soirée cauchemar, triplé de {surname}", "{opp}: a nightmare evening, {surname} hat-trick"]],
      brace: [["{opp} : le doublé de {surname} fait mal", "{opp}: the {surname} brace hurts"]],
      winner: [["{opp} : {surname} fait la différence", "{opp}: {surname} makes the difference"]]
    },
    es: {
      hatTrick: [["Noche negra: triplete de {surname} ante {elOpp}", "A black night: {surname} hat-trick against {opp}"]],
      brace: [["Doblete de {surname} y derrota {delOpp}", "{surname} brace and defeat for {opp}"]],
      winner: [["{surname} tumba {alOpp}", "{surname} topples {opp}"]]
    },
    de: {
      hatTrick: [["Dreierpack von {surname}: {opp} geht unter", "{surname} hat-trick: {opp} go under"]],
      brace: [["Doppelpack von {surname}: bittere Nacht für {opp}", "{surname} brace: a bitter night for {opp}"]],
      winner: [["{surname} schockt {opp}", "{surname} stuns {opp}"]]
    },
    en: {
      hatTrick: [["{opp} beaten as {surname} hits hat-trick for {club}"]],
      brace: [["{surname} double sinks {opp}"]],
      winner: [["{surname} strikes to beat {opp}"]]
    }
  };
  var OPP_PRESS = ["gazzetta", "lequipe", "marca", "mundo-deportivo", "bild", "kicker", "bbc-sport"];
  var DERBY_LOCAL = {
    es: { "El Clásico": "el Clásico", "the Madrid derby": "el derbi madrileño", "the Seville derby": "el derbi sevillano", "the Basque derby": "el derbi vasco", "the Barcelona derby": "el derbi barcelonés", "the Galician derby": "el derbi gallego" },
    de: { "Der Klassiker": "Klassiker", "the Revierderby": "Revierderby", "the Rhine derby": "Rheinderby", "the Nordderby": "Nordderby" },
    it: { "the Milan derby": "derby di Milano", "the Derby d'Italia": "Derby d'Italia", "the Rome derby": "derby della Capitale", "the Turin derby": "derby della Mole" },
    fr: { "Le Classique": "le Classique", "the Derby du Nord": "le derby du Nord", "the Olympico": "l'Olympico", "the Côte d'Azur derby": "le derby de la Côte d'Azur", "the Paris derby": "le derby parisien", "the Breton derby": "le derby breton" }
  };
  function headlineKey(m, stories, lang = null) {
    const g = m.goals.length;
    const res = result(m);
    const derby = stories.find((s) => s.type === "derby");
    if (stories.some((s) => s.type === "record-age" && s.facts.youngest)) return "youngest";
    if (m.red) return "red";
    if (g >= 3) return "hatTrick";
    if (g === 2) return res === "L" ? "lossScored" : "brace";
    if (g === 1) {
      if (res === "L") return "lossScored";
      if (winnerGoal(m)) return "winner";
      if (derby && lang && DERBY_LOCAL[lang]?.[derby.facts.name]) return "derbyGoal";
      return "goal";
    }
    if (m.assists.length) return m.assists.length >= 2 ? "assists" : "assist";
    if (m.motm) return "motm";
    if ((m.rating ?? 6.5) < 6.3 && res !== "W") return "poor";
    return null;
  }
  var NUM_LOCAL = {
    es: ["cero", "una", "dos", "tres", "cuatro", "cinco", "seis"],
    de: ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs"],
    fr: ["zéro", "une", "deux", "trois", "quatre", "cinq", "six"],
    it: ["zero", "uno", "due", "tre", "quattro", "cinque", "sei"]
  };
  function localVars(v, stories, lang) {
    const derby = stories.find((s) => s.type === "derby");
    const n = Number(v.assists) || 0;
    const counts = { nLocal: NUM_LOCAL[lang]?.[n] ?? String(n), nEn: numWord(n) };
    return derby ? { ...v, ...counts, derby: derby.facts.name, derbyLocal: DERBY_LOCAL[lang]?.[derby.facts.name] || derby.facts.name } : { ...v, ...counts };
  }
  function enHeadline(m, stories, v, rng) {
    const g = m.goals.length;
    const res = result(m);
    const win = winnerGoal(m);
    let key = "neutral";
    if (stories.some((s) => s.type === "record-age" && s.facts.youngest)) key = "youngest";
    else if (m.red) key = "red";
    else if (g >= 3) key = "hatTrick";
    else if (g === 2) key = res === "W" ? "brace" : res === "D" ? "braceDraw" : "lossScored";
    else if (g === 1) key = res === "L" ? "lossScored" : res === "D" ? "goalDraw" : win ? win.min >= 80 ? "lateWinner" : "winner" : "goalWin";
    else if (m.assists.length && res === "W") key = "assist";
    else if (isCleanSheet(m) && ["gk", "def"].includes(roleGroup(m.position)) && res !== "L") key = "cleanSheet";
    else if (res === "L" && (m.rating ?? 6.5) < 6.2 && (m.started || (m.minutes || 0) >= 30)) key = "poorLoss";
    const resultVerb = res === "W" ? "beat" : res === "D" ? "draw with" : "lose to";
    return fill(rng.pick(HL_EN[key]), { ...v, resultVerb });
  }
  function article(base) {
    return { labels: [SIM], note: SIM_ARTICLE_NOTE, ...base, body: (base.body || []).map(sentenceCase) };
  }
  function quotePool(interviews) {
    const pool = [];
    for (const kind of ["superflash", "flash", "mixed", "radio"]) {
      for (const iv of interviews.filter((i) => i.kind === kind)) {
        if (iv.status === "walked" && !iv.live) pool.push({ walked: true, iv });
        const asked = (iv.picked || []).filter((p) => !p.gate);
        if (asked.length) for (const p of asked) pool.push({ q: p.a, ask: p.q, iv });
        else for (const q of iv.quotes || []) pool.push({ q, iv });
      }
    }
    return pool;
  }
  var ASKED = {
    "What does a night like this mean to you?": "what the night meant to {him}",
    "Talk us through the goals.": "about {his} goals",
    "Talk us through the goal.": "about {his} goal",
    "You took the penalty. What goes through your mind?": "what goes through {his} mind over a penalty",
    "When did you feel it was going to be your night?": "when {he} felt it was going to be {his} night",
    "How much of tonight comes from the work nobody sees?": "how much of the performance came from the work nobody sees",
    "Talk us through the big save.": "about the big save",
    "What does a clean sheet on a night like this mean to you?": "what the clean sheet meant to {him}",
    "What will you do with the match ball?": "what {he} would do with the match ball",
    "You were involved in almost everything tonight. Where does that come from?": "where all that involvement came from",
    "A good result. How did you feel out there?": "how {he} felt out there",
    "A tough night. What went wrong?": "what went wrong",
    "You scored, but it was not enough. How do you feel?": "how it felt to score in a defeat",
    "Do you see that as a point gained or two dropped?": "whether it was a point gained or two dropped",
    "It is level. How do you see the tie now?": "how {he} saw the tie now",
    "A draw tonight. What did you take from the game?": "what {he} took from the draw",
    "Some of the pundits have questioned whether you are ready for this level. What do you say to that?": "about the pundits who question whether {he} {is} ready for this level",
    "There is a lot of attention on you right now. How do you handle it?": "how {he} handles the attention",
    "Your age has come up a lot tonight. Do records matter to you?": "whether records matter to {him}",
    "There has been a lot of talk about your future. Are you staying?": "about {his} future",
    "People back home are following every game. What does that mean to you?": "about the support from home",
    "It was a quieter night for you. How do you assess your own game?": "how {he} rated {his} own game",
    "How are you settling in at your new club?": "how {he} {is} settling in",
    "What did the coach tell you before the game?": "what the coach had said before the game",
    "What is next for you and the team?": "what comes next",
    "How is your relationship with the fans here?": "about {his} relationship with the fans"
  };
  function quoteText(entry, v, n = 0) {
    if (!entry) return null;
    if (entry.walked) return `${v.surname} walked through the mixed zone without stopping.`;
    const firstWords = entry.q.split(/[.!?]/)[0].trim().split(/\s+/).length;
    const leans = /^(They|It|That|This|Nothing|All of it|A lot|Yes|No|Both|Mixed)\b/.test(entry.q);
    const ask = entry.ask && ASKED[entry.ask];
    if (ask && (firstWords < 6 || leans)) return `Asked ${fill(ask, v)}, ${v.surname} said: “${entry.q}”`;
    const name = entry.iv.outletName || "";
    const named = name && !/^the (live )?broadcaster$/i.test(name);
    const where = entry.iv.kind === "mixed" ? ["told reporters afterwards", "said in the mixed zone", "said afterwards"][n % 3] : named ? `told ${name}` : ["told the broadcaster after the final whistle", `said in ${v.his} post-match television interview`][n % 2];
    const q = entry.q.replace(/\.$/, ",");
    return `“${q}” ${v.surname} ${where}.`;
  }
  function goalsParagraph(m, v) {
    if (!m.goals.length) return null;
    const sorted = m.goals.slice().sort((a, b) => (a.min ?? 999) - (b.min ?? 999));
    const et = wentToExtraTime(m);
    const kind = (g) => {
      const t = typePhrase(g.type);
      const noun = t.replace(/^an? /, "");
      switch (minutePhase(g, et)) {
        case null:
          return t;
        case "first":
          return `${t} inside the first minute`;
        case "ht-stoppage":
          return `${t} just before half-time`;
        case "stoppage":
          return `a stoppage-time ${noun}`;
        case "extra":
          return `an extra-time ${noun}`;
        default:
          return `${t} on ${g.min} minutes`;
      }
    };
    const one = (g) => `${kind(g)}${g.assist ? `, set up by ${g.assist}` : ""}`;
    if (sorted.length === 1) return `${v.His} goal was ${one(sorted[0])}.`;
    const ords = ["first", "second", "third", "fourth", "fifth", "sixth"];
    const items = sorted.map((g, i) => i === 0 ? `${v.His} first was ${one(g)}` : `the ${ords[i] || ordinal(i + 1)} ${one(g)}`);
    const inner = items.some((t) => t.includes(","));
    if (items.length === 2) return inner ? `${items[0]}. ${cap(items[1].replace(/^the (\w+) /, "the $1 was "))}.` : `${items[0]}, and ${items[1]}.`;
    const sep = inner ? "; " : ", ";
    return `${items.slice(0, -1).join(sep)}${sep}and ${items.at(-1)}.`;
  }
  function storyParagraph(stories, v, m) {
    const s = stories[0];
    if (!s) return null;
    const statement = (m.goals.length >= 2 || m.goals.length + m.assists.length >= 2 || m.motm || (m.rating ?? 0) >= 7.8) && result(m) !== "L";
    switch (s.type) {
      case "record-age":
        return v.recordLine;
      case "first-goal":
        return `It was ${v.surname}'s first senior goal for the club.`;
      case "first-ucl-goal":
        return `It was ${v.his} first goal in the Champions League.`;
      case "drought":
        return `It extends ${v.his} run without a goal to ${s.facts.matches} games.`;
      case "hot-streak":
        return `${v.surname} has now been involved in a goal in ${s.facts.matches} games in a row.`;
      case "new-club":
        return `It was only ${v.his} ${ordinal(s.facts.games)} game since joining ${v.club}.`;
      case "transfer-saga":
        return `It came amid reports that ${v.transferLine}.`;
      case "big-game":
        if (statement) return `Against one of the strongest sides ${v.club} will face, it was the kind of performance that changes how a player is talked about.`;
        return result(m) === "L" ? `It came against one of the strongest sides ${v.club} will face, though it ended in defeat.` : `It came against one of the strongest sides ${v.club} will face.`;
      case "breakout":
        return `At ${v.ageYears}, ${v.surname} has become one of the stories of the season.`;
      case "derby":
        return `In ${s.facts.name}, of all games.`;
      default:
        return null;
    }
  }
  function reportBody(m, v, stories, quote) {
    const res = result(m);
    const lede = m.goals.length || m.assists.length || m.motm ? `${v.name} ${m.goals.length ? "scored " + v.goalsWord : "produced " + v.perfLine} as ${v.club} ${v.resultVs} ${v.opp} in ${v.comp}.` : res === "L" ? `${v.club} ${v.resultVs} ${v.opp} in ${v.comp}; ${v.surname} ${m.started ? "played" : "came off the bench and played"} ${v.minutes} minutes.` : `${v.club} ${v.resultVs} ${v.opp} in ${v.comp}, with ${v.surname} ${m.started ? "playing" : "coming off the bench to play"} ${v.minutes} minutes.`;
    const team = teamLine(m, v.club, v.opp);
    const nums = statFacts(m, v, 2).join(" ");
    return [lede, team, goalsParagraph(m, v), nums, storyParagraph(stories, v, m), quote].filter(Boolean);
  }
  function kickerGrade(r) {
    const steps = [[9.3, 1], [8.8, 1.5], [8.3, 2], [7.8, 2.5], [7.3, 3], [6.8, 3.5], [6.3, 4], [5.8, 4.5], [5.3, 5], [4.8, 5.5]];
    for (const [min, g] of steps) if (r >= min) return g;
    return 6;
  }
  function gazzettaVote(r) {
    return clamp(Math.round((6 + (r - 6) * 0.55) * 2) / 2, 4, 9);
  }
  var GAZ_LINES = [
    [8, "Imprendibile.", "Unstoppable."],
    [7, "Sempre nel vivo del gioco.", "Always in the thick of it."],
    [6.5, "Si accende a tratti, e quando si accende fa male.", "Lights up in spells, and when it does it hurts."],
    [6, "Fa il suo, senza acuti.", "Does the job, no more."],
    [5.5, "Poco incisivo.", "Not incisive enough."],
    [0, "Serata da dimenticare.", "A night to forget."]
  ];
  var KICKER_LINES = [
    [2, "Überragend, an fast allen Toren beteiligt.", "Outstanding, involved in almost everything."],
    [3, "Gute Leistung mit wichtigen Szenen.", "A good performance with important moments."],
    [4, "Durchschnittlich, kaum Akzente.", "Average, few telling contributions."],
    [6.1, "Schwach, fand nicht ins Spiel.", "Poor, never got into the game."]
  ];
  var NEUTRAL_LINES = [
    [8.5, "Decisive and unplayable for long spells."],
    [7.5, "Influential, a real threat throughout."],
    [6.8, "Solid. Did the job."],
    [6, "Quiet. Drifted in and out."],
    [0, "Struggled from start to finish."]
  ];
  function ratingCard(scale, m, v) {
    const r = m.rating ?? 6.4 + 0.8 * m.goals.length + 0.4 * m.assists.length;
    if (scale === "kicker") {
      const g = kickerGrade(r);
      const line3 = KICKER_LINES.find(([max]) => g <= max);
      return { scale: "kicker", value: g.toFixed(1), display: `Note ${g.toFixed(1).replace(".", ",")}`, text: line3[1], textEn: line3[2], explain: "German school grades: 1 is the best, 6 the worst." };
    }
    if (scale === "gazzetta") {
      const vote = gazzettaVote(r);
      const line3 = GAZ_LINES.find(([min]) => vote >= min);
      return { scale: "gazzetta", value: vote, display: `${String(vote).replace(".", ",")}`, text: `${v.surname} ${vote}. ${line3[1]}`, textEn: line3[2], explain: "Pagelle: marks out of 10 in half steps; 6 is a pass." };
    }
    const val = Math.round(clamp(r, 1, 10) * 10) / 10;
    const line2 = NEUTRAL_LINES.find(([min]) => r >= min);
    return { scale: "neutral", value: val, display: `${val.toFixed(1)}/10`, text: line2[1], explain: "Neutral out-of-10 card. The real rating scales of the outlets for this league were not verified, so no outlet is named." };
  }
  function matchArticles(ctx) {
    const { state, m, eco, vars: v, stories, rng, interviews, club: club2, fsAfter, recentColumns } = ctx;
    const out = [];
    if (!m.played) return out;
    const ci = compInfo(m);
    const stage = stageOf(fsAfter.fame).id;
    const lg = eco.league;
    const intl = ci.isIntl;
    const notable = m.goals.length > 0 || m.assists.length > 0 || m.motm || (m.rating ?? 6.6) >= 7.8 || (m.rating ?? 6.6) <= 6 || m.red || stories.some((s) => s.intensity >= 0.8) || !intl && club2.tier === "giant" && stage >= 3 || ci.isUCL && stage >= 3;
    let fronts = 0;
    const opening = () => frontStandfirst(m, v, fronts++);
    const pool = quotePool(interviews);
    let qi = 0;
    const nextQuote = () => {
      if (qi >= pool.length) return null;
      const i = qi++;
      return quoteText(pool[i], v, i);
    };
    const has = (o) => eco.outlets.includes(o);
    const regClub = REG.clubs.get(club2.id);
    const firstApp = ctx.appsBefore === 0 && ["academy", "young"].includes(state.player.startStatus);
    let n = 0;
    if (!intl && lg.id === "pl" && (notable || stage >= 2) && has("bbc-sport")) {
      let byline = null;
      if (regClub?.reporters.includes("simon-stone") && canAppear("simon-stone", "byline")) byline = "simon-stone";
      else if ((ci.isUCL || stage >= 4 || stories.some((s) => s.type === "derby")) && canAppear("phil-mcnulty", "byline")) byline = "phil-mcnulty";
      out.push(article({
        id: `${ctx.bundleId}:bbc`,
        kind: "report",
        outlet: "bbc-sport",
        outletName: "BBC Sport",
        lang: "en",
        byline,
        bylineLabel: byline ? null : "BBC Sport",
        headline: enHeadline(m, stories, v, rng),
        body: reportBody(m, v, stories, nextQuote()),
        phase: "after",
        at: 60,
        rel: "ft"
      }));
      n++;
    }
    const athStory = analysisStory(m, stories);
    if (!intl && regClub && notable && stage >= 2 && (standoutGame(m) || athStory) && !recentColumns.has("the-athletic")) {
      const ath = regClub.reporters.find((p) => person(p)?.roles.some((r) => r.org === "the-athletic") && canAppear(p, "byline"));
      if (ath && has("the-athletic")) {
        out.push(article({
          id: `${ctx.bundleId}:athletic`,
          kind: "analysis",
          outlet: "the-athletic",
          outletName: "The Athletic",
          lang: "en",
          byline: ath,
          headline: fill(rng.pick(analysisHeadlines(m, v, athStory)), v),
          body: analysisBody(m, v, stories, ctx),
          phase: "next",
          at: 720,
          rel: "ft"
        }));
        recentColumns.add("the-athletic");
        n++;
      }
    }
    if (!intl && lg.id === "laliga" || eco.nation.id === "ES" && (intl || stage >= 3)) {
      const papers = club2.id === "barcelona" ? ["mundo-deportivo", "sport-es"] : ["marca", "as"];
      const key = headlineKey(m, stories, "es") || (firstApp ? "debut" : null);
      if (key && (notable || firstApp) && (stage >= 2 || club2.tier === "giant")) {
        const lv = localVars(v, stories, "es");
        const heads = rng.sample(HL.es[key], 2);
        papers.filter(has).slice(0, stage >= 3 ? 2 : 1).forEach((p, i) => {
          if (!heads[i]) return;
          const [h, en] = heads[i];
          out.push(article({
            id: `${ctx.bundleId}:${p}`,
            kind: "frontpage",
            outlet: p,
            outletName: outlet(p).name,
            lang: "es",
            byline: null,
            headline: fill(h, lv),
            headlineEn: fill(en, lv),
            body: [opening(), nextQuote()].filter(Boolean),
            phase: "next",
            at: 600,
            rel: "ft"
          }));
          n++;
        });
      }
    }
    if (!intl && lg.id === "laliga" && stage >= 3 && notable && canAppear("sid-lowe", "byline") && rng.chance(0.35) && !recentColumns.has("sid-lowe")) {
      out.push(article({
        id: `${ctx.bundleId}:lowe`,
        kind: "feature",
        outlet: "the-guardian",
        outletName: "The Guardian",
        lang: "en",
        byline: "sid-lowe",
        headline: fill("{surname}, {ageYears}, from {nationThe}: how a newcomer became a talking point in Spain", v),
        body: featureBody(m, v, stories, ctx),
        phase: "next",
        at: 1440,
        rel: "ft"
      }));
      recentColumns.add("sid-lowe");
      n++;
    }
    if (lg.id === "bundesliga" && m.comp === "league" && m.rating != null && has("kicker")) {
      const key = headlineKey(m, stories, "de");
      const [h, en] = key ? rng.pick(HL.de[key]) : ["{fixtureDe}", "{fixture}"];
      const lv = localVars(v, stories, "de");
      out.push(article({
        id: `${ctx.bundleId}:kicker`,
        kind: "ratings",
        outlet: "kicker",
        outletName: "kicker",
        lang: "de",
        byline: null,
        headline: fill(h, lv),
        headlineEn: fill(en, lv),
        body: [],
        rating: ratingCard("kicker", m, v),
        phase: "next",
        at: 540,
        rel: "ft"
      }));
      n++;
    }
    const bildKey = headlineKey(m, stories, "de");
    const bildStory = ["youngest", "hatTrick", "brace", "red"].includes(bildKey) || stage >= 3 && ["winner", "poor", "derbyGoal", "motm"].includes(bildKey);
    if (!intl && lg.id === "bundesliga" && bildKey && bildStory && has("bild") && stage >= 2) {
      const key = bildKey;
      const [h, en] = rng.pick(HL.de[key]);
      out.push(article({
        id: `${ctx.bundleId}:bild`,
        kind: "frontpage",
        outlet: "bild",
        outletName: "BILD",
        lang: "de",
        byline: null,
        headline: fill(h, localVars(v, stories, "de")).toUpperCase(),
        headlineEn: fill(en, localVars(v, stories, "de")),
        body: [opening(), nextQuote()].filter(Boolean),
        phase: "next",
        at: 600,
        rel: "ft"
      }));
      n++;
    }
    if (!intl && lg.id === "seriea" && m.rating != null && has("gazzetta")) {
      const key = headlineKey(m, stories, "it");
      const [h, en] = key ? rng.pick(HL.it[key]) : ["{fixtureIt}", "{fixture}"];
      const lv = localVars(v, stories, "it");
      out.push(article({
        id: `${ctx.bundleId}:gazzetta`,
        kind: "ratings",
        outlet: "gazzetta",
        outletName: "La Gazzetta dello Sport",
        lang: "it",
        byline: null,
        headline: fill(h, lv),
        headlineEn: fill(en, lv),
        body: [],
        rating: ratingCard("gazzetta", m, v),
        phase: "next",
        at: 600,
        rel: "ft"
      }));
      n++;
    }
    const frKey = headlineKey(m, stories, "fr");
    if ((!intl && lg.id === "ligue1" || eco.nation.id === "FR" && (intl || stage >= 3)) && notable && frKey && has("lequipe")) {
      const key = frKey;
      const [h, en] = rng.pick(HL.fr[key]);
      const byline = club2.id === "psg" && canAppear("loic-tanzi", "byline") ? "loic-tanzi" : null;
      out.push(article({
        id: `${ctx.bundleId}:lequipe`,
        kind: "frontpage",
        outlet: "lequipe",
        outletName: "L'Équipe",
        lang: "fr",
        byline,
        headline: fill(h, localVars(v, stories, "fr")),
        headlineEn: fill(en, localVars(v, stories, "fr")),
        body: [opening(), nextQuote()].filter(Boolean),
        phase: "next",
        at: 600,
        rel: "ft"
      }));
      n++;
    }
    const oppClub = findClubByName(m.opponent);
    const oppKey = m.goals.length >= 3 ? "hatTrick" : m.goals.length === 2 ? "brace" : winnerGoal(m) ? "winner" : null;
    if (ci.isEuro && !intl && oppClub && oppClub.league !== lg.id && result(m) === "W" && !m.pens && oppKey) {
      const paper = OPP_PRESS.find((o2) => oppClub.outlets.includes(o2));
      const o = paper && outlet(paper);
      if (o && OPP_HL[o.language]) {
        const [h, en] = rng.pick(OPP_HL[o.language][oppKey]);
        const ov = { ...v, opp: oppClub.short, elOpp: esClub(oppClub), delOpp: esDe(oppClub), alOpp: esA(oppClub) };
        const headline = o.language === "en" ? null : fill(h, ov);
        out.push(article({
          id: `${ctx.bundleId}:opp-${paper}`,
          kind: "opponent",
          outlet: paper,
          outletName: o.name,
          lang: o.language,
          byline: null,
          bylineLabel: paper === "bbc-sport" ? "BBC Sport" : null,
          headline: headline ? paper === "bild" ? headline.toUpperCase() : headline : fill(h, ov),
          headlineEn: headline ? fill(en, ov) : null,
          body: [
            `${oppClub.short} lost ${v.score} to ${v.club} in ${v.comp}. ${v.surname} scored ${v.goalsWord}${oppKey === "winner" ? ", the winner" : ""}.`,
            `${v.surname}, ${v.ageYears}, was the difference.`
          ],
          why: `${o.name} follows ${oppClub.short} closely, so it leads on their defeat and on the player who caused it.`,
          phase: "next",
          at: 560,
          rel: "ft"
        }));
        n++;
      }
    }
    if (eco.nation.id === "DO" && eco.outlets.some((o) => eco.nation.outlets.includes(o))) {
      const g = m.goals.length;
      let key;
      if (intl) key = g >= 3 ? "intlHatTrick" : g ? "intlGoal" : m.assists.length >= 2 ? "intlAssists" : m.assists.length ? "intlAssist" : "intlGeneral";
      else {
        const firstForClub = g > 0 && !ctx.clubGoalsBefore;
        const derby = stories.find((x) => x.type === "derby" && DERBY_LOCAL.es[x.facts.name]);
        key = g >= 3 ? "hatTrick" : g && ci.isUCL ? "goalUcl" : firstForClub ? "firstGoal" : g && derby ? "derbyGoal" : g ? ctx.clubGoalsBefore ? rng.pick(["goal", "goalAgain"]) : "goal" : firstApp ? "debut" : m.assists.length >= 2 ? "assists" : m.assists.length ? "assist" : m.motm ? "motm" : stage <= 2 && rng.chance(0.3) ? "general" : null;
      }
      if (key) {
        const outs = rng.sample(eco.nation.outlets.filter(has), key === "general" || key === "intlGeneral" ? 1 : 2);
        const art = state.player.pronoun === "she" ? "la dominicana" : "el dominicano";
        const bank = state.player.pronoun === "they" ? DR_HL[key].filter(([h]) => !/\{(art|Art)\}/.test(h)) : DR_HL[key];
        const heads = rng.sample(bank, outs.length);
        const vv = { ...localVars(v, stories, "es"), art, Art: cap(art), elClub: esClub(club2) };
        outs.forEach((o, i) => {
          if (!heads[i]) return;
          const [h, en] = heads[i];
          out.push(article({
            id: `${ctx.bundleId}:${o}`,
            kind: "national",
            outlet: o,
            outletName: outlet(o).name,
            lang: "es",
            byline: null,
            headline: fill(h, vv),
            headlineEn: fill(en, vv),
            // Two papers, two ways in: never the same body twice.
            body: i === 0 ? [`${opening()} Few Dominican players reach this level, so every game is followed at home.`, nextQuote()].filter(Boolean) : [factsStandfirst(m, v, intl)],
            phase: "next",
            at: 480 + i * 45,
            rel: "ft"
          }));
          n++;
        });
      }
    }
    if (m.rating != null && ["pl", "laliga", "ligue1", "efl-champ", "other"].includes(lg.id) && (notable || stage >= 2)) {
      out.push(article({
        id: `${ctx.bundleId}:rating`,
        kind: "ratings",
        outlet: null,
        outletName: "Player rating",
        lang: "en",
        byline: null,
        headline: `${v.surname} v ${v.opp}`,
        body: [],
        rating: ratingCard("neutral", m, v),
        phase: "next",
        at: 60,
        rel: "ft"
      }));
    }
    if ((ci.isUCL || !intl && lg.id === "pl") && stage >= 3 && notable && m.goals.length && canAppear("jonathan-wilson", "byline") && !recentColumns.has("jonathan-wilson") && rng.chance(0.3)) {
      out.push(article({
        id: `${ctx.bundleId}:wilson`,
        kind: "column",
        outlet: "the-guardian",
        outletName: "The Guardian",
        lang: "en",
        byline: "jonathan-wilson",
        headline: fill(rng.pick(["{surname} and the value of the run nobody tracks", "What {surname}'s movement tells us about {club}"]), v),
        body: columnBody(m, v),
        phase: "next",
        at: 1440,
        rel: "ft"
      }));
      recentColumns.add("jonathan-wilson");
    }
    return out;
  }
  function factsStandfirst(m, v, intl) {
    const did = m.goals.length ? `scored ${v.goalsWord}` : m.assists.length ? `set up ${m.assists.length === 1 ? "a goal" : `${numWord(m.assists.length)} goals`}` : `played ${v.minutes} minutes`;
    return `${v.fixture}. ${v.surname}, ${v.age}, ${did} for ${v.club}${intl ? "" : ` in ${v.comp}`}. ${intl ? "For club and country this season" : "This season"}: ${v.seasonNumbers}.`;
  }
  function frontStandfirst(m, v, n = 0) {
    const res = result(m);
    const g = m.goals.length;
    const a = m.assists.length;
    const setUp = a === 1 ? "a goal" : `${numWord(a)} goals`;
    const [x, y] = m.score;
    const outcome = m.pens && x === y ? null : res === "W" ? `${x}-${y} win over` : res === "D" ? `${x}-${y} draw with` : `${y}-${x} defeat to`;
    const times = g === 2 ? " twice" : g >= 3 ? ` ${numWord(g)} times` : "";
    const i = n % 3;
    if (g) {
      if (i === 1) return `${v.Club} ${v.resultVs} ${v.opp}, and ${v.surname} was on the scoresheet${times}.`;
      if (i === 2 && outcome) return `${cap(v.goalsWord)} for ${v.name} in ${v.club}'s ${outcome} ${v.opp}.`;
      return `${v.name} scored ${v.goalsWord} as ${v.club} ${v.resultVs} ${v.opp}.`;
    }
    if (a) {
      const share = m.score[0] === 1 ? "the goal" : a === 1 ? "one of the goals" : a === m.score[0] ? a === 2 ? "both goals" : `all ${numWord(a)} goals` : `${numWord(a)} of the goals`;
      if (i === 1) return `${v.Club} ${v.resultVs} ${v.opp}, with ${v.surname} setting up ${share}.`;
      if (i === 2 && outcome) return `${a === 1 ? "An assist" : `${cap(numWord(a))} assists`} for ${v.name} in ${v.club}'s ${outcome} ${v.opp}.`;
      return `${v.name} set up ${setUp} as ${v.club} ${v.resultVs} ${v.opp}.`;
    }
    if (res === "L") return i === 1 ? `${v.Club} ${v.resultVs} ${v.opp}, and ${v.surname} could not turn it round.` : `${v.Club} ${v.resultVs} ${v.opp}; ${v.surname} could not change it.`;
    return i === 1 ? `${v.surname} played ${v.minutes} minutes as ${v.club} ${v.resultVs} ${v.opp}.` : `${v.Club} ${v.resultVs} ${v.opp}; ${v.surname} played ${v.minutes} minutes.`;
  }
  function standoutGame(m) {
    return m.goals.length + m.assists.length >= 2 || !!m.motm || (m.rating ?? 0) >= 7.8;
  }
  function analysisStory(m, stories) {
    const s = stories.find((x) => ["hat-trick", "record-age", "big-game", "breakout", "elite-young", "overhyped"].includes(x.type));
    if (s) return s;
    const did = m.goals.length || m.assists.length || (m.rating ?? 0) >= 7.2;
    return did ? stories.find((x) => x.type === "new-club") || null : null;
  }
  function analysisHeadlines(m, v, story) {
    const res = result(m);
    const gi = m.goals.length + m.assists.length;
    const r = m.rating ?? 0;
    const group = roleGroup(m.position);
    const attacking = group === "att" || ["CAM", "LW", "RW", "LM", "RM"].includes(m.position);
    const backLine = group === "def" || group === "gk" || m.position === "CDM";
    const strongSeason = v.seasonApps >= 6 && v.seasonGoals + v.seasonAssists >= Math.max(5, Math.ceil(v.seasonApps * 0.5));
    if (story?.type === "overhyped") return ["{surname} against {opp}: what the numbers say about the hype"];
    if (res === "L") {
      return gi || r >= 7.4 ? ["{surname} in defeat to {opp}: the details behind the numbers", "What {surname} got right in {club}'s defeat to {opp}"] : ["{surname} in defeat to {opp}: the details behind the numbers"];
    }
    const opts = ["{surname} against {opp}: the details behind the numbers"];
    if (res === "W" && attacking && strongSeason && (gi || r >= 7.6)) opts.push("How {surname} became {club}'s most dangerous player");
    if (story && ["breakout", "elite-young", "new-club", "record-age"].includes(story.type) && (gi || r >= 7.4)) opts.push("What {club} have found in {surname}");
    if (res === "W" && gi >= 2 && m.score[0] - m.score[1] >= 2) opts.push("How {surname} took {opp} apart");
    if (backLine && isCleanSheet(m) && r >= 7.4) opts.push("How {surname} kept {opp} out");
    return opts;
  }
  function analysisBody(m, v, stories, ctx) {
    const paras = [];
    paras.push(`${v.surname}'s numbers against ${v.opp}: ${v.statLine}. This season: ${v.seasonNumbers}.`);
    const facts = statFacts(m, v, 3);
    if (facts.length) paras.push(facts.join(" "));
    const team = teamLine(m, v.club, v.opp);
    if (team) paras.push(team);
    const types = [...new Set(m.goals.map((g) => g.type))];
    if (m.goals.length >= 2 && types.length >= 2) paras.push(`The goals came from ${v.typesLine}, which says something about the range of ways ${v.he} can score.`);
    else if (m.goals.length >= 2) paras.push(`${m.goals.length === 2 ? "Both goals were" : `All ${numWord(m.goals.length)} goals were`} the same kind of finish, ${typePhrase(types[0])}, which tells you where ${v.he} is most dangerous.`);
    else if (m.goals.length === 1) paras.push(`The goal was ${typePhrase(m.goals[0].type)}${m.goals[0].min != null ? `, ${minuteText(m.goals[0], wentToExtraTime(m))}` : ""}.`);
    const s = stories.find((x) => ["big-game", "breakout", "elite-young", "overhyped", "record-age"].includes(x.type));
    if (s?.type === "overhyped") paras.push(`The noise has grown faster than the body of work. That is not a criticism of ${v.him}; it is how this level works.`);
    else if (s && (m.goals.length >= 2 || m.motm || (m.rating ?? 0) >= 7.8)) paras.push(`It is the kind of night that changes how a player is talked about, inside the club and outside it.`);
    if (ctx.ucltDebate) paras.push(`It also reignited the argument on CBS's UCL Today (simulated), where the panel split over how good ${v.he} already ${v.is}.`);
    const good = m.goals.length || m.assists.length || m.motm || (m.rating ?? 0) >= 7.4;
    if (s?.type === "overhyped" || m.rating != null && m.rating < 6.3) paras.push("The next few games will say more than this one did.");
    else if (good) paras.push(`The next test: doing it again when opponents plan for ${v.him}.`);
    else paras.push("One game is a small sample. The season numbers are the better guide.");
    return paras;
  }
  function featureBody(m, v, stories, ctx) {
    const start = ctx.state.club;
    const startedYoung = ["academy", "young"].includes(ctx.state.player.startStatus);
    const moved = start.id !== ctx.club.id;
    const opening = startedYoung ? `Not long ago, few people outside ${start.short} knew the name ${v.name}. Now ${v.hes} a regular topic on the late-night shows.` : `${v.name} was no unknown when ${v.he} arrived, but Spain has turned ${v.him} into a nightly talking point.`;
    return [
      opening,
      `${v.He} ${v.is} ${v.ageYears}, from ${v.nationThe}, and plays as ${aOrAn(v.position)} ${v.position}${moved ? `; ${v.he} joined ${ctx.club.short} from ${start.short}` : ""}. This season: ${v.seasonNumbers}.`,
      `Spain's football media can lift a ${Number(v.ageYears) <= 23 ? "young " : ""}player quickly and drop them just as fast. How ${v.he} handles the next few months will say a lot.`
    ];
  }
  function columnBody(m, v) {
    const g = m.goals.find((x) => !["penalty", "free-kick"].includes(x.type)) || m.goals[0];
    const when = g.min != null ? `, ${minuteText(g, wentToExtraTime(m))}` : "";
    const first = `There is a goal in ${v.surname}'s night against ${v.opp} that tells you more than the finish: ${typePhrase(g.type)}${when}.`;
    if (["penalty", "free-kick"].includes(g.type)) {
      return [
        first,
        `Set pieces are rehearsed, but the nerve is not. ${v.surname} took responsibility in a moment when plenty of players look at the floor.`,
        `The open-play side of ${v.his} game is still being written. That is where the next few months will be judged.`
      ];
    }
    if (["long-range", "solo", "volley", "bicycle", "chip"].includes(g.type)) {
      return [
        first,
        `Goals like that are usually filed under individual brilliance, and some of it is. But the space ${v.surname} found came from the shape around ${v.him}: a runner pulling a defender away, a midfielder dragging the block wide.`,
        `${v.club} will want more of those situations, not more of those finishes. The first is a plan; the second cannot be coached.`
      ];
    }
    return [
      first,
      `The defender's problem was not pace or strength but timing. ${v.surname} arrived late, which meant there was nothing to track until it was too late to track it.`,
      `${v.club} have built more of their attack around that kind of movement this season. Whether it survives opponents who have studied it is the question for the next few months.`
    ];
  }
  function eventArticles(ctx) {
    const { state, e, eco, vars: v, rng } = ctx;
    const out = [];
    const reporterFor = (clubObj) => {
      if (!clubObj) return null;
      const reg = REG.clubs.get(clubObj.id);
      const pool = [];
      if (reg) reg.reporters.forEach((p) => pool.push(p));
      if (clubObj.league === "pl") pool.push("david-ornstein", "sami-mokbel");
      if (clubObj.league === "bundesliga") pool.push("christian-falk");
      if (clubObj.league === "seriea") pool.push("gianluca-di-marzio");
      if (clubObj.league === "ligue1") pool.push("loic-tanzi");
      pool.push("fabrizio-romano");
      const ok = pool.filter((p) => canAppear(p, "byline"));
      return ok.length ? rng.pick(ok) : null;
    };
    const orgOf = (p) => p ? person(p).roles[0].org : null;
    if (e.type === "bid" && e.status !== "interest" && e.club) {
      const who = reporterFor(e.club);
      const verb = { bid: "have made a bid for", rejected: "have had a bid rejected for", accepted: "have had a bid accepted for" }[e.status];
      out.push(article({
        id: `${ctx.bundleId}:report`,
        kind: "transfer",
        outlet: orgOf(who),
        outletName: who ? outlet(orgOf(who)).name : "Report",
        lang: "en",
        byline: who,
        headline: `${e.club.short} ${verb} ${v.surname}`,
        body: [
          `${e.club.name} ${verb} ${v.club}'s ${v.name}${e.fee ? `, worth ${e.fee}` : ""}.`,
          `${v.surname}, ${v.ageYears}, has ${v.seasonSummary}.`,
          "This report covers only what you logged in your career; it is not real transfer news."
        ],
        phase: "event",
        at: 0
      }));
    }
    if (e.type === "transfer") {
      const who = reporterFor(e.to);
      out.push(article({
        id: `${ctx.bundleId}:report`,
        kind: "transfer",
        outlet: orgOf(who),
        outletName: who ? outlet(orgOf(who)).name : "Report",
        lang: "en",
        byline: who,
        headline: e.loan ? `${v.surname} joins ${e.to.short} on loan` : `${v.surname} completes move to ${e.to.short}`,
        body: [
          `${v.name} has ${e.loan ? "joined" : "signed for"} ${e.to.name}${e.loan ? " on loan" : ""}${e.fee ? ` for ${e.fee}` : ""}, leaving ${ctx.fromClub.short}.`,
          `${v.He} arrives with ${v.seasonSummary}.`,
          "This report covers only what you logged in your career; it is not real transfer news."
        ],
        phase: "event",
        at: 0
      }));
      const lgNew = REG.leagues.get(e.to.league);
      if (lgNew?.id === "laliga") {
        const papers = e.to.id === "barcelona" ? ["mundo-deportivo", "sport-es"] : ["marca", "as"];
        out.push(article({
          id: `${ctx.bundleId}:es`,
          kind: "frontpage",
          outlet: papers[0],
          outletName: outlet(papers[0]).name,
          lang: "es",
          byline: null,
          // Spanish agrees with the player's gender; a they/them player gets the neutral "ficha por".
          headline: v.he === "they" ? `${v.surname} ficha por ${esClub(e.to)}` : `${v.surname}, ${v.he === "she" ? "nueva jugadora" : "nuevo jugador"} ${esDe(e.to)}`,
          headlineEn: v.he === "they" ? `${v.surname} signs for ${e.to.short}` : `${v.surname}, ${e.to.short}'s new player`,
          body: [`${v.name} signs for ${e.to.name}.`],
          phase: "event",
          at: 0
        }));
      }
    }
    if (e.type === "callup" && eco.nation.id === "DO") {
      const [h, en] = DR_HL.callup[0];
      const o = rng.pick(eco.nation.outlets);
      out.push(article({
        id: `${ctx.bundleId}:dr`,
        kind: "national",
        outlet: o,
        outletName: outlet(o).name,
        lang: "es",
        byline: null,
        headline: fill(h, v),
        headlineEn: fill(en, v),
        body: [`${v.name}, who plays for ${v.club}, is in the squad${e.competition ? ` for ${e.competition}` : ""}.`],
        phase: "event",
        at: 0
      }));
    }
    if (e.type === "award") {
      out.push(article({
        id: `${ctx.bundleId}:award`,
        kind: "report",
        outlet: null,
        outletName: "Club news",
        lang: "en",
        byline: null,
        headline: `${v.surname} wins ${e.name}`,
        body: [`${v.name} has been named ${e.name}.`],
        phase: "event",
        at: 0
      }));
    }
    if (e.type === "trophy") {
      out.push(article({
        id: `${ctx.bundleId}:trophy`,
        kind: "report",
        outlet: null,
        outletName: "Club news",
        lang: "en",
        byline: null,
        headline: `${v.club} win ${e.name}`,
        body: [`${v.club} have won ${/^the /i.test(e.name) ? e.name : `the ${e.name}`}.`, `For ${v.surname}: ${v.seasonSummary}.`],
        phase: "event",
        at: 0
      }));
    }
    return out;
  }

  // src/engine/fictional.js
  var FICTIONAL = [
    {
      fictional: true,
      id: "halfspace",
      name: "Halfspace Ledger",
      handle: null,
      kind: "stats",
      platforms: ["x"],
      followers: 412e3,
      since: 2019,
      bio: "Numbers from every European game. No opinions, just data.",
      purpose: "Stats account: accurate on numbers, never gives opinions.",
      reliability: "stats"
    },
    {
      fictional: true,
      id: "relayroom",
      name: "Relay Room FC",
      handle: null,
      kind: "aggregator",
      platforms: ["x", "instagram"],
      followers: 13e5,
      since: 2017,
      bio: "Football news, fast. We relay what others report.",
      purpose: "Aggregator: relays other outlets and accounts, sometimes before checking.",
      reliability: "aggregator"
    },
    {
      fictional: true,
      id: "stoppage",
      name: "Stoppage Time Memes",
      handle: null,
      kind: "meme",
      platforms: ["x", "instagram", "tiktok"],
      followers: 24e5,
      since: 2016,
      bio: "Football, but funny. Mostly.",
      purpose: "Meme account: entertainment first.",
      reliability: "fan_media"
    },
    {
      fictional: true,
      id: "whisperline",
      name: "WhisperLine",
      handle: null,
      kind: "itk",
      platforms: ["x"],
      followers: 96e3,
      since: 2021,
      bio: "Transfer whispers. Trust the process.",
      purpose: '"In the know" account: unsourced rumours, sometimes right, often not.',
      reliability: "rumour"
    },
    {
      fictional: true,
      id: "pressingtrap",
      name: "Pressing Trap",
      handle: null,
      kind: "creator",
      platforms: ["x", "youtube"],
      followers: 23e4,
      since: 2020,
      bio: "Tactics breakdowns without the shouting.",
      purpose: "Independent tactics creator.",
      reliability: "opinion"
    },
    {
      fictional: true,
      id: "ninetyedits",
      name: "Ninety Edits",
      handle: null,
      kind: "edits",
      platforms: ["tiktok", "instagram"],
      followers: 88e4,
      since: 2022,
      bio: "Edits. Music. Football.",
      purpose: "Edits and clips account.",
      reliability: "fan_media"
    },
    {
      fictional: true,
      id: "terraceview",
      name: "Terrace View TV",
      handle: null,
      kind: "creator",
      platforms: ["youtube"],
      followers: 54e4,
      since: 2018,
      bio: "Fan reactions, watchalongs, hot takes.",
      purpose: "Fan-reaction channel.",
      reliability: "fan_media"
    }
  ];
  var FAN_SIZE = { giant: 64e4, elite: 38e4, big: 15e4, mid: 42e3, lower: 9e3 };
  function fanAccount(club2) {
    return {
      fictional: true,
      id: `fan-${club2.id}`,
      name: `${club2.short} Faithful`,
      handle: null,
      kind: "fan",
      platforms: ["x", "instagram"],
      followers: FAN_SIZE[club2.tier] || 42e3,
      since: 2015,
      bio: `Supporting ${club2.short} home and away.`,
      purpose: `${club2.short} fan account: passionate, partisan.`,
      reliability: "fan_media"
    };
  }
  function fanChannel(club2) {
    return {
      fictional: true,
      id: `pod-${club2.id}`,
      name: `${club2.short} Matchday Pod`,
      handle: null,
      kind: "creator",
      platforms: ["youtube"],
      followers: Math.round((FAN_SIZE[club2.tier] || 42e3) * 0.6),
      since: 2019,
      bio: `Post-match reaction for ${club2.short} fans.`,
      purpose: `${club2.short} fan channel.`,
      reliability: "fan_media"
    };
  }
  function rivalAccount(name) {
    return {
      fictional: true,
      id: `rival-${slug(name)}`,
      name: `${name} Terrace Talk`,
      handle: null,
      kind: "rival",
      platforms: ["x"],
      followers: 12e4,
      since: 2018,
      bio: `${name} till I die.`,
      purpose: `${name} fan account: rival supporters.`,
      reliability: "fan_media"
    };
  }
  function nationAccount(nation) {
    const es = nation.language === "es";
    const name = nation.id === "DO" ? "Dominicanos en Europa" : es ? `${nation.name} en Europa` : `${nation.name} Abroad`;
    return {
      fictional: true,
      id: `nation-${slug(nation.id)}`,
      name,
      handle: null,
      kind: "nationfans",
      platforms: ["x", "instagram"],
      followers: nation.depth >= 0.85 ? 58e3 : 21e4,
      since: 2020,
      bio: nation.id === "DO" ? "Siguiendo a los dominicanos en el fútbol europeo." : `Following ${nation.demonym} players around the world.`,
      purpose: `Tracks ${nation.demonym} players abroad.`,
      reliability: "fan_media"
    };
  }
  function supportersAccount(club2) {
    return {
      fictional: true,
      id: `sup-${club2.id}`,
      name: `${club2.short} Supporters' Collective`,
      handle: null,
      kind: "supporters",
      platforms: ["x"],
      followers: Math.round((FAN_SIZE[club2.tier] || 42e3) * 0.25),
      since: 2012,
      bio: "Independent supporters' group.",
      purpose: "Supporters' group: fan issues, away travel, atmosphere.",
      reliability: "fan_media"
    };
  }
  var PRE = ["matchday", "northstand", "topbins", "nutmeg", "false9", "backpost", "farpost", "tifo", "boxtobox", "halfway", "pitchside", "offside", "volley", "panenka", "rabona", "stoppage", "counterpress", "overlap", "nearpost", "byline"];
  var SUF = ["_fc", "_takes", "92", "_xi", "07", "_10", ".fan", "_daily", "88", "_ultra", "_pod", "23", "_kid", "_view", "_9"];
  function fanName(rng) {
    return `${rng.pick(PRE)}${rng.pick(SUF)}`;
  }
  function freshFanName(rng, taken) {
    let name = fanName(rng);
    for (let i = 0; i < 20 && taken.has(name); i++) name = fanName(rng);
    taken.add(name);
    return name;
  }
  function officialClubAccount(club2, regClub) {
    const x = regClub?.handles?.x?.handle || null;
    const ig = regClub?.handles?.instagram?.handle || null;
    const igF = regClub?.handles?.instagram?.followers || null;
    const est = { giant: 1e8, elite: 4e7, big: 12e6, mid: 2e6, lower: 3e5 }[club2.tier] || 2e6;
    return {
      id: `club-${club2.id}`,
      name: club2.name,
      handleX: x,
      handleIg: ig,
      kind: "official",
      official: true,
      followersIg: igF || est,
      followersX: Math.round((igF || est) * 0.3),
      followersKnown: !!igF
    };
  }

  // src/engine/social.js
  var FA = Object.fromEntries(FICTIONAL.map((a) => [a.id, a]));
  var TIER_RANK2 = { lower: 0, mid: 1, big: 2, elite: 3, giant: 4 };
  var T = {
    fanPre: [
      { t: "Big one tonight. {surname} to score first, calling it.", when: (f) => f.attacking },
      "If {surname} turns up, we win this.",
      "Nervous about this one. Need {surname} at {his} best.",
      "Matchday. Come on {club}.",
      "Team news in an hour. {surname} has to start. Let {him} cook.",
      { t: "Big night for {surname} in goal. Keep it tight.", when: (f) => f.gk },
      { t: "{surname} and the back line need to be switched on tonight.", when: (f) => f.def }
    ],
    // After the game. Lines that react to a single moment live in fanLive, so the two never repeat.
    fanPos: [
      { t: "{surname} is on another level tonight.", when: (f) => !f.cameo },
      { t: "What a sub. {surname} changed the game.", when: (f) => f.cameo && f.involved },
      { t: "{minutes} minutes on the pitch and {surname} still makes the difference.", when: (f) => f.cameo && f.involved && f.mins <= 20 },
      { t: "Only {ageYears}. What a player {he} {is} going to be.", when: (f) => f.young },
      { t: "Told everyone in August. {surname} is the real deal.", when: (f) => f.month !== 8 && f.stage <= 3 },
      { t: "{club}, give {him} whatever contract {he} wants.", when: (f) => !f.loss },
      { t: "Not even close, {surname} was the best player on the pitch.", when: (f) => f.best },
      { t: "Watching {surname} play is the most fun I have had all season.", when: (f) => f.outfield && f.month !== 8 && !f.cameo },
      { t: "{opp} will be having nightmares about {surname}.", when: (f) => f.attacking && f.involved && !f.loss },
      { t: "What a night for {surname}. Remember this one.", when: (f) => (f.inv >= 2 || f.best) && !f.loss },
      { t: "We lost, but {surname} was brilliant. Build the team around {him}.", when: (f) => f.loss && !f.cameo },
      { t: "Gutted. {surname} deserved so much more from that.", when: (f) => f.loss },
      { t: "Clean sheet, and {surname} made it look easy.", when: (f) => f.gk && f.cs },
      { t: "{surname} kept us in it tonight. What a keeper.", when: (f) => f.gk && f.saves >= 4 },
      { t: "{surname} did not give them a sniff all night.", when: (f) => f.def && f.cs },
      { t: "Rock at the back tonight. {surname}.", when: (f) => f.def && f.conceded <= 1 }
    ],
    fanNeg: [
      { t: "{surname} was invisible tonight. Something has to change.", when: (f) => f.outfield && !f.involved && f.mins >= 45 },
      { t: "All hype, no end product tonight.", when: (f) => f.attacking && !f.involved && f.stage >= 2 && !f.cameo },
      { t: "Needs a rest. Looks completely out of ideas.", when: (f) => f.attacking && !f.involved && f.mins >= 45 },
      { t: "Where was the work rate from {surname}?", when: (f) => f.outfield },
      "Not {his} night. Move on.",
      "Love {him} but that was rough.",
      { t: "{surname} will want at least one of those goals back.", when: (f) => f.gk && f.conceded >= 2 },
      { t: "Tough night in goal for {surname}.", when: (f) => f.gk && f.conceded >= 1 },
      { t: "{surname} was caught out too often tonight.", when: (f) => f.def && f.conceded >= 1 }
    ],
    // During the match, when the player scores: reactions in the moment, never a verdict on the game
    fanLive: [
      { t: "{surname}!!! What a finish.", when: (f) => f.goalType !== "penalty" },
      "GET IN. {surname}.",
      "{surname}! Of course it is {surname}.",
      { t: "{ageYears} years old. Ridiculous.", when: (f) => f.young },
      { t: "That first touch. That finish. {surname}.", when: (f) => ["one-on-one", "solo", "chip", "volley", "long-range", "tap-in", "other"].includes(f.goalType) },
      { t: "Somebody check on the {opp} defence.", when: (f) => f.goalType !== "penalty" },
      { t: "Ice cold from the spot. {surname}.", when: (f) => f.goalType === "penalty" },
      { t: "What a free kick from {surname}!", when: (f) => f.goalType === "free-kick" },
      { t: "What a header from {surname}!", when: (f) => f.goalType === "header" }
    ],
    fanMixed: [
      { t: "Quiet game from {surname} but the movement was there.", when: (f) => f.attacking && !f.involved && !f.cameo },
      { t: "Decent shift. Not spectacular.", when: (f) => !f.cameo },
      { t: "Not much time on the pitch for {surname} to make a difference.", when: (f) => f.cameo && !f.involved },
      { t: "Off the bench and on the scoresheet. {surname} has to start the next one.", when: (f) => f.cameo && f.scored && !f.win },
      { t: "At least {surname} gave us something. A point will have to do.", when: (f) => f.draw && f.involved && !f.cameo },
      { t: "Nice goal from {surname}, but it changes nothing tonight.", when: (f) => f.loss && f.goals === 1 && !f.assists },
      { t: "{surname} scored and set one up, and we still lost. Says it all.", when: (f) => f.loss && f.goals >= 1 && f.assists >= 1 },
      { t: "Two goals from {surname} and we still lost. Says it all.", when: (f) => f.loss && f.goals === 2 && !f.assists },
      { t: "{surname} did {his} bit. Not many others did.", when: (f) => f.loss && f.involved && !f.cameo },
      { t: "Bit harsh on {surname}, the service was poor.", when: (f) => f.att && !f.involved },
      { t: "Result matters more than how {surname} played tonight.", when: (f) => f.win },
      { t: "Not much {surname} could do about the goal.", when: (f) => f.gk && f.conceded === 1 },
      { t: "Quiet night for {surname} in goal. That is how we like it.", when: (f) => f.gk && f.cs && f.saves <= 2 },
      { t: "Solid enough from {surname} at the back.", when: (f) => f.def && f.conceded <= 1 }
    ],
    rival: [
      { t: "One good game and you lot think {surname} is the next big thing.", when: (f) => f.youngish && f.stage <= 3 },
      { t: "Wait until {surname} plays a defence that actually defends.", when: (f) => f.attacking && f.involved && !f.topOpp },
      "Enjoy it. It will not last.",
      { t: "Funny how {surname} only turns up against teams like {opp}.", when: (f) => f.involved && !f.topOpp },
      { t: "One decent game in goal and suddenly {surname} is world class.", when: (f) => f.gk },
      { t: "A clean sheet against {opp}. Hardly a test.", when: (f) => (f.gk || f.def) && f.cs && !f.topOpp }
    ],
    // Rival supporters after an ordinary game from the player
    rivalMixed: [
      "Is that it?",
      { t: "Not much from {surname} tonight. Funny that.", when: (f) => f.attacking && !f.involved },
      { t: "Lucky result for {club} tonight.", when: (f) => f.win },
      { t: "{surname} was fine. Just fine. Calm down, everyone.", when: (f) => f.stage >= 3 && !f.cameo }
    ],
    rivalNeg: [
      { t: "And this is the player you were all comparing to legends?", when: (f) => f.stage >= 2 },
      "{surname} getting found out, as predicted.",
      { t: "Quiet night for the wonderkid, then.", when: (f) => f.young },
      { t: "Is that the keeper everyone was talking about?", when: (f) => f.gk && f.conceded >= 2 }
    ],
    memeGood: [
      { t: "{opp} defenders trying to track {surname} tonight: [photo: people chasing a bus]", when: (f) => f.attacking && f.involved },
      { t: "{surname} after being reminded {hes} only {ageYears}: [photo: a bored face]", when: (f) => f.young },
      { t: "Me pretending I knew about {surname} before tonight: [photo: man nodding knowingly]", when: (f) => f.stage <= 3 },
      { t: "{opp} forwards after another {surname} save: [photo: a man staring at a wall]", when: (f) => f.gk && f.saves >= 3 }
    ],
    memeHatTrick: [
      "{surname} collecting the match ball like it is a parcel {he} ordered last week. [video]",
      { t: "{surname} at {ageYears} vs me at {ageYears}: [photo: a sofa]", when: (f) => f.young }
    ],
    memeMiss: [
      "{surname} from two yards: [photo: a rocket launching into space]",
      "The {side} fans after that miss: [photo: a crowd staring at the sky]"
    ],
    memeBlunder: [
      "The {side} back line after that mistake: [photo: a collapsing house of cards]"
    ],
    memeCelebration: [
      "Every park in the country tomorrow: the {surname} celebration. [video]"
    ],
    memeSkill: [
      "{surname} just did that to a professional defender. In {comp}. [video]"
    ],
    itk: [
      "Hearing {bigClub} had people at the game tonight to watch {surname}. More soon.",
      "{bigClub} have asked about {surname}'s situation. Early stages.",
      "Told {surname} is on {bigClub}'s list for the summer. Nothing advanced yet."
    ],
    // Reacting to what the player said after the game (only to answers the owner chose)
    fanFiery: [
      "Fire from {surname} after that. Good.",
      "That quote is going to be everywhere by tomorrow.",
      "Not sure saying that in public helps, but I like the passion.",
      "{He} said what a lot of us were thinking."
    ],
    rivalFiery: [
      "Lot of talking from {surname}. Let us see it every week.",
      "Bold words. Everyone will remember them.",
      "The ego on {surname} already."
    ],
    // After the player walked through the mixed zone without stopping
    fanWalk: [
      { t: "{Hes} {ageYears}. Leave {him} alone after a night like that.", when: (f) => f.youngish && (f.loss || f.mood === "neg") },
      { t: "Should have stopped and fronted up, to be honest.", when: (f) => f.loss || f.mood === "neg" },
      { t: "No interviews tonight. Probably the right call.", when: (f) => f.loss || f.mood === "neg" },
      { t: "No interviews after a win like that? Would have loved to hear from {surname}.", when: (f) => f.win },
      { t: "No words from {surname} tonight. Fair enough, let the football do the talking.", when: (f) => !f.loss && f.mood !== "neg" }
    ],
    // Under an r/soccer goal clip
    goalClip: [
      { t: "Filth.", when: (f) => f.goalType !== "penalty" },
      { t: "Ridiculous.", when: (f) => f.goalType !== "penalty" },
      "Clinical.",
      { t: "What a finish.", when: (f) => !["penalty", "header"].includes(f.goalType) },
      { t: "Wow.", when: (f) => f.goalType !== "penalty" },
      { t: "Composure.", when: (f) => f.goalType !== "header" },
      { t: "Ice cold.", when: (f) => f.goalType === "penalty" },
      { t: "Sent the keeper the wrong way.", when: (f) => f.goalType === "penalty" },
      { t: "What a header.", when: (f) => f.goalType === "header" },
      { t: "Bullet header.", when: (f) => f.goalType === "header" },
      { t: "Top bins.", when: (f) => ["free-kick", "long-range"].includes(f.goalType) },
      { t: "Keeper had no chance.", when: (f) => ["free-kick", "long-range", "volley"].includes(f.goalType) }
    ],
    // The r/soccer match thread: comments while the game is on, so they follow how it went for the player
    rsoccerLive: [
      { t: "{surname} is cooking tonight", when: (f) => f.started && f.mood === "pos" && f.outfield },
      { t: "This kid is {ageYears}??", when: (f) => f.mood === "pos" && f.young },
      { t: "{opp} have no idea how to deal with {him}", when: (f) => f.mood === "pos" && f.attacking },
      { t: "Calm down everyone, it is one game", when: (f) => f.mood === "pos" && f.stage <= 3 },
      { t: "Remember when this sub said {he} was a flop", when: (f) => f.mood === "pos" && f.stage >= 2 && f.prevBad },
      { t: "{surname} to a bigger club within two years, calling it now", when: (f) => f.mood === "pos" && !f.topClub && !f.national },
      { t: "{surname} is keeping them in this", when: (f) => f.gk && f.saves >= 3 },
      { t: "Another big save from {surname}", when: (f) => f.gk && f.saves >= 2 },
      { t: "Quiet one from {surname} so far", when: (f) => f.started && f.mood !== "pos" && f.outfield && !f.involved },
      { t: "{opp} have worked {surname} out", when: (f) => f.started && f.mood === "neg" && f.attacking },
      { t: "Long night for {surname}", when: (f) => f.started && f.mood === "neg" },
      { t: "{surname} looks shaky tonight", when: (f) => f.started && f.mood === "neg" && (f.gk || f.def) },
      { t: "Waiting for {surname} to get involved", when: (f) => f.started && f.mood === "mixed" && f.attacking && !f.involved },
      { t: "Steady from {surname} so far", when: (f) => f.started && f.mood === "mixed" },
      { t: "Big test for {surname} tonight", when: (f) => f.started && f.topOpp },
      { t: "What a difference {surname} has made since coming on", when: (f) => !f.started && f.involved },
      { t: "Should have started {surname} tonight", when: (f) => !f.started && f.mood === "pos" },
      "Good atmosphere for this one"
    ],
    rsoccerPost: [
      { t: "{surname} Player of the Match, not even close", when: (f) => f.best },
      "Some of these comments are going to age badly, one way or the other",
      { t: "The {club} sub is going to be unbearable this week", when: (f) => f.win && f.mood === "pos" },
      { t: "{Hes} {ageYears}. Let {him} develop before we crown {him}.", when: (f) => f.young && f.mood === "pos" },
      { t: "Hard to judge much off one game against this {opp} side", when: (f) => f.mood === "pos" && !f.topOpp && !f.loss },
      { t: "The movement for the goals is the bit people will miss on the highlights", when: (f) => f.attacking && f.inv >= 2 },
      { t: "The movement for the goal is the bit people will miss on the highlights", when: (f) => f.attacking && f.inv === 1 },
      { t: "{surname} made the saves when it mattered", when: (f) => f.gk && f.saves >= 3 },
      { t: "Clean sheet, and {surname} barely had to break sweat", when: (f) => f.gk && f.cs && f.saves <= 2 },
      { t: "{surname} was excellent at the back", when: (f) => f.def && f.conceded <= 1 && f.mood === "pos" },
      { t: "Fair result, honestly", when: (f) => f.draw },
      { t: "Fair play to {surname}. That was a proper performance.", when: (f) => f.mood === "pos" && !f.cameo },
      { t: "What an impact off the bench from {surname}", when: (f) => f.mood === "pos" && f.cameo && f.involved },
      { t: "Rated {surname} before tonight, rate {him} even more now", when: (f) => f.mood === "pos" && f.stage >= 2 },
      { t: "Gutted for {surname}. Deserved more from that.", when: (f) => f.mood === "pos" && f.loss },
      { t: "Decent from {surname}, did the basics well", when: (f) => f.mood === "mixed" && !f.cameo },
      { t: "Solid enough. Nothing more, nothing less.", when: (f) => f.mood === "mixed" && !f.cameo },
      { t: "Not {surname}'s best game, but the result is what matters", when: (f) => f.mood === "mixed" && f.win && !f.cameo },
      { t: "Not much service for {surname}, to be fair", when: (f) => f.mood === "mixed" && f.attacking && !f.involved },
      { t: "Took the goal well, quiet otherwise", when: (f) => f.mood === "mixed" && f.scored && f.inv === 1 && f.rating != null && f.rating < 7 },
      { t: "Bad result, but {surname} was one of the better ones", when: (f) => f.mood === "mixed" && f.loss && (f.involved || (f.rating ?? 0) >= 6.8) },
      { t: "Should have started. Changed things when {he} came on", when: (f) => f.mood === "mixed" && f.cameo && f.involved }
    ],
    // A club fan channel's post-match video: the verdict in the title.
    podPos: [
      { t: "{surname} is elite!", when: (f) => f.best || f.inv >= 2 },
      { t: "{surname} was unreal", when: (f) => f.best },
      { t: "The {surname} show", when: (f) => f.inv >= 2 && !f.cameo },
      { t: "{surname} off the bench!", when: (f) => f.cameo && f.involved },
      { t: "{surname} delivers again", when: (f) => f.involved && f.stage >= 3 },
      { t: "What a performance from {surname}", when: (f) => !f.cameo },
      { t: "Three points, and {surname} made the difference", when: (f) => f.win && f.points && f.involved },
      { t: "{surname} was class", when: (f) => !f.cameo }
    ],
    podMixed: [
      { t: "Was {surname} good enough?", when: (f) => !f.cameo },
      { t: "Player ratings: where does {surname} rank?", when: (f) => !f.cameo },
      { t: "{surname}: the positives and the negatives", when: (f) => !f.cameo },
      { t: "A point is a point? Our verdict", when: (f) => f.draw },
      { t: "Three points, but questions remain", when: (f) => f.win && !f.cameo },
      { t: "Should {surname} have started?", when: (f) => f.cameo && f.stage >= 2 },
      { t: "{surname} off the bench: what the minutes tell us", when: (f) => f.cameo },
      { t: "Three points, and a short run for {surname}", when: (f) => f.cameo && f.win }
    ],
    podNeg: [
      "What happened to {surname}?",
      { t: "Something has to change", when: (f) => f.loss },
      { t: "Is {surname} struggling?", when: (f) => f.stage >= 2 },
      "Player ratings: a tough one for {surname}",
      { t: "Not good enough. Honest reaction", when: (f) => f.loss || f.draw }
    ],
    rsoccerPostNeg: [
      { t: "{surname} looked lost out there", when: (f) => f.outfield },
      { t: "Hype train just hit a wall", when: (f) => f.stage >= 2 },
      "Everyone has bad games. Relax.",
      { t: "This is why you do not overhype young players", when: (f) => f.youngish },
      { t: "{surname} should have done better for at least one of those goals", when: (f) => f.gk && f.conceded >= 2 },
      "Rough one. On to the next."
    ]
  };
  var T_ES = {
    fanPre: [
      ["Hoy juega la selección. ¡Vamos con todo!{flag}", "The national team plays today. Let's give it everything!"],
      ["Día de selección. Que {surname} salga de titular y que se note.", "National team day. {surname} has to start, and make it count."],
      ["Nervios hoy. Necesitamos a {surname} en su mejor versión.", "Nervous today. We need {surname} at {his} best."],
      ["Si {surname} aparece hoy, ganamos.", "If {surname} turns up today, we win."]
    ],
    fanLive: [
      ["¡GOOOL de {surname}!{flag}", "GOAL from {surname}!"],
      ["¡{surname}! ¡Gol de la selección!", "{surname}! Goal for the national team!"],
      { pair: ["{ageYears} años y marcando con la selección. Increíble.", "{ageYears} years old and scoring for the national team. Incredible."], when: (f) => f.young },
      ["¡ESO, {surname}! ¡Vamos!", "That's it, {surname}! Come on!"],
      { pair: ["¡Penal convertido por {surname}! Con mucha frialdad.", "Penalty scored by {surname}! Ice cold."], when: (f) => f.goalType === "penalty" }
    ],
    fanPos: [
      ["{surname} hoy fue otra cosa. Orgullo.", "{surname} was something else today. Proud."],
      { pair: ["{ageYears} años. Lo que viene es grande.", "{ageYears} years old. Big things are coming."], when: (f) => f.young },
      { he: ["Ese es nuestro jugador. Qué partidazo de {surname}.", "That's our player. What a game from {surname}."], she: ["Esa es nuestra jugadora. Qué partidazo de {surname}.", "That's our player. What a game from {surname}."] },
      ["Gracias, {surname}. Así se juega con esta camiseta.", "Thank you, {surname}. That's how you play in this shirt."],
      { pair: ["¡Qué partidazo de {surname} bajo los palos!", "What a game from {surname} in goal!"], when: (f) => f.gk }
    ],
    fanNeg: [
      ["Hoy no fue el día de {surname}. A levantarse.", "Not {surname}'s day. Time to get back up."],
      ["Esperábamos más de {surname} hoy.", "We expected more from {surname} today."],
      ["Partido para olvidar. Se aprende y se sigue.", "One to forget. Learn from it and move on."]
    ],
    fanMixed: [
      { pair: ["Partido discreto de {surname}, pero se movió bien.", "A quiet game from {surname}, but the movement was good."], when: (f) => f.attacking && !f.involved },
      ["Ni bien ni mal. Hay que seguir trabajando.", "Neither good nor bad. Keep working."],
      { pair: ["A {surname} casi no le llegó el balón hoy.", "{surname} hardly got the ball today."], when: (f) => f.attacking && !f.involved },
      { pair: ["Poco trabajo para {surname} hoy, y eso es buena señal.", "Not much work for {surname} today, and that is a good sign."], when: (f) => f.gk && f.cs && f.saves <= 2 },
      { pair: ["{surname} cumplió atrás.", "{surname} did the job at the back."], when: (f) => f.def && f.conceded <= 1 }
    ],
    fanFiery: [
      ["¡Así se habla, {surname}! Con carácter.", "That's how you talk, {surname}! With character."],
      ["Esa declaración va a dar que hablar.", "That quote is going to get people talking."],
      ["No sé si convenía decirlo en público, pero me gusta la actitud.", "Not sure it was wise to say that in public, but I like the attitude."]
    ],
    fanWalk: [
      { pair: ["Tiene {ageYears} años. Hay que darle espacio después de una noche así.", "{Hes} {ageYears}. Give {him} some space after a night like that."], when: (f) => f.youngish && (f.loss || f.mood === "neg") },
      { pair: ["Tenía que pararse y dar la cara.", "Should have stopped and faced the press."], when: (f) => f.loss || f.mood === "neg" },
      { pair: ["Sin declaraciones hoy. Seguramente fue lo mejor.", "No interviews today. Probably for the best."], when: (f) => f.loss || f.mood === "neg" },
      { pair: ["Sin declaraciones hoy. Que hable el fútbol.", "No interviews today. Let the football do the talking."], when: (f) => !f.loss && f.mood !== "neg" }
    ]
  };
  var CMT = {
    en: {
      pos: ["What a player.", "Unreal.", { t: "Different level tonight.", when: (f) => f.match }, "Best in the league soon.", "Proud of you!", { t: "That finish though.", when: (f) => f.scored }],
      mixed: ["We go again.", "Next one.", { t: "Take the point.", when: (f) => f.points && f.draw }, "Could have been worse."],
      neg: ["Bounce back.", { t: "Not your night.", when: (f) => f.match }, "Head up.", "Disappointing."],
      celebrateAfterLoss: ["Celebrating after that result?", "Read the room."]
    },
    es: {
      pos: [{ he: "Qué jugador", she: "Qué jugadora" }, "Crack", { t: "Vaya partido", when: (f) => f.match }, "Fenómeno", "Que no se vaya nunca"],
      mixed: ["A seguir", "Se puede mejorar", "Próximo partido"],
      neg: [{ t: "Hoy no", when: (f) => f.match }, "A seguir", "Arriba ese ánimo"],
      celebrateAfterLoss: ["¿Celebrando después de perder?"]
    },
    de: {
      pos: [{ he: "Was für ein Spieler", she: "Was für eine Spielerin" }, { t: "Weltklasse heute", when: (f) => f.match }, "Stark!"],
      mixed: ["Weiter geht's", "Da war mehr drin"],
      neg: ["Kopf hoch", { t: "Heute leider nichts", when: (f) => f.match }],
      celebrateAfterLoss: ["Nach so einem Spiel?"]
    },
    fr: {
      pos: [{ he: "Quel joueur", she: "Quelle joueuse" }, { t: "Phénoménal ce soir", when: (f) => f.match }, "Magnifique"],
      mixed: ["On continue", "Peut mieux faire"],
      neg: [{ t: "Pas ton soir", when: (f) => f.match }, "Courage"],
      celebrateAfterLoss: ["Après une défaite ?"]
    },
    it: {
      pos: [{ he: "Che giocatore", she: "Che giocatrice" }, "Fenomeno", "Spettacolo"],
      mixed: ["Si riparte", "Si poteva fare di più"],
      neg: [{ t: "Serata no", when: (f) => f.match }, "Testa alta"],
      celebrateAfterLoss: ["Dopo una sconfitta?"]
    }
  };
  var CMT_TEAM = {
    en: {
      pos: ["What a performance.", "Proud of this team.", "Love this team.", { t: "Massive three points.", when: (f) => f.points }, { t: "That finish though.", when: (f) => f.scored }, "Get in!"],
      mixed: ["We go again.", "Next one.", { t: "Take the point.", when: (f) => f.points }, { t: "Should have won that.", when: (f) => !f.topOpp }, { t: "Could have been worse.", when: (f) => f.topOpp || !f.home }],
      neg: [{ t: "Not good enough.", when: (f) => !f.pens }, "Bounce back.", "Disappointing.", "Tough one. On to the next.", { t: "Penalties are cruel.", when: (f) => f.pens }]
    },
    es: {
      pos: ["¡Vamos!", "Qué partidazo", "Qué orgullo de equipo", { t: "Tres puntos de oro", when: (f) => f.points }, "Así sí"],
      mixed: ["A seguir", "Se puede mejorar", { t: "Un punto es un punto", when: (f) => f.points }],
      neg: ["Así no", "A levantarse", "Muy flojos hoy"]
    },
    de: {
      pos: ["Was für ein Spiel!", "Stark!", { t: "Drei Punkte!", when: (f) => f.points }],
      mixed: ["Weiter geht's", "Da war mehr drin", { t: "Ein Punkt ist ein Punkt", when: (f) => f.points }],
      neg: ["Kopf hoch", "Das war zu wenig", "Enttäuschend heute"]
    },
    fr: {
      pos: ["Quel match !", "Fier de cette équipe", { t: "Trois points précieux", when: (f) => f.points }, "Allez !"],
      mixed: ["On continue", "Peut mieux faire", { t: "Un point, c'est mieux que rien", when: (f) => f.points }],
      neg: ["Courage", "Pas au niveau ce soir", "Il faut réagir"]
    },
    it: {
      pos: ["Che partita!", "Grande squadra", { t: "Tre punti d'oro", when: (f) => f.points }, "Avanti così"],
      mixed: ["Si riparte", "Si poteva fare di più", { t: "Un punto è un punto", when: (f) => f.points }],
      neg: ["Testa alta", "Così non va", "Serata no"]
    }
  };
  var txt2 = (x) => typeof x === "string" ? x : x.t;
  var fitsGame = (x, f) => typeof x === "string" || Array.isArray(x) || !x.when || x.when(f);
  var noClub = (bank) => bank.filter((x) => !txt2(x).includes("{club}"));
  function gameFacts(m, v, club2, mood, stage) {
    const group = roleGroup(m.position);
    const res = result(m);
    const age = v.ageYears === "" || v.ageYears == null ? NaN : Number(v.ageYears);
    const inv = m.goals.length + m.assists.length;
    return {
      match: true,
      group,
      gk: group === "gk",
      def: group === "def",
      att: group === "att",
      attacking: group === "att" || group === "mid",
      outfield: group !== "gk",
      scored: m.goals.length > 0,
      goals: m.goals.length,
      assists: m.assists.length,
      openPlay: m.goals.some((g) => g.type !== "penalty"),
      inv,
      involved: inv > 0,
      young: age <= 21,
      youngish: age <= 23,
      best: !!m.motm || (m.rating ?? 0) >= 8,
      cs: isCleanSheet(m),
      conceded: m.score[1],
      saves: m.saves ?? 0,
      win: res === "W",
      draw: res === "D",
      loss: res === "L",
      pens: !!m.pens,
      mood,
      stage,
      // Minutes: a short run off the bench is a cameo, not "a proper performance".
      mins: m.minutes || 0,
      started: !!m.started,
      cameo: !m.started && (m.minutes || 0) < 30,
      rating: m.rating ?? null,
      points: isPointsGame(m),
      home: !!m.home,
      topOpp: isTopOpponent(m),
      topClub: ["giant", "elite"].includes(club2.tier),
      national: !!club2.national,
      month: Number(String(m.date).slice(5, 7))
    };
  }
  var POST_TYPES = {
    carousel: { label: "Match photos", platforms: ["instagram"], fit: { big: 1.25, win: 1, draw: 0.8, loss: 0.5, none: 0.7 }, suggest: ["Big night. Thank you for the support.", "Proud of this team.", "More to come."] },
    reel: { label: "Goal or skill clip", platforms: ["instagram", "tiktok"], fit: { big: 1.4, win: 1.1, draw: 0.8, loss: 0.5, none: 0.6 }, suggest: ["Had to share this one.", "Watch it again."] },
    thanks: { label: "Thank the fans", platforms: ["instagram", "x"], fit: { big: 0.9, win: 0.9, draw: 1, loss: 1.15, none: 0.8 }, suggest: ["Thank you for travelling. We go again.", "Your support means everything."] },
    training: { label: "Training clip", platforms: ["instagram", "tiktok"], fit: { big: 0.7, win: 0.75, draw: 0.75, loss: 0.8, none: 0.95 }, suggest: ["Back to work.", "Every day."] },
    offpitch: { label: "Off the pitch", platforms: ["instagram"], fit: { big: 0.8, win: 0.8, draw: 0.7, loss: 0.5, none: 0.85 }, suggest: ["Day off with the family.", "Recharging."] },
    reply: { label: "Answer the critics", platforms: ["x", "instagram"], fit: { big: 1.35, win: 1, draw: 0.6, loss: 0.4, none: 0.5 }, suggest: ["Let the football talk.", "Some people talk. I play."], controversy: true },
    national: { label: "National pride", platforms: ["instagram", "x"], fit: { big: 1.1, win: 1, draw: 0.95, loss: 0.9, none: 1 }, suggest: ["For my country.", "Always proud of where I come from."] },
    trend: { label: "Join a trend", platforms: ["tiktok"], fit: { big: 1, win: 0.95, draw: 0.9, loss: 0.6, none: 0.95 }, suggest: ["Had to try this one."] },
    sponsor: { label: "Sponsored post", platforms: ["instagram"], fit: { big: 0.7, win: 0.65, draw: 0.6, loss: 0.45, none: 0.7 }, suggest: ["New season, new gear. #ad"] }
  };
  function labelFor(account, extra = []) {
    if (account.player) return { labels: [SIM, ...extra], accountLabel: ACCOUNT_PLAYER };
    if (account.official) return { labels: [SIM, ...extra], accountLabel: ACCOUNT_SIM_POST };
    if (account.kind === "community") return { labels: [SIM, ...extra], accountLabel: ACCOUNT_SIM_THREAD };
    return { labels: [SIM, ...extra], accountLabel: ACCOUNT_FICTIONAL };
  }
  function mk(base) {
    const { labels, accountLabel } = labelFor(base.account, base.rumor ? [RUMOR] : []);
    return { labels, accountLabel, ...base };
  }
  function xMetrics(rng, followers, importance = 1) {
    const likes = Math.max(3, Math.round(followers * 4e-3 * importance * rng.lognormal(0.6)));
    return {
      likes,
      reposts: Math.round(likes * rng.float(0.08, 0.2)),
      replies: Math.round(likes * rng.float(0.02, 0.07)),
      views: Math.round(likes * rng.float(40, 90))
    };
  }
  function igMetrics(rng, followers, rate, importance = 1) {
    const likes = Math.max(5, Math.round(followers * rate * importance * rng.lognormal(0.45)));
    return { likes, comments: Math.round(likes * rng.float(6e-3, 0.018)) };
  }
  function langMix(eco) {
    const lgLang = eco.league.language || "en";
    const natLang = eco.nation.language || "en";
    return [lgLang, "en", natLang].map((l) => CMT[l] ? l : "en");
  }
  function makeComments(rng, used, mix, mood, n, v, extra = [], f = { match: false }, banks = CMT) {
    const out = [];
    const taken = /* @__PURE__ */ new Set();
    const textOf2 = (x) => typeof x === "string" ? x : x.t || x[v.he] || null;
    const set = banks === CMT ? "cmt" : "cmt-team";
    for (let i = 0; i < n; i++) {
      const lang = rng.pick(mix) || "en";
      const bank = banks[lang]?.[mood] || banks.en[mood] || banks.en.pos;
      const x = pickWhere(rng, bank, used, `${set}-${lang}-${mood}`, (y) => fitsGame(y, f) && textOf2(y), 4);
      let text = x ? textOf2(x) : null;
      if (extra.length && rng.chance(0.35)) text = rng.pick(extra);
      if (text) out.push({ user: freshFanName(rng, taken), text: fill(text, v), likes: Math.round(rng.lognormal(1.2) * 40) });
    }
    return out;
  }
  function bigClubFor(rng, club2) {
    const mine = TIER_RANK2[club2.tier] ?? 1;
    const pool = [...REG.clubs.values()].filter((c) => c.id !== club2.id && (TIER_RANK2[c.tier] ?? 1) > Math.max(mine, 2));
    return pool.length ? rng.pick(pool) : null;
  }
  function moodOf(m) {
    const res = result(m);
    const g = m.goals.length + m.assists.length;
    const r = m.rating ?? (g ? 7.5 : 6.5);
    const group = roleGroup(m.position);
    const backLine = group === "gk" || group === "def" || m.position === "CDM";
    const backDay = backLine && isCleanSheet(m) && r >= 7.2;
    const gkStar = group === "gk" && (m.saves || 0) >= 5 && res !== "L";
    if (r >= 7.5 || g >= 3 || g >= 2 && res !== "L" || g && res === "W" || backDay || gkStar) return "pos";
    if (!m.started && (m.minutes || 0) < 30 && !g) return "mixed";
    if (r < 6.3 && !g || res === "L" && !g && (m.rating == null || m.rating < 6.8)) return "neg";
    return "mixed";
  }
  function matchSocial(ctx) {
    const { state, m, eco, vars: v, stories, rng, used, fsAfter, club: club2, bundleId } = ctx;
    const posts = [];
    const ci = compInfo(m);
    const stage = stageOf(fsAfter.fame).id;
    const stageF = 1 + (stage - 1) * 0.6;
    const res = result(m);
    const mood = m.played ? moodOf(m) : "mixed";
    const F2 = gameFacts(m, v, club2, mood, stage);
    F2.prevBad = (state.matches || []).some((x) => x.date < m.date && x.played && moodOf(x) === "neg");
    const line2 = (bank, key, extra = {}) => {
      const x = pickWhere(rng, bank, used, key, (y) => fitsGame(y, { ...F2, ...extra }));
      return x ? txt2(x) : null;
    };
    const sampleFit = (bank, n, extra = {}) => rng.sample(bank.filter((y) => fitsGame(y, { ...F2, ...extra })), n).map(txt2);
    const regClub = REG.clubs.get(club2.id) || null;
    const official = officialClubAccount(club2, regClub);
    const showOfficial = state.settings?.officialPosts !== false && !ci.isIntl;
    const fan = club2.national ? nationAccount(eco.nation) : fanAccount(club2);
    const ha = homeAway(m, club2.short);
    const id = (k) => `${bundleId}:s:${k}`;
    const importanceBase = (ci.isUCL ? 1.6 : ci.isEuro ? 1.2 : 1) * stageF;
    const mix = langMix(eco);
    const has = (t) => stories.some((s) => s.type === t);
    const esFans = club2.national && eco.nation.language === "es";
    const flag = /^[A-Z]{2}$/.test(eco.nation.id) ? ` ${String.fromCodePoint(...[...eco.nation.id].map((c) => 127462 + c.charCodeAt(0) - 65))}` : "";
    const fanSays = (key, bank, facts = {}) => {
      const vv = { ...v, flag };
      const ff = { ...F2, ...facts };
      const esKey = key.replace(/Nt$/, "");
      if (esFans && T_ES[esKey]) {
        const pairOf = (x3) => Array.isArray(x3) ? x3 : x3.pair || x3[v.he] || null;
        const x2 = pickWhere(rng, T_ES[esKey], used, `${esKey}-es`, (y) => fitsGame(y, ff) && pairOf(y));
        if (x2) {
          const [es, en] = pairOf(x2);
          return { text: fill(es, vv), lang: "es", translation: fill(en, vv) };
        }
      }
      const x = pickWhere(rng, bank, used, key, (y) => fitsGame(y, ff));
      return x ? { text: fill(txt2(x), vv) } : null;
    };
    if (m.played) {
      posts.push(mk({
        id: id("agg-lineup"),
        platform: "x",
        phase: "before",
        at: -62,
        account: FA.relayroom,
        text: fill(m.started ? "Team news: {surname} starts for {club} against {opp}." : "{surname} on the bench for {club} against {opp}.", v),
        metrics: xMetrics(rng, FA.relayroom.followers * 0.2, importanceBase)
      }));
    }
    if (showOfficial && m.started) {
      posts.push(mk({
        id: id("club-xi"),
        platform: "x",
        phase: "before",
        at: -60,
        account: { ...official, handle: official.handleX },
        text: fill("Our starting XI to face {opp}.", v),
        media: { kind: "graphic", caption: "Starting XI graphic" },
        metrics: xMetrics(rng, official.followersX * 0.3, 1)
      }));
    }
    if (stage >= 2 || club2.tier === "giant") {
      const said = fanSays(club2.national ? "fanPreNt" : "fanPre", club2.national ? noClub(T.fanPre) : T.fanPre);
      if (said) posts.push(mk({ id: id("fan-pre"), platform: "x", phase: "before", at: -120, account: fan, ...said, metrics: xMetrics(rng, fan.followers, 1) }));
    }
    const saga = stories.find((s) => s.type === "transfer-saga");
    const bigNight = m.goals.length >= 2 || (m.rating ?? 0) >= 8.5 || has("elite-young") || has("big-game");
    if (saga && saga.facts.status === "interest" || stage >= 3 && bigNight && rng.chance(0.35)) {
      const target = saga ? { short: saga.facts.club } : bigClubFor(rng, club2);
      if (target) {
        const text = fill(pickLine(rng, T.itk, used, "itk"), { ...v, bigClub: target.short });
        posts.push(mk({ id: id("itk"), platform: "x", phase: "after", at: 75, rel: "ft", account: FA.whisperline, text, rumor: true, metrics: xMetrics(rng, FA.whisperline.followers, 1.5) }));
        if (rng.chance(0.6)) {
          posts.push(mk({
            id: id("agg-itk"),
            platform: "x",
            phase: "after",
            at: 110,
            rel: "ft",
            account: FA.relayroom,
            rumor: true,
            text: `Reports: ${target.short} monitoring ${v.surname} (via ${FA.whisperline.name}).`,
            metrics: xMetrics(rng, FA.relayroom.followers * 0.3, 2)
          }));
        }
      }
    }
    let seasonGoalNo = v.seasonGoals - m.goals.length;
    const goals = m.goals.slice().sort((a, b) => (a.min ?? 999) - (b.min ?? 999));
    goals.forEach((g, i) => {
      seasonGoalNo += 1;
      const at = g.min ?? 45 + i * 10;
      if (showOfficial) {
        posts.push(mk({
          id: id(`club-goal-${i}`),
          platform: "x",
          phase: "during",
          at,
          account: { ...official, handle: official.handleX },
          text: `GOAL! ${v.surname}${g.min != null ? ` ${minuteLabel(g)}'` : ""}${g.assist ? `, assisted by ${g.assist}` : ""}.`,
          metrics: xMetrics(rng, official.followersX * 0.25, 2 * importanceBase)
        }));
      }
      posts.push(mk({
        id: id(`stats-goal-${i}`),
        platform: "x",
        phase: "during",
        at: at + 1,
        account: FA.halfspace,
        text: `${v.surname}: ${ordinal(seasonGoalNo)} goal of the season${g.min != null ? `, ${minuteText(g, wentToExtraTime(m))}` : ""}.${i === 2 ? ` Hat-trick at ${v.ageYD} old.` : ""}`,
        metrics: xMetrics(rng, FA.halfspace.followers, importanceBase * (i === 2 ? 3 : 1))
      }));
      if (i === 0 || i === 2) {
        const said = fanSays("fanLive", T.fanLive, { goalType: g.type });
        if (said) posts.push(mk({ id: id(`fan-goal-${i}`), platform: "x", phase: "during", at: at + 2, account: fan, ...said, metrics: xMetrics(rng, fan.followers, 1.5) }));
      }
      if (ci.isUCL || ["giant", "elite"].includes(club2.tier) || stage >= 3) {
        posts.push(mk({
          id: id(`reddit-goal-${i}`),
          platform: "reddit",
          phase: "during",
          at: at + 1,
          account: { id: "rsoccer", name: "r/soccer", fictional: true, kind: "community" },
          title: `${ha.home} vs ${ha.away}: ${v.surname} ${g.min != null ? `${minuteLabel(g)}'` : ""}`.trim(),
          flair: "Media",
          metrics: { likes: Math.round(800 * importanceBase * rng.lognormal(0.7) * (i === 2 ? 3 : 1)) },
          comments: (() => {
            const taken = /* @__PURE__ */ new Set();
            return sampleFit(T.goalClip, 3, { goalType: g.type }).map((t) => ({ user: freshFanName(rng, taken), text: t, likes: Math.round(rng.lognormal(1) * 300) }));
          })(),
          communityNote: "Simulated thread in a real community. Usernames and comments are fictional."
        }));
      }
    });
    m.assists.forEach((a, i) => {
      if (i > 0) return;
      posts.push(mk({
        id: id(`fan-assist-${i}`),
        platform: "x",
        phase: "during",
        at: a.min ?? 60,
        account: fan,
        ...esFans ? { text: fill(a.scorer ? `¡Qué pase de {surname} para ${a.scorer}!` : "¡Qué pase de {surname}!", v), lang: "es", translation: fill(a.scorer ? `What a pass from {surname} for ${a.scorer}!` : "What a pass from {surname}!", v) } : { text: fill(a.scorer ? "What a ball from {surname} for " + a.scorer + "." : "What a ball from {surname}.", v) },
        metrics: xMetrics(rng, fan.followers, 1.2)
      }));
    });
    if (m.ht && m.played) {
      posts.push(mk({
        id: id("agg-ht"),
        platform: "x",
        phase: "during",
        at: 47,
        account: FA.relayroom,
        text: `HT: ${ha.home} ${m.home ? m.ht[0] : m.ht[1]}-${m.home ? m.ht[1] : m.ht[0]} ${ha.away}.`,
        metrics: xMetrics(rng, FA.relayroom.followers * 0.15, 1)
      }));
    }
    if (ci.isUCL || ["giant", "elite"].includes(club2.tier) || stage >= 3) {
      posts.push(mk({
        id: id("reddit-mt"),
        platform: "reddit",
        phase: "before",
        at: -55,
        account: { id: "rsoccer", name: "r/soccer", fictional: true, kind: "community" },
        title: `Match Thread: ${ha.home} vs ${ha.away} | ${v.competition}`,
        flair: "Match Thread",
        metrics: { likes: Math.round(300 * importanceBase * rng.lognormal(0.5)) },
        comments: m.played ? (() => {
          const taken = /* @__PURE__ */ new Set();
          return sampleFit(T.rsoccerLive, 3).map((t) => ({ user: freshFanName(rng, taken), text: fill(t, v), likes: Math.round(rng.lognormal(1) * 120) }));
        })() : [],
        communityNote: "Simulated thread in a real community: match threads open no earlier than an hour before kick-off. Usernames and comments are fictional."
      }));
    }
    if (showOfficial) {
      posts.push(mk({
        id: id("club-ft"),
        platform: "x",
        phase: "after",
        at: 1,
        rel: "ft",
        account: { ...official, handle: official.handleX },
        text: `Full-time. ${ha.home} ${ha.hs}-${ha.as} ${ha.away}.`,
        metrics: xMetrics(rng, official.followersX * 0.25, res === "W" ? 1.5 : 0.8)
      }));
      posts.push(mk({
        id: id("club-ig"),
        platform: "instagram",
        phase: "after",
        at: 30,
        rel: "ft",
        account: { ...official, handle: official.handleIg },
        text: clubIgText(m, ci, res),
        media: { kind: "carousel", caption: "Match photos" },
        metrics: igMetrics(rng, official.followersIg, 6e-3, res === "W" ? 1.3 : 0.8),
        comments: makeComments(rng, used, mix, res === "W" ? "pos" : res === "D" ? "mixed" : "neg", 3, v, [], F2, CMT_TEAM)
      }));
    }
    if (ci.isUCL && m.motm && state.settings?.officialPosts !== false) {
      const ucl = REG.competitions.get("ucl");
      posts.push(mk({
        id: id("ucl-potm"),
        platform: "instagram",
        phase: "after",
        at: 12,
        rel: "ft",
        account: { id: "ucl", name: "UEFA Champions League", handle: ucl.handles.instagram.handle, official: true, kind: "official" },
        text: `Player of the Match: ${v.name}.`,
        media: { kind: "photo", caption: "Player of the Match graphic" },
        metrics: igMetrics(rng, ucl.handles.instagram.followers, 4e-3, 1),
        comments: makeComments(rng, used, mix, "pos", 3, v, [], F2)
      }));
    }
    if (m.played) {
      posts.push(mk({
        id: id("agg-ft"),
        platform: "x",
        phase: "after",
        at: 2,
        rel: "ft",
        account: FA.relayroom,
        text: `FT: ${ha.home} ${ha.hs}-${ha.as} ${ha.away}. ${v.surname}: ${v.perfLine}.`,
        metrics: xMetrics(rng, FA.relayroom.followers * 0.25, importanceBase)
      }));
      posts.push(mk({
        id: id("stats-ft"),
        platform: "x",
        phase: "after",
        at: 6,
        rel: "ft",
        account: FA.halfspace,
        text: `${v.surname} (${v.ageYears}) v ${v.opp}: ${v.statLine}. Season: ${v.seasonLine.replace(" this season", "")}.`,
        metrics: xMetrics(rng, FA.halfspace.followers, importanceBase)
      }));
      const fanBank = mood === "pos" ? T.fanPos : mood === "neg" ? T.fanNeg : T.fanMixed;
      const nFans = stage >= 3 ? 2 : 1;
      const saidFt = [];
      for (let i = 0; i < nFans; i++) {
        const acct = i === 0 ? fan : { ...fan, id: `fan-u-${i}`, name: fanName(rng), handle: null, followers: Math.round(rng.lognormal(1) * 900), kind: "fan" };
        const bank = club2.national ? noClub(fanBank) : fanBank;
        let said = null;
        if (i === 0 && esFans) said = fanSays(mood === "pos" ? "fanPos" : mood === "neg" ? "fanNeg" : "fanMixed", bank);
        else {
          const x = pickWhere(rng, bank, used, `fan-${mood}${club2.national ? "-nt" : ""}`, (y) => fitsGame(y, F2) && !saidFt.includes(fill(txt2(y), v)));
          said = x ? { text: fill(txt2(x), v) } : null;
        }
        if (!said) continue;
        saidFt.push(said.text, ...said.translation ? [said.translation] : []);
        posts.push(mk({ id: id(`fan-ft-${i}`), platform: "x", phase: "after", at: 4 + i * 7, rel: "ft", account: acct, ...said, metrics: xMetrics(rng, Math.max(acct.followers, 800), 1) }));
      }
      const ivs = ctx.interviews || [];
      const fired = ivs.flatMap((i) => (i.picked || []).filter((p) => p.tone === "fiery" && !(p.live && p.heat != null)).map((p) => ({ p, i })))[0];
      const walkedIv = ivs.find((i) => i.status === "walked" && !i.live);
      if (fired && stage >= 2) {
        const where = fired.i.kind === "mixed" ? "after the game" : `to ${fired.i.outletName}`;
        posts.push(mk({ id: id("quote-agg"), platform: "x", phase: "after", at: 55, rel: "ft", account: FA.relayroom, text: `${v.surname} ${where}: "${fired.p.a}"`, metrics: xMetrics(rng, FA.relayroom.followers * 0.3, 2.2 * importanceBase) }));
        const said = fanSays("fanFiery", T.fanFiery);
        if (said) posts.push(mk({ id: id("quote-fan"), platform: "x", phase: "after", at: 70, rel: "ft", account: fan, ...said, metrics: xMetrics(rng, fan.followers, 1.4) }));
        const rq = rivalAccount(m.opponent);
        posts.push(mk({ id: id("quote-rival"), platform: "x", phase: "after", at: 85, rel: "ft", account: rq, text: fill(pickLine(rng, T.rivalFiery, used, "rivalFiery"), v), metrics: xMetrics(rng, rq.followers, 1.2) }));
      }
      if (walkedIv && stage >= 2) {
        posts.push(mk({ id: id("walk-agg"), platform: "x", phase: "after", at: 50, rel: "ft", account: FA.relayroom, text: `${v.surname} walked through the mixed zone without speaking to reporters after ${res === "L" ? "the defeat to" : res === "D" ? "the draw with" : "the win over"} ${m.opponent}.`, metrics: xMetrics(rng, FA.relayroom.followers * 0.25, 1.5 * importanceBase) }));
        const said = fanSays("fanWalk", T.fanWalk);
        if (said) posts.push(mk({ id: id("walk-fan"), platform: "x", phase: "after", at: 65, rel: "ft", account: fan, ...said, metrics: xMetrics(rng, fan.followers, 1) }));
      }
      const derby = stories.find((s) => s.type === "derby");
      if (derby || stage >= 3) {
        const rv = rivalAccount(m.opponent);
        const t = line2(mood === "neg" ? T.rivalNeg : mood === "pos" ? T.rival : T.rivalMixed, `rival-${mood}`);
        if (t) posts.push(mk({ id: id("rival"), platform: "x", phase: "after", at: 15, rel: "ft", account: rv, text: fill(t, v), metrics: xMetrics(rng, rv.followers, 1) }));
      }
      const vm = (ctx.viral || []).map((x) => x.moment);
      let meme = null;
      if (m.goals.length >= 3) meme = "memeHatTrick";
      else if (vm.includes("miss")) meme = "memeMiss";
      else if (vm.includes("blunder")) meme = "memeBlunder";
      else if (vm.includes("celebration")) meme = "memeCelebration";
      else if (vm.includes("skill") || vm.includes("screamer") || vm.includes("bicycle")) meme = "memeSkill";
      else if (stage >= 3 && mood === "pos" && rng.chance(0.4)) meme = "memeGood";
      const memeText = meme ? line2(T[meme], meme) : null;
      if (memeText) {
        posts.push(mk({ id: id("meme-x"), platform: "x", phase: "after", at: 20, rel: "ft", account: FA.stoppage, text: fill(memeText, v), media: { kind: "photo", caption: "Meme image" }, metrics: xMetrics(rng, FA.stoppage.followers, vm.length ? 3 : 1.5) }));
      }
      if (!club2.national && (eco.nation.depth >= 0.45 || stage >= 3)) {
        const na = nationAccount(eco.nation);
        const es = eco.nation.language === "es";
        let text = null;
        if (m.goals.length >= 3) text = es ? `¡TRIPLETE de ${v.name}! Qué noche para ${eco.nation.id === "DO" ? "el fútbol dominicano 🇩🇴" : "nuestro fútbol"}` : `Hat-trick for ${v.name}! What a night.`;
        else if (m.goals.length) text = es ? `¡Gol de ${v.name} con ${esClub(club2)}!${eco.nation.id === "DO" ? " 🇩🇴" : ""}` : `${v.name} scores for ${club2.short}!`;
        else if (m.assists.length) text = es ? `Asistencia de ${v.name} con ${esClub(club2)} ante ${m.opponent}.${eco.nation.id === "DO" ? " 🇩🇴" : ""}` : `${v.name} with an assist for ${club2.short} against ${m.opponent}.`;
        else if (F2.gk && F2.cs) text = es ? `${v.name} mantuvo su portería a cero con ${esClub(club2)} ante ${m.opponent}.` : `${v.name} kept a clean sheet for ${club2.short} against ${m.opponent}.`;
        else if (eco.nation.depth >= 0.85) text = es ? `${v.name} jugó ${m.minutes} minutos con ${esClub(club2)} ante ${m.opponent}.` : `${v.name} played ${m.minutes} minutes for ${club2.short} against ${m.opponent}.`;
        if (text) posts.push(mk({ id: id("nation"), platform: "x", phase: "after", at: 8, rel: "ft", account: na, text, lang: es ? "es" : "en", translation: es ? nationTranslation(m, v, club2, eco) : null, metrics: xMetrics(rng, na.followers, eco.nation.depth >= 0.85 ? 3 : 1) }));
      }
      if (ci.isUCL || ["giant", "elite"].includes(club2.tier) || stage >= 3) {
        const bank = mood === "neg" ? T.rsoccerPostNeg : T.rsoccerPost;
        posts.push(mk({
          id: id("reddit-pmt"),
          platform: "reddit",
          phase: "after",
          at: 3,
          rel: "ft",
          account: { id: "rsoccer", name: "r/soccer", fictional: true, kind: "community" },
          title: `[Post Match Thread] ${ha.home} ${ha.hs}-${ha.as} ${ha.away} (${v.competition})`,
          flair: "Post Match Thread",
          metrics: { likes: Math.round(600 * importanceBase * rng.lognormal(0.5)) },
          comments: (() => {
            const taken = /* @__PURE__ */ new Set();
            return sampleFit(club2.national ? noClub(bank) : bank, 4).map((t) => ({ user: freshFanName(rng, taken), flair: rng.pick([club2.short, m.opponent, "Neutral"]), text: fill(t, v), likes: Math.round(rng.lognormal(1) * 200) }));
          })(),
          communityNote: "Simulated thread in a real community. Post-match threads carry line-ups, stats and scorers. Usernames and comments are fictional."
        }));
      }
      if ((stage >= 3 || ci.isUCL && (m.goals.length || m.motm)) && (!F2.cameo || F2.inv >= 2 || m.motm)) {
        posts.push(mk({
          id: id("yt-tactics"),
          platform: "youtube",
          phase: "next",
          at: 900,
          rel: "ft",
          account: FA.pressingtrap,
          title: has("overhyped") ? `Is ${v.surname} overhyped? (An honest look at the numbers)` : analysisTitle(F2, v),
          metrics: { views: Math.round(FA.pressingtrap.followers * rng.float(0.1, 0.6) * rng.lognormal(0.6)), likes: 0 }
        }));
      }
      if (["giant", "elite", "big"].includes(club2.tier) && (stage >= 2 || m.goals.length)) {
        const pod = fanChannel(club2);
        const said = line2(mood === "pos" ? T.podPos : mood === "neg" ? T.podNeg : T.podMixed, `pod-${mood}`);
        const verdict = fill(said || (mood === "pos" ? "{surname} is elite!" : mood === "neg" ? "What happened to {surname}?" : "Was {surname} good enough?"), v);
        posts.push(mk({
          id: id("yt-fans"),
          platform: "youtube",
          phase: "after",
          at: 60,
          rel: "ft",
          account: pod,
          title: `${ha.home} ${ha.hs}-${ha.as} ${ha.away} | ${verdict} | Post-match reaction`,
          metrics: { views: Math.round(pod.followers * rng.float(0.15, 0.5) * rng.lognormal(0.5)), likes: 0 }
        }));
      }
      const editWorthy = m.goals.length >= 2 || vm.length || (m.moments || []).some((x) => ["skill", "screamer", "bicycle", "celebration"].includes(x));
      if (editWorthy) {
        const viral = vm.length > 0;
        posts.push(mk({
          id: id("tt-edit"),
          platform: "tiktok",
          phase: "next",
          at: 300,
          rel: "ft",
          account: FA.ninetyedits,
          text: `${v.surname} vs ${v.opp} #football #${v.surname.replace(/\s+/g, "")}`,
          media: { kind: "video", caption: "Edit with music" },
          metrics: { views: Math.round(FA.ninetyedits.followers * (viral ? rng.float(1.5, 6) : rng.float(0.05, 0.6)) * rng.lognormal(0.8)), likes: 0 },
          viral
        }));
      }
      if (vm.includes("celebration")) {
        posts.push(mk({
          id: id("tt-trend"),
          platform: "tiktok",
          phase: "next",
          at: 1440,
          rel: "ft",
          account: FA.stoppage,
          text: `The ${v.surname} celebration is everywhere. #${v.surname.replace(/\s+/g, "")}Celebration`,
          media: { kind: "video", caption: "Trend compilation" },
          metrics: { views: Math.round(FA.stoppage.followers * rng.float(1, 4) * rng.lognormal(0.7)), likes: 0 },
          viral: true
        }));
      }
      if (vm.includes("miss") || vm.includes("blunder")) {
        posts.push(mk({
          id: id("tt-meme"),
          platform: "tiktok",
          phase: "after",
          at: 90,
          rel: "ft",
          account: FA.stoppage,
          text: fill(vm.includes("miss") ? "How did {surname} miss this 😭" : "This one will be replayed for years 😭", v),
          media: { kind: "video", caption: "Clip" },
          metrics: { views: Math.round(FA.stoppage.followers * rng.float(0.8, 3) * rng.lognormal(0.7)), likes: 0 },
          viral: true
        }));
      }
    }
    if (ctx.ucltDebate && stage >= 2) {
      posts.push(mk({
        id: id("ucl-today-react"),
        platform: "x",
        phase: "after",
        at: 70,
        rel: "ft",
        account: { ...fan, id: "fan-neutral", name: fanName(rng), handle: null, followers: 2300 },
        text: fill(rng.pick([
          "The UCL Today panel arguing about {surname} for ten minutes is the best thing on TV tonight.",
          "UCL Today did a whole segment on {surname}. We are so back.",
          "Watching the UCL Today debate about {surname} like it is a tennis match."
        ]), v),
        note: "Reacts to the simulated UCL Today episode in this companion.",
        metrics: xMetrics(rng, 9e3, 2)
      }));
    }
    if (m.played && res === "L" && m.score[1] - m.score[0] >= 3) {
      const sup = supportersAccount(club2);
      posts.push(mk({ id: id("sup"), platform: "x", phase: "after", at: 45, rel: "ft", account: sup, text: `Unacceptable tonight. The travelling fans deserved far more than that. ${v.club} need answers.`, metrics: xMetrics(rng, sup.followers, 1) }));
    }
    return posts;
  }
  function nationTranslation(m, v, club2, eco) {
    if (m.goals.length >= 3) return `Hat-trick for ${v.name}! What a night for ${eco.nation.id === "DO" ? "Dominican football" : "our football"}.`;
    if (m.goals.length) return `Goal for ${v.name} with ${club2.short}!`;
    if (m.assists.length) return `An assist from ${v.name} for ${club2.short} against ${m.opponent}.`;
    if (roleGroup(m.position) === "gk" && isCleanSheet(m)) return `${v.name} kept a clean sheet for ${club2.short} against ${m.opponent}.`;
    return `${v.name} played ${m.minutes} minutes for ${club2.short} against ${m.opponent}.`;
  }
  function clubIgText(m, ci, res) {
    const points = isPointsGame(m);
    if (res === "W") return points ? "Three points." : ci.final ? ci.isUCL ? "Champions of Europe." : "Winners." : m.pens ? "Through on penalties." : "Big win tonight.";
    if (res === "D") return points ? m.home ? "Points shared." : "A point on the road." : "All to play for.";
    return "We go again.";
  }
  function analysisTitle(f, v) {
    if (f.gk) return f.cs ? `How ${v.surname} shut out ${v.opp} | Goalkeeping analysis` : f.saves >= 4 ? `${v.surname}'s saves against ${v.opp}, explained | Goalkeeping analysis` : `${v.surname} in goal against ${v.opp} | Goalkeeping analysis`;
    if (f.def && !f.involved) return f.cs ? `How ${v.surname} shut down ${v.opp} | Tactical analysis` : `${v.surname}'s defending against ${v.opp}, explained | Tactical analysis`;
    if (f.involved && f.loss) return f.pens ? `How ${v.club} went out to ${v.opp} on penalties, and what ${v.surname} got right | Tactical analysis` : `Why ${v.club} lost to ${v.opp}, and what ${v.surname} got right | Tactical analysis`;
    if (f.involved && f.draw) return `${v.surname}'s game against ${v.opp}, explained | Tactical analysis`;
    if (f.involved) return `How ${v.surname} broke down ${v.opp} | Tactical analysis`;
    return f.mood === "neg" ? `Why ${v.opp} kept ${v.surname} quiet | Tactical analysis` : `${v.surname}'s role against ${v.opp}, explained | Tactical analysis`;
  }
  function relayFrontPages(ctx, articles) {
    const { rng, bundleId } = ctx;
    const fronts = articles.filter((a) => a.kind === "frontpage" || a.kind === "national").slice(0, 2);
    return fronts.map((a, i) => mk({
      id: `${bundleId}:s:relay-${i}`,
      platform: "x",
      phase: "next",
      at: 620 + i * 5,
      rel: "ft",
      account: FA.relayroom,
      text: `Tomorrow's ${a.outletName}: "${a.headline}"${a.headlineEn && a.lang !== "en" ? ` (${a.headlineEn})` : ""}`,
      media: { kind: "photo", caption: "Front page (simulated)" },
      metrics: xMetrics(rng, FA.relayroom.followers * 0.2, 1.5)
    }));
  }
  function playerPostOutcome(ctx, p) {
    const { rng, fs, m, eco, vars: v, sameDayIndex = 0 } = ctx;
    const t = POST_TYPES[p.type] || POST_TYPES.carousel;
    const platform = t.platforms.includes(p.platform) ? p.platform : t.platforms[0];
    const followers = fs.followers[platform === "x" ? "x" : platform] || fs.followers.instagram;
    let situation = "none";
    if (m) {
      const res = result(m);
      const big = m.goals.length >= 2 || m.goals.length && m.assists.length || (m.rating ?? 0) >= 8.3;
      situation = res === "L" ? "loss" : big ? "big" : res === "W" ? "win" : "draw";
    }
    const fit = t.fit[situation];
    const repeat = sameDayIndex === 0 ? 1 : sameDayIndex === 1 ? REG.fame.postRepeatPenalty.second : REG.fame.postRepeatPenalty.third;
    const rate = engagementRate(followers) * (platform === "x" ? 0.35 : platform === "tiktok" ? 1.4 : 1);
    const draw = rng.lognormal(0.55);
    const likes = Math.max(3, Math.round(followers * rate * fit * repeat * draw));
    const viral = draw * fit > 2.6 && rng.chance(0.5);
    const views = platform === "tiktok" || p.type === "reel" ? Math.round(likes * rng.float(8, 20) * (viral ? 4 : 1)) : null;
    const gain = Math.round(likes * 0.02 * (viral ? 3 : 1));
    const effects = { followers: { [platform === "x" ? "x" : platform]: gain } };
    let mood = situation === "loss" ? "neg" : situation === "draw" ? "mixed" : "pos";
    const facts = m ? { match: true, scored: m.goals.length > 0, points: isPointsGame(m), draw: result(m) === "D" } : { match: false };
    const extra = [];
    if (situation === "loss" && (p.type === "carousel" || p.type === "reel" || p.type === "offpitch")) {
      effects.sentiment = -0.05;
      extra.push(...CMT[eco.league.language]?.celebrateAfterLoss || CMT.en.celebrateAfterLoss);
    }
    if (p.type === "thanks" && situation === "loss") effects.sentiment = 0.03;
    if (t.controversy) {
      effects.controversy = situation === "loss" ? 0.12 : 0.08;
      effects.sentiment = (effects.sentiment || 0) + (situation === "big" ? 0.01 : -0.05);
      effects.fame = situation === "big" ? 1 : 0.3;
    }
    if (p.type === "national") effects.sentiment = (effects.sentiment || 0) + 0.01 * (eco.nation.depth >= 0.85 ? 3 : 1);
    if (viral) effects.fame = (effects.fame || 0) + 1.2;
    const mix = langMix(eco);
    return mk({
      id: `post:${p.id}`,
      platform,
      phase: "after",
      at: p.at ?? 90,
      rel: "ft",
      account: { id: "player", name: v.name, handle: null, player: true, followers },
      text: p.caption || t.suggest[0],
      postType: p.type,
      media: { kind: p.type === "reel" || platform === "tiktok" ? "video" : p.type === "carousel" ? "carousel" : "photo", caption: t.label },
      metrics: { likes, comments: Math.round(likes * 0.012), views },
      viral,
      comments: makeComments(rng, null, mix, mood, 4, v, extra, facts),
      effects,
      followerGain: gain,
      situation,
      reach: viral ? "viral" : draw * fit * repeat >= 1.5 ? "high" : draw * fit * repeat <= 0.6 ? "low" : "normal",
      why: `${t.label} after ${situation === "none" ? "no match" : situation === "big" ? "a big game" : `a ${situation}`}: fit x${fit.toFixed(2)}${repeat < 1 ? `, posted again the same day x${repeat}` : ""}. Quality and timing matter more than how often you post.`
    });
  }

  // src/engine/threads.js
  var ANSWERS = /* @__PURE__ */ new Set(["fan", "rival", "nationfans", "supporters", "meme", "itk", "creator", "edits"]);
  var answersBack = (account) => !!account && !account.player && !account.official && ANSWERS.has(account.kind);
  function vibeOf(p, b) {
    const a = p.account || {};
    const [, part, key = ""] = String(p.id).split(":");
    const m = b?.match;
    const mood = m && m.played ? moodOf(m) : "mixed";
    if (a.player) return "mine";
    if (part === "r") return "shot";
    if (part === "f") return p.platform === "reddit" ? "reddit" : `fallout${Math.min(3, Math.max(1, p.heat || (p.viral ? 3 : 2)))}`;
    if (p.platform === "reddit") return "reddit";
    if (p.platform === "youtube") return "yt";
    if (p.platform === "tiktok") return a.kind === "meme" ? "meme" : "tt";
    if (b?.kind === "event") return a.kind === "itk" || p.rumor ? "rumor" : `news-${b.event?.type || "other"}`;
    if (a.official) {
      if (/^club-xi/.test(key)) return "lineup";
      if (/^club-goal/.test(key)) return "goal";
      if (/^ucl-potm/.test(key)) return "pos";
      return "club";
    }
    if (key === "agg-lineup") return "lineup";
    if (key === "agg-ht") return "live";
    if (key === "agg-ft") return "ft";
    if (/itk/.test(key) || a.kind === "itk") return "rumor";
    if (/^relay-\d/.test(key)) return "papers";
    if (/^quote/.test(key)) return key === "quote-rival" ? "rival" : "quote";
    if (/^walk/.test(key)) return "walk";
    if (/^stats/.test(key) || a.kind === "stats") return "stats";
    if (key === "fan-pre") return "pre";
    if (/^fan-(goal|assist)/.test(key)) return "goal";
    if (a.kind === "meme") return "meme";
    if (a.kind === "rival") return "rival";
    if (a.kind === "nationfans") return "nation";
    if (a.kind === "supporters") return "supporters";
    if (key === "ucl-today-react") return "show";
    return mood;
  }
  var X = {
    pre: ["Come on!", "Big game. Nervous already.", "Let's have it.", "Feeling good about this one.", "Not confident at all 😬", "Need a performance today.", "Can't wait.", "Matchday nerves."],
    lineup: [{ t: "Finally. {surname} from the start.", when: (f) => f.started }, { t: "Why is {surname} on the bench? 🤦", when: (f) => !f.started }, "Strong team.", "Happy with that.", "Interesting selection.", "Let's go."],
    goal: ["GET IN!!!", "What a moment.", "{surname} 🔥🔥", "Scenes.", "Told you all.", "I'm screaming.", "Never in doubt.", "Get in there!"],
    live: ["Keep going.", "Second half, let's go.", "Tense one.", "Long 45 minutes ahead.", "Need more from us."],
    ft: [
      { t: "Massive win.", when: (f) => f.win },
      { t: "Get in!", when: (f) => f.win },
      { t: "Deserved.", when: (f) => f.win },
      { t: "Should have won that.", when: (f) => f.draw },
      { t: "A point is a point.", when: (f) => f.draw && f.points },
      { t: "Not good enough.", when: (f) => f.loss },
      { t: "Gutted.", when: (f) => f.loss },
      { t: "{surname} best on the pitch for me.", when: (f) => f.best },
      { t: "What a game from {surname}.", when: (f) => f.mood === "pos" },
      { t: "Quiet one for {surname}.", when: (f) => f.mood !== "pos" && !f.involved && !f.gk }
    ],
    stats: ["Numbers do not lie.", "{surname} is quietly having a season.", "Underrated.", { t: "And {he} {is} only {ageYears}.", when: (f) => f.young }, "Stat padding 😂", "Love these numbers.", "Now do it against the big teams.", "Put some respect on the name."],
    pos: ["Facts.", "Couldn't agree more.", "Calm down, it's one game 😂", "Been saying this for months.", "{surname} is the real deal.", { t: "And {he} {is} only {ageYears}!", when: (f) => f.young }, "Best player we have, easily.", "Different class.", "Bit early for that, but yeah."],
    neg: ["Bit harsh.", "Fair, to be honest.", "Every week with you.", "Did we watch the same game?", { t: "{Hes} {ageYears}. Give {him} time.", when: (f) => f.young }, "Everyone has off days.", "About time someone said it.", "Harsh but true."],
    mixed: ["Agree.", "Decent, not more.", "Fair assessment.", "Bit harsh.", "Room to improve.", "We go again.", "Next one."],
    rival: ["Bitter 😂", "Obsessed.", "Check the table.", "Living rent free.", "Cope.", "You lot never learn 😂", "We'll see who's laughing in May.", "Ignore them.", { t: "Did you watch the game? {surname} ran the show.", when: (f) => f.mood === "pos" }],
    meme: ["😂😂😂", "I'm crying", "Stop 😭", "The accuracy.", { t: "Not the {opp} defence 😭", when: (f) => f.opp }, "Who made this 💀", "This account is undefeated.", "Sending this to everyone."],
    rumor: ["Source?", "Made up.", "Not again 😴", "Trust me bro 😂", "Clickbait.", "{He} {is} going nowhere.", "Every week a new club.", "Please be fake."],
    quote: ["{He} {is} not wrong.", "Love the passion.", "Not a good look.", "Media training needed.", "Said what we were all thinking.", "Keep it in the dressing room.", "Big words. Back them up."],
    walk: ["Fair enough.", "Should have stopped.", "Leave {him} alone.", "Not a big deal.", "Would have liked to hear from {him}."],
    fallout1: ["😂😂", "Box office.", "Love it.", "Give {him} a podcast.", "Iconic."],
    fallout2: ["{He} {is} not wrong though.", "Not the time or the place.", "Media training needed. Urgently.", "Finally someone says it.", "Keep it in the dressing room.", "Bold."],
    fallout3: ["{He} did not just say that 😳", "Someone take {his} phone.", "This is going everywhere.", "There will be consequences for that.", "Unbelievable.", "Wow. Just wow."],
    club: [
      { t: "What a performance!", when: (f) => f.win },
      { t: "Proud of this team.", when: (f) => f.win },
      { t: "Get in!", when: (f) => f.win },
      { t: "We go again.", when: (f) => !f.win },
      { t: "Not good enough.", when: (f) => f.loss },
      { t: "Should have won that.", when: (f) => f.draw },
      { t: "{surname} best on the pitch.", when: (f) => f.best },
      "Let's go!",
      { t: "Up the {club}!", when: (f) => !f.national }
    ],
    nation: ["Proud.", "Representing 🙌", "So proud.", "What a story.", "Keep going!", "Inspiring the next generation."],
    supporters: ["Well said.", "Exactly this.", "Speak for yourself.", "Hear hear.", "Totally agree.", "Bit dramatic."],
    papers: ["Framing it.", "Back page material.", "They love {him} now.", "Buying ten copies.", "Every paper the same story 😂"],
    show: ["Best segment of the night.", "The desk loves {him}.", "Great show tonight.", "Could watch that all day."],
    yt: ["Great breakdown.", "Spot on.", "Disagree with half of this 😂", "Underrated channel.", "Finally someone explains it properly.", "Watched it twice."],
    tt: ["The edit 🔥", "Song name?", "Watched this ten times.", "😮‍💨", "Goosebumps.", "Edit of the year."],
    shot: ["😂😂", "No way.", "Screenshot of the year.", "This app has everything."],
    "news-transfer": ["Big move.", "Good luck!", "Excited for this.", "Wow.", "Did not see that coming."],
    "news-bid": ["Not for sale.", "Here we go again.", "Please no.", "Take the money?", "Hands off."],
    "news-callup": ["Deserved!", "About time.", "Proud.", "So happy for {him}."],
    "news-award": ["Deserved!", "Well earned.", "Congrats!", "Nobody else came close."],
    "news-injury": ["Get well soon.", "Gutted.", "Huge blow.", "Come back stronger."],
    "news-contract": ["Great news!", "Get it signed 🙌", "Love it.", "Best news all week."],
    "news-sponsor": ["Nice.", "Fresh.", "Clean.", "Need those."],
    "news-other": ["Big news.", "Wow.", "Interesting.", "Okay then."]
  };
  var UNDER = {
    hype: { agree: ["Same.", "Come on!", "Let's go!", "100%.", "This.", "Big time."], push: ["Calm down, it has not started yet 😂", "Bit early for that."] },
    praise: { agree: ["Facts.", "This.", "100%.", "Couldn't agree more.", "Said this all season.", "Exactly."], push: ["Calm down 😂", "Bit much.", "Relax, it's one game.", "Let {him} do it against a top side first."] },
    critical: { agree: ["Facts.", "Harsh but fair.", "Exactly.", "Someone had to say it."], push: ["Bit harsh.", "Did we watch the same game?", "Every week with you.", "Hard disagree."] },
    funny: { agree: ["😂😂", "I'm crying", "Stop 😭", "Why is this so accurate", "The accuracy 💀"], push: ["Not even funny 😂", "Seen better."] },
    video: { agree: ["Facts.", "This.", "Spot on.", "Agreed."], push: ["Not really.", "Hard disagree."] },
    mixed: { agree: ["Fair.", "Agree.", "This."], push: ["Bit harsh.", "Not really."] },
    reddit: ["This.", "Bold take.", "Found the {club} fan", "Flair checks out", "Least biased r/soccer user 😂", "Username checks out", "Hard agree."]
  };
  var STANCE = {
    pre: "hype",
    lineup: "hype",
    live: "hype",
    goal: "hype",
    ft: "praise",
    club: "praise",
    pos: "praise",
    stats: "praise",
    nation: "praise",
    show: "praise",
    papers: "praise",
    neg: "critical",
    rival: "critical",
    quote: "critical",
    walk: "critical",
    supporters: "critical",
    rumor: "critical",
    fallout2: "critical",
    fallout3: "critical",
    meme: "funny",
    tt: "funny",
    fallout1: "funny",
    shot: "funny",
    yt: "video",
    mixed: "mixed",
    mine: "praise"
  };
  var stanceOf = (vibe, f) => vibe === "club" && f.loss ? "critical" : STANCE[vibe] || (vibe.startsWith("news") ? "hype" : "mixed");
  var BACK = {
    kind: ["{SURNAME} REPLIED 😭😭 I can die happy", "No way you replied. Thank you!!", "Framing this. Legend.", "Made my year, honestly. Thank you {surname}!", "Okay I take it all back. Class."],
    calm: ["Fair enough.", "Appreciate the reply.", "Respect for answering.", "Okay, fair."],
    banter: ["Okay that was funny 😂", "Fair play, you got me 😂", "I walked into that one 😭", "Not {surname} cooking me in the replies 😂"],
    confident: ["Back it up on the pitch then 👀", "Love the confidence. Prove it.", "Big words. I hope you are right.", "Screenshotting this for later."],
    defensive: ["Just saying what I saw, no need to get upset.", "Touched a nerve, clearly.", "I pay to watch you. I can have an opinion.", "Relax, it was one comment."],
    rude: ["Wow. Did not expect that from you.", "Screenshotted. Enjoy.", "Imagine talking to a fan like that.", "And people wonder why fans turn."],
    abusive: ["Reported.", "Screenshotted and sent to the club.", "A professional footballer saying that to a fan. Unbelievable.", "This is going everywhere."]
  };
  var BACK_BY = {
    rival: { kind: ["Respect. Still hope you lose next time.", "Fair play. Classy."], calm: ["We will see."], banter: ["😂 alright, that one was good.", "Fine. You win this round."], confident: ["We will see.", "Big talk. See you on the pitch."], defensive: ["Touched a nerve 😂", "Living rent free."], rude: ["Rattled 😂", "Living rent free."], abusive: ["Rattled. Screenshotted.", "Enjoy the fallout."] },
    itk: { any: ["Time will tell.", "Noted. We stand by it.", "Trust the process.", "Interesting response."] },
    meme: { any: ["😂😂", "We are honoured.", "{surname} in our replies 😭", "Pinning this."] },
    creator: { any: ["Appreciate you watching!", "Fair point, might do a follow-up.", "{surname} in the comments 😂"] },
    edits: { any: ["Thank you 🙏", "More edits coming.", "{surname} saw my edit 😭"] }
  };
  var ON_YOU = {
    kind: ["This is why we love {him}.", "Class act.", "{surname} always makes time for the fans ❤️", "Imagine getting a reply from {surname}. Jealous.", "Humble. Love to see it.", "Wholesome."],
    calm: ["Fair response.", "Nothing wrong with that.", "Calm and classy.", "Good answer."],
    banter: ["The replies are undefeated 😂", "Someone give {him} a podcast 😭", "Media team did not sign off on this 😂", "Ratio 😂", "Banter merchant {surname}."],
    confident: ["Confidence. Love it.", "Let {him} cook.", "Big words. Back them up.", "Mentality.", "This will age well or very badly."],
    defensive: ["Ignore them, {surname}.", "Never argue with fans online.", "Log off 😭", "Who is running this account?", "Rattled.", "Fair response, to be honest."],
    rude: ["Log off, {surname} 😭", "Delete this.", "PR team in shambles.", "Not a good look.", "The screenshot is already everywhere.", "Never argue with fans online. Never."],
    abusive: ["{surname} has lost it in the replies.", "Delete that before the club sees it.", "This is not okay.", "Someone take {his} phone.", "That reply is going to cost {him}."],
    apology: ["Fair play for apologising.", "Takes a big person to say sorry.", "Apology accepted.", "Moving on."]
  };
  var ON_TOPIC = {
    transfer: ["Wait, what? 😳", "Is {he} leaving??", "Please tell me this is a joke.", "Not like this.", "Did {he} just announce it in the replies?"],
    referee: ["Fine incoming 😬", "Say it louder 😂", "Brave. Very brave.", "The disciplinary panel is typing…"],
    coach: ["Training is going to be awkward tomorrow 😬", "Not the way to handle it.", "Sort it out in private."],
    teammates: ["Throwing teammates under the bus? Not a good look.", "The group chat after this 😬", "Keep it in the dressing room."],
    fans: ["We pay to watch you.", "Remember who sings your name.", "Unfollowed.", "Never thought I would see this."],
    club: ["The board will not like this.", "Biting the hand that feeds.", "Bold."],
    opponent: ["{opp} fans in shambles 😂", "Bulletin board material."],
    rival: ["{opp} fans in shambles 😂", "Bulletin board material."],
    pundits: ["The studios will be fuming 😂", "Pundits in tears tonight."],
    media: ["Journalists in tears tonight 😂", "The papers will love this."]
  };
  var BACK_TOPIC = {
    transfer: ["Wait, are you serious??", "Please do not leave 😭", "Did you just announce that in the replies?"]
  };
  var SHOT = {
    kind: ["{SURNAME} REPLIED TO ME 😭😭 Best day of my life", "Still shaking. {surname} actually replied to me.", "Woke up to a reply from {surname}. Not changing my profile picture ever again."],
    calm: ["{surname} replied to me. That is it, that is the post."],
    banter: ["{surname} really came for me in the replies 😂", "Got cooked by {surname} 😭"],
    confident: ["{surname} told me to watch this space. Watching. 👀", "Asked {surname} for more and got this. Love it."],
    defensive: ["{surname} did not like my comment 😬", "Imagine {surname} replying to a fan like this."],
    rude: ["This is how {surname} talks to fans. Wow.", "Imagine {surname} replying to a fan like this. Screenshot for the record."],
    abusive: ["This is how {surname} talks to fans. Disgraceful.", "Sent this to the club. Unacceptable from {surname}."]
  };
  var SHOT_ON = {
    good: ["Jealous!!", "Framing this.", "Living the dream.", "Congrats 😂", "Peak social media."],
    bad: ["Yikes.", "Not a good look from {surname}.", "The club will not like this.", "Wow.", "Delete your account, {surname} 😭"]
  };
  function factsOf2(state, b) {
    const m = b?.match;
    const v = b?.vars || {};
    if (!m || !m.played) return { match: !!m, opp: m?.opponent || "", national: !!b?.club?.national, club: v.club || b?.club?.short || "" };
    const res = result(m);
    const age = ageAt(state, m.date)?.years ?? 25;
    const inv = m.goals.length + m.assists.length;
    return {
      match: true,
      opp: m.opponent,
      win: res === "W",
      draw: res === "D",
      loss: res === "L",
      points: isPointsGame(m),
      young: age <= 21,
      started: !!m.started,
      involved: inv > 0,
      best: !!m.motm || (m.rating ?? 0) >= 8,
      gk: m.position === "GK",
      mood: moodOf(m),
      club: v.club || b.club?.short || "",
      national: !!b.club?.national
    };
  }
  var fits3 = (x, f) => typeof x === "string" || !x.when || x.when(f);
  var textOf = (x) => typeof x === "string" ? x : x.t;
  function varsOf(state, b) {
    const v = b?.vars || {};
    const surname = v.surname || mediaName(state);
    const age = ageAt(state, b?.date || state.createdAt);
    return { ...pronouns(state), ageYears: age?.years ?? "", ...v, surname, SURNAME: surname.toUpperCase(), opp: b?.match?.opponent || v.opp || "", club: v.club || b?.club?.short || "" };
  }
  function line(rng, bank, f, v, said, day) {
    const ok = (bank || []).filter((x) => fits3(x, f) && (f.opp || !textOf(x).includes("{opp}")));
    for (let i = 0; i < 8 && ok.length; i++) {
      const t = fill(textOf(ok[Math.floor(rng.next() * ok.length)]), v);
      if (said.has(t)) continue;
      said.add(t);
      return day ? dayWords(t) : t;
    }
    return null;
  }
  var likesFor = (rng, base, k = 1) => Math.max(1, Math.round(base * k * rng.lognormal(0.8)));
  function threadOf(state, b, p, replies = []) {
    const rng = rngFor(state.seed, p.id, "thread");
    const v = varsOf(state, b);
    const f = factsOf2(state, b);
    const day = !!(b?.match && !isEvening(b.match));
    const vibe = vibeOf(p, b);
    const said = /* @__PURE__ */ new Set();
    const taken = new Set((p.comments || []).map((c) => c.user));
    const postLikes = p.metrics?.likes || p.metrics?.views / 40 || 50;
    const comments = (p.comments || []).map((c, i) => ({ ...c, id: `${p.id}~${i}`, replies: [] }));
    comments.forEach((c) => said.add(c.text));
    if (!comments.length && p.platform !== "reddit") {
      const n = Math.min(5, 1 + (postLikes >= 30) + (postLikes >= 300) + (postLikes >= 3e3) + (p.viral ? 1 : 0));
      const bank = X[vibe] || X[vibe.split("-")[0]] || X.mixed;
      for (let i = 0; i < n; i++) {
        const t = line(rng, bank, f, v, said, day);
        if (!t) break;
        comments.push({ id: `${p.id}~${comments.length}`, user: freshFanName(rng, taken), text: t, likes: likesFor(rng, postLikes, 0.02 / (i + 1)), replies: [] });
      }
    }
    const deep = p.platform === "reddit" ? 2 : 1;
    const under = UNDER[stanceOf(vibe, f)];
    comments.slice(0, deep + 1).forEach((c, ci) => {
      if (!rng.chance(ci === 0 ? 0.7 : 0.45)) return;
      const k = p.platform === "reddit" ? 1 + Math.floor(rng.next() * 3) : 1 + (rng.chance(0.35) ? 1 : 0);
      for (let j = 0; j < k; j++) {
        const r = rng.next();
        const bank = p.platform === "reddit" && r < 0.4 ? UNDER.reddit : r < 0.75 ? under.agree : under.push;
        const t = line(rng, bank, f, v, said, day);
        if (!t) continue;
        c.replies.push({ id: `${c.id}~${c.replies.length}`, user: freshFanName(rng, taken), text: t, likes: likesFor(rng, c.likes || 10, 0.15), ...p.platform === "reddit" ? { flair: rng.pick([f.club || "Neutral", f.opp || "Neutral", "Neutral"]) } : {} });
      }
    });
    const where = /* @__PURE__ */ new Map();
    for (const c of comments) {
      where.set(c.id, c);
      for (const x of c.replies) where.set(x.id, c);
    }
    for (const r of replies.filter((x) => x.post === p.id)) {
      const react = replyReactions(state, b, p, r, { taken, said });
      const answers = [...react.back ? [react.back] : [], ...react.fans];
      const mine = { id: r.id, you: true, reply: r, user: state.player.name, text: r.deleted ? "" : r.text, likes: react.likes };
      const branch = r.to ? where.get(r.to) : null;
      if (branch) {
        branch.replies.push(mine, ...answers);
        branch.open = true;
        for (const x of [mine, ...answers]) where.set(x.id, branch);
      } else {
        const top = { ...mine, replies: answers, lost: !!r.to };
        comments.unshift(top);
        where.set(top.id, top);
        for (const x of answers) where.set(x.id, top);
      }
    }
    return { comments, vibe };
  }
  var PLATFORM_FOLLOWERS = { x: "x", instagram: "instagram", tiktok: "tiktok", youtube: "x", reddit: "x" };
  function replyReactions(state, b, p, r, { taken = /* @__PURE__ */ new Set(), said = /* @__PURE__ */ new Set() } = {}) {
    const rng = rngFor(state.seed, r.id, "react");
    const v = varsOf(state, b);
    const f = factsOf2(state, b);
    const day = !!(b?.match && !isEvening(b.match));
    const tone = REPLY_TONES.includes(r.tone) ? r.tone : "calm";
    const heat = Math.max(0, Math.min(3, Number(r.heat) || 0));
    const followers = b?.fameAfter?.followers?.[PLATFORM_FOLLOWERS[p.platform] || "x"] || 2e3;
    const rate = { kind: 3e-3, calm: 15e-4, banter: 4e-3, confident: 3e-3, defensive: 4e-3, rude: 6e-3, abusive: 8e-3 }[tone];
    const seen = (p.metrics?.likes || (p.metrics?.views || 0) / 40 || 0) * 0.15;
    const likes = Math.max(3, Math.round((followers * rate + seen) * rng.lognormal(0.5) * (p.platform === "reddit" ? 0.05 : 1)));
    const toUser = r.to ? r.toUser : answersBack(p.account) ? p.account.name : null;
    let back = null;
    if (toUser) {
      const own2 = typeof r.back === "string" && r.back ? r.back : null;
      const byKind = !r.to && BACK_BY[p.account?.kind];
      const bank = heat >= 2 && BACK_TOPIC[r.topic] ? BACK_TOPIC[r.topic] : byKind ? byKind[tone] || byKind.any || BACK[tone] : BACK[tone];
      const t = own2 || line(rng, bank, f, v, said, day);
      if (t) back = { id: `${r.id}~back`, user: toUser, text: t, likes: Math.max(1, Math.round(likes * rng.float(0.05, 0.3))), back: true };
    }
    taken.add(toUser || "");
    const n = heat >= 3 ? 4 : heat >= 2 ? 3 : 2 + (rng.chance(0.4) ? 1 : 0);
    const fans = [];
    const own = Array.isArray(r.fans) ? r.fans.filter((x) => typeof x === "string" && x) : [];
    const lead = r.apology ? ON_YOU.apology : heat >= 2 && ON_TOPIC[r.topic] ? ON_TOPIC[r.topic] : null;
    for (let i = 0; i < n; i++) {
      const t = own[i] || (own.length ? null : line(rng, lead && i === 0 ? lead : ON_YOU[tone], f, v, said, day));
      if (!t) continue;
      fans.push({ id: `${r.id}~${i}`, user: freshFanName(rng, taken), text: t, likes: Math.max(1, Math.round(likes * rng.float(0.01, 0.12) / (i + 1))) });
    }
    return { likes, back, fans };
  }
  var STARTERS = new Set("the a an i we you he she they it this that these those my our your his her their what why how when where who which watch thanks thank sorry stop shut next just not no yes yeah nah never always imagine keep get go come talk some all every if but and so love proud big good bad great well lol lmao haha okay ok fair respect cheers let let's don't can't won't didn't isn't wasn't only still maybe honestly mate bro guys lads ref referee refs fans coach boss manager club board people everyone nobody someone thats im one two three four five six seven eight nine ten first last again back see wait relay give take tell enjoy hope wish happy sad".split(" "));
  function replyEffects(replies) {
    let sentiment = 0;
    let fame = 0;
    let controversy = 0;
    let rep = 0;
    for (const r of replies || []) {
      if (r.apology) {
        sentiment += 0.04;
        rep += 0.1;
        continue;
      }
      if (r.heat >= 2) continue;
      if (r.tone === "kind") {
        sentiment += 0.01;
        fame += 0.03;
      } else if (r.heat === 1) {
        fame += 0.08;
        controversy += 0.01;
        if (r.funny || r.tone === "banter") sentiment += 0.01;
      }
    }
    const out = {};
    if (sentiment) out.sentiment = Math.min(0.05, +sentiment.toFixed(3));
    if (fame) out.fame = Math.min(0.3, +fame.toFixed(3));
    if (controversy) out.controversy = Math.min(0.03, +controversy.toFixed(3));
    if (rep) out.rep = Math.min(0.2, +rep.toFixed(2));
    return out;
  }
  function replyPosts(ctx, replies) {
    const { state, b, social } = ctx;
    const out = [];
    const v = varsOf(state, b);
    const f = factsOf2(state, b);
    const day = !!(b.match && !isEvening(b.match));
    for (const r of replies || []) {
      const p = social.find((x) => x.id === r.post);
      if (!p) continue;
      const rng = rngFor(state.seed, r.id, "shot");
      const toUser = r.to ? r.toUser : answersBack(p.account) && ["fan", "nationfans"].includes(p.account.kind) ? p.account.name : null;
      if (!toUser) continue;
      const tone = REPLY_TONES.includes(r.tone) ? r.tone : "calm";
      const chance = tone === "kind" || r.heat >= 2 ? 1 : tone === "banter" ? 0.7 : 0.4;
      if (!rng.chance(chance)) continue;
      const said = /* @__PURE__ */ new Set();
      const text = line(rng, SHOT[tone], f, v, said, day);
      if (!text) continue;
      const followers = b.fameAfter?.followers?.x || 5e3;
      const likes = Math.max(20, Math.round(followers * (r.heat >= 2 ? 0.01 : 3e-3) * rng.lognormal(0.6)));
      const good = tone === "kind" || tone === "calm" || tone === "banter" || tone === "confident";
      const shot = {
        id: `${b.id}:r:${r.id}`,
        platform: "x",
        phase: b.kind === "event" ? "event" : "after",
        at: 170,
        rel: "ft",
        account: { fictional: true, id: `fan-r-${r.id}`, name: toUser, handle: null, kind: "fan", followers: Math.round(400 + rng.next() * 3e3) },
        text,
        media: { kind: "photo", caption: r.deleted ? "Screenshot of your reply (since deleted)" : "Screenshot of your reply" },
        metrics: { likes, reposts: Math.round(likes * rng.float(0.1, 0.3)), replies: Math.round(likes * rng.float(0.03, 0.08)), views: Math.round(likes * rng.float(40, 90)) },
        viral: r.heat >= 3,
        labels: [SIM],
        accountLabel: ACCOUNT_FICTIONAL,
        about: r.id,
        comments: []
      };
      const bank = good ? SHOT_ON.good : SHOT_ON.bad;
      const taken = /* @__PURE__ */ new Set([toUser]);
      for (let i = 0; i < 2; i++) {
        const t = line(rng, bank, f, v, said, day);
        if (t) shot.comments.push({ user: freshFanName(rng, taken), text: t, likes: Math.max(1, Math.round(likes * rng.float(0.01, 0.06))) });
      }
      out.push(shot);
    }
    return out;
  }

  // src/engine/matchday.js
  function procedureSet(m, eco) {
    const ci = compInfo(m);
    if (ci.isUCL) return { key: "ucl", ...REG.procedures.sets.ucl };
    if (!ci.isEuro && !ci.isIntl && eco.league.id === "pl") return { key: "pl", ...REG.procedures.sets.pl };
    if (!ci.isEuro && !ci.isIntl && eco.league.id === "laliga") return { key: "laliga", ...REG.procedures.sets.laliga };
    return { key: "generic", ...REG.procedures.sets.generic };
  }
  function liveCommentary(ctx) {
    const { m, v, club: club2 } = ctx;
    if (!m.played && !m.score) return null;
    const ha = homeAway(m, club2.short);
    const commentator = m.broadcaster === "amazon-prime" && canAppear("jon-champion", "broadcast") ? "jon-champion" : null;
    const lines = [];
    const push = (at, text, kind) => lines.push({ at, text, kind });
    push(0, `Kick-off: ${ha.home} v ${ha.away}.`, "ko");
    if (m.played && !m.started) {
      const on = Math.max(1, 90 - m.minutes);
      push(on, `${v.surname} comes on.`, "sub");
    }
    for (const g of m.goals) {
      const at = g.min ?? null;
      push(at, `GOAL. ${v.surname}${g.min != null ? `, ${minuteText(g, wentToExtraTime(m))}` : ""}: ${typePhrase(g.type)}${g.assist ? `, set up by ${g.assist}` : ""}.`, "goal");
    }
    for (const a of m.assists) push(a.min ?? null, `${v.surname} with the assist${a.scorer ? ` for ${a.scorer}` : ""}.`, "assist");
    if (m.yellow) push(null, `Yellow card for ${v.surname}${m.yellow > 1 ? " (second yellow)" : ""}.`, "card");
    if (m.red) push(m.redMin ?? null, `Red card. ${v.surname} is sent off.`, "card");
    if (m.penMissed) push(null, `${v.surname} misses a penalty.`, "miss");
    if (m.ht) push(46, `Half-time: ${ha.home} ${m.home ? m.ht[0] : m.ht[1]}-${m.home ? m.ht[1] : m.ht[0]} ${ha.away}.`, "ht");
    if (m.played && m.started && m.minutes < 88 && !m.red) push(m.minutes, `${v.surname} ${(m.moments || []).includes("injury") ? "goes off injured" : "is substituted"} after ${m.minutes} minutes.`, "sub");
    push(95, `Full-time: ${ha.home} ${ha.hs}-${ha.as} ${ha.away}${ha.pens ? ` (${ha.pens[0]}-${ha.pens[1]} on penalties)` : ""}.`, "ft");
    const timed = lines.filter((l) => l.at != null).sort((a, b) => a.at - b.at);
    const untimed = lines.filter((l) => l.at == null);
    return {
      id: `${ctx.bundleId}:commentary`,
      commentator,
      commentatorLabel: commentator ? null : "Commentary (simulated; no commentator named)",
      note: "Narrates only what you logged. Other goals and incidents in this match are not described, because the companion does not know them.",
      labels: [SIM],
      lines: [...timed, ...untimed.map((l) => ({ ...l, untimed: true }))]
    };
  }
  var PHASE_ORDER = { before: 0, during: 1, after: 2, next: 3, event: 4 };
  function clockLabel(phase, at, rel) {
    if (phase === "before") {
      if (at <= -2880) return "Two days before";
      if (at <= -1440) return "Day before";
      if (at <= -120) return `${Math.round(-at / 60)} hours before`;
      return `${-at} min before kick-off`;
    }
    if (phase === "during") return at === 0 ? "Kick-off" : at > 90 ? "90+" : `${at}'`;
    if (phase === "after") return at >= 120 ? `${Math.round(at / 60)}h after full-time` : `${at} min after full-time`;
    if (phase === "next") {
      if (at >= 2880) return "Two days later";
      if (at >= 1440) return "Day after";
      return "Next morning";
    }
    return "";
  }
  function buildTimeline(ctx, parts) {
    const { m, eco } = ctx;
    const set = procedureSet(m, eco);
    const items = [];
    for (const st of set.steps) {
      items.push({
        id: `${ctx.bundleId}:p:${st.id}`,
        phase: st.phase,
        at: st.at,
        rel: st.rel,
        kind: "procedure",
        title: st.title,
        detail: st.detail,
        basis: st.basis,
        sources: st.sources
      });
    }
    for (const ep of parts.episodes) items.push({ id: `${ep.id}:t`, phase: ep.phase === "event" ? "after" : ep.phase, at: ep.at, rel: ep.rel, kind: "broadcast", title: ep.title, ref: ep.id, labels: ep.labels });
    for (const iv of parts.interviews) items.push({ id: `${iv.id}:t`, phase: iv.phase, at: iv.at, rel: iv.rel, kind: "interview", title: iv.title, ref: iv.id, status: iv.status, labels: iv.labels });
    for (const a of parts.articles) items.push({ id: `${a.id}:t`, phase: a.phase === "event" ? "next" : a.phase, at: a.at, rel: a.rel, kind: "article", title: `${a.outletName}: ${a.headline}`, ref: a.id, labels: a.labels });
    const keySocial = parts.social.filter((s) => ["club-xi", "itk", "ucl-potm", "reddit-mt", "reddit-pmt", "tt-trend", "meme-x", "nation"].some((k) => s.id.endsWith(`:s:${k}`)) || s.viral || s.rumor || s.id.includes(":r:"));
    for (const s of keySocial) items.push({ id: `${s.id}:t`, phase: s.phase, at: s.at, rel: s.rel, kind: "social", title: socialTitle(s), ref: s.id, labels: s.labels });
    if (parts.commentary) {
      for (const l of parts.commentary.lines.filter((x) => x.kind === "goal" || x.kind === "card" || x.kind === "assist")) {
        items.push({ id: `${ctx.bundleId}:c:${l.kind}:${l.at ?? "u"}:${items.length}`, phase: "during", at: l.at ?? 60, kind: "live", title: l.text, untimed: !!l.untimed, labels: [SIM] });
      }
    }
    items.sort((a, b) => PHASE_ORDER[a.phase] - PHASE_ORDER[b.phase] || (a.at ?? 0) - (b.at ?? 0));
    for (const it of items) it.clock = clockLabel(it.phase, it.at ?? 0, it.rel);
    return { set: { key: set.key, name: set.name, sources: set.sources }, items };
  }
  function clip2(t, n = 90) {
    if (t.length <= n) return t;
    const cut = t.slice(0, n - 1);
    const at = cut.lastIndexOf(" ");
    return `${(at > n * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,.;:([-]+$/, "")}…`;
  }
  function socialTitle(s) {
    const plat = { x: "X", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", reddit: "Reddit" }[s.platform];
    const who = s.account?.name || "";
    return `${plat} · ${who}: ${clip2(s.title || s.text || "")}`;
  }

  // src/engine/fallout.js
  var FA2 = Object.fromEntries(FICTIONAL.map((a) => [a.id, a]));
  var RSOCCER = { id: "rsoccer", name: "r/soccer", fictional: true, kind: "community" };
  var TABLOID = { id: "late-whistle", name: "The Late Whistle", fictional: true };
  var TABLOID_NOTE = "Simulated article from a fictional tabloid. Not a real paper.";
  var BY_HEAT = {
    1: { fame: 0.3, controversy: 0.03 },
    2: { fame: 0.9, controversy: 0.12, sentiment: -0.03, rep: -0.2 },
    3: { fame: 1.6, controversy: 0.25, sentiment: -0.08, rep: -0.6 }
  };
  var TOPIC_MOOD = {
    fans: { sentiment: -0.05 },
    teammates: { sentiment: -0.03 },
    coach: { sentiment: -0.03 },
    club: { sentiment: -0.03 },
    transfer: { sentiment: -0.03, fame: 0.2 },
    referee: { rep: -0.15 },
    rival: { sentiment: 0.02, rep: -0.1 },
    opponent: { sentiment: 0.01, rep: -0.05 },
    pundits: { sentiment: 0.01 },
    media: { sentiment: 0.01 }
  };
  var WALK = {
    fair: { fame: 0.6, controversy: 0.1, sentiment: -0.04, rep: -0.3 },
    provocative: { fame: 0.4, controversy: 0.05, sentiment: 0.01, rep: -0.05 },
    silly: { fame: 0.5, controversy: 0.02, sentiment: 0.02 }
  };
  var REPLY = {
    2: { fame: 0.4, controversy: 0.08, sentiment: -0.04, rep: -0.15 },
    3: { fame: 0.9, controversy: 0.2, sentiment: -0.1, rep: -0.5 }
  };
  var FALLOUT_CAP = { sentiment: [-0.15, 0.05], fame: [0, 2.5], controversy: [0, 0.45], rep: [-1, 0.3] };
  var TALK_DAYS = 14;
  function incidentsOf(interviews, replies = []) {
    const out = [];
    for (const iv of interviews || []) {
      if (!iv.live) continue;
      const base = { iv: iv.id, ivKind: iv.kind, outletName: iv.outletName || "", named: !!iv.interviewer };
      iv.live.turns.forEach((t, i) => {
        if (!(t.heat >= 1)) return;
        out.push({ ...base, kind: "answer", heat: t.heat, topics: t.topics || [], funny: !!t.funny, quote: t.quote || "", q: t.q, by: t.by || null, turn: i });
      });
      const end = iv.live.end;
      if (end?.how === "walkout") out.push({ ...base, kind: "walkout", heat: end.rated === "fair" ? 2 : 1, rated: end.rated || "fair", q: end.q || "", by: end.by || null, topics: [] });
      if (end?.how === "officer") out.push({ ...base, kind: "officer", heat: 1, line: end.line || "", topics: [] });
    }
    for (const r of replies || []) {
      if (!(r.heat >= 2)) continue;
      out.push({ kind: "reply", heat: Math.min(3, r.heat), topics: r.topic ? [r.topic] : [], quote: r.quote || "", to: r.toText || "", toUser: r.toUser || "", reply: r.id, funny: !!r.funny, deleted: !!r.deleted });
    }
    return out;
  }
  function add(sum2, eff, k = 1) {
    for (const [key, v] of Object.entries(eff)) sum2[key] = (sum2[key] || 0) + v * k;
  }
  function falloutEffects(incidents, followers = {}) {
    const sum2 = {};
    for (const x of incidents) {
      if (x.kind === "walkout") add(sum2, WALK[x.rated] || WALK.fair);
      else if (x.kind === "officer") add(sum2, { fame: 0.3, controversy: 0.05, rep: -0.1 });
      else if (x.kind === "reply") add(sum2, REPLY[x.heat] || REPLY[2]);
      else {
        const e = { ...BY_HEAT[x.heat] };
        if (x.funny) {
          if (x.heat === 1) e.sentiment = 0.02;
          else e.sentiment = (e.sentiment || 0) / 2;
        }
        add(sum2, e);
        if (x.heat >= 2) {
          for (const t of x.topics) if (TOPIC_MOOD[t]) add(sum2, TOPIC_MOOD[t]);
        }
      }
    }
    const out = {};
    for (const [k, [lo, hi]] of Object.entries(FALLOUT_CAP)) if (sum2[k]) out[k] = Math.round(Math.min(hi, Math.max(lo, sum2[k])) * 1e3) / 1e3;
    const top = Math.max(0, ...incidents.map((x) => x.heat));
    if (top >= 2) {
      const k = top >= 3 ? 0.012 : 5e-3;
      out.followers = { x: Math.round((followers.x || 0) * k), tiktok: Math.round((followers.tiktok || 0) * k * 0.8) };
    }
    return out;
  }
  var TOPIC_WORDS = {
    referee: "the referee",
    coach: "the coach",
    teammates: "teammates",
    fans: "the fans",
    club: "the club",
    transfer: "the future",
    opponent: "{opp}",
    rival: "{opp}",
    pundits: "the pundits",
    media: "the media",
    team: "the team",
    self: "",
    game: "",
    silly: "",
    other: ""
  };
  var topicOf = (x) => x.topics.find((t) => TOPIC_WORDS[t]) || null;
  var replyAbout = (x, topic, opp) => topic && topic !== "fans" && (opp || !TOPIC_WORDS[topic].includes("{opp}")) ? fill(TOPIC_WORDS[topic], { opp }) : "";
  function whereSaid(x) {
    if (x.kind === "reply") return "in the replies";
    switch (x.ivKind) {
      case "mixed":
        return "in the mixed zone";
      case "presser":
        return "in the press conference";
      case "panel":
        return "on UCL Today";
      case "radio":
        return "on the radio";
      case "feature":
        return "in a sit-down interview";
      default:
        return x.outletName ? `to ${x.outletName}` : "after the game";
    }
  }
  var FANS = {
    1: {
      funny: ["{surname} is box office 😂", "Give {him} a podcast.", "The way {he} said that with a straight face.", "Media training could never."],
      plain: ["Confidence. Love it.", "{He} believes it. So do I.", "Bold. I like it.", "That will be on a banner by the weekend."]
    },
    2: ["{He} {is} not wrong though.", "Finally someone says it.", "Not a good look, {surname}.", "Keep that in the dressing room.", "Media training needed. Urgently.", "Love the honesty. Hate the timing."],
    3: ["{He} did NOT just say that.", "{surname} is in serious trouble after this.", "The club will not let that slide.", "Someone take {his} phone and {his} microphone.", "This is going to be everywhere by the morning.", "I have never seen a player say that in public."],
    referee: ["{He} will get punished for that.", "Every word true, but {he} will pay for it."],
    fans: ["Talking about us like that? Out of order.", "We sing {his} name every week and this is the thanks."],
    coach: ["The coach will not enjoy reading that.", "That is a conversation for the training ground, not for the public."],
    club: ["Biting the hand that feeds.", "Bold to say that about the club paying your wages."],
    teammates: ["Throwing teammates under the bus is never it.", "Not the way to talk about your teammates."],
    transfer: ["Agent is already on the phone.", "So {he} wants out. Noted."],
    rival: ["{opp} fans in shambles 😂", "Say it louder for the {opp} fans at the back."],
    opponent: ["{opp} fans in shambles 😂", "Say it louder for the {opp} fans at the back."],
    pundits: ["{He} has been waiting all season to say that to the pundits.", "The studios will be fuming 😂"],
    media: ["{He} has been waiting all season to say that.", "Journalists in tears tonight 😂"],
    silly: ["This is the content I pay my internet bill for.", "{surname} should do every press conference from now on."]
  };
  var WALK_FANS = {
    fair: ["Just answer the question 🤦", "Walking out on a normal question? Come on.", "Media training. Now.", "Not a good look at all."],
    provocative: ["Good. That question was out of order.", "Fair play to {him}, I would have walked too.", "The Late Whistle deserved that.", "Some questions do not deserve an answer."],
    silly: ["Walked out over THAT question 😂", "The most dramatic exit of the season 😂", "Not {surname} storming off over a silly question 😭"]
  };
  var REPLY_FANS = {
    2: ["Log off, {surname} 😭", "Who is running {his} account?", "The screenshot is already everywhere.", "The media team will be thrilled 🙃"],
    3: ["{surname} has lost it in the replies.", "Delete that before the club sees it.", "The club will be on the phone to {him} tonight.", "That reply is going to cost {him}."],
    // Only when it was a row with fans.
    argue: ["Never argue with fans online. Never.", "Arguing with fans now? Come on."]
  };
  var replyFans = (x, topic) => [...REPLY_FANS[x.heat >= 3 ? 3 : 2], ...!topic || topic === "fans" ? REPLY_FANS.argue : [], ...topic && FANS[topic] ? FANS[topic] : []];
  var RIVAL = ["Big words from {surname}. We will see.", "Lot of talking from {surname} lately.", "Imagine saying that and then playing us next.", "Someone screenshot this for later."];
  var HEADLINES = {
    walkFair: ["{SURNAME} STORMS OUT", "NO COMMENT: {SURNAME} WALKS", "MIC DROP: {SURNAME} QUITS INTERVIEW"],
    walkProvocative: ["{SURNAME} WALKS OUT ON US", "TOUCHY: {SURNAME} STORMS OFF", "ONE QUESTION TOO MANY FOR {SURNAME}"],
    walkSilly: ["{SURNAME} QUITS OVER SNACK QUESTION", "MIC DROP OVER A SILLY QUESTION", "{SURNAME} NOT IN THE MOOD"],
    referee: ["{SURNAME} FURY AT REF", "REF RAGE: {SURNAME} LETS RIP", "{SURNAME} IN HOT WATER OVER REF"],
    coach: ["{SURNAME} SNIPES AT BOSS", "DUGOUT DRAMA: {SURNAME} SPEAKS OUT", "TROUBLE AT THE TOP?"],
    club: ["{SURNAME} HITS OUT AT CLUB", "CLUB CRISIS: {SURNAME} SPEAKS OUT"],
    teammates: ["{SURNAME} SLAMS TEAMMATES", "DRESSING ROOM DRAMA"],
    fans: ["{SURNAME} TURNS ON FANS", "FANS FUME AT {SURNAME}"],
    transfer: ["{SURNAME} EYES EXIT", "IS {SURNAME} ON THE WAY OUT?"],
    rival: ["{SURNAME} WINDS UP {OPP}", "WAR OF WORDS"],
    opponent: ["{SURNAME} WINDS UP {OPP}", "WAR OF WORDS"],
    pundits: ["{SURNAME} HITS BACK AT CRITICS", "TAKE THAT, PUNDITS"],
    media: ["{SURNAME} BLASTS THE PRESS", "NO MORE MR NICE GUY"],
    reply: ["{SURNAME} IN ONLINE ROW WITH FANS", "LOG OFF, {SURNAME}"],
    other: ["{SURNAME} SPEAKS OUT", "WHAT HAS {SURNAME} SAID NOW?", "OUTSPOKEN {SURNAME}"]
  };
  var pick = (rng, list) => list[Math.floor(rng.next() * list.length)];
  var metric = (rng, followers, k) => {
    const likes = Math.max(5, Math.round(followers * 4e-3 * k * rng.lognormal(0.6)));
    return { likes, reposts: Math.round(likes * rng.float(0.1, 0.25)), replies: Math.round(likes * rng.float(0.04, 0.1)), views: Math.round(likes * rng.float(40, 90)) };
  };
  var post = (base) => ({ labels: base.rumor ? [SIM, RUMOR] : [SIM], accountLabel: ACCOUNT_FICTIONAL, ...base });
  var short = (q, n = 140) => {
    if (q.length <= n) return q;
    const cut = q.lastIndexOf(" ", n - 1);
    return `${q.slice(0, cut > 20 ? cut : n - 1)}…`;
  };
  var ORDER = { walkout: 0, answer: 1, reply: 2, officer: 3 };
  function rank(incidents) {
    return incidents.slice().sort((a, b) => b.heat - a.heat || ORDER[a.kind] - ORDER[b.kind]);
  }
  function falloutCoverage(ctx, incidents) {
    const { state, m, v, club: club2, bundleId } = ctx;
    const out = { posts: [], articles: [], notices: [], headline: null, trending: [] };
    if (!incidents.length) return out;
    const rng = rngFor(state.seed, bundleId, "fallout");
    const ranked = rank(incidents);
    const main = ranked[0];
    const top = main.heat;
    const opp = m?.opponent || "";
    const V = { ...v, opp, SURNAME: v.surname.toUpperCase(), OPP: opp.toUpperCase() };
    const id = (k2) => `${bundleId}:f:${k2}`;
    const fan = fanAccount(club2);
    const taken = /* @__PURE__ */ new Set();
    const topic = topicOf(main);
    const where = whereSaid(main);
    const mood = main.kind === "walkout" ? WALK_FANS[main.rated] : main.kind === "reply" ? replyFans(main, topic) : null;
    const k = top === 3 ? 4 : top === 2 ? 2.2 : 1.2;
    let relay;
    if (main.kind === "walkout") {
      const asker = main.by === "TABLOID" ? " after a question from The Late Whistle" : main.by === "FUN" ? " after a question from the Big Game Pod" : "";
      const quoteQ = main.q && main.ivKind !== "panel" && (main.by === "TABLOID" || main.by === "FUN" || !main.named);
      relay = main.ivKind === "panel" ? `${v.surname} has walked off the UCL Today set mid-interview.` : `${v.surname} walked out of ${v.his} interview ${where}${asker}.${quoteQ ? ` The question: "${short(main.q, 120)}"` : ""}`;
    } else if (main.kind === "reply") {
      const about = replyAbout(main, topic, opp);
      if (main.deleted) {
        relay = main.quote ? `${v.surname} has deleted this reply${about ? ` about ${about}` : " to a fan"}, but not before the screenshots: "${short(main.quote)}"` : `${v.surname} has deleted a reply${about ? ` about ${about}` : " to a fan"} that was too strong to print. The screenshots are everywhere.`;
      } else if (main.quote) {
        relay = about ? `${v.surname} on ${about}, in the replies: "${short(main.quote)}"` : `${v.surname} is arguing with fans in the replies: "${short(main.quote)}"`;
      } else {
        relay = about ? `${v.surname} has caused a storm in the replies with comments about ${about} that are too strong to print.` : `${v.surname} is arguing with fans in the replies. The screenshots are everywhere.`;
      }
    } else if (main.quote) {
      const on = topic && TOPIC_WORDS[topic] && (opp || !TOPIC_WORDS[topic].includes("{opp}")) ? ` on ${fill(TOPIC_WORDS[topic], { opp })}` : "";
      relay = `${top === 3 ? "🚨 " : ""}${v.surname}${on} ${where}: "${short(main.quote, 200)}"`;
    } else {
      relay = `${top === 3 ? "🚨 " : ""}${v.surname} has caused a storm with comments ${where} that are too strong to print.`;
    }
    out.posts.push(post({ id: id("relay"), platform: "x", phase: "after", at: 58, rel: "ft", account: FA2.relayroom, text: relay, metrics: metric(rng, FA2.relayroom.followers * 0.3, k * 1.4), viral: top >= 3 }));
    if (ranked.some((x) => x.kind === "officer") && main.kind !== "officer") {
      out.posts.push(post({ id: id("officer"), platform: "x", phase: "after", at: 61, rel: "ft", account: FA2.relayroom, text: `The interview was cut short by a club press officer straight after ${v.surname}'s answer.`, metrics: metric(rng, FA2.relayroom.followers * 0.2, k) }));
    }
    const fanLines = (mood || [
      ...top === 1 ? main.funny ? FANS[1].funny : FANS[1].plain : FANS[top],
      ...top >= 2 && topic && FANS[topic] ? FANS[topic] : [],
      ...main.funny && top >= 2 ? FANS.silly : []
    ]).filter((t) => opp || !t.includes("{opp}"));
    const nFans = top === 3 ? 3 : top === 2 ? 2 : 1;
    const chosen = [];
    const lead = top >= 2 && topic && FANS[topic] ? FANS[topic].filter((t) => opp || !t.includes("{opp}")) : [];
    for (let i = 0; i < nFans && chosen.length < fanLines.length; i++) {
      let t = pick(rng, i === 0 && lead.length ? lead : fanLines);
      for (let j = 0; j < 6 && chosen.includes(t); j++) t = pick(rng, fanLines);
      if (chosen.includes(t)) continue;
      chosen.push(t);
      const acct = i === 0 ? fan : { ...fan, id: `fan-f-${i}`, name: freshFanName(rng, taken), followers: Math.round(rng.lognormal(1) * 900), kind: "fan" };
      out.posts.push(post({ id: id(`fan-${i}`), platform: "x", phase: "after", at: 62 + i * 6, rel: "ft", account: acct, text: fill(t, V), metrics: metric(rng, Math.max(acct.followers, 800), k) }));
    }
    if (opp && (top >= 2 || topic === "rival" || topic === "opponent")) {
      const rv = rivalAccount(opp);
      out.posts.push(post({ id: id("rival"), platform: "x", phase: "after", at: 80, rel: "ft", account: rv, text: fill(pick(rng, RIVAL), V), metrics: metric(rng, rv.followers, k) }));
    }
    if (top >= 2 || main.funny || main.kind === "walkout") {
      const memeText = main.kind === "walkout" ? `${v.surname} leaving the interview like: [video]` : main.quote ? `Nobody:

${v.surname} ${where}: "${short(main.quote, 90)}"` : main.kind === "reply" ? `${v.surname} typing that reply like: [photo]` : `${v.surname} ${where} tonight: [video]`;
      out.posts.push(post({ id: id("meme"), platform: "x", phase: "after", at: 75, rel: "ft", account: FA2.stoppage, text: memeText, media: { kind: "photo", caption: "Meme image" }, metrics: metric(rng, FA2.stoppage.followers, k * 1.2) }));
      out.posts.push(post({
        id: id("clip"),
        platform: "tiktok",
        phase: "next",
        at: 240,
        rel: "ft",
        account: FA2.stoppage,
        text: main.kind === "walkout" ? `${v.surname} walks out 😭 #football #${v.surname.replace(/\s+/g, "")}` : `${v.surname} really said this ${where} 😭 #football`,
        media: { kind: "video", caption: main.kind === "reply" ? "Screenshot video" : "Interview clip" },
        metrics: { views: Math.round(FA2.stoppage.followers * rng.float(0.3, 1.5) * (top >= 3 ? 3 : top >= 2 ? 1.5 : 1) * rng.lognormal(0.6)), likes: 0 },
        viral: top >= 3
      }));
    }
    if (top >= 2) {
      const title = main.kind === "walkout" ? `${v.surname} walks out of ${v.his} interview ${where}` : main.quote ? `${v.surname} ${where}: "${short(main.quote, 150)}"` : `${v.surname} under fire after comments ${where}`;
      const pool = [...mood || FANS[top], ...topic && FANS[topic] ? FANS[topic] : []].filter((t) => opp || !t.includes("{opp}"));
      const comments = [];
      for (let i = 0; i < 4 && pool.length; i++) {
        const t = pool.splice(Math.floor(rng.next() * pool.length), 1)[0];
        comments.push({ user: freshFanName(rng, taken), flair: pick(rng, [club2.short, opp || "Neutral", "Neutral"]), text: fill(t, V), likes: Math.round(rng.lognormal(1) * 260) });
      }
      out.posts.push(post({
        id: id("reddit"),
        platform: "reddit",
        phase: "after",
        at: 95,
        rel: "ft",
        account: RSOCCER,
        title,
        flair: "Quotes",
        accountLabel: ACCOUNT_SIM_THREAD,
        metrics: { likes: Math.round(900 * k * rng.lognormal(0.5)) },
        comments,
        communityNote: "Simulated thread in a real community. Usernames and comments are fictional."
      }));
    }
    if (top >= 2 && topic === "fans" && !club2.national) {
      const sup = supportersAccount(club2);
      out.posts.push(post({ id: id("supporters"), platform: "x", phase: "next", at: 600, rel: "ft", account: sup, text: `We expect an apology from ${v.surname}. Supporters who travel every week deserve better than that.`, metrics: metric(rng, sup.followers, 2) }));
    }
    if (top >= 2 && topic === "transfer" && !club2.national) {
      out.posts.push(post({ id: id("itk"), platform: "x", phase: "next", at: 700, rel: "ft", account: FA2.whisperline, rumor: true, text: `After those comments, expect clubs to be watching ${v.surname}'s situation closely. More to follow.`, metrics: metric(rng, FA2.whisperline.followers, 2) }));
    }
    if (top >= 2 || main.kind === "walkout" && main.rated !== "silly") {
      const key = main.kind === "walkout" ? `walk${main.rated[0].toUpperCase()}${main.rated.slice(1)}` : main.kind === "reply" ? replyAbout(main, topic, opp) && HEADLINES[topic] ? topic : "reply" : topic && HEADLINES[topic] ? topic : "other";
      const headline = fill(pick(rng, HEADLINES[key] || HEADLINES.other), V);
      const res = m ? result(m) : null;
      const game = m ? `${res === "W" ? "the win over" : res === "D" ? "the draw with" : "the defeat to"} ${opp}` : "the latest news";
      const body = [];
      if (main.kind === "walkout") {
        body.push(`${v.name} walked out of ${v.his} interview ${where} after ${game}.`);
        if (main.by === "TABLOID" && main.q) body.push(`Our reporter had asked: "${short(main.q, 200)}" ${v.He} did not answer.`);
        else body.push(`${v.He} left without answering the question.`);
        body.push(main.rated === "fair" ? "It was hardly a difficult one." : "Clearly the truth hurts.");
      } else if (main.kind === "reply") {
        const about = replyAbout(main, topic, opp);
        body.push(about ? `${v.name} took to social media after ${game}, and ${v.he} had something to say about ${about}.` : `${v.name} got into a row with fans online after ${game}.`);
        body.push(main.quote ? `${v.His} reply: "${short(main.quote, 220)}"` : `${v.His} reply cannot be printed here, but the screenshots have been shared thousands of times.`);
        if (main.deleted) body.push(`${v.He} has since deleted it. Too late.`);
      } else {
        body.push(`${v.name} was in no mood to hold back ${where} after ${game}.`);
        if (main.quote) body.push(`"${short(main.quote, 260)}"`);
        else body.push("What followed cannot be printed in a family newspaper.");
      }
      if (ranked.some((x) => x.kind === "officer")) body.push("A club press officer brought the interview to an early end.");
      body.push(top >= 3 ? "Expect consequences." : "Watch this space.");
      out.articles.push({
        id: id("tabloid"),
        kind: "tabloid",
        outlet: null,
        outletName: TABLOID.name,
        fictionalOutlet: true,
        lang: "en",
        headline,
        body,
        byline: null,
        bylineLabel: "The Late Whistle sports desk (fictional)",
        labels: [SIM],
        note: TABLOID_NOTE,
        phase: "next",
        at: 600,
        rel: "ft"
      });
      out.headline = headline;
    }
    const notice = (kind, title, text) => out.notices.push({ id: id(`n-${kind}`), kind, title, text, labels: [SIM] });
    const ci = m ? compInfo(m) : { isIntl: false };
    if (ranked.some((x) => x.kind === "officer")) notice("officer", "Press officer stepped in", "The club's press officer ended the interview after your answer.");
    for (const x of ranked) {
      if (x.kind === "walkout" && x.rated === "fair") notice("warning", "A word from the media team", "The club's media team was not happy: walking out on a fair question makes the story about you, not the game.");
      if (x.heat < 2 || x.kind === "walkout") continue;
      const tp = topicOf(x);
      if (tp === "referee" && x.heat >= 3) notice("charge", "Disciplinary charge", `Your comments about the referee are expected to bring a disciplinary charge${ci.isIntl ? "" : " and a fine"}.`);
      else if (tp === "referee") notice("warning", "Comments noted", "Your comments about the referee have been noted. Another outburst could mean a charge.");
      if (["coach", "club", "teammates"].includes(tp) && !ci.isIntl) notice("fine", x.heat >= 3 ? "Club fine: two weeks' wages" : "Club fine", `The club has fined you for your comments about ${TOPIC_WORDS[tp]}.`);
      if (tp === "fans") notice("apology", "Apology demanded", "Supporters want an apology for what you said about them.");
      if (tp === "transfer") notice("unsettled", "Talk of a move", "Your comments have started talk that you want to leave.");
      if (x.kind === "reply" && x.heat >= 3) notice("warning", "Told to stay off social media", "The club has asked you to stay off social media for a few days.");
    }
    if (top >= 3 && !ci.isIntl) notice("ban", "Off media duties", "The club is keeping you away from the written press and the press room for your next game.");
    const seen = /* @__PURE__ */ new Set();
    out.notices = out.notices.filter((n2) => seen.has(n2.kind) ? false : seen.add(n2.kind));
    const n = Math.round((top >= 3 ? 6e4 : top >= 2 ? 18e3 : 4e3) * rng.lognormal(0.4));
    const tag = main.kind === "walkout" ? `${v.surname} walkout` : main.kind === "reply" ? `${v.surname} replies` : topic && ["referee", "coach", "fans", "transfer"].includes(topic) ? `${v.surname} ${topic === "transfer" ? "future" : topic}` : v.surname;
    out.trending.push({ tag, posts: n, heat: top });
    return out;
  }
  function talkFacts(talk) {
    return talk.map((x) => {
      const when = x.opp ? `after the game against ${x.opp} on ${x.date}` : `on ${x.date}`;
      if (x.kind === "walkout") return `${cap1(when)}, the player walked out of an interview${x.ivKind === "panel" ? " on the UCL Today desk" : ""}.`;
      if (x.kind === "reply") {
        const about2 = replyAbout(x, topicOf(x), x.opp);
        return `${cap1(when)}, ${about2 ? `the player's reply on social media about ${about2} caused a stir` : "the player argued with fans in the replies on social media"}${x.quote ? `: "${short(x.quote, 160)}"` : "."}`;
      }
      const tp = topicOf(x);
      const about = tp && TOPIC_WORDS[tp] ? ` about ${fill(TOPIC_WORDS[tp], { opp: x.opp })}` : "";
      return `${cap1(when)}, the player's comments${about} caused a stir${x.quote ? `: "${short(x.quote, 160)}"` : "."}`;
    });
  }
  var cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function stillTalking(history, date) {
    return history.filter((x) => x.date < date && daysBetween(x.date, date) <= TALK_DAYS);
  }

  // src/engine/world.js
  var PERSONAL_GAP_DAYS = 120;
  var COLUMN_GAP_DAYS = 75;
  var ANALYSIS_GAP_DAYS = 21;
  var gapFor = (k) => k === "the-athletic" ? ANALYSIS_GAP_DAYS : COLUMN_GAP_DAYS;
  function stamp(date, phase, at, rel, ko = 16 * 60) {
    const day = parseDate(date).getTime() / 6e4;
    if (phase === "event") return day + 12 * 60 + (at || 0);
    if (rel === "ft") return day + ko + 110 + (at || 0);
    return day + ko + (at || 0);
  }
  function capNight(eff) {
    const out = { ...eff };
    for (const [k, [lo, hi]] of Object.entries(NIGHT_CAP)) if (out[k] != null) out[k] = Math.min(hi, Math.max(lo, out[k]));
    return out;
  }
  function sumEffects(list) {
    const out = {};
    for (const eff of list) {
      for (const [k, val] of Object.entries(eff || {})) {
        if (k === "followers") {
          out.followers = out.followers || {};
          for (const [p, n] of Object.entries(val)) out.followers[p] = (out.followers[p] || 0) + n;
        } else out[k] = (out[k] || 0) + val;
      }
    }
    return out;
  }
  function pressSelected(state, m, fs, stories, lastPresser = null) {
    if (state.choices?.[`${m.id}:presser`]) return true;
    const ci = compInfo(m);
    const stage = stageOf(fs.fame).id;
    let p = stage >= 5 ? 0.4 : stage >= 4 ? 0.25 : stage >= 3 ? 0.12 : 0;
    if (stage >= 3 && stories.some((s) => ["new-club", "transfer-saga", "national-wave"].includes(s.type))) p += 0.12;
    if (!ci.isUCL) p *= 0.3;
    if (lastPresser && daysBetween(lastPresser, m.date) < 30) p *= 0.3;
    return rngFor(state.seed, m.id, "presser").chance(p);
  }
  function snapshot(fs) {
    return { fame: fs.fame, rep: fs.rep, sentiment: fs.sentiment, controversy: fs.controversy, followers: { ...fs.followers }, stage: stageOf(fs.fame) };
  }
  function seasonStatsOf(played) {
    const by = /* @__PURE__ */ new Map();
    for (const m of played) {
      const s = seasonOf(m.date);
      if (!by.has(s)) by.set(s, []);
      by.get(s).push(m);
    }
    return [...by.entries()].map(([season, ms]) => ({ season, ...computeStats(ms) }));
  }
  var weekdayOk = (d) => {
    const wd = parseDate(d).getUTCDay();
    return wd >= 1 && wd <= 5;
  };
  function buildWorld(rawState, { tail = Infinity } = {}) {
    const state = migrate(rawState);
    const entries = sortedEntries(state);
    let left = entries.length;
    let fs = initialFame(state);
    const startFame = snapshot(fs);
    const mem = newMemory();
    const used = /* @__PURE__ */ new Map();
    const columnsAt = /* @__PURE__ */ new Map();
    const personalAt = /* @__PURE__ */ new Map();
    const bundles = [];
    const played = [];
    const eventsSoFar = [];
    let currentClub = state.club;
    const featureSeasons = /* @__PURE__ */ new Set();
    let lastLarguero = null;
    let lastPresser = null;
    const recentTopics = [];
    const talk = [];
    let mediaBan = null;
    const remember = (incidents, date, opp) => {
      for (const x of incidents) if (x.heat >= 2 || x.kind === "walkout") talk.push({ date, opp, kind: x.kind, ivKind: x.ivKind || null, heat: x.heat, topics: x.topics, quote: x.quote || "" });
    };
    for (const en of entries) {
      left -= 1;
      if (left >= tail) {
        const x = en.item;
        if (en.kind === "event") {
          const fromClub = currentClub;
          if (x.type === "transfer") {
            currentClub = x.to;
            x.fromShort = fromClub.short;
          }
          fs = applyEvent(fs, x, { fromTier: fromClub.tier, nationDepth: nationInfo(state).depth }).fs;
          eventsSoFar.push(x);
        } else {
          const c = clubAt(state, x.date);
          fs = applyMatch(fs, x, { years: ageAt(state, x.date)?.years ?? 22, clubTier: c.tier, leagueLevel: REG.leagues.get(c.league)?.level || 1, nationDepth: nationInfo(state).depth, rng: rngFor(state.seed, x.id, "fame") }).fs;
          played.push(x);
        }
        continue;
      }
      if (en.kind === "event") {
        const e = en.item;
        const fromClub = currentClub;
        if (e.type === "transfer") {
          currentClub = e.to;
          e.fromShort = fromClub.short;
        }
        const nat = nationInfo(state);
        const res = applyEvent(fs, e, { fromTier: fromClub.tier, nationDepth: nat.depth });
        const eco2 = ecosystem(state, e.date, res.fs, {});
        const v2 = eventVars(state, e, eco2, played, fromClub);
        const ctx = { state, e, eco: eco2, vars: v2, v: v2, used, fromClub, bundleId: e.id, priorEvents: [...eventsSoFar] };
        const articles2 = eventArticles({ ...ctx, rng: rngFor(state.seed, e.id, "articles") });
        const episodes2 = eventBroadcasts({ ...ctx, rng: rngFor(state.seed, e.id, "broadcast") });
        const social2 = eventSocial({ ...ctx, rng: rngFor(state.seed, e.id, "social") });
        let fsNext = res.fs;
        const ownPosts2 = (state.posts || []).filter((p) => p.ref === e.id).map((p, i) => {
          const o = playerPostOutcome({ rng: rngFor(state.seed, p.id), fs: fsNext, m: null, eco: eco2, vars: v2, sameDayIndex: i }, p);
          fsNext = applyEffects(fsNext, o.effects);
          return o;
        });
        const replies2 = (state.replies || []).filter((r) => r.ref === e.id);
        const incidents2 = incidentsOf([], replies2);
        fsNext = applyEffects(fsNext, falloutEffects(incidents2, fsNext.followers));
        fsNext = applyEffects(fsNext, replyEffects(replies2));
        const fo2 = falloutCoverage({ state, m: null, v: v2, club: currentClub, bundleId: e.id }, incidents2);
        remember(incidents2, e.date, "");
        eventsSoFar.push(e);
        const all = [...social2, ...ownPosts2, ...fo2.posts];
        all.push(...replyPosts({ state, b: { id: e.id, kind: "event", date: e.date, vars: v2, club: currentClub, fameAfter: snapshot(fsNext) }, social: all }, replies2));
        articles2.push(...fo2.articles);
        for (const x of [...articles2, ...episodes2, ...all]) x.ts = stamp(e.date, "event", x.at || 0);
        bundles.push({
          kind: "event",
          id: e.id,
          date: e.date,
          event: e,
          club: currentClub,
          fromClub,
          eco: eco2,
          vars: v2,
          fameBefore: snapshot(fs),
          fameAfter: snapshot(fsNext),
          delta: { ...res.delta, fame: +(fsNext.fame - fs.fame).toFixed(2) },
          articles: articles2,
          episodes: episodes2,
          social: all,
          interviews: [],
          stories: [],
          timeline: null,
          incidents: incidents2,
          notices: [...fo2.notices, ...apologyNotice(e.id, replies2, incidents2)],
          trending: fo2.trending
        });
        fs = fsNext;
        continue;
      }
      const m = en.item;
      const ci = compInfo(m);
      const playerClub = clubAt(state, m.date);
      const nation = nationInfo(state);
      const club2 = ci.isIntl ? nationalTeam(nation) : playerClub;
      const age = ageAt(state, m.date);
      const season = seasonOf(m.date);
      const history = [...played, m];
      const seasonMatches = history.filter((x) => seasonOf(x.date) === season);
      const lgLevel = REG.leagues.get(playerClub.league)?.level || 1;
      const clubGoalsBefore = played.filter((x) => !compInfo(x).isIntl && clubAt(state, x.date).id === playerClub.id).reduce((t, x) => t + x.goals.length, 0);
      const callups = eventsSoFar.filter((x) => x.type === "callup" && x.team === "senior").length;
      const fsBefore = fs;
      const R = (name) => rngFor(state.seed, m.id, name);
      const ecoBefore = ecosystem(state, m.date, fsBefore, { ucl: ci.isUCL, international: ci.isIntl });
      const preStories = preMatchStorylines(state, m, played, fsBefore, eventsSoFar);
      const mPre = preMatchView(m);
      const vPre = matchVars(state, mPre, { club: club2, playerClub, history: played, seasonMatches: played.filter((x) => seasonOf(x.date) === season), age, nation, stories: preStories, eco: ecoBefore, callups });
      const recentColumns = new Set([...columnsAt.entries()].filter(([k, d]) => daysBetween(d, m.date) < gapFor(k)).map(([k]) => k));
      const usedPersonal = new Set([...personalAt.entries()].filter(([, d]) => daysBetween(d, m.date) < PERSONAL_GAP_DAYS).map(([k]) => k));
      const flags = {};
      const common = { state, ci, club: club2, playerClub, used, mem, bundleId: m.id, age, flags, usedPersonal, recentColumns, clubGoalsBefore, appsBefore: played.filter((x) => x.played).length, spoken: /* @__PURE__ */ new Set() };
      const pre = ucltPre({ ...common, m: mPre, eco: ecoBefore, v: vPre, vars: vPre, stories: preStories, stage: stageOf(fsBefore.fame).id, fsAfter: fsBefore, rng: R("uclt-pre") });
      const recentTalk = stillTalking(talk, m.date);
      const ban = mediaBan && !ci.isIntl && daysBetween(mediaBan.date, m.date) <= 30 ? mediaBan : null;
      if (!ci.isIntl) mediaBan = null;
      const presser = m.played && !ban && pressSelected(state, m, fsBefore, preStories, lastPresser) ? pressConference({ ...common, m, rng: R("presser"), recentFallout: recentTalk }) : null;
      if (presser) lastPresser = m.date;
      const fameRes = applyMatch(fsBefore, m, { years: age?.years ?? 22, clubTier: club2.tier, leagueLevel: lgLevel, nationDepth: nation.depth, rng: R("fame") });
      const stories = matchStorylines(state, m, history, fsBefore, fameRes.fs, eventsSoFar);
      const eco = ecosystem(state, m.date, fameRes.fs, { ucl: ci.isUCL, international: ci.isIntl });
      const v = matchVars(state, m, { club: club2, playerClub, history, seasonMatches, age, nation, stories, eco, callups });
      const resolvedNow = resolveClaims(mem, m);
      const stage = stageOf(fameRes.fs.fame).id;
      const base = { ...common, m, eco, v, vars: v, stories };
      const openDoubts = mem.claims.filter((c) => c.status === "open" && ["goal-vs-top", "consistency"].includes(c.test.type) && c.date && daysBetween(c.date, m.date) <= 21).length;
      const interviews = matchInterviews({ ...base, rng: R("interviews"), fsAfter: fameRes.fs, openDoubts, recentAsked: new Set(recentTopics.flat()), recentFallout: recentTalk, mediaBan: !!ban });
      if (m.played) {
        recentTopics.push(interviews.flatMap((iv) => iv.questions.map((q) => q.id)).filter((id) => TOPIC_KEYS.has(id.split("-")[0])));
        if (recentTopics.length > 2) recentTopics.shift();
      }
      if (presser) interviews.unshift(presser);
      let feature = null;
      const featureNight = m.goals.length >= 2 || m.motm;
      if (eco.league.id === "pl" && !ci.isIntl && stage >= 4 && featureNight && !featureSeasons.has(season)) {
        feature = featureInterview({ ...base }, "football-interview");
        featureSeasons.add(season);
      } else if (eco.league.id === "laliga" && !ci.isIntl && stage >= 3 && featureNight && weekdayOk(m.date) && (!lastLarguero || daysBetween(lastLarguero, m.date) >= 60)) {
        feature = featureInterview({ ...base }, "larguero");
        lastLarguero = m.date;
      }
      if (feature) interviews.push(feature);
      let fsAfter = applyEffects(fameRes.fs, capNight(sumEffects(interviews.map((i) => i.effects))));
      const replies = (state.replies || []).filter((r) => r.ref === m.id);
      const incidents = incidentsOf(interviews, replies);
      fsAfter = applyEffects(fsAfter, falloutEffects(incidents, fsAfter.followers));
      fsAfter = applyEffects(fsAfter, replyEffects(replies));
      const after = { ...base, stage, fsAfter, fsBefore, interviews, resolvedNow, incidents };
      const on = (name) => ({ ...after, rng: R(name) });
      const episodes = [
        pre,
        ucltHalfTime(on("uclt-ht")),
        golazoCutIns(on("golazo")),
        ucltPost(on("uclt-post")),
        ukUclCoverage(on("uk-ucl")),
        motd(on("motd")),
        mnf(on("mnf")),
        espnFc(on("espnfc")),
        chiringuito(on("chiringuito"))
      ].filter(Boolean);
      if (feature) episodes.push(featureEpisode(feature, m));
      noteAired(mem, episodes, m.date);
      const articles = matchArticles({ ...on("articles"), ucltDebate: flags.ucltDebate });
      for (const a of articles) {
        if (["jonathan-wilson", "sid-lowe"].includes(a.byline)) columnsAt.set(a.byline, m.date);
        if (a.outlet === "the-athletic" && a.kind === "analysis") columnsAt.set("the-athletic", m.date);
      }
      for (const id of usedPersonal) if (!personalAt.has(id) || daysBetween(personalAt.get(id), m.date) >= PERSONAL_GAP_DAYS) personalAt.set(id, m.date);
      const social = [
        ...matchSocial({ ...on("social"), viral: fameRes.fs.viral.filter((x) => x.matchId === m.id), ucltDebate: flags.ucltDebate }),
        ...relayFrontPages(on("relay"), articles)
      ];
      const ownPosts = (state.posts || []).filter((p) => p.ref === m.id).map((p, i) => {
        const o = playerPostOutcome({ rng: rngFor(state.seed, p.id), fs: fsAfter, m, eco, vars: v, sameDayIndex: i }, p);
        fsAfter = applyEffects(fsAfter, o.effects);
        return o;
      });
      const fo = falloutCoverage({ state, m, v, club: club2, bundleId: m.id }, incidents);
      articles.push(...fo.articles);
      if (incidents.some((x) => x.heat >= 3) && !ci.isIntl) mediaBan = { date: m.date, opp: m.opponent };
      remember(incidents, m.date, m.opponent);
      const notices = [...fo.notices, ...apologyNotice(m.id, replies, incidents)];
      if (ban) notices.unshift({ id: `${m.id}:f:n-served`, kind: "served", title: "Kept away from the media", text: `After your comments at ${ban.opp}, the club kept you away from the written press${presser === null ? " and the press room" : ""} for this game.`, labels: [SIM] });
      const allSocial = [...social, ...ownPosts, ...fo.posts];
      allSocial.push(...replyPosts({ state, b: { id: m.id, kind: "match", date: m.date, match: m, vars: v, club: club2, fameAfter: snapshot(fsAfter) }, social: allSocial }, replies));
      const commentary = m.played ? liveCommentary(base) : null;
      const timeline = buildTimeline(base, { episodes, interviews, articles, social: allSocial, commentary });
      const ko = kickoffMinutes(m);
      for (const x of [...episodes, ...interviews, ...articles, ...allSocial]) x.ts = stamp(m.date, x.phase, x.at, x.rel, ko);
      bundles.push({
        kind: "match",
        id: m.id,
        date: m.date,
        match: m,
        club: club2,
        playerClub,
        eco,
        ecoBefore,
        season,
        stories,
        preStories,
        vars: v,
        fameBefore: snapshot(fsBefore),
        fameAfter: snapshot(fsAfter),
        delta: { ...fameRes.delta, fame: +(fsAfter.fame - fsBefore.fame).toFixed(2) },
        perf: fameRes.perf,
        exposure: fameRes.exposure,
        episodes,
        articles,
        social: allSocial,
        interviews,
        commentary,
        timeline,
        incidents,
        notices,
        trending: fo.trending,
        talkBefore: talkFacts(recentTalk),
        claimsResolved: resolvedNow.map((c) => ({ ...c })),
        claimsMade: mem.claims.filter((c) => c.matchId === m.id).map((c) => ({ ...c }))
      });
      fs = fsAfter;
      played.push(m);
    }
    if (state.player.pronoun === "they") for (const b of bundles) theyPass(b);
    for (const b of bundles) if (b.match && !isEvening(b.match)) textPass(b, dayWords);
    const lastDate = entries.length ? entries[entries.length - 1].date : state.createdAt;
    return {
      state,
      bundles,
      fame: fs,
      startFame,
      memory: mem,
      talk,
      mediaBan,
      used,
      ecosystem: ecosystem(state, lastDate, fs, {}),
      stats: computeStats(played),
      seasonStats: seasonStatsOf(played),
      lastDate
    };
  }
  var TEXT_KEYS = /* @__PURE__ */ new Set(["text", "textEn", "title", "headline", "headlineEn", "translation", "a", "q"]);
  function textPass(x, fix) {
    if (Array.isArray(x)) x.forEach((y) => textPass(y, fix));
    else if (x && typeof x === "object") {
      for (const [k, val] of Object.entries(x)) {
        if (k === "state" || k === "match" || k === "event" || k === "eco" || k === "ecoBefore" || k === "vars" || k === "live") continue;
        if (typeof val === "string" && TEXT_KEYS.has(k)) x[k] = fix(val);
        else if (k === "body" && Array.isArray(val)) x[k] = val.map((t) => typeof t === "string" ? fix(t) : t);
        else if (k === "quotes" && Array.isArray(val)) x[k] = val.map((t) => fix(t));
        else if (typeof val === "object") textPass(val, fix);
      }
    }
  }
  var theyPass = (x) => textPass(x, theyAgree);
  function apologyNotice(bundleId, replies, incidents) {
    if (!replies.some((r) => r.apology && !r.deleted)) return [];
    const stir = incidents.some((x) => x.heat >= 2);
    return [{ id: `${bundleId}:r:n-apology`, kind: "apologised", title: "You apologised", text: stir ? "Most fans accepted the apology, and the story is starting to die down." : "Fans appreciated the apology.", labels: [SIM] }];
  }
  function eventVars(state, e, eco, played, fromClub) {
    const season = seasonOf(e.date);
    const st = computeStats(played.filter((m) => seasonOf(m.date) === season));
    const prev = played.filter((m) => seasonOf(m.date) < season);
    const lastSeason = prev.length ? seasonOf(prev.at(-1).date) : null;
    const stPrev = lastSeason ? computeStats(played.filter((m) => seasonOf(m.date) === lastSeason)) : null;
    const group = roleGroup(state.player.position);
    const seasonSummary = st.apps || !stPrev ? `${seasonNumbers(st, group)} this season` : `${seasonNumbers(stPrev, group)} last season`;
    const club2 = clubAt(state, e.date);
    const age = ageAt(state, e.date);
    return {
      ...pronouns(state),
      name: state.player.name,
      surname: mediaName(state),
      first: state.player.name.split(/\s+/)[0],
      club: (e.type === "transfer" ? fromClub : club2).short,
      clubFull: club2.name,
      ageYears: age?.years ?? "",
      seasonLine: `${seasonNumbers(st, group)} this season`,
      seasonSummary,
      nation: eco.nation.name,
      demonym: eco.nation.demonym,
      art: state.player.pronoun === "she" ? "la dominicana" : "el dominicano",
      Art: state.player.pronoun === "she" ? "La dominicana" : "El dominicano"
    };
  }
  function eventSocial(ctx) {
    const { state, e, eco, v, rng, fromClub } = ctx;
    const out = [];
    const mk2 = (b) => ({ labels: b.rumor ? [SIM, RUMOR] : [SIM], accountLabel: b.account.official ? ACCOUNT_SIM_POST : ACCOUNT_FICTIONAL, ...b });
    const relay = FICTIONAL.find((a) => a.id === "relayroom");
    const itk = FICTIONAL.find((a) => a.id === "whisperline");
    const official = state.settings?.officialPosts !== false;
    const id = (k) => `${e.id}:s:${k}`;
    const xm = (f, imp = 1) => {
      const likes = Math.max(3, Math.round(f * 4e-3 * imp * rng.lognormal(0.6)));
      return { likes, reposts: Math.round(likes * 0.15), replies: Math.round(likes * 0.05), views: Math.round(likes * 60) };
    };
    const clubPost = (club2, platform, at, text, imp, extra = {}) => {
      const acct = officialClubAccount(club2, REG.clubs.get(club2.id));
      const followers = platform === "instagram" ? acct.followersIg : acct.followersX;
      const { key = "club", ...rest } = extra;
      out.push(mk2({ id: id(`${key}-${club2.id}`), platform, phase: "event", at, account: { ...acct, handle: platform === "instagram" ? acct.handleIg : acct.handleX }, text, metrics: xm(followers * 0.3, imp), ...rest }));
    };
    if (e.type === "bid") {
      const club2 = e.club?.short || "A club";
      if (e.status === "interest") {
        out.push(mk2({ id: id("itk"), platform: "x", phase: "event", at: 0, account: itk, rumor: true, text: `${club2} are keeping tabs on ${v.surname}. Watch this space.`, metrics: xm(itk.followers, 2) }));
        if (rng.chance(0.5)) out.push(mk2({ id: id("relay-itk"), platform: "x", phase: "event", at: 40, account: relay, rumor: true, text: `Reports: ${club2} monitoring ${v.surname} (via ${itk.name}).`, metrics: xm(relay.followers * 0.3, 1.5) }));
      } else {
        const verb = { bid: "have made a bid for", rejected: "have had a bid rejected for", accepted: "have had a bid accepted for" }[e.status];
        out.push(mk2({ id: id("relay"), platform: "x", phase: "event", at: 30, account: relay, text: `Reports: ${club2} ${verb} ${v.surname}${e.fee ? ` (${e.fee})` : ""}.`, metrics: xm(relay.followers * 0.3, 2) }));
        const fan = fanAccount(clubAt(state, e.date));
        out.push(mk2({ id: id("fan-bid"), platform: "x", phase: "event", at: 45, account: fan, text: e.status === "accepted" ? `If ${v.surname} goes, the club have to replace ${v.him} properly.` : "Not for sale. Simple.", metrics: xm(fan.followers, 1.5) }));
      }
    }
    if (e.type === "transfer") {
      if (official) {
        clubPost(e.to, "x", 60, e.loan ? `${v.name} joins on loan.` : `Welcome, ${v.name}.`, 3, { key: "welcome", media: { kind: "video", caption: "Announcement video" } });
        clubPost(fromClub, "x", 70, `Thank you, ${v.surname}. Good luck for the future.`, 1, { key: "farewell" });
      }
      const fanNew = fanAccount(e.to);
      out.push(mk2({ id: id("fan-new"), platform: "x", phase: "event", at: 65, account: fanNew, text: `${v.surname} is ours. Cannot wait to see ${v.him} in our colours.`, metrics: xm(fanNew.followers, 2) }));
      const fanOld = fanAccount(fromClub);
      out.push(mk2({ id: id("fan-old"), platform: "x", phase: "event", at: 75, account: fanOld, text: `Gutted to lose ${v.surname}. Hope the club have a plan.`, metrics: xm(fanOld.followers, 1) }));
    }
    if (e.type === "callup") {
      const na = nationAccount(eco.nation);
      const es = eco.nation.language === "es";
      const senior = e.team === "senior";
      const text = es ? `¡${v.name}${state.player.pronoun === "they" ? ", en la convocatoria de" : state.player.pronoun === "she" ? " convocada con" : " convocado con"} la ${senior ? "selección" : "Sub-21"}!${eco.nation.id === "DO" ? " 🇩🇴" : ""}` : `${v.name} called up${senior ? "" : " to the under-21s"}!`;
      out.push(mk2({ id: id("nation"), platform: "x", phase: "event", at: 10, account: na, lang: es ? "es" : "en", text, translation: es ? `${v.name} called up to the ${senior ? "national team" : "under-21s"}!` : null, metrics: xm(na.followers, eco.nation.depth >= 0.85 ? 4 : 1.5) }));
    }
    if (e.type === "injury" && official) {
      clubPost(clubAt(state, e.date), "x", 0, `Medical update: ${v.name}${e.detail ? ` (${e.detail})` : ""} is expected to be out for around ${e.weeks} week${e.weeks === 1 ? "" : "s"}.`, 1, { key: "medical" });
    }
    if (e.type === "return" && official) {
      clubPost(clubAt(state, e.date), "x", 0, `${v.name} is back in full training.`, 1, { key: "return", media: { kind: "photo", caption: "Training photo" } });
    }
    if (e.type === "contract" && official) {
      clubPost(clubAt(state, e.date), "x", 0, `${v.name} has signed a new contract until ${Number(e.date.slice(0, 4)) + e.years}.`, 2, { key: "contract", media: { kind: "photo", caption: "Signing photo" } });
    }
    if (e.type === "captain" && official) {
      clubPost(clubAt(state, e.date), "x", 0, `${v.name} will captain the team.`, 2, { key: "captain" });
    }
    if (e.type === "award" && official) {
      clubPost(clubAt(state, e.date), "instagram", 0, `Congratulations, ${v.surname}: ${e.name}.`, 2, { key: "award", media: { kind: "photo", caption: "Award graphic" } });
    }
    if (e.type === "trophy") {
      const club2 = clubAt(state, e.date);
      if (official) clubPost(club2, "instagram", 0, `CHAMPIONS 🏆 ${e.name}.`, 4, { key: "trophy", media: { kind: "photo", caption: "Trophy celebration" } });
      const fan = fanAccount(club2);
      out.push(mk2({ id: id("fan-trophy"), platform: "x", phase: "event", at: 20, account: fan, text: rng.pick([`${e.name.toUpperCase()} 🏆🏆🏆 What a season.`, `We did it. ${e.name}. I'm not crying, you're crying.`, `${v.surname} with a winner's medal. Told you all at the start of the season.`]), metrics: xm(fan.followers, 3) }));
    }
    return out;
  }
  function featureEpisode(iv, m) {
    const radio = iv.kind === "radio";
    const progId = radio ? "el-larguero" : "bbc-football-interview";
    const prog = REG.programs.get(progId);
    const host = iv.interviewer || { fictional: radio ? "Presenter" : "Interviewer" };
    const lines = [];
    if (radio) lines.push({ who: host, text: "Good evening. We have a guest on the line who has had quite a night. Thank you for calling in." });
    for (const pk of iv.picked) {
      lines.push({ who: host, text: pk.q, interview: true });
      lines.push({ who: "player", text: pk.a, interview: true });
    }
    if (!iv.picked.length) lines.push({ who: "system", text: "This interview is waiting for your answers on the Matchday screen.", pending: iv.id });
    return {
      id: `${iv.id}:ep`,
      program: progId,
      programName: prog?.name || progId,
      network: prog?.network || iv.outlet,
      kind: radio ? "radio" : "feature",
      title: iv.title,
      date: m.date,
      phase: iv.phase,
      at: iv.at,
      rel: "ft",
      cast: [iv.interviewer].filter(Boolean),
      labels: [SIM],
      translated: radio ? "Translated from Spanish." : null,
      note: SIM_BROADCAST_NOTE,
      sources: prog?.sources || [],
      segments: [{ title: radio ? "Interview" : "Sit-down interview", kind: "interview", lines }]
    };
  }

  // src/engine/chant.js
  var short2 = (name) => findClubByName(name)?.short || name;
  var GOAL_LINE = {
    header: (c) => `${c.He} ${c.v("rises", "rise")} like a rocket and ${c.v("buries", "bury")} it with ${c.his} head`,
    "long-range": (c) => `From thirty yards the net is shaking, ${c.he} ${c.v("doesn’t", "don’t")} need to get close`,
    "free-kick": (c) => `Give ${c.him} a free kick and it’s flying in the top corner`,
    penalty: () => "Spot kick, cool as you like, the keeper’s going the wrong way",
    "tap-in": (c) => `Right place, right time, ${c.hes} always there`,
    volley: () => "On the volley, off the laces, sweet as you like",
    solo: () => "Past one, past two, past the lot of them",
    chip: () => "A little chip over the keeper, cheeky as you like",
    "one-on-one": () => "One on one, and the keeper’s got no chance",
    bicycle: (c) => `Upside down and in it goes, ${c.he} ${c.v("scores", "score")} them in the air`,
    rebound: (c) => `It comes back off the keeper and ${c.hes} there first`
  };
  var SAVE_LINES = [
    () => "Fingertips, knees and elbows, nothing’s going in",
    (c) => `${c.He} ${c.v("saves", "save")} it with ${c.his} hands, ${c.he} ${c.v("saves", "save")} it with ${c.his} face`,
    (c) => `Shoot all night if you like, ${c.he}’ll stop the lot`
  ];
  var DEF_LINES = [
    (c) => `${c.He} ${c.v("wins", "win")} every header, ${c.he} ${c.v("blocks", "block")} every shot`,
    (c) => `Strikers come and strikers go, ${c.he} ${c.v("stops", "stop")} the lot`
  ];
  var MID_LINES = [
    (c) => `${c.He} ${c.v("runs", "run")} the midfield, ${c.he} ${c.v("runs", "run")} the show`,
    (c) => `${c.He} ${c.v("sets", "set")} them up and we knock them in`
  ];
  var CLUB_SONGS = [
    (c) => [`Oh ${c.name}, oh ${c.name}, the ${c.demonym} sensation,`, `${c.He} came to ${c.team} and lit up the nation,`, c.play, `${c.name}! ${c.name}! ${c.name}!`],
    (c) => [c.num ? `Number ${c.num}, number ${c.num},` : `Here comes ${c.name}, here comes ${c.name},`, `the ${c.team} fans are having fun,`, c.play, `${c.name}, ${c.name}, the chosen one!`],
    (c) => [`${c.name}’s magic, ${c.name}’s class,`, `watch ${c.him} glide across the grass,`, c.play, `${c.team}, sing it, ${c.name}’s here at last!`],
    (c) => [`We’ve got ${c.name}, ${c.first} ${c.name},`, `${c.he} ${c.v("plays", "play")} this game like it’s a dream,`, c.play, c.num ? `the best number ${c.num} we’ve ever seen!` : "the best we’ve ever seen!"],
    (c) => [`Who’s that scoring? ${c.name}!`, `Who’s that soaring? ${c.name}!`, c.play, `Sing it loud, ${c.team}, ${c.name}’s the name!`]
  ];
  var KEEPER_SONGS = [
    (c) => [`${c.name} in the net, nothing’s getting by,`, `${c.name} in the net, watch ${c.him} fly,`, c.play, `${c.name}! ${c.name}! Reach for the sky!`],
    (c) => ["Hands like glue and a heart like a lion,", `${c.name}’s the wall that ${c.team} rely on,`, c.play, `${c.name}, ${c.name}, keep on flying!`]
  ];
  var DEFENDER_SONGS = [
    (c) => [`${c.name} at the back, they won’t get through,`, `${c.name} at the back, ${c.team} through and through,`, c.play, `${c.name}, ${c.name}, we love you!`],
    (c) => [`Big ${c.name}, ${c.name}, ${c.he} ${c.v("wins", "win")} every fight,`, `${c.name} at the back and ${c.team} sleep tight,`, c.play, `${c.name}, ${c.name}, every Saturday night!`]
  ];
  var NATION_SONGS = [
    (c) => ["Wave the flag and sing it loud,", `${c.name}, ${c.name}, you make us proud,`, c.play, `the ${c.demonym} star above the crowd!`],
    (c) => [`${c.demonym} hearts are beating fast,`, `${c.name} is here, ${c.name} at last,`, c.play, `${c.name}! ${c.name}! Built to last!`]
  ];
  var UNITS = [
    "",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
    "eleven",
    "twelve",
    "thirteen",
    "fourteen",
    "fifteen",
    "sixteen",
    "seventeen",
    "eighteen",
    "nineteen"
  ];
  var TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  function sungNumber(n) {
    const x = Number(n);
    if (!Number.isInteger(x) || x < 1 || x > 99) return "";
    if (x < 20) return UNITS[x];
    return TENS[Math.floor(x / 10)] + (x % 10 ? `-${UNITS[x % 10]}` : "");
  }
  var ORD = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
  var ord = (n) => ORD[n] || ordinal(n);
  function chantsFor(state, world) {
    const pr = pronouns(state);
    const role = roleGroup(state.player.position);
    const nat = nationInfo(state);
    const base = {
      name: mediaName(state),
      first: firstNameOf(state),
      demonym: nat.demonym || nat.name,
      num: sungNumber(state.player.number),
      he: pr.he,
      him: pr.him,
      his: pr.his,
      He: pr.He,
      hes: pr.hes.replace("'", "’"),
      v: (one, many) => state.player.pronoun === "they" ? many : one
    };
    const out = [];
    const spells = /* @__PURE__ */ new Map();
    for (const b of world.bundles) {
      if (b.kind !== "match" || !b.match.played) continue;
      const m = b.match;
      const intl = compInfo(m).isIntl;
      const team = intl ? b.club || { name: nat.name, short: nat.name } : b.playerClub || b.club;
      const key = intl ? "nation" : `club:${team?.id || team?.name}`;
      if (out.some((x) => x.key === key)) continue;
      const s = spells.get(key) || { games: 0, goals: 0, assists: 0, motm: 0, cs: 0, types: /* @__PURE__ */ new Map() };
      s.games += 1;
      s.goals += m.goals.length;
      s.assists += m.assists.length;
      if (m.motm) s.motm += 1;
      const cs = isCleanSheet(m) && (role === "gk" || role === "def");
      if (cs) s.cs += 1;
      for (const g of m.goals) s.types.set(g.type || "other", (s.types.get(g.type || "other") || 0) + 1);
      spells.set(key, s);
      const opp = short2(m.opponent);
      let why = "";
      if (m.goals.length >= 3) why = `Hat-trick v ${opp}`;
      else if (intl) {
        if (m.goals.length && s.goals === m.goals.length) why = `First international goal, v ${opp}`;
        else if (role === "gk" && cs && m.comp !== "intl-friendly") why = `Clean sheet v ${opp}`;
      } else {
        const per = { att: 1, mid: 1.5, def: 2.5, gk: 5 }[role] ?? 1;
        const points = s.goals * per + s.assists * 0.6 + s.motm + s.cs * (role === "gk" ? 1 : role === "def" ? 0.7 : 0);
        const moment = m.goals.length || m.assists.length || m.motm || cs;
        if (s.games >= 3 && points >= 5 && moment) {
          if (m.goals.length) why = `${cap(ord(s.goals))} goal for ${team.short || team.name}, v ${opp}`;
          else if (m.motm) why = `Player of the Match v ${opp}`;
          else if (cs) why = `Clean sheet number ${s.cs}, v ${opp}`;
          else why = `Assist v ${opp}`;
        }
      }
      if (!why) continue;
      const rng = rngFor(state.seed, "chant", key);
      const fav = [...s.types.entries()].filter(([t]) => GOAL_LINE[t]).sort((a, b2) => b2[1] - a[1])[0]?.[0];
      const c = { ...base, team: team.short || team.name };
      if (m.goals.length >= 3) c.play = `Three past ${opp} and ${c.he} ${c.v("wants", "want")} more`;
      else if (role === "gk") c.play = rng.pick(SAVE_LINES)(c);
      else if (role === "def" && !fav) c.play = rng.pick(DEF_LINES)(c);
      else if (fav) c.play = GOAL_LINE[fav](c);
      else c.play = rng.pick(MID_LINES)(c);
      c.play += ",";
      const songs = intl ? NATION_SONGS : role === "gk" ? KEEPER_SONGS : role === "def" ? DEFENDER_SONGS : CLUB_SONGS;
      out.push({
        id: `chant-${b.id}`,
        key,
        team: intl ? "nation" : "club",
        teamName: team.name,
        teamShort: team.short || team.name,
        bundleId: b.id,
        date: b.date,
        why,
        lines: rng.pick(songs)(c)
      });
    }
    return out;
  }
  return __toCommonJS(lib_exports);
})();

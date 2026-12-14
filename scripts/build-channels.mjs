#!/usr/bin/env node
// Builds docs/channels.json (+ channels.js) from Internet Archive "series" items.
//
// Usage:  node scripts/build-channels.mjs
// (behind an HTTP proxy: NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/path/ca.pem node scripts/build-channels.mjs)
//
// Every source is an archive.org item identifier that holds many MP3 episodes
// (the Old Time Radio Researchers "..._Singles" items are ideal: one item, hundreds
// of correctly-timed files). The site never stores audio; it only stores the
// item id + file name and streams straight from archive.org.
//
// To add a station:  add its series to SHOWS (item id -> show name) and list the ids in CHANNELS.
// To add a special:  add an entry to SPECIALS (see the rule types below).

import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'channels.json');
const EPISODES_PER_CHANNEL = 36;       // ~18 hours of programming before the loop repeats
const MIN_SECONDS = 14 * 60;           // skip fragments, promos, single "acts"
const MAX_SECONDS = 62 * 60;

// ---------- the shows (archive.org item id -> display name) ----------
// The Shadow, 1937-1954: 200+ episodes, marked Public Domain on archive.org (uploaded by AcousticMonster).
const SHADOW = 'the-shadow-radio-show-1937-1954-old-time-radio-all-available-episodes';
const SHOWS = {
  OTRR_Suspense_Singles: 'Suspense',
  OTRR_Inner_Sanctum_Mysteries_Singles: 'Inner Sanctum Mysteries',
  OTRR_Whistler_Singles: 'The Whistler',
  OTRR_Mysterious_Traveler_Singles: 'The Mysterious Traveler',
  [SHADOW]: 'The Shadow',
  'cbsrmt-74-02-08-33-conspiracy-to-defraud': 'CBS Radio Mystery Theater',
  OTRR_Have_Gun_Singles: 'Have Gun, Will Travel',
  TheAdventuresOfSuperman_201805: 'The Adventures of Superman',
  NightBeataccurate: 'Night Beat',
  Mindwebs_230: 'Mindwebs',
  'price-of-fearUPGRADES': 'The Price of Fear',
  CBC_NightfallOTR: 'Nightfall',
  TheSaintVincentPriceOTR: 'The Saint',
  The_Bob_Hope_Program: 'The Bob Hope Show',
  // Ray Bradbury: radio adaptations of his stories (Bradbury_On_Radio names the original series in each file name)
  Bradbury_On_Radio: 'Ray Bradbury on Radio',
  RayBradbury_TalesBizarre: 'Ray Bradbury’s Tales of the Bizarre',
  '09-bradbury-13-the-man': 'Bradbury 13',
  BBC_Bradbury: 'Ray Bradbury on BBC Radio',
  OTRR_X_Minus_One_Singles: 'X Minus One',
  OTRR_Dimension_X_Singles: 'Dimension X',
  OTRR_Dark_Fantasy_Singles: 'Dark Fantasy',
  OTRR_Dragnet_Singles: 'Dragnet',
  OTRR_YoursTrulyJohnnyDollar_Singles: 'Yours Truly, Johnny Dollar',
  OTRR_Philip_Marlowe_Singles: 'The Adventures of Philip Marlowe',
  OTRR_Sam_Spade_Singles: 'The Adventures of Sam Spade',
  OTRR_Richard_Diamond_Private_Detective_Singles: 'Richard Diamond, Private Detective',
  OTRR_Counterspy_Singles: 'Counterspy',
  OTRR_Man_Called_X_Singles: 'The Man Called X',
  Otrr_Dangerous_Assignment_Singles: 'Dangerous Assignment',
  OTRR_This_Is_Your_FBI_Singles: 'This Is Your FBI',
  OTRR_Mr_District_Attorney_Singles: 'Mr. District Attorney',
  OTRR_Cloak_and_Dagger_Singles: 'Cloak and Dagger',
  OTRR_Challenge_of_the_Yukon_Singles: 'Challenge of the Yukon',
  OTRR_Space_Patrol_Singles: 'Space Patrol',
  OTRR_Ranger_Bill_Singles: 'Ranger Bill',
  OTRR_High_Adventure_Singles: 'High Adventure',
  OTRR_Gunsmoke_Singles: 'Gunsmoke',
  OTRR_LoneRanger_Singles: 'The Lone Ranger',
  OTRR_The_Six_Shooter_Singles: 'The Six Shooter',
  OTRR_Fort_Laramie_Singles: 'Fort Laramie',
  'OTRR_Jack_Benny_Singles_1949-1950': 'The Jack Benny Program',
  Otrr_The_Great_Gildersleeve_Singles: 'The Great Gildersleeve',
  OTRR_Harris_Faye_Singles: 'The Phil Harris–Alice Faye Show',
  OTRR_Our_Miss_Brooks_Singles: 'Our Miss Brooks',
  OTRR_My_Friend_Irma_Singles: 'My Friend Irma',
  OTRR_Duffys_Tavern_Singles: "Duffy's Tavern",
  OTRR_Life_with_Luigi_Singles: 'Life with Luigi',
  OTRR_Father_Knows_Best_Singles: 'Father Knows Best',
  OTRR_Abbott_Costello_Singles: 'Abbott and Costello',
  OTRR_Railroad_Hour_Singles: 'The Railroad Hour',
  OTRR_Danny_Kaye_Singles: 'The Danny Kaye Show',
  OTRR_Alka_Seltzer_Time_Singles: 'Alka-Seltzer Time',
  OTRR_Mel_Blanc_Singles: 'The Mel Blanc Show',
  OTRR_Shell_Chateau_Singles: 'Shell Chateau',
  OTRR_Victor_Borge_Collection_Singles: 'Victor Borge',
  OTRR_Day_in_the_Life_of_Dennis_Day_Singles: 'A Day in the Life of Dennis Day',
  OTRR_Lux_Radio_Theater_Singles: 'Lux Radio Theatre',
  OTRR_Cavalcade_of_America_Singles: 'Cavalcade of America',
  OTRR_Broadway_Is_My_Beat_Singles: 'Broadway Is My Beat',
  OTRR_Family_Theater_Singles: 'Family Theater',
  OTRR_Words_At_War_Singles: 'Words at War',
  OTRR_Pacific_Story_Singles: 'Pacific Story',
  OTRR_Proudly_We_Hail_Singles: 'Proudly We Hail',
  OTRR_Destination_Freedom_Singles: 'Destination Freedom',
  OTRR_American_History_Singles: 'American History',
  OTRR_Sound_of_War_Singles: 'Sound of War',
  OTRR_Big_Story_Singles: 'The Big Story',
  OTRR_Sealed_Book_Singles: 'The Sealed Book',
  OTRR_Weird_Circle_Singles: 'The Weird Circle',
  OTRR_Black_Museum_Singles: 'The Black Museum',
  OTRR_Escape_Singles: 'Escape',
  LightsOutoldTimeRadio: 'Lights Out',
  Quiet_Please: 'Quiet, Please',
  // Sherlock Holmes: radio dramas (Old Time Radio) ...
  sherlockholmes_otr: 'The New Adventures of Sherlock Holmes',
  HQSherlockConwayTCS: 'Sherlock Holmes (Tom Conway)',
  tcssherlockholmesjohnstanleyhq: 'Sherlock Holmes (John Stanley)',
  tcssherlockholmesjohnstanleyhq2: 'Sherlock Holmes (John Stanley)',
  SherlockHolmesChristmas: 'Sherlock Holmes',
  // ... and LibriVox readings (public domain audiobooks read by volunteers)
  hound_baskervilles_librivox: 'The Hound of the Baskervilles',
  grimms_english_librivox: 'Grimms’ Fairy Tales',
  andersens_fairytales_librivox: 'Andersen’s Fairy Tales',
  english_fairy_tales_joy_librivox: 'English Fairy Tales',
  aesopforchildren_1308_librivox: 'Aesop for Children',
  just_so_stories: 'Just So Stories',
  potter_treasury_librivox: 'The Tales of Beatrix Potter',
  winniethepooh_2201_librivox: 'Winnie-the-Pooh',
  wind_in_the_willows_solo: 'The Wind in the Willows',
  alice_in_wonderland_librivox: 'Alice’s Adventures in Wonderland',
  christmascarol_librivox: 'A Christmas Carol',
  nightbeforechristmas_librivox: '’Twas the Night Before Christmas',
  // holiday collections (show names come from each file; see OPTS)
  '500OTRChristmasShows': 'Christmas on the Radio',
  ChristmasMysteriesCollection: 'Christmas Mysteries',
  CinnamonBear: 'The Cinnamon Bear',
  christmasshortworks2022_2212_librivox: 'Christmas Short Works',
};

// Per-item options. Defaults: 14-62 minute episodes, shuffled, year read from the file name.
//   min/max   duration limits in seconds        ordered  keep chapters in order (serials and books)
//   note      shown instead of a year           noYear   don't guess a year from the file name
const LV = { min: 120, max: 90 * 60, note: 'LibriVox', noYear: true };
const OPTS = {
  [SHADOW]: { exclude: /LP Record|Documentary|Radio Documentary/i },       // the item also holds an LP and a 1985 documentary
  // ordered + run: a Superman story is a serial of 15-minute chapters, so take a few consecutive chapters (random start, fixed per build)
  TheAdventuresOfSuperman_201805: { ordered: true, run: 16, runStart: /(?:Part|Pt)\s*0?1\b/i },
  'price-of-fearUPGRADES': { note: 'BBC' },
  Bradbury_On_Radio: { showRe: /^\d{4}-\d{2}-\d{2} (.+?) - /, note: 'Bradbury', exclude: /interview|speech|reads |lecture|discussion|panel|conversation|talks? /i },
  RayBradbury_TalesBizarre: { note: 'BBC' },
  '09-bradbury-13-the-man': { note: 'NPR' },
  BBC_Bradbury: { max: 90 * 60, note: 'BBC' },
  hound_baskervilles_librivox: { ...LV, ordered: true },
  grimms_english_librivox: { ...LV, max: 30 * 60 },
  andersens_fairytales_librivox: { ...LV, max: 40 * 60 },
  english_fairy_tales_joy_librivox: { ...LV, max: 30 * 60 },
  aesopforchildren_1308_librivox: { ...LV },
  just_so_stories: { ...LV },
  potter_treasury_librivox: { ...LV, max: 45 * 60 },
  winniethepooh_2201_librivox: { ...LV, ordered: true },
  wind_in_the_willows_solo: { ...LV, ordered: true },
  alice_in_wonderland_librivox: { ...LV, ordered: true },
  christmascarol_librivox: { ...LV, ordered: true },
  nightbeforechristmas_librivox: { ...LV, ordered: true, take: 1 },       // nine readings of one poem; one is plenty
};
// "500 OTR Christmas Shows": files are named 1942-12-24_CBS_Show_Name_-_Episode_Title.mp3
const APOS = { Its: 'It’s', Lets: 'Let’s', Duffys: 'Duffy’s', Jacks: 'Jack’s', Abners: 'Abner’s', Joeys: 'Joey’s', Puckets: 'Pucket’s', Andys: 'Andy’s',
  Bishops: 'Bishop’s', Santas: 'Santa’s', Ponsets: 'Ponset’s', Whered: 'Where’d', Grandpas: 'Grandpa’s', OBrien: 'O’Brien', OHara: 'O’Hara', Dont: 'Don’t',
  Jacksons: 'Jackson’s', Gildersleeves: 'Gildersleeve’s', Lums: 'Lum’s', Beekers: 'Beeker’s', Bums: 'Bums', Years: 'Year’s' };
const fixWords = (t) => t.replace(/_/g, ' ').replace(/\b([A-Za-z]+)\b/g, (w) => (w === 'Years' ? w : APOS[w] || w)).replace(/\bNew Years\b/g, 'New Year’s')
  .replace(/\s{2,}/g, ' ').trim();
const SHOW_ALIAS = [[/Jack Benny/, 'The Jack Benny Program'], [/Fibber McGee/, 'Fibber McGee and Molly'], [/Bob Hope/, 'The Bob Hope Show'], [/Fred Allen/, 'The Fred Allen Show'],
  [/Burns and Allen/, 'Burns and Allen'], [/Kraft Music Hall/, 'Kraft Music Hall'], [/Philco Radio Time/, 'Philco Radio Time'], [/Sherlock Holmes/, 'Sherlock Holmes'],
  [/^Johnny Dollar|Yours Truly Johnny Dollar/, 'Yours Truly, Johnny Dollar'], [/Phil Harris/, 'The Phil Harris–Alice Faye Show'], [/Lady Esther Presents Orson Welles/, 'The Orson Welles Theater']];
// [file pattern, show, title]: names that need a hand (star names run into the title, missing separators)
const FIX500 = [
  [/Good_News_Of_1939_-_A_Christmas_Carol/, 'Good News of 1939', 'A Christmas Carol, with Lionel Barrymore'],
  [/Good_News_Of_1939_-_Christmas_Show/, 'Good News of 1939', 'Christmas Show, with Robert Taylor'],
  [/Campbell_Playhouse_-_A_Christmas_Carol/, 'The Campbell Playhouse', 'A Christmas Carol, with Orson Welles and Lionel Barrymore'],
  [/Its_a_Wonderful_Life/, 'Lux Radio Theater', 'It’s a Wonderful Life, with James Stewart and Donna Reed'],
  [/Miracle_on_34th_Street/, 'Lux Radio Theater', 'Miracle on 34th Street, with Maureen O’Hara and Edmund Gwenn'],
  [/The_Bishops_Wife/, 'Screen Guild Theater', 'The Bishop’s Wife, with Cary Grant, Loretta Young and David Niven'],
  [/Holiday_Inn_Bing/, 'Screen Guild Theater', 'Holiday Inn, with Bing Crosby and Dinah Shore'],
  [/Christmas_in_Connecticut/, 'Screen Guild Theater', 'Christmas in Connecticut'],
  [/Meet_Me_In_St_Louis/, 'Lux Radio Theater', 'Meet Me in St. Louis, with Judy Garland'],
  [/Wizard_of_Oz_Judy/, 'Lux Radio Theater', 'The Wizard of Oz, with Judy Garland'],
  [/Room_For_A_Stranger/, 'Hallmark Playhouse', 'Room for a Stranger, with Frank Sinatra'],
  [/Snow_White_Edgar_Bergen/, 'Screen Guild Theater', 'Snow White, with Edgar Bergen and Charlie McCarthy'],
  [/Pinocchio_Fannie_Brice/, 'Screen Guild Theater', 'Pinocchio, with Fanny Brice'],
  [/Norman_Corwin_-_The_Plot/, 'Norman Corwin', 'The Plot to Overthrow Christmas'],
  [/Suspense_Angel_of_Death/, 'Suspense', 'Angel of Death'],
  [/Christmas_Eve_At_The_Front/, 'Special Broadcast', 'Christmas Eve at the Front, with Bob Hope'],
  [/Glenn_Miller_AAF_Christmas/, 'I Sustain the Wings', 'Glenn Miller’s AAF Christmas Program'],
  [/Elgin_3rd/, 'Elgin Christmas Show', '3rd Annual Christmas Show'],
  [/Elgin_4th/, 'Elgin Christmas Show', '4th Annual Christmas Show'],
  [/Elgin_Christmas_Show/, 'Elgin Christmas Show', '7th Annual Christmas Show'],
  [/Christmas_On_The_Blue_Network/, 'Special Broadcast', 'Christmas on the Blue Network'],
  [/ABC_Christmas_Party/, 'Special Broadcast', 'ABC Christmas Party'],
  [/AFRS_Christmas_Show/, 'Armed Forces Radio', 'Christmas Show'],
  [/Armed_Forces_Christmas_Package/, 'Armed Forces Radio', 'Armed Forces Christmas Package'],
  [/New_Years_Eve_Radio_Dance_Party/, 'Armed Forces Radio', 'New Year’s Eve Radio Dance Party'],
  [/New_Years_Eve_Party_With_Fred_Waring/, 'The Fred Waring Show', 'New Year’s Eve Party'],
  [/Eddie_Cantor_Show_New_Year/, 'The Eddie Cantor Show', 'New Year Preparation'],
  [/World_News_Today/, 'World News Today', 'Christmas week news'],
  [/BBC_Christmas\.mp3/, 'BBC', 'Christmas Day, 1940'],
  [/White_House_Christmas_Tree_Ceremony/, 'Special Broadcast', 'Lighting the White House Christmas Tree'],
  [/FDR_Fireside_Chat/, 'President Roosevelt', 'Christmas Eve Fireside Chat'],
  [/Command_Performance_-_Christmas_Special_Ann/, 'Command Performance', 'Christmas Special, with Ann Sothern'],
  [/Command_Performance_-_Christmas_1948/, 'Command Performance', 'Christmas 1948, with Cass Daley'],
  [/Kraft_Music_Hall_-_Christmas_Show/, 'Kraft Music Hall', 'Christmas Show, with Bing Crosby'],
  [/Kraft_Music_Hall_-_Fay_Bainter/, 'Kraft Music Hall', 'Christmas Eve, with Bing Crosby and Fay Bainter'],
  [/Kraft_Music_Hall_-_Boris_Karloff/, 'Kraft Music Hall', 'Christmas, with Bing Crosby and Boris Karloff'],
  [/In_Review_-_(\d{4})_In_Review/, 'The Year in Review', null],
  [/Mysterious_Traveler_-_New_Years/, 'The Mysterious Traveler', 'New Year’s Nightmare'],
  [/Melody_Ranch_-_Christmas/, 'Melody Ranch', 'Christmas Show, with Gene Autry'],
  [/Duffys_Tavern_Monty_Woolley/, 'Duffy’s Tavern', 'Christmas Program, with Monty Woolley'],
  [/1st_CBS_show/, 'The Jack Benny Program', 'The First Show on CBS (January 2, 1949)'],
  [/Amos_n_Andy/, 'The Amos ’n’ Andy Show', null],
  [/Andrews_Sisters_Show_-_1st_Show/, 'The Andrews Sisters Show', 'New Year’s Eve, with Bing Crosby'],
  [/Christmas_Sing_With_Bing/, 'Bing Crosby', 'A Christmas Sing with Bing'],
  [/Christmas_Show_From_San_Francisco/, 'The Bob Hope Show', 'Christmas Show from San Francisco'],
  [/Santa_Will_Not_Ride_Tonight/, 'The Fred Allen Show', 'Santa Will Not Ride Tonight, with Jack Benny'],
  [/Santa_Claus_Sits_Down/, 'The Fred Allen Show', 'Santa Claus Sits Down, with Risë Stevens'],
  [/Music_From_Hollywood_-_Hal_Kemp/, 'Music from Hollywood', 'Christmas Eve, with Hal Kemp and Alice Faye'],
  [/Suspense_-_Christmas_For_Carole/, 'Suspense', 'Christmas for Carole'],
  [/Suspense_-_Back_For_Christmas_Peter_Lorre/, 'Suspense', 'Back for Christmas, with Peter Lorre'],
  [/Suspense_-_Double_Entry/, 'Suspense', 'Double Entry'],
  [/Candy_Matson/, 'Candy Matson', null],
  [/Coronet_Little_Show_-_The_Gift_Of_The_Magi/, 'The Coronet Little Show', 'The Gift of the Magi'],
  [/Greatest_Story_Ever_Told_Maybe/, 'The Greatest Story Ever Told', 'The Birth of Jesus'],
  [/Christmas_Seals_-_Fibber/, 'Fibber McGee and Molly', 'Christmas Seals'],
  [/A_Christmas_For_Eve/, 'Special Broadcast', 'A Christmas for Eve, with Laraine Day'],
  [/Exploring_The_Unknown_-_Chuckle/, 'Exploring the Unknown', 'Chuckle Charlie and the Christmas Cloud'],
];
function parse500(name) {
  const m = name.replace(/\.mp3$/i, '').match(/^(\d{4}|19xx)-(?:\d\d|xx)-(?:\d\d|xx)(?:_and_\d+)?_(?:([A-Z][A-Z0-9]{1,5})_)?(.+)$/);
  if (!m) return null;
  let [show, title] = m[3].split('_-_');
  show = fixWords(show); title = title ? fixWords(title) : '';
  if (m[2] === 'FDR') { title = show; show = 'President Roosevelt'; }
  if (!title) { title = show; show = m[2] === 'SYN' || !m[2] ? 'Special Broadcast' : `${m[2]} Special`; }
  title = title.replace(/^FS /, '');
  for (const [re, alias] of SHOW_ALIAS) if (re.test(show)) { show = alias; break; }
  for (const [re, ss, tt] of FIX500) if (re.test(name)) { if (ss) show = ss; if (tt) title = tt; break; }
  return { s: show, t: title, y: /^\d{4}$/.test(m[1]) ? +m[1] : null };
}
// "Christmas Mysteries" names are all over the place, so the few files used are described here
const MYST = {
  'Let George Do It 50-12-25_Santa Claus on Glass.mp3': ['Let George Do It', 'Santa Claus on Glass', 1950],
  'Let George Do It 51-12-25_Christmas Letter.mp3': ['Let George Do It', 'Christmas Letter', 1951],
  'FatMan_xxxxxx_MurderSendsAChristmasCard.mp3': ['The Fat Man', 'Murder Sends a Christmas Card', null],
  'NeroWolfe_xx12xx_SlaughteredSantas.mp3': ['The New Adventures of Nero Wolfe', 'Slaughtered Santas', 1950],
  'PhiloVance_xxxxxx_MistletoeMurderCase.mp3': ['Philo Vance', 'The Mistletoe Murder Case', null],
  'BostonBlackie_xxxxxx_SantaAndTheStolenRings.mp3': ['Boston Blackie', 'Santa and the Stolen Rings', null],
  'DamonRunyonTheater_49-03-13 DancingDansChristmas.mp3': ['Damon Runyon Theater', 'Dancing Dan’s Christmas', 1949],
  'Mystery Is My Hobby 471225 131 Boston For Christmas.mp3': ['Mystery Is My Hobby', 'Boston for Christmas', 1947],
  'LightsOut_371222_ChristmasStory.mp3': ['Lights Out', 'Christmas Story', 1937],
  'DarkFantasy_411226_HouseOfBread.mp3': ['Dark Fantasy', 'House of Bread', 1941],
  'Escape_501224_TheCave.mp3': ['Escape', 'The Cave', 1950],
  'Escape_471224_BackForChristmas.mp3': ['Escape', 'Back for Christmas', 1947],
  'Escape_501231_ManWhoCouldWorkMiracles.mp3': ['Escape', 'The Man Who Could Work Miracles', 1950],
  'Escape_521221_TheManWhoLikedDickens.mp3': ['Escape', 'The Man Who Liked Dickens', 1952],
  'MysteriousTraveler_511225_ChristmasStory.mp3': ['The Mysterious Traveler', 'Christmas Story', 1951],
  'zSuspense 570113 681 Russian New Year.mp3': ['Suspense', 'Russian New Year', 1957],
  'z581228_32nd_Of_December.mp3': ['Suspense', 'The 32nd of December', 1958],
  'z611231_Old_Man.mp3': ['Suspense', 'Old Man', 1961],
  'The_Blue_Carbuncle_1948_32kb.mp3': ['Sherlock Holmes', 'The Blue Carbuncle', 1948],
  'The_Blue_Carbuncle_1954_32kb.mp3': ['Sherlock Holmes', 'The Blue Carbuncle', 1954],
};
OPTS['500OTRChristmasShows'] = { min: 10 * 60, max: 135 * 60, parse: parse500 };
OPTS.ChristmasMysteriesCollection = { min: 10 * 60, parse: (n) => MYST[n] && { s: MYST[n][0], t: MYST[n][1], y: MYST[n][2] } };
OPTS.CinnamonBear = { ordered: true, min: 10 * 60, parse: (n) => { const m = n.match(/^Cinnamon Bear (\d{4})-\d\d-\d\d -? ?(\d+)\) (.+)\.mp3$/i); return m && { s: 'The Cinnamon Bear', t: `Chapter ${+m[2]}: ${m[3]}`, y: +m[1] }; } };
OPTS.christmasshortworks2022_2212_librivox = { ...LV, min: 5 * 60 };

// chapter titles missing or garbled in the archive.org metadata
OPTS.hound_baskervilles_librivox.titles = ['Mr. Sherlock Holmes', 'The Curse of the Baskervilles', 'The Problem', 'Sir Henry Baskerville', 'Three Broken Threads', 'Baskerville Hall', 'The Stapletons of Merripit House', 'First Report of Dr. Watson', 'Second Report of Dr. Watson', 'Extract from the Diary of Dr. Watson', 'The Man on the Tor', 'Death on the Moor', 'Fixing the Nets', 'The Hound of the Baskervilles', 'A Retrospection'];
OPTS.alice_in_wonderland_librivox.titles = ['Down the Rabbit-Hole', 'The Pool of Tears', 'A Caucus-Race and a Long Tale', 'The Rabbit Sends in a Little Bill', 'Advice from a Caterpillar', 'Pig and Pepper', 'A Mad Tea-Party', 'The Queen’s Croquet-Ground', 'The Mock Turtle’s Story', 'The Lobster Quadrille', 'Who Stole the Tarts?', 'Alice’s Evidence'];

OPTS.christmascarol_librivox.titles = ['Stave One: Marley’s Ghost', 'Stave Two: The First of the Three Spirits', 'Stave Three: The Second of the Three Spirits', 'Stave Four: The Last of the Spirits', 'Stave Five: The End of It'];
OPTS.nightbeforechristmas_librivox.titles = ['’Twas the Night Before Christmas'];

// Holiday lineups (and the printed Radio Guide) read better without archive notes in the titles.
function tidySpecialTitle(t) {
  return t.replace(/\s*\((?:\d\d-\d\d-\d\d|AFRS[^)]*|reused script)\)|\s+noise reduction$/gi, '')
    .replace(/^Guests? [^-]+ - (.)/, (m, c) => c.toUpperCase()).replace(/Christmas Caro$/, 'Christmas Carol').replace(/\bChildrens\b/, 'Children’s')
    .replace(/Off The Sicily Islands/i, 'off the Scilly Isles');
}

const SMALL = new Set(['a', 'an', 'and', 'at', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with']);
function tidyTitle(t) {
  if (t === t.toUpperCase() && /[A-Z]/.test(t)) {                    // ALL CAPS chapter headings
    t = t.toLowerCase().split(' ').map((w, i) => (i && SMALL.has(w) ? w : w.replace(/(^|-)[a-z]/g, (c) => c.toUpperCase()))).join(' ');
  }
  t = t.replace(/\s*\((?:dramati[sz]ed|adapted|adapt|adpt|read|abridged|adaptation)[^)]*\)\s*$/i, '').replace(/^Introduct Ion$/i, 'Introduction').replace(/\s+#\d+$/, '');
  const fables = t.match(/^Fables? [\d-]+:\s*(.+)$/);                // "Fables 93-96: A; B; C; D" -> "A, and 3 more fables"
  if (fables) { const list = fables[1].split(';').map((x) => x.trim()); t = list[0] + (list.length > 1 ? `, and ${list.length - 1} more fable${list.length > 2 ? 's' : ''}` : ''); }
  return t;
}

// ---------- the stations ----------
// kc = position on the dial (AM band, 540-1600 kc). Keep them ~85 kc apart.
// Ray Bradbury radio adaptations, merged into one pool
const BRADBURY = ['Bradbury_On_Radio', 'RayBradbury_TalesBizarre', '09-bradbury-13-the-man', 'BBC_Bradbury'];

const CHANNELS = [
  { id: 'mystery', name: 'Mystery Theater', short: 'MYSTERY', kc: 600, blurb: 'Suspense, whodunits and things that go bump.', count: 48,
    sources: ['OTRR_Suspense_Singles', 'OTRR_Inner_Sanctum_Mysteries_Singles', 'OTRR_Whistler_Singles', 'OTRR_Mysterious_Traveler_Singles', 'cbsrmt-74-02-08-33-conspiracy-to-defraud'] },
  { id: 'shadow', name: 'The Shadow Knows', short: 'SHADOW', kc: 671, blurb: 'Who knows what evil lurks in the hearts of men? The Shadow knows.', count: 48,
    sources: [SHADOW] },
  { id: 'sherlock', name: 'Baker Street Radio', short: 'HOLMES', kc: 741, blurb: 'The world’s only consulting detective, on the air and on the page.', count: 60,
    sources: ['sherlockholmes_otr', 'HQSherlockConwayTCS', ['tcssherlockholmesjohnstanleyhq', 'tcssherlockholmesjohnstanleyhq2'], 'hound_baskervilles_librivox'] },
  { id: 'scifi', name: 'Rocket Radio', short: 'SCI-FI', kc: 812, blurb: 'Tomorrow, as imagined yesterday.', count: 48,
    sources: ['OTRR_X_Minus_One_Singles', 'OTRR_Dimension_X_Singles', 'OTRR_Dark_Fantasy_Singles', 'Mindwebs_230', BRADBURY] },
  { id: 'crime', name: 'Crime Beat', short: 'CRIME', kc: 882, blurb: 'Badges, gumshoes and private eyes.', count: 48,
    sources: ['OTRR_Dragnet_Singles', 'OTRR_YoursTrulyJohnnyDollar_Singles', 'OTRR_Philip_Marlowe_Singles', 'OTRR_Sam_Spade_Singles', 'OTRR_Richard_Diamond_Private_Detective_Singles', 'NightBeataccurate', 'TheSaintVincentPriceOTR'] },
  { id: 'spies', name: 'Spies & Lawmen', short: 'SPIES', kc: 953, blurb: 'G-men, secret agents and the DA’s office.',
    sources: ['OTRR_Counterspy_Singles', 'OTRR_Man_Called_X_Singles', 'Otrr_Dangerous_Assignment_Singles', 'OTRR_This_Is_Your_FBI_Singles', 'OTRR_Mr_District_Attorney_Singles', 'OTRR_Cloak_and_Dagger_Singles'] },
  { id: 'adventure', name: 'Adventure Hour', short: 'ADVENTURE', kc: 1024, blurb: 'Mounties, rocket rangers and daring escapes.', count: 48,
    sources: ['OTRR_Challenge_of_the_Yukon_Singles', 'OTRR_Space_Patrol_Singles', 'OTRR_Ranger_Bill_Singles', 'OTRR_High_Adventure_Singles', 'OTRR_Escape_Singles', 'TheAdventuresOfSuperman_201805'] },
  { id: 'western', name: 'Western Trail', short: 'WESTERN', kc: 1094, blurb: 'Marshals, outlaws and wide-open spaces.',
    sources: ['OTRR_Gunsmoke_Singles', 'OTRR_LoneRanger_Singles', 'OTRR_The_Six_Shooter_Singles', 'OTRR_Fort_Laramie_Singles', 'OTRR_Have_Gun_Singles'] },
  { id: 'comedy', name: 'Laugh Parade', short: 'COMEDY', kc: 1165, blurb: 'Variety, sitcoms and wisecracks.',
    sources: ['OTRR_Jack_Benny_Singles_1949-1950', 'Otrr_The_Great_Gildersleeve_Singles', 'OTRR_Harris_Faye_Singles', 'The_Bob_Hope_Program'] },
  { id: 'sitcom', name: 'Sitcom Row', short: 'SITCOMS', kc: 1235, blurb: 'Schoolteachers, taverns and family dinners.',
    sources: ['OTRR_Our_Miss_Brooks_Singles', 'OTRR_My_Friend_Irma_Singles', 'OTRR_Duffys_Tavern_Singles', 'OTRR_Life_with_Luigi_Singles', 'OTRR_Father_Knows_Best_Singles', 'OTRR_Abbott_Costello_Singles'] },
  { id: 'variety', name: 'Showtime Variety', short: 'VARIETY', kc: 1306, blurb: 'Musicals, sketches and a little Borge.',
    sources: ['OTRR_Railroad_Hour_Singles', 'OTRR_Danny_Kaye_Singles', 'OTRR_Alka_Seltzer_Time_Singles', 'OTRR_Mel_Blanc_Singles', 'OTRR_Shell_Chateau_Singles', 'OTRR_Victor_Borge_Collection_Singles', 'OTRR_Day_in_the_Life_of_Dennis_Day_Singles'] },
  { id: 'playhouse', name: 'Radio Playhouse', short: 'PLAYHOUSE', kc: 1377, blurb: 'Hollywood stars and great stories, live.',
    sources: ['OTRR_Lux_Radio_Theater_Singles', 'OTRR_Cavalcade_of_America_Singles', 'OTRR_Broadway_Is_My_Beat_Singles', 'OTRR_Family_Theater_Singles'] },
  { id: 'history', name: 'The Home Front', short: 'HISTORY', kc: 1447, blurb: 'Wartime dispatches and stories from American history.',
    sources: ['OTRR_Words_At_War_Singles', 'OTRR_Pacific_Story_Singles', 'OTRR_Proudly_We_Hail_Singles', 'OTRR_Destination_Freedom_Singles', 'OTRR_American_History_Singles', 'OTRR_Sound_of_War_Singles', 'OTRR_Big_Story_Singles'] },
  { id: 'chills', name: 'Chiller Hour', short: 'CHILLS', kc: 1518, blurb: 'Best enjoyed with the lights down low.', count: 54,
    sources: ['OTRR_Sealed_Book_Singles', 'OTRR_Weird_Circle_Singles', 'OTRR_Black_Museum_Singles', 'OTRR_Escape_Singles', 'LightsOutoldTimeRadio', 'Quiet_Please', 'OTRR_Inner_Sanctum_Mysteries_Singles', 'OTRR_Suspense_Singles', 'CBC_NightfallOTR', 'price-of-fearUPGRADES'] },
  // Bedtime: short tales in random order, plus three books read a chapter at a time, in order,
  // across the loop (a source listed as an array is merged into one pool).
  { id: 'bedtime', name: 'Bedtime Stories', short: 'BEDTIME', kc: 1588, blurb: 'Fairy tales and gentle stories, read aloud. Pair with the sleep timer.', count: 108,
    sources: ['grimms_english_librivox', 'andersens_fairytales_librivox', 'english_fairy_tales_joy_librivox', 'aesopforchildren_1308_librivox', 'just_so_stories', 'potter_treasury_librivox',
      'winniethepooh_2201_librivox', 'wind_in_the_willows_solo', 'alice_in_wonderland_librivox'] },
];

// ---------- scheduled specials ----------
// A special takes over one station during a window of the listener's LOCAL time, then the
// station returns to its normal loop. Rule types:
//   { type: 'weekly',   days: [0], from: '20:00', to: '23:00' }   days: 0 = Sunday ... 6 = Saturday
//   { type: 'range',    from: '10-25', to: '10-31' }              every year, whole days, inclusive
//   { type: 'friday13' }                                          every Friday the 13th, all day
// `filter` (regex, case-insensitive) keeps only episodes whose title/file name match.
const XMAS = 'christmas|xmas|santa claus|\\bsanta(?! ?an)|noel|yule|scrooge|nativity|new year|mistletoe|holiday (?:inn|affair|story)';
const NOT_XMAS = 'in july|santa an|death takes a holiday';           // matched by the words above but not about Christmas
const NEWYEAR = 'new year|goodbye 19|auld lang';
// hand-picked files from the big holiday collections (matched against the file name)
const X = (match) => ({ item: '500OTRChristmasShows', match });
const M = (match) => ({ item: 'ChristmasMysteriesCollection', match });
const SCARY = 'ghost|haunt|horror|halloween|witch|vampire|werewolf|monster|zombie|graveyard|skeleton|coffin|corpse|terror|spook|devil|curse|mummy|grave|dead|doom|nightmare|scream|bones';
const SPECIALS = [
  // holidays first: they win over weekly slots
  { id: 'fri13', title: 'Friday the 13th Fright Night', blurb: 'All day long. Don’t listen alone.', rule: { type: 'friday13' }, channel: 'chills', filter: SCARY, count: 20,
    sources: ['OTRR_Escape_Singles', 'OTRR_Weird_Circle_Singles', 'OTRR_Sealed_Book_Singles', 'OTRR_Suspense_Singles', 'OTRR_Inner_Sanctum_Mysteries_Singles', 'OTRR_Whistler_Singles', 'OTRR_Mysterious_Traveler_Singles', 'cbsrmt-74-02-08-33-conspiracy-to-defraud', 'CBC_NightfallOTR', 'price-of-fearUPGRADES', 'LightsOutoldTimeRadio', 'Quiet_Please', 'OTRR_Dark_Fantasy_Singles'] },
  { id: 'halloween', title: 'Halloween Week of Horrors', blurb: 'Seven nights of the spookiest broadcasts on the dial.', rule: { type: 'range', from: '10-25', to: '10-31' }, channel: 'chills', filter: SCARY, count: 24,
    sources: ['OTRR_Escape_Singles', 'OTRR_Weird_Circle_Singles', 'OTRR_Sealed_Book_Singles', 'LightsOutoldTimeRadio', 'Quiet_Please', 'OTRR_Dark_Fantasy_Singles', 'OTRR_Suspense_Singles', 'CBC_NightfallOTR', 'price-of-fearUPGRADES'] },
  { id: 'halloween-mystery', title: 'Halloween Week of Horrors', blurb: 'Seven nights of Inner Sanctum and Suspense at their creepiest.', rule: { type: 'range', from: '10-25', to: '10-31' }, channel: 'mystery', filter: SCARY, count: 24,
    sources: ['OTRR_Inner_Sanctum_Mysteries_Singles', 'OTRR_Suspense_Singles', 'OTRR_Whistler_Singles', 'OTRR_Mysterious_Traveler_Singles', 'cbsrmt-74-02-08-33-conspiracy-to-defraud'] },
  { id: 'fri13-shadow', title: 'Friday the 13th: The Shadow Knows', blurb: 'The Shadow’s most sinister cases, all day.', rule: { type: 'friday13' }, channel: 'shadow', filter: SCARY, count: 20,
    sources: [SHADOW] },
  { id: 'shadow-halloween', title: 'The Shadow’s Halloween', blurb: 'A week of the Shadow’s darkest cases, October 25–31.', rule: { type: 'range', from: '10-25', to: '10-31' }, channel: 'shadow', filter: SCARY, count: 24,
    sources: [SHADOW] },
  // ---- the holidays, December 14 to January 1 (listed before the weekly slots so they win) ----
  // New Year's Eve and Day
  { id: 'nye-variety', title: 'New Year’s Eve Dance Party', blurb: 'Ring in the new year with the big bands, the Fred Waring glee club and the Armed Forces Radio dance party.', rule: { type: 'range', from: '12-31', to: '01-01' }, channel: 'variety', count: 12,
    sources: [X('New_Years_Eve_Radio_Dance_Party|Fred_Waring|Sealtest_Variety_Theater_-_New_Years|Bob_&_Ray_-_New_Years|Henry_Morgan_Show_-_New_Years|Philco_Radio_Hall_of_Fame_-_New_Years|Andrews_Sisters_Show_-_1st_Show|Philco_Radio_Time_-_Joe_Frisco')] },
  { id: 'nye-comedy', title: 'New Year’s on the Radio', blurb: 'Jack Benny says goodbye to 1938, Gildy goes to a costume ball, and Phil Harris swears off smoking.', rule: { type: 'range', from: '12-31', to: '01-01' }, channel: 'comedy', filter: NEWYEAR, count: 16,
    sources: [X('Goodbye_19|Eddie_Cantor_Show_New_Year|Harold_Peary_Show_-_New_Years|Henry_Morgan_Show_-_New_Years|1st_CBS_show'), 'OTRR_Harris_Faye_Singles', 'OTRR_Jack_Benny_Singles_1949-1950', 'Otrr_The_Great_Gildersleeve_Singles'] },
  { id: 'nye-sitcom', title: 'New Year’s on the Radio', blurb: 'Babysitting on New Year’s Eve, a New Year’s Eve ball, and resolutions nobody keeps.', rule: { type: 'range', from: '12-31', to: '01-01' }, channel: 'sitcom', filter: NEWYEAR, count: 14,
    sources: [X('Amos_n_Andy_Show_-_(Mr_1943|Jacksons_New|New_Years|Andys_New)|Our_Miss_Brooks_-_Babysitting'), 'OTRR_Our_Miss_Brooks_Singles', 'OTRR_Duffys_Tavern_Singles', 'OTRR_Abbott_Costello_Singles', 'OTRR_Father_Knows_Best_Singles', 'OTRR_Life_with_Luigi_Singles', 'OTRR_My_Friend_Irma_Singles'] },
  { id: 'nye-mystery', title: 'New Year’s Eve Mysteries', blurb: 'Rain on New Year’s Eve, a New Year’s nightmare, and the 32nd of December.', rule: { type: 'range', from: '12-31', to: '01-01' }, channel: 'mystery', count: 14,
    sources: [X('Rain_on_New_Years|Mysterious_Traveler_-_New_Years|Hot_New_Years|Suspense_Angel_of_Death|Resolution_1841|Scilly'), M('Russian New Year|32nd_Of_December|z611231_Old_Man|ManWhoCouldWorkMiracles')] },
  { id: 'nye-shadow', title: 'The Shadow: The Man Who Murdered Time', blurb: 'New Year’s Eve at eleven: the Shadow’s broadcast from New Year’s Day, 1939.', rule: { type: 'range', from: '12-31', to: '12-31', daily: { from: '23:00', to: '23:59' } }, channel: 'shadow', once: true, count: 1,
    sources: [X('The_Shadow_-_The_Man_Who_Murdered_Time')] },
  { id: 'year-in-review', title: 'The Year in Review', blurb: 'The networks look back: year-end round-ups from 1937 to 1954, between Christmas and New Year’s.', rule: { type: 'range', from: '12-27', to: '01-01' }, channel: 'history', count: 16,
    sources: [X('In_Review|Top_Stories_of_1945|1948_In_Review|Cavalcade_of_1948|Top_Tunes_Of_48|People_and_Events_of_1949|Anthology_1954|New_Year_War_News')] },

  // Christmas Eve and Christmas Day
  { id: 'xmas-eve-theater', title: 'Christmas Eve Radio Theater', blurb: 'The big ones: Welles and Barrymore’s A Christmas Carol, It’s a Wonderful Life, Miracle on 34th Street, The Bishop’s Wife.', rule: { type: 'range', from: '12-24', to: '12-25' }, channel: 'playhouse', count: 20,
    sources: [X('Campbell_Playhouse_-_A_Christmas_Carol|Its_a_Wonderful_Life|Miracle_on_34th_Street|The_Bishops_Wife|Holiday_Inn_Bing|Christmas_in_Connecticut|Norman_Corwin|Good_News_Of_1939_-_A_Christmas_Carol'),
      X('Lux_Radio_Theater_-_(Pinocchio|Wizard_of_Oz|Meet_Me_In)|Screen_Guild_Theater_-_(Blue_Bird|Snow_White|Juggler)|Room_For_A_Stranger|The_Happy_Prince|Miracle_in_Manhattan|Littlest_Angel|Other_Wise_Man')] },
  { id: 'xmas-eve-shadow', title: 'The Shadow’s Christmas Eve', blurb: 'Three Christmas cases, Christmas Eve at eight: “The Stockings Were Hung”, “Joey’s Christmas Story” and “The Gift of Murder”.', rule: { type: 'range', from: '12-24', to: '12-24', daily: { from: '20:00', to: '22:00' } }, channel: 'shadow', once: true, count: 3,
    sources: [X('The_Shadow_-_(The_Stockings|Joeys|The_Gift)')] },

  // the Christmas season, December 14-26
  { id: 'cinnamon-bear', title: 'The Cinnamon Bear', blurb: 'The 1937 Christmas serial, a few chapters every evening at six, in order, ending on Christmas night. Paddy O’Cinnamon and Judy and Jimmy hunt for the Silver Star.', rule: { type: 'range', from: '12-14', to: '12-25', daily: { from: '18:00', to: '19:00' } }, channel: 'bedtime', serial: true,
    sources: ['CinnamonBear'] },
  { id: 'xmas-bedtime', title: 'Christmas Bedtime Stories', blurb: '’Twas the Night Before Christmas, A Christmas Carol in five staves, The Gift of the Magi and more.', rule: { type: 'range', from: '12-14', to: '12-26' }, channel: 'bedtime', count: 16,
    sources: ['nightbeforechristmas_librivox', 'christmascarol_librivox', { item: 'christmasshortworks2022_2212_librivox', match: 'Animals|Bertie|Gift_of_the_Magi|Gift of the Magi|Hollow|Nicholas|Pebbly|Wolff|Virginia|Mrs_Brownlow|Brownlow|Wardle' }] },
  { id: 'xmas-variety', title: 'Christmas Music Hall', blurb: 'Bing Crosby’s Christmas shows, Glenn Miller, Command Performance and the Elgin holiday spectaculars.', rule: { type: 'range', from: '12-14', to: '12-26' }, channel: 'variety', count: 24,
    sources: [X('Kraft_Music_Hall_-_(Christmas|Fay_Bainter|Boris)|Bing_Crosby_Show_-_Christmas|Christmas_Sing_With_Bing|Glenn_Miller_AAF|Melody_Ranch_-_Christmas'),
      X('Command_Performance_-_Christmas|Elgin|Christmas_On_The_Blue|ABC_Christmas_Party|Philco_Radio_Time_-_Christmas|Sealtest_Variety_Theater_-_Christmas|Good_News_Of_1939_-_Christmas_Show|Christmas_In_America_-_Proctor|Music_From_Hollywood'),
      X('Bob_Hope_Show_-_(Christmas|From_Sawtelle)|Bob_Hope_Show_-_Christmas_Day|Christmas_Eve_At_The_Front|Fred_Allen_-_Santa|Jack_Benny_-_Christmas_Party')] },
  { id: 'xmas-chills', title: 'Ghost Stories for Christmas', blurb: 'The old tradition of a ghost story on a winter’s night: Lights Out, Escape, Dark Fantasy and three versions of Marley’s ghost.', rule: { type: 'range', from: '12-14', to: '12-26' }, channel: 'chills', filter: XMAS, exclude: NOT_XMAS, count: 20,
    sources: [X('Christmas_Eve_Ghost|Hallmark_Hall_of_Fame_-_A_Christmas_Carol|Radio_Mystery_Theater_-_A_Christmas_Carol|Mayor_Of_The_Town_-_A_Christmas_Carol|Chuckle_Charlie'),
      M('LightsOut_371222|DarkFantasy_411226|Escape_501224|Escape_471224|MysteriousTraveler_511225|ManWhoLikedDickens'),
      'OTRR_Weird_Circle_Singles', 'OTRR_Sealed_Book_Singles', 'OTRR_Escape_Singles', 'Quiet_Please', 'OTRR_Dark_Fantasy_Singles'] },
  { id: 'xmas-crime', title: 'A Merry Crime Beat', blurb: 'Dragnet’s “The Big Little Jesus”, Johnny Dollar plays Santa, and murder sends a Christmas card.', rule: { type: 'range', from: '12-14', to: '12-26' }, channel: 'crime', count: 20,
    sources: [X('Dragnet|Johnny_Dollar|Richard_Diamond|Casey_Crime_Photographer_-_(Christmas|The_Santa)|The_Saint_-_Nineteen|Saint_-_Santa|Boston_Blackie|Charlie_Chan|Nick_Carter|Tales_of_the_Texas_Rangers|Candy_Matson'),
      M('Let George Do It|FatMan|NeroWolfe|PhiloVance|DamonRunyon|Mystery Is My Hobby')] },
  { id: 'xmas-homefront', title: 'Christmas on the Home Front', blurb: 'FDR’s Christmas Eve fireside chat, the White House tree, Bob Hope at the front, and the Christmas news from the war years.', rule: { type: 'range', from: '12-14', to: '12-26' }, channel: 'history', count: 18,
    sources: [X('FDR_Fireside_Chat|White_House_Christmas_Tree_Ceremony|Christmas_Eve_At_The_Front|AFRS_Christmas_Show|Armed_Forces_Christmas_Package|BBC_Christmas\\.mp3|Eyes_Aloft|Ceiling_Unlimited_-_Christmas|World_News_Today|New_World_a_Coming|Stable_in_Bethlehem|Army_of_Stars'),
      X('Cavalcade_of_America_-_(America_for|A_Child|The_Story_Of_Christmas)|Greatest_Story_Ever_Told|Worlds_Great_Novels')] },
  { id: 'xmas-comedy', title: 'Christmas on the Radio', blurb: 'Jack Benny goes Christmas shopping (again), Fibber cuts his own tree, and Phil Harris hires a Santa.', rule: { type: 'range', from: '12-14', to: '12-26' }, channel: 'comedy', filter: XMAS, exclude: NOT_XMAS, count: 28,
    sources: ['Otrr_The_Great_Gildersleeve_Singles', 'OTRR_Harris_Faye_Singles', 'OTRR_Jack_Benny_Singles_1949-1950',
      X('Jack_Benny|Fibber_McGee|Burns_and_Allen|Fred_Allen_Show_-_Santa|Red_Skelton|Mel_Blanc|Lum_and_Abner|Henry_Morgan_Show_-_Christmas|Jimmy_Durante')] },
  { id: 'xmas-sitcom', title: 'Christmas on the Radio', blurb: 'Christmas parties, mixed-up presents and Luigi’s job as a department-store Santa.', rule: { type: 'range', from: '12-14', to: '12-26' }, channel: 'sitcom', filter: XMAS, exclude: NOT_XMAS, count: 24,
    sources: ['OTRR_Our_Miss_Brooks_Singles', 'OTRR_Duffys_Tavern_Singles', 'OTRR_Abbott_Costello_Singles', 'OTRR_Father_Knows_Best_Singles', 'OTRR_Life_with_Luigi_Singles', 'OTRR_My_Friend_Irma_Singles',
      X('Amos_n_Andy_Show_-_(Andy_Plays|The_Annual)|Life_of_Riley|My_Favorite_Husband|Duffys_Tavern|Harold_Peary_Show_-_Childrens|Magnificent_Montague')] },
  { id: 'xmas-playhouse', title: 'Christmas on the Radio', blurb: 'Holiday dramas from Lux, Cavalcade of America and Family Theater.', rule: { type: 'range', from: '12-14', to: '12-26' }, channel: 'playhouse', filter: XMAS, exclude: NOT_XMAS, count: 18,
    sources: ['OTRR_Lux_Radio_Theater_Singles', 'OTRR_Cavalcade_of_America_Singles', 'OTRR_Family_Theater_Singles', 'OTRR_Broadway_Is_My_Beat_Singles',
      X('Family_Theater|Radio_City_Playhouse_-_The_Night|Authors_Playhouse|Columbia_Workshop|Hallmark_Playhouse|Screen_Guild_Theater_-_(Juggler|Blue_Bird)|Coronet_Little_Show|A_Christmas_For_Eve')] },
  { id: 'xmas-mystery', title: 'Christmas on the Radio', blurb: 'Yuletide suspense: Peter Lorre is Back for Christmas, and a Korean Christmas Carol.', rule: { type: 'range', from: '12-14', to: '12-26' }, channel: 'mystery', filter: XMAS, exclude: NOT_XMAS, count: 14,
    sources: ['OTRR_Suspense_Singles', 'OTRR_Whistler_Singles', 'OTRR_Inner_Sanctum_Mysteries_Singles', X('Suspense_-_(Back|Christmas|Double)|Whistler_-_(Christmas|Delayed)')] },
  { id: 'xmas-western', title: 'Christmas on the Radio', blurb: 'Christmas on the frontier: Gunsmoke, the Lone Ranger and Britt Ponset’s Christmas Carol.', rule: { type: 'range', from: '12-14', to: '12-26' }, channel: 'western', filter: XMAS, exclude: NOT_XMAS, count: 16,
    sources: ['OTRR_Gunsmoke_Singles', 'OTRR_LoneRanger_Singles', 'OTRR_The_Six_Shooter_Singles',
      X('Gunsmoke_-_(Christmas|Kitty_Lost|Beekers)|Lone_Ranger|Have_Gun|Red_Ryder_-_Christmas|Challenge_of_the_Yukon')] },
  { id: 'sherlock-christmas', title: 'A Sherlock Holmes Christmas', blurb: 'The Blue Carbuncle and other yuletide cases.', rule: { type: 'range', from: '12-14', to: '12-26' }, channel: 'sherlock',
    filter: 'christmas|carol|carbuncle|yule|xmas|new year', count: 12,
    sources: ['SherlockHolmesChristmas', 'sherlockholmes_otr', 'HQSherlockConwayTCS', 'tcssherlockholmesjohnstanleyhq', 'tcssherlockholmesjohnstanleyhq2', M('Blue_Carbuncle')] },

  { id: 'july4', title: 'Fourth of July Celebration', blurb: 'Stories of liberty and the nation’s founding, July 1–4.', rule: { type: 'range', from: '07-01', to: '07-04' }, channel: 'history',
    filter: 'independence|liberty|revolution|patriot|declaration|1776|washington|jefferson|franklin|lincoln|freedom|constitution|america', count: 16,
    sources: ['OTRR_American_History_Singles', 'OTRR_Cavalcade_of_America_Singles', 'OTRR_Destination_Freedom_Singles', 'OTRR_Proudly_We_Hail_Singles'] },
  { id: 'veterans', title: 'Veterans Day Salute', blurb: 'Dispatches from the war years, November 9–11.', rule: { type: 'range', from: '11-09', to: '11-11' }, channel: 'history', count: 20,
    sources: ['OTRR_Words_At_War_Singles', 'OTRR_Sound_of_War_Singles', 'OTRR_Pacific_Story_Singles', 'OTRR_Proudly_We_Hail_Singles'] },
  { id: 'bradbury-week', title: 'Ray Bradbury Birthday Week', blurb: 'Stories by Ray Bradbury (born August 22, 1920) as adapted for radio, from 1946 to the 1990s.', rule: { type: 'range', from: '08-19', to: '08-25' }, channel: 'scifi', count: 36,
    sources: [BRADBURY] },
  // weekly appointment listening
  { id: 'hound-reading', title: 'Baker Street Book Club: The Hound of the Baskervilles', blurb: 'A complete reading, from the first knock at the door to the last chapter on the moor.', rule: { type: 'weekly', days: [5], from: '20:00', to: '02:00' }, channel: 'sherlock', count: 15,
    sources: ['hound_baskervilles_librivox'] },
  { id: 'creaking-door', title: 'CBS Radio Mystery Theater: the Creaking Door Hour', blurb: 'Every night at eleven: “Come in! Welcome. I’m E. G. Marshall…”', rule: { type: 'weekly', days: [0, 1, 2, 3, 4, 5, 6], from: '23:00', to: '00:00' }, channel: 'mystery', count: 6,
    sources: ['cbsrmt-74-02-08-33-conspiracy-to-defraud'] },
  { id: 'sunday-suspense', title: 'Sunday Night Suspense', blurb: 'An hour or three of radio’s most celebrated thriller series.', rule: { type: 'weekly', days: [0], from: '20:00', to: '23:00' }, channel: 'mystery', count: 8,
    sources: ['OTRR_Suspense_Singles'] },
  { id: 'sunday-benny', title: 'Sunday Night with Jack Benny', blurb: 'Jack, Mary, Rochester and the Phil Harris band.', rule: { type: 'weekly', days: [0], from: '19:00', to: '21:00' }, channel: 'comedy', count: 8,
    sources: ['OTRR_Jack_Benny_Singles_1949-1950', 'OTRR_Harris_Faye_Singles'] },
  { id: 'saturday-roundup', title: 'Saturday Night Roundup', blurb: 'Three hours of Dodge City with Matt Dillon.', rule: { type: 'weekly', days: [6], from: '19:00', to: '22:00' }, channel: 'western', count: 8,
    sources: ['OTRR_Gunsmoke_Singles'] },
  { id: 'saturday-serials', title: 'Saturday Morning Serials', blurb: 'Space cadets, Mounties and rangers, just like the old Saturday mornings.', rule: { type: 'weekly', days: [6], from: '09:00', to: '12:00' }, channel: 'adventure', count: 8,
    sources: ['OTRR_Space_Patrol_Singles', 'OTRR_Challenge_of_the_Yukon_Singles', 'OTRR_Ranger_Bill_Singles'] },
];

// ---------- helpers ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJSON(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': 'otr-radio-prototype/0.1' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (i === tries - 1) throw err;
      await sleep(800 * (i + 1));
    }
  }
}

function hash(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function parseYear(...strings) {
  for (const s of strings) {
    if (!s) continue;
    const m4 = s.match(/(?:^|[^\d])(19[2-9]\d)[-_.](\d{2})[-_.](\d{2})(?!\d)/);
    if (m4) return +m4[1];
    const m = s.match(/(?:^|[^\d])(\d{2})[-_.](\d{2})[-_.](\d{2})(?!\d)/) || s.match(/(?:^|[^\d])(\d{2})(\d{2})(\d{2})(?:[^\d]|$)/);
    if (m) {
      const yy = +m[1], mm = +m[2], dd = +m[3];
      if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) return 1900 + yy;
    }
    const y4 = s.match(/\b(19[2-9]\d)\b/);
    if (y4) return +y4[1];
  }
  return null;
}

function cleanTitle(raw, show) {
  let t = raw.replace(/\.mp3$/i, '').replace(/_/g, ' ');
  t = t.replace(/\s*\(\d+-\d+\)[\s\d]*\d+m\d+s\s*$/i, '');            // "(128-44) 28390 29m37s"
  const showWords = show.replace(/^the\s+/i, '').replace(/[’']/g, '').replace(/[^\w\s]/g, ' ').split(/\s+/).filter(Boolean);
  // strip a leading show name (full or partial), then dates / episode numbers
  let prev;
  do {
    prev = t;
    t = t.trim();
    const lead = t.replace(/^the\s+/i, '');
    for (let n = showWords.length; n >= Math.min(2, showWords.length); n--) {
      const re = new RegExp('^' + showWords.slice(0, n).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\W*') + '\\b[\\s\\-–:]*', 'i');
      if (re.test(lead)) { t = lead.replace(re, ''); break; }
    }
    t = t.replace(/^[A-Za-z]{2,6}\s+(?=\d{2,4}[-.]\d{2}[-.]\d{2}|\d{6}\b)/, '');            // "JB 1949-10-23", "CALV 360101"
    t = t.replace(/^[\s\-–:]*(\d{4}[-.]\d{2}[-.]\d{2}|(?:\d{2}|xx)[-.](?:\d{2}|xx)[-.](?:\d{2}|xx)|\d{6}|\dx-xx-xx)\b[\s\-–:]*/i, '');
    t = t.replace(/^[\s\-–:]*ep\s*\d+\b[\s\-–:]*/i, '');
    t = t.replace(/^[\s\-–:]*\(?#?(?:\d{1,4}|x{1,4})\)?(?=\s|$)[\s\-–:]*/i, '');
    t = t.replace(/^[\s\-–:]*\d{2,3}\s+(?:[A-Z]{3,5}\s+)?(?=[A-Z])/, '');          // leftover episode no. / code ("038 TCOT ")
    t = t.replace(/^(\s*\[[^\]]*\]\s*)/, '');
  } while (t !== prev);
  t = t.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\s{2,}/g, ' ').replace(/^[\s\-–:.,]+|[\s\-–:.,]+$/g, '');
  return t;
}

const rawName = (f) => `${f.name} ${f.title || ''}`;

// archive.org "length" is seconds ("1763.9") or clock time ("65:06", "1:05:06")
const secs = (v) => {
  if (v == null || v === '') return NaN;
  const parts = String(v).split(':').map(parseFloat);
  return parts.some(Number.isNaN) ? NaN : parts.reduce((acc, x) => acc * 60 + x, 0);
};
const rank = (f) => (/64kbps/i.test(f.format || '') ? 0 : 1);        // speech: the small 64 kbps copy is plenty

async function loadSource(src) {
  const o = OPTS[src.item] || {};
  const min = o.min ?? MIN_SECONDS, max = o.max ?? MAX_SECONDS;
  const meta = await getJSON(`https://archive.org/metadata/${encodeURIComponent(src.item)}`);
  const byBase = new Map();                                              // one file per recording
  for (const f of meta.files || []) {
    if (!/\.mp3$/i.test(f.name || '') || !/mp3/i.test(f.format || '')) continue;
    if (o.exclude && o.exclude.test(rawName(f))) continue;
    const dur = secs(f.length);
    if (!(dur >= min && dur <= max)) continue;
    const base = f.name.replace(/\.mp3$/i, '').toLowerCase().replace(/[_-]?64kb$/, '');
    if (/\(\d+(st|nd|rd|th) of \d+\)|\bep\.? ?\d+ \(/i.test(rawName(f))) continue;   // serialized chapters
    if (/\b(act|part)[ _-]*\d\b|promo|trailer|\bintro\b|outtake|commercials?\b/i.test(base) && !o.ordered) continue;
    const prev = byBase.get(base);
    if (!prev || rank(f) < rank(prev.f)) byBase.set(base, { f, dur });
  }
  let files = [...byBase.values()];
  if (o.ordered) files.sort((x, y) => x.f.name.localeCompare(y.f.name, undefined, { numeric: true }));
  if (o.take) files = files.slice(0, o.take);
  const seenTitle = new Set(), eps = [];
  for (const [idx, { f, dur }] of files.entries()) {
    if (o.parse) {                                                       // the file name says it all
      const p = o.parse(f.name);
      if (!p) continue;
      const ep = { t: p.t, s: p.s, d: Math.round(dur), i: src.item, f: f.name, y: p.y };
      if (o.note) ep.n = o.note;
      eps.push(ep);
      continue;
    }
    const rawTitle = f.title || f.name;
    let title = cleanTitle(f.title || '', src.show);
    if (!title || title.toLowerCase() === src.show.toLowerCase()) title = cleanTitle(f.name, src.show);
    if (!title) title = f.name.replace(/\.mp3$/i, '').replace(/_/g, ' ');
    if (o.titles && o.titles[idx]) title = o.titles[idx];
    title = tidyTitle(title);
    const y = o.noYear ? null : parseYear(f.name, rawTitle);
    const key = `${y}|${title.toLowerCase()}`;
    if (seenTitle.has(key)) continue;                                    // same episode uploaded twice
    seenTitle.add(key);
    const show = (o.showRe && (f.name.match(o.showRe) || [])[1]) || src.show;
    const ep = { t: title, s: show, d: Math.round(dur), i: src.item, f: f.name, y };
    if (o.note) ep.n = o.note;
    eps.push(ep);
  }
  return eps;
}

// ---------- main ----------
const cache = new Map();
async function episodesOf(item) {
  if (!cache.has(item)) {
    const show = SHOWS[item];
    if (!show) throw new Error(`no show name for ${item} (add it to SHOWS)`);
    try { const eps = await loadSource({ item, show }); cache.set(item, eps); if (OPTS[item]) console.log(`  · ${item}: ${eps.length} files, ${(eps.reduce((n, e) => n + e.d, 0) / 3600).toFixed(1)} h`); }
    catch (err) { console.warn(`  ! ${item}: ${err.message} (skipped)`); cache.set(item, []); }
  }
  return cache.get(item);
}

// A source entry is an item id, or an array of ids merged into one pool. Pools of
// ordered items (books) keep their chapter order; everything else is shuffled.
// A special's source can also be { item, match } to hand-pick files from a big collection by file name.
async function poolFor(entry, rand, re, exclude) {
  if (entry && entry.item) {
    const pick = new RegExp(entry.match, 'i');
    let eps = (await episodesOf(entry.item)).filter((e) => pick.test(e.f));
    if (exclude) eps = eps.filter((e) => !exclude.test(`${e.t} ${e.f}`));
    return OPTS[entry.item] && OPTS[entry.item].ordered ? eps : shuffle(eps, rand);
  }
  const items = Array.isArray(entry) ? entry : [entry];
  let eps = [];
  for (const item of items) eps = eps.concat(await episodesOf(item));
  if (re) eps = eps.filter((e) => re.test(`${e.t} ${e.f}`));
  if (exclude) eps = eps.filter((e) => !exclude.test(`${e.t} ${e.f}`));
  if (!items.every((i) => OPTS[i] && OPTS[i].ordered)) return shuffle(eps, rand);
  const run = items.length === 1 && OPTS[items[0]].run;                   // a few consecutive chapters of a long serial
  if (run && eps.length > run) {
    const rs = OPTS[items[0]].runStart;                                   // begin at the start of a serial, not mid-story
    const starts = eps.map((e, i) => (i <= eps.length - run && (!rs || rs.test(`${e.t} ${e.f}`)) ? i : -1)).filter((i) => i >= 0);
    const start = starts.length ? starts[Math.floor(rand() * starts.length)] : 0;
    return eps.slice(start, start + run);
  }
  return eps;
}

function interleave(pools, count, byTitle = false) {
  const lineup = [], used = new Set();
  const norm = (e) => `${e.s}|${e.t}`.toLowerCase().replace(/\(.*?\)|[^a-z0-9|]+/g, '');
  for (let round = 0; lineup.length < count; round++) {
    let added = false;
    for (const pool of pools) {
      if (round < pool.length && lineup.length < count) {
        const e = pool[round], key = `${e.i}|${e.f}`;
        if (used.has(key) || (byTitle && used.has(norm(e)))) continue;    // the same recording (or episode) can't air twice in one lineup
        used.add(key); if (byTitle) used.add(norm(e)); lineup.push(e); added = true;
      }
    }
    if (!added) break;
  }
  return lineup;
}

async function main() {
  const channels = [];
  for (const ch of CHANNELS) {
    const rand = mulberry32(hash(ch.id));
    const pools = [];
    for (const entry of ch.sources) {
      const pool = await poolFor(entry, rand);
      if (pool.length) pools.push(pool);
    }
    if (!pools.length) throw new Error(`channel ${ch.id} has no episodes`);
    const lineup = interleave(pools, ch.count || EPISODES_PER_CHANNEL);
    const total = lineup.reduce((n, e) => n + e.d, 0);
    console.log(`→ ${ch.name.padEnd(18)} ${String(lineup.length).padStart(2)} episodes from ${pools.length} shows, ${(total / 3600).toFixed(1)} h loop`);
    channels.push({
      id: ch.id, name: ch.name, short: ch.short, kc: ch.kc, blurb: ch.blurb,
      epoch: hash('epoch:' + ch.id) % 86400 * 1000 + Date.UTC(2024, 0, 1), // keeps channels out of lock-step
      episodes: lineup,
    });
  }

  const specials = [];
  for (const sp of SPECIALS) {
    if (!channels.some((c) => c.id === sp.channel)) { console.warn(`  ! special ${sp.id}: unknown channel ${sp.channel}`); continue; }
    const rand = mulberry32(hash('special:' + sp.id));
    const re = sp.filter ? new RegExp(sp.filter, 'i') : null, ex = sp.exclude ? new RegExp(sp.exclude, 'i') : null;
    const pools = [];
    for (const entry of sp.sources) {
      const pool = await poolFor(entry, rand, re, ex);
      if (pool.length) pools.push(pool);
    }
    const lineup = sp.serial ? pools.flat() : interleave(pools, sp.count || 12, true);
    if (lineup.length < (sp.once ? 1 : 3)) { console.warn(`  ! special ${sp.id}: only ${lineup.length} episodes found, skipped`); continue; }
    console.log(`★ ${sp.id.padEnd(18)} on ${sp.channel.padEnd(9)} ${String(lineup.length).padStart(2)} episodes, ${(lineup.reduce((n, e) => n + e.d, 0) / 3600).toFixed(1)} h`);
    const out = { id: sp.id, title: sp.title, blurb: sp.blurb, channel: sp.channel, rule: sp.rule, episodes: lineup.map((e) => ({ ...e, t: tidySpecialTitle(e.t) })) };
    if (sp.once) out.once = true;
    if (sp.serial) {                                                     // spread the chapters, in order, over the nights of the range
      const [m1, d1] = sp.rule.from.split('-').map(Number), [m2, d2] = sp.rule.to.split('-').map(Number);
      const n = Math.round((Date.UTC(2001, m2 - 1, d2) - Date.UTC(2001, m1 - 1, d1)) / 864e5) + 1;
      out.nights = [];
      for (let k = 0, at = 0; k < n; k++) { const c = Math.round(((k + 1) * lineup.length) / n) - Math.round((k * lineup.length) / n); out.nights.push([at, c]); at += c; }
    }
    specials.push(out);
  }

  await mkdir(dirname(OUT), { recursive: true });
  const payload = JSON.stringify({ built: new Date().toISOString(), channels, specials });
  await writeFile(OUT, payload);
  await writeFile(OUT.replace(/\.json$/, '.js'), `window.OTR_CHANNELS = ${payload};\n`);   // lets index.html work from file://
  console.log(`\nWrote ${OUT} (+ .js)`);
}

main().catch((err) => { console.error(err); process.exit(1); });

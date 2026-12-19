import { FranchiseOwner, LeagueState, MediaPersonalityProfile } from './types';

// ============================================================================
// SINGLE SOURCE OF TRUTH: LEAGUE_MEDIA_ROSTER (SYNCED ACROSS NEWS & MEDIA)
// ============================================================================

export type MediaRosterCategory =
  | 'BEAT_PRINT'
  | 'RADIO'
  | 'NATIONAL_INSIDER'
  | 'TV_BOOTH';

export interface CanonicalMediaPersona extends MediaPersonalityProfile {
  category: MediaRosterCategory;
  cityAbbr?: string;
  isLocalUserBeat?: boolean;
}

export interface CityMediaOutletProfile {
  paperName: string;
  beatWriter: string;
  radioStation: string;
  radioHost: string;
}

export const CITY_MEDIA_DIRECTORY: Record<string, CityMediaOutletProfile> = {
  NYE: {
    paperName: 'New York Gotham Post',
    beatWriter: 'Derrick Castellano',
    radioStation: 'Gotham Sports 101.9 WFGM',
    radioHost: 'Sander "Mad Dog" Harris',
  },
  BOS: {
    paperName: 'Boston Harbor Globe',
    beatWriter: 'Maeve Sullivan',
    radioStation: 'Boston 98.5 The Hub Sports',
    radioHost: 'Tommy "Southie" Callahan',
  },
  MIA: {
    paperName: 'Miami Biscayne Herald',
    beatWriter: 'Carlos Delgado-Ruiz',
    radioStation: 'Miami 560 The Reef Sports',
    radioHost: 'Rico "305" Mendoza',
  },
  BUF: {
    paperName: 'Buffalo Niagara Dispatch',
    beatWriter: 'Hannah Kowalski',
    radioStation: 'Buffalo 550 WGR-Lake Sports',
    radioHost: 'Sal "Blizzard" Caputo',
  },
  PIT: {
    paperName: 'Pittsburgh Iron Gazette',
    beatWriter: 'Gabe Novak',
    radioStation: 'Pittsburgh 93.7 The Foundry',
    radioHost: 'Big Lou Marchetti',
  },
  BAL: {
    paperName: 'Baltimore Harbor Sun',
    beatWriter: 'Nadia Brooks',
    radioStation: 'Baltimore 105.7 The Bay',
    radioHost: 'Dante "Charm City" Pierce',
  },
  CLE: {
    paperName: 'Cleveland Cuyahoga Plain Press',
    beatWriter: 'Trevor Halvorsen',
    radioStation: 'Cleveland 850 Lake Erie Talk',
    radioHost: 'Marty "Dawg Pound" Kozak',
  },
  CIN: {
    paperName: 'Cincinnati Metro Dispatch',
    beatWriter: 'Claire Montgomery',
    radioStation: 'Cincinnati 1530 The Crown',
    radioHost: 'Bo "Queen City" Whitaker',
  },
  HOU: {
    paperName: 'Houston Bayou Chronicle',
    beatWriter: 'Devon Morales',
    radioStation: 'Houston 610 Space City Radio',
    radioHost: 'Lamar "Launchpad" Gaines',
  },
  JAX: {
    paperName: 'Jacksonville St. Johns Times',
    beatWriter: 'Rachel Pittman',
    radioStation: 'Jacksonville 1010 Riverfront',
    radioHost: 'Buck "First Coast" Dawson',
  },
  NSH: {
    paperName: 'Nashville Cumberland Banner',
    beatWriter: 'Caleb Thornton',
    radioStation: 'Nashville 104.5 The Zone',
    radioHost: 'Wyatt "Music Row" Mercer',
  },
  IND: {
    paperName: 'Indianapolis Circle City Star',
    beatWriter: 'Lauren Hendricks',
    radioStation: 'Indianapolis 107.5 The Track',
    radioHost: 'Greg "Brickyard" Doyle',
  },
  KCA: {
    paperName: 'Kansas City Heartland Star',
    beatWriter: 'Micah Ellison',
    radioStation: 'Kansas City 610 Sports Radio',
    radioHost: 'Coach Ray "Arrow" Benson',
  },
  DEN: {
    paperName: 'Denver Mile-High Post',
    beatWriter: 'Kirsten Alverez',
    radioStation: 'Denver 104.3 The Altitude',
    radioHost: 'Cody "Front Range" Vance',
  },
  LAS: {
    paperName: 'Las Vegas Mojave Review-Journal',
    beatWriter: 'Julian Reyes',
    radioStation: 'Vegas 920 The Strip Sports',
    radioHost: 'Vinnie "High Roller" Falco',
  },
  LAC: {
    paperName: 'Los Angeles Pacific Times',
    beatWriter: 'Sienna Park',
    radioStation: 'LA 570 Pacific Drive Sports',
    radioHost: 'Mikey "Sunset" Romero',
  },
  DAL: {
    paperName: 'Dallas Lone Star Morning News',
    beatWriter: 'Garrett Boone',
    radioStation: 'Dallas 1310 The Metroplex',
    radioHost: 'Marcus Bellweather',
  },
  PHI: {
    paperName: 'Philadelphia Delaware Inquirer',
    beatWriter: 'Brianna Gallagher',
    radioStation: 'Philly 94.1 The Liberty Bell',
    radioHost: 'Angelo "Broad Street" Rossi',
  },
  WAS: {
    paperName: 'Washington Potomac Post',
    beatWriter: 'Malcolm Sterling',
    radioStation: 'DC 106.7 The Beltway',
    radioHost: 'Grant "Capitol" Holloway',
  },
  NJT: {
    paperName: 'New Jersey Star-Ledger',
    beatWriter: 'Anthony DeLuca',
    radioStation: 'Tri-State 98.7 TurnPike Sports',
    radioHost: 'Sander "Mad Dog" Harris',
  },
  CHI: {
    paperName: 'Chicago Lakefront Tribune',
    beatWriter: 'Evan Gallagher',
    radioStation: 'Chicago Sports Talk 670',
    radioHost: 'Tessa Holloway',
  },
  DET: {
    paperName: 'Detroit Motor City Free Press',
    beatWriter: 'Keisha Robinson',
    radioStation: 'Detroit 97.1 The Piston',
    radioHost: 'Mike "8-Mile" Valenti-Cole',
  },
  MIN: {
    paperName: 'Twin Cities North Star Tribune',
    beatWriter: 'Anders Lindqvist',
    radioStation: 'Minneapolis 100.3 KFAN-North',
    radioHost: 'Paul "Skol" Sorensen',
  },
  GBY: {
    paperName: 'Green Bay Fox River Press-Gazette',
    beatWriter: 'Brett Zimmerman',
    radioStation: 'Wisconsin 620 Titletown Talk',
    radioHost: 'Arnie "Frozen Tundra" Schultz',
  },
  ATL: {
    paperName: 'Atlanta Peachtree Constitution',
    beatWriter: 'Tanya Jenkins',
    radioStation: 'Atlanta 92.9 The Peach',
    radioHost: 'Darius "ATL" Kemp',
  },
  NOR: {
    paperName: 'New Orleans Crescent Picayune',
    beatWriter: 'Antoine Boudreaux',
    radioStation: 'New Orleans 870 Bayou Sports',
    radioHost: 'Bobby "Quarter" Landry',
  },
  CAR: {
    paperName: 'Charlotte Piedmont Observer',
    beatWriter: 'Megan Caldwell',
    radioStation: 'Charlotte 92.7 The Carolinas',
    radioHost: 'Kyle "Queen City" Vance',
  },
  TPA: {
    paperName: 'Tampa Bay Gulfside Times',
    beatWriter: 'Jorge Navarro',
    radioStation: 'Tampa 95.3 The Bay Sports',
    radioHost: 'Ronnie "Gasparilla" Vega',
  },
  SFO: {
    paperName: 'San Francisco Bay Chronicle',
    beatWriter: 'Maya Lin-Kessler',
    radioStation: 'Bay Area 95.7 The Golden Gate',
    radioHost: 'Damon "Fog City" Tate',
  },
  SEA: {
    paperName: 'Seattle Emerald Post-Intelligencer',
    beatWriter: 'Owen Callahan',
    radioStation: 'Seattle Sports Radio 950 KJR',
    radioHost: 'Vinny "The Hammer" Rizzo',
  },
  PHX: {
    paperName: 'Phoenix Sonoran Republic',
    beatWriter: 'Valerie Ortiz',
    radioStation: 'Phoenix 98.7 Desert Sports',
    radioHost: 'Bick "Valley" Morales',
  },
  LAR: {
    paperName: 'Los Angeles Sunset Herald',
    beatWriter: 'Devon Whitaker',
    radioStation: 'LA 710 Hollywood Sports',
    radioHost: 'Mason "SoCal" Grant',
  },
  LON: {
    paperName: 'London Thames Sporting Gazette',
    beatWriter: 'Alistair Finch',
    radioStation: 'London TalkGridiron 1089',
    radioHost: 'Nigel "Wembley" Sterling',
  },
  MUN: {
    paperName: 'Munich Bavaria Sportzeitung',
    beatWriter: 'Lukas Weber',
    radioStation: 'Munich 96.3 Isar Sports',
    radioHost: 'Stefan "Alpine" Becker',
  },
  TOR: {
    paperName: 'Toronto Ontario Star-Chronicle',
    beatWriter: 'Chloe Tremblay',
    radioStation: 'Toronto 590 The North Fan',
    radioHost: 'Gord "Six" McAllister',
  },
  MEX: {
    paperName: 'Mexico City Reforma Deportiva',
    beatWriter: 'Mateo Fuentes',
    radioStation: 'CDMX 730 Estadio Radio',
    radioHost: 'Raul "Azteca" Herrera',
  },
};

export function getCityMediaProfile(team: FranchiseOwner): CityMediaOutletProfile {
  const key = (team.abbr || team.id || '').toUpperCase();
  if (CITY_MEDIA_DIRECTORY[key]) return CITY_MEDIA_DIRECTORY[key];
  return {
    paperName: `${team.city} Metro Dispatch`,
    beatWriter: `${team.city} Senior Beat Desk`,
    radioStation: `${team.city} Sports Radio 950`,
    radioHost: `${team.city} Drive-Time Desk`,
  };
}

/**
 * Canonical League-Wide Media Personalities shared 1:1 between News (Living World Wire)
 * and Media (Press Corps Directory & Strategy Modal).
 */
export const LEAGUE_MEDIA_ROSTER: readonly CanonicalMediaPersona[] = [
  {
    id: 'media_insider_1',
    name: 'Darius Chen',
    outletName: 'NFU Gridiron Wire National',
    mediaRole: 'Newspaper Beat Columnist',
    category: 'NATIONAL_INSIDER',
    editorialStance: 'Insider Ally',
    audienceReachLabel: '11.4M League-Wide Subscribers',
    baseRelationship: 70,
    signatureCatchphrase: 'breaks exclusive contract extensions, franchise tags, and trade-block leaks first',
    almaMaterCollege: 'Stanford',
  },
  {
    id: 'media_tv_broadcaster_2',
    name: 'Camille Hargrove',
    outletName: 'NFU PrimeCast Network',
    mediaRole: 'National TV Broadcaster',
    category: 'NATIONAL_INSIDER',
    editorialStance: 'Insider Ally',
    audienceReachLabel: '19.2M National Syndication',
    baseRelationship: 74,
    signatureCatchphrase: 'tracks league-wide ownership power plays and blockbuster trade whispers',
    almaMaterCollege: 'Syracuse',
  },
  {
    id: 'media_tv_broadcaster_1',
    name: 'Brent Halstead',
    outletName: 'Thursday Night Gridiron Prime Booth',
    mediaRole: 'National TV Broadcaster',
    category: 'TV_BOOTH',
    editorialStance: 'Fair Analyst',
    audienceReachLabel: '24.8M Prime-Time Viewers',
    baseRelationship: 62,
    signatureCatchphrase: 'breaks down prime-time coaching chess matches under the bright lights',
    almaMaterCollege: 'Northwestern',
  },
  {
    id: 'media_tv_broadcaster_3',
    name: 'Garrett Vance',
    outletName: 'Sunday Night National Showcase Booth',
    mediaRole: 'National TV Broadcaster',
    category: 'TV_BOOTH',
    editorialStance: 'Fair Analyst',
    audienceReachLabel: '26.1M Sunday Night Viewers',
    baseRelationship: 64,
    signatureCatchphrase: 'anchors America’s #1 Sunday Night showcase and evaluates national flex draws',
    almaMaterCollege: 'Notre Dame',
  },
  {
    id: 'media_radio_host_1',
    name: 'Vinny "The Hammer" Rizzo',
    outletName: 'Seattle Sports Radio 950 KJR',
    mediaRole: 'Shock-Jock Radio Host',
    category: 'RADIO',
    cityAbbr: 'SEA',
    editorialStance: 'Hostile Critic',
    audienceReachLabel: '3.4M Commuter Radio Listeners',
    baseRelationship: 28,
    signatureCatchphrase: 'takes fiery caller rants demanding immediate roster shakeups every Monday',
    almaMaterCollege: 'Rutgers',
  },
  {
    id: 'media_radio_host_2',
    name: 'Tessa Holloway',
    outletName: 'Chicago Sports Talk 670',
    mediaRole: 'Shock-Jock Radio Host',
    category: 'RADIO',
    cityAbbr: 'CHI',
    editorialStance: 'Fair Analyst',
    audienceReachLabel: '6.9M National Sports Talk',
    baseRelationship: 58,
    signatureCatchphrase: 'evaluates All-Union MVP races and front-office draft grades with sharp data',
    almaMaterCollege: 'Michigan',
  },
  {
    id: 'media_beat_columnist_1',
    name: 'Marcus Bellweather',
    outletName: 'Dallas 1310 The Metroplex',
    mediaRole: 'Shock-Jock Radio Host',
    category: 'RADIO',
    cityAbbr: 'DAL',
    editorialStance: 'Hostile Critic',
    audienceReachLabel: '4.1M Metroplex Listeners',
    baseRelationship: 34,
    signatureCatchphrase: 'grills ownership over cap spending, stadium bonds, and Sunday play-calling',
    almaMaterCollege: 'Missouri',
  },
  {
    id: 'media_insider_gva',
    name: 'Dr. Elena Vasquez',
    outletName: 'National Scouting Bureau · GVA Desk',
    mediaRole: 'Newspaper Beat Columnist',
    category: 'NATIONAL_INSIDER',
    editorialStance: 'Fair Analyst',
    audienceReachLabel: '8.7M Analytics Subscribers',
    baseRelationship: 60,
    signatureCatchphrase: 'publishes weekly Gridiron Value Added [GVA] trench and efficiency leaderboards',
    almaMaterCollege: 'MIT',
  },
];

export function buildUnifiedLeagueMediaRoster(state: LeagueState): CanonicalMediaPersona[] {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const userAbbr = (userTeam?.abbr || 'NJT').toUpperCase();
  const userCityProfile = userTeam ? getCityMediaProfile(userTeam) : CITY_MEDIA_DIRECTORY.NJT;
  const relOverrides = state.mediaRelationships || {};
  const stanceOverrides = state.mediaEditorialStanceOverrides || {};

  const seenNames = new Set<string>();
  const roster: CanonicalMediaPersona[] = [];

  const pushUnique = (entry: CanonicalMediaPersona) => {
    const key = entry.name.trim().toLowerCase();
    if (!key || seenNames.has(key)) return;
    seenNames.add(key);
    roster.push({
      ...entry,
      baseRelationship:
        typeof relOverrides[entry.id] === 'number'
          ? relOverrides[entry.id]
          : entry.baseRelationship,
      editorialStance: stanceOverrides[entry.id] || entry.editorialStance,
    });
  };

  // 1. User Team's Local Beat Writer & Local Drive-Time Radio Host (1:1 synced with News tab!)
  pushUnique({
    id: `media_beat_${userAbbr.toLowerCase()}`,
    name: userCityProfile.beatWriter,
    outletName: userCityProfile.paperName,
    mediaRole: 'Newspaper Beat Columnist',
    category: 'BEAT_PRINT',
    cityAbbr: userAbbr,
    isLocalUserBeat: true,
    editorialStance: 'Hostile Critic',
    audienceReachLabel: '2.1M Local Print & Digital Readers',
    baseRelationship: 42,
    signatureCatchphrase: `covers every locker-room quote and front-office decision for the ${userCityProfile.paperName}`,
    almaMaterCollege: 'Northwestern',
  });

  pushUnique({
    id: `media_radio_${userAbbr.toLowerCase()}`,
    name: userCityProfile.radioHost,
    outletName: userCityProfile.radioStation,
    mediaRole: 'Shock-Jock Radio Host',
    category: 'RADIO',
    cityAbbr: userAbbr,
    isLocalUserBeat: true,
    editorialStance: 'Hostile Critic',
    audienceReachLabel: '3.8M Local Drive-Time Listeners',
    baseRelationship: 36,
    signatureCatchphrase: `lights up the ${userCityProfile.radioStation} phone lines after every Sunday finish`,
    almaMaterCollege: 'Syracuse',
  });

  // 2. Canonical National Insiders, TV Booth Play-by-Play, and Flagship Radio Voices
  for (const core of LEAGUE_MEDIA_ROSTER) {
    pushUnique(core);
  }

  // 3. Rival Beat Columnists (3 division/marquee rival reporters who appear in News)
  const divisionRivals = state.owners
    .filter((o) => o.id !== state.userTeamId && o.div === userTeam?.div)
    .slice(0, 3);
  divisionRivals.forEach((rival, idx) => {
    const rp = getCityMediaProfile(rival);
    pushUnique({
      id: `media_beat_${rival.abbr.toLowerCase()}`,
      name: rp.beatWriter,
      outletName: rp.paperName,
      mediaRole: 'Newspaper Beat Columnist',
      category: 'BEAT_PRINT',
      cityAbbr: rival.abbr,
      editorialStance: idx % 2 === 0 ? 'Fair Analyst' : 'Hostile Critic',
      audienceReachLabel: '1.6M Division Market Readers',
      baseRelationship: idx % 2 === 0 ? 54 : 38,
      signatureCatchphrase: `tracks the ${rival.div} race closely from the ${rp.paperName} press box`,
      almaMaterCollege: 'Missouri',
    });
  });

  // 4. Retired Legend Prime-Time TV Booth Analysts (1:1 synced with 3-Network Booth Hub)
  const retiredAnalysts = state.worldEntityRegistry?.retiredBroadcastAnalysts || [];
  const fallbackAnalysts = [
    {
      id: 'booth_legend_tnf_qb',
      name: 'Carson Vance',
      formerPos: 'QB',
      formerTeamAbbr: 'DEN',
      almaMaterCollege: 'Michigan',
      networkOutlet: 'Thursday Night Gridiron Prime Booth',
      signatureTakeStyle: 'Sharp Quarterback-Eye Pre-Snap Diagnostics & Blitz-Pickup Breakdowns',
    },
    {
      id: 'booth_legend_snf_dl',
      name: 'Darius Holloway',
      formerPos: 'DL',
      formerTeamAbbr: 'PIT',
      almaMaterCollege: 'Alabama',
      networkOutlet: 'Sunday Night National Showcase Booth',
      signatureTakeStyle: 'Hall-of-Fame Defensive Front Diagnostics & Prime-Time Ratings Pulse',
    },
    {
      id: 'booth_legend_mnf_lb',
      name: 'Raylon Mercer',
      formerPos: 'LB',
      formerTeamAbbr: 'BAL',
      almaMaterCollege: 'Miami (FL)',
      networkOutlet: 'Monday Night MegaCast & Film Room Booth',
      signatureTakeStyle: 'All-22 Trench Protection & Linebacker Gap-Fit Film Room Candor',
    },
    {
      id: 'booth_legend_mnf_wr',
      name: 'Treyvon Sterling',
      formerPos: 'WR',
      formerTeamAbbr: 'SFO',
      almaMaterCollege: 'LSU',
      networkOutlet: 'Monday Night MegaCast & Film Room Booth',
      signatureTakeStyle: 'Route-Tree Separation & Coordinator Scheme-Fit Film Room Precision',
    },
  ];

  const mergedAnalysts = [...retiredAnalysts, ...fallbackAnalysts];
  mergedAnalysts.slice(0, 6).forEach((a, idx) => {
    pushUnique({
      id: a.id.startsWith('media_analyst_') ? a.id : `media_analyst_${a.id}`,
      name: a.name,
      outletName: a.networkOutlet,
      mediaRole: 'Former NFU Player Analyst',
      category: 'TV_BOOTH',
      editorialStance:
        idx % 3 === 1 ? 'Hostile Critic' : idx % 2 === 0 ? 'Insider Ally' : 'Fair Analyst',
      audienceReachLabel: `${(14.5 + (idx % 5) * 2.1).toFixed(1)}M Broadcast Reach`,
      baseRelationship: idx % 3 === 1 ? 44 : 68,
      signatureCatchphrase: a.signatureTakeStyle,
      formerTeamAbbr: a.formerTeamAbbr,
      formerPos: a.formerPos,
      almaMaterCollege: a.almaMaterCollege,
    });
  });

  return roster;
}

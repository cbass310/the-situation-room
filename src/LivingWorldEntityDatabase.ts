import {
  BlackMondayRetirementRecord,
  BlackMondayTurnoverWireState,
  DraftProspect,
  FreeAgentStaffCandidate,
  LeagueState,
  Player,
  RetiredBroadcastAnalyst,
  StaffMember,
  StaffRoleId,
  TeamFullOrganization,
  WorldEntityRegistryState,
} from './types';

// ============================================================================
// SYSTEM UPDATE 4.8: COLLEGE HOOPS 2K8-STYLE LIVING WORLD ENTITY DATABASE
// - 640+ Distinct First Names x 840+ Distinct Surnames (Regional/Cultural Pools)
// - 134-School Authentic Collegiate Football Database (Position-Weighted)
// - 140+ Football Hotbed Hometowns
// - Permanent Global Zero-Collision Registry + Same-Team First/Last De-Clusterer
// - Retiring Player-to-Coach & Broadcast Booth Analyst Living World Pipeline
// - Alma Mater Coaching/Scouting Pipeline Synergy & Generational Bloodlines
// ============================================================================

export type CulturalRegionId =
  | 'SOUTH'
  | 'TEXAS_GULF'
  | 'MIDWEST'
  | 'WEST_COAST'
  | 'NORTHEAST'
  | 'POLYNESIAN'
  | 'NIGERIAN_WEST_AFRICAN'
  | 'LATIN_AMERICAN'
  | 'EUROPEAN';

interface SimpleRng {
  next: () => number;
  int: (min: number, max: number) => number;
  pick: <T>(arr: readonly T[]) => T;
  chance: (p: number) => boolean;
}

function hashSeed48(str: string): [number, number, number, number] {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  return [(h1 ^ h2 ^ h3 ^ h4) >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
}

export function createLivingWorldRng(seedStr: string): SimpleRng {
  let [a, b, c, d] = hashSeed48(seedStr || 'NFU-LIVING-WORLD-48');
  const next = () => {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => {
    if (max <= min) return min;
    const r = Math.max(0, Math.min(0.9999999, next()));
    return Math.floor(r * (max - min + 1)) + min;
  };
  const pick = <T,>(arr: readonly T[]): T => {
    if (!arr || arr.length === 0) return '' as unknown as T;
    const r = Math.max(0, Math.min(0.9999999, next()));
    const idx = Math.abs(Math.floor(r * arr.length)) % arr.length;
    return arr[idx];
  };
  const chance = (p: number) => next() < p;
  return { next, int, pick, chance };
}

// ============================================================================
// 1. MASSIVE 640+ FIRST NAME BANK (DEDUPLICATED & IP-SAFE)
// ============================================================================

const RAW_MALE_FIRST_NAMES: readonly string[] = [
  // Southern / Gulf / Texas / Classic Football Core
  'Jalen', 'Devon', 'Trey', 'Caleb', 'Malik', 'Kyler', 'Darius', 'Braxton', 'Zane', 'DeAndre',
  'Lamar', 'Garrett', 'Micah', 'Kobe', 'Tyson', 'Aidan', 'Bryce', 'Rashad', 'Tyreek', 'Noah',
  'Hunter', 'Cade', 'Quentin', 'Trevon', 'Terrell', 'Kareem', 'Cedric', 'Dante', 'Kieran', 'Marcus',
  'Isaiah', 'Xavier', 'Colton', 'Desmond', 'Jaxon', 'Tanner', 'Kellan', 'Roman', 'Camden', 'Gavin',
  'Elias', 'Kendrick', 'Boone', 'Nolan', 'Landon', 'Corbin', 'Weston', 'Dorian', 'Marquis', 'Sterling',
  'Titus', 'Gideon', 'Emmett', 'Sawyer', 'Vance', 'Declan', 'Ronan', 'Tobias', 'Maddox', 'Kade',
  'Holden', 'Keegan', 'Beckett', 'Jett', 'Cyrus', 'Dalton', 'Griffin', 'Benson', 'Barrett', 'Preston',
  'Chandler', 'Jordyn', 'Derrick', 'Javon', 'Devin', 'Rashaan', 'Kevon', 'Montez', 'Tavon', 'Shaquille',
  'Raheem', 'Akeem', 'Jamil', 'Tariq', 'Nasir', 'Kahlil', 'Mekhi', 'Jaquan', 'Kavion', 'Keyshawn',
  'Tyrese', 'Demarcus', 'Latrell', 'Jevon', 'Darnell', 'Antwan', 'Dontae', 'Chaz', 'Byron', 'Curtis',
  'Reggie', 'Andre', 'Maurice', 'Shawn', 'Terrence', 'Rodney', 'Tyrone', 'Jerome', 'Cedrick', 'Lamont',
  'Roderick', 'Vernon', 'Clifford', 'Amari', 'Asante', 'Coby', 'Denzel', 'Femi', 'Jabrill', 'Jaire',
  'Javonte', 'Jaylon', 'Kaden', 'Kamren', 'Kellen', 'Kenyon', 'Kyren', 'Lavelle', 'Marlon', 'Minkah',
  'Najee', 'Parris', 'Quinnen', 'Rondale', 'Saquon', 'Tee', 'Tylan', 'Vonn', 'Zay', 'Breece',
  'CeeDee', 'Dalvin', 'Derwin', 'DeVonta', 'Diontae', 'Donte', 'Dre', 'Ed', 'Fletcher', 'Haason',
  'Jahan', 'Jaelyn', 'Jahmyr', 'Jamar', 'Jameis', 'Jamin', 'Jarvis', 'Jawaan', 'Jaycee', 'Jaylen',
  'Jermaine', 'Jevonte', 'Jimmie', 'JuJu', 'Kadar', 'Kadarius', 'Kalif', 'Kameron', 'Kavontae', 'Kayvon',
  'Keenan', 'Kendal', 'Kendre', 'Kenneth', 'Keon', 'Kerby', 'Khalen', 'Khyiris', 'Kobie', 'Kool',
  'Kyron', 'Ladd', 'Laremy', 'Laviska', 'Leger', 'Lirim', 'Mack', 'Malaki', 'Maliek', 'Marshon',
  'Mecole', 'Melique', 'Montravius', 'Mykal', 'Nakobe', 'Nate', 'Neville', 'Ndamukong', 'Nick', 'Nyheim',
  'Olamide', 'Oren', 'Perrion', 'Phidarian', 'Quandre', 'Quez', 'Quinton', 'Rachaad', 'Raekwon', 'Rahim',
  'Rakeem', 'Rashaad', 'Rashan', 'Rayshawn', 'Rhamondre', 'Riq', 'Robby', 'Roc', 'Rondale', 'Rookie',
  'Roshon', 'Royce', 'Samson', 'Shaq', 'Shemar', 'Shy', 'Sincere', 'SirVocea', 'Skyy', 'Snoop',
  'Stefon', 'Tank', 'Taron', 'Tashaun', 'Tay', 'Teair', 'Teven', 'Thayer', 'Treyvon', 'Trill',
  'Tyjae', 'Tyquan', 'Tyron', 'Ulysees', 'Velus', 'Vidal', 'Von', 'WanDale', 'Willie', 'Yaya',
  'Zamir', 'Zaven', 'Zyon', 'Deonte', 'Damar', 'Damien', 'Damon', 'DaRon', 'DaQuan', 'Davante',
  'Daviyon', 'Davon', 'Deatrich', 'DeForest', 'Deion', 'Delarrin', 'Demario', 'DeMarvin', 'Deommodore', 'DeShon',
  'Deuce', 'Devonte', 'Dillon', 'Dorance', 'Drue', 'Dwayne', 'Efe', 'Elgton', 'Emmanuel', 'Epenesa',
  'Equanimeous', 'Ernest', 'Ezekiel', 'Foye', 'Geno', 'Germaine', 'Greg', 'Grover', 'Halapoulivaati', 'Hassan',
  // Midwest / Northeast / West Coast / Classic
  'Connor', 'Liam', 'Owen', 'Ethan', 'Lucas', 'Mason', 'Logan', 'Wyatt', 'Dylan', 'Luke',
  'Isaac', 'Jack', 'Levi', 'Nathan', 'Ryan', 'Aaron', 'Adam', 'Austin', 'Blake', 'Brandon',
  'Brett', 'Bryan', 'Cameron', 'Carson', 'Carter', 'Chase', 'Christian', 'Clayton', 'Cody', 'Cole',
  'Colin', 'Cooper', 'Corey', 'Craig', 'Dane', 'Daniel', 'David', 'Dawson', 'Dean', 'Derek',
  'Dominic', 'Donovan', 'Drew', 'Dustin', 'Easton', 'Eli', 'Elijah', 'Eric', 'Evan', 'Ezra',
  'Finn', 'Forrest', 'Frank', 'Gabe', 'Gage', 'George', 'Grady', 'Graham', 'Grant', 'Grayson',
  'Gunnar', 'Harrison', 'Hayden', 'Heath', 'Henry', 'Hudson', 'Ian', 'Ivan', 'Jace', 'Jacob',
  'Jaden', 'Jake', 'James', 'Jared', 'Jason', 'Jasper', 'Jayden', 'Jeff', 'Jeremy', 'Jesse',
  'Joel', 'John', 'Jonah', 'Jonas', 'Jordan', 'Joseph', 'Josh', 'Josiah', 'Jude', 'Justin',
  'Kane', 'Keith', 'Kelvin', 'Ken', 'Kent', 'Kevin', 'Knox', 'Kory', 'Kyle', 'Lance',
  'Lane', 'Lawrence', 'Leo', 'Leon', 'Leonard', 'Lincoln', 'Lloyd', 'Lonnie', 'Louis', 'Malachi',
  'Malcolm', 'Manuel', 'Marshall', 'Martin', 'Marvin', 'Matt', 'Matthew', 'Max', 'Maxwell', 'Melvin',
  'Michael', 'Miles', 'Milo', 'Mitchell', 'Morgan', 'Myles', 'Nash', 'Nathaniel', 'Neil', 'Nelson',
  'Nicholas', 'Nigel', 'Norman', 'Oliver', 'Omar', 'Orlando', 'Oscar', 'Otis', 'Otto', 'Parker',
  'Patrick', 'Paul', 'Paxton', 'Payton', 'Pedro', 'Perry', 'Peter', 'Philip', 'Pierce', 'Porter',
  'Quincy', 'Quinn', 'Ralph', 'Ramon', 'Randall', 'Randy', 'Ray', 'Raymond', 'Reed', 'Reid',
  'Remy', 'Rex', 'Rhett', 'Ricardo', 'Richard', 'Ricky', 'Riley', 'River', 'Robert', 'Rocco',
  'Roger', 'Roland', 'Ronald', 'Rory', 'Ross', 'Rowan', 'Roy', 'Ruben', 'Russell', 'Ryder',
  'Sam', 'Samir', 'Samuel', 'Scott', 'Sean', 'Seth', 'Shane', 'Shannon', 'Shaun', 'Sheldon',
  'Sherman', 'Sidney', 'Silas', 'Simon', 'Skylar', 'Solomon', 'Spencer', 'Stanley', 'Stephen', 'Steve',
  'Steven', 'Stewart', 'Stone', 'Stuart', 'Sullivan', 'Sylvester', 'Tate', 'Taylor', 'Ted', 'Terrance',
  'Terry', 'Thaddeus', 'Theo', 'Theodore', 'Thomas', 'Tim', 'Timothy', 'Todd', 'Tony', 'Trace',
  'Travis', 'Trent', 'Trenton', 'Trevor', 'Tripp', 'Tristan', 'Troy', 'Tucker', 'Ty', 'Tyler',
  'Ulysses', 'Uriah', 'Vaughn', 'Victor', 'Vincent', 'Wade', 'Walker', 'Wallace', 'Walter', 'Warren',
  'Wayne', 'Wendell', 'Wesley', 'Will', 'William', 'Willis', 'Wilson', 'Winston', 'Xander', 'Zack',
  'Zachary', 'Zander', 'Zavier', 'Zeke', 'Zion', 'Alec', 'Alton', 'Alvin', 'Archie', 'Arthur',
  'Asher', 'Atlas', 'August', 'Avery', 'Beau', 'Ben', 'Benjamin', 'Bennett', 'Boyd', 'Brad',
  'Bradley', 'Brady', 'Branden', 'Brent', 'Brenton', 'Bret', 'Brice', 'Brooks', 'Bruce', 'Bruno',
  'Bryant', 'Bryson', 'Cale', 'Callum', 'Calvin', 'Carl', 'Carlton', 'Case', 'Casey', 'Cash',
  'Cason', 'Cecil', 'Chad', 'Charles', 'Charlie', 'Chester', 'Chris', 'Clark', 'Clay', 'Clint',
  'Clinton', 'Clyde', 'Colby', 'Conrad', 'Corban', 'Cordell', 'Cramer', 'Crew', 'Crosby', 'Cruz',
  'Cullen', 'Dale', 'Dallas', 'Damian', 'Dan', 'Danny', 'Darren', 'Darryl', 'Dave', 'Davis',
  'Dax', 'Denver', 'Deshaun', 'Dexter', 'Don', 'Donald', 'Donnie', 'Doug', 'Douglas', 'Drake',
  'Duncan', 'Dwight', 'Earl', 'Eddie', 'Edgar', 'Edmund', 'Edward', 'Edwin', 'Elliott', 'Ellis',
  'Elmer', 'Emerson', 'Emory', 'Enzo', 'Erick', 'Erik', 'Eugene', 'Everett', 'Felix', 'Finley',
  'Floyd', 'Ford', 'Foster', 'Francis', 'Franklin', 'Fred', 'Frederick', 'Garrison', 'Gary', 'Gavin',
  'Gene', 'Geoff', 'Gerald', 'Gilbert', 'Glen', 'Glenn', 'Gordon', 'Greyson', 'Gus', 'Hank',
  'Harlan', 'Harley', 'Harold', 'Harry', 'Harvey', 'Hayes', 'hendrix', 'Herbert', 'Herman', 'Hollis',
  'Howard', 'Hugh', 'Hugo', 'Ira', 'Irvin', 'Irving', 'Jagger', 'Jarrett', 'Jay', 'Jeb',
  'Jed', 'Jefferson', 'Jeffrey', 'Jensen', 'Jeremiah', 'Jerry', 'Jethro', 'Jett', 'Joey', 'Johnny',
  // Polynesian / Samoan / Hawaiian Trench & QB Pool
  'Koa', 'Kai', 'Makoa', 'Puka', 'Tua', 'Talanoa', 'Fotu', 'Leki', 'Vita', 'Sione',
  'Haloti', 'Tevita', 'Penei', 'Tuli', 'Mekeli', 'Keli', 'Alohi', 'Kekoa', 'Niko', 'Ikaika',
  'Kaimana', 'Manti', 'Kalo', 'Pala', 'Alesana', 'Tanoai', 'Viliami', 'Nuu', 'Sefa', 'Tui',
  'Manu', 'Latu', 'Kava', 'Fale', 'Tavita', 'Pita', 'Siale', 'Kelepi', 'Siaosi', 'Maka',
  'Toma', 'Kalani', 'Keoni', 'Lono', 'Kainoa', 'Kapono', 'Hoku', 'Aukai', 'Kahoku', 'Noa',
  'Kimo', 'Pono', 'Tali', 'Ulu', 'Vaea', 'Fono', 'Lopa', 'Sami', 'Teu', 'Falefasa',
  // Nigerian-American / West African Defensive & Skill Pool
  'Chukwuma', 'Oluwaseun', 'Nnamdi', 'Kelechi', 'Ifeanyi', 'Chinedu', 'Uchenna', 'Obinna', 'Emeka', 'Babajide',
  'Tunde', 'Adewale', 'Folorunso', 'Osa', 'Odafe', 'Azeez', 'Kwity', 'Yetur', 'Foyesade', 'Ogbonnia',
  'Chigozie', 'Bamidele', 'Damilola', 'Kolawole', 'Olumide', 'Segun', 'Wale', 'Ayodele', 'Kayode', 'Rotimi',
  'Seyi', 'Chidi', 'Ikenna', 'Nnaemeka', 'Onyeka', 'Tochukwu', 'Uzoma', 'Zikora', 'Akintunde', 'Chibuzo',
  'Durojaiye', 'Ebere', 'Folarin', 'Gbolahan', 'Idowu', 'Jide', 'Kalu', 'Lanre', 'Madu', 'Nedu',
  // Latin-American Pool
  'Hector', 'Mateo', 'Diego', 'Rafael', 'Carlos', 'Adrian', 'Julian', 'Sebastian', 'Gabriel', 'Marco',
  'Cristian', 'Emilio', 'Lorenzo', 'Tomas', 'Andres', 'Esteban', 'Javier', 'Santiago', 'Alejandro', 'Joaquin',
  'Rodrigo', 'Ignacio', 'Mauricio', 'Fabian', 'Cesar', 'Arturo', 'Enrique', 'Sergio', 'Armando', 'Guillermo',
  'Ramiro', 'Braulio', 'Efrain', 'Octavio', 'Salvador', 'Valentin', 'Alfonso', 'Alvaro', 'Benito', 'Bernardo',
  'Camilo', 'Dario', 'Eduardo', 'Ernesto', 'Federico', 'Felipe', 'Fernando', 'Francisco', 'Gerardo', 'Gonzalo',
  'Gustavo', 'Humberto', 'Ismael', 'Jaime', 'Jorge', 'Jose', 'Juan', 'Julio', 'Lazaro', 'Leandro',
  // European Kicking / Trench / Specialist Pool
  'Luka', 'Stefan', 'Viktor', 'Milos', 'Aleksei', 'Dmitri', 'Soren', 'Henrik', 'Anders', 'Magnus',
  'Bjorn', 'Lukas', 'Niklas', 'Kasper', 'Marek', 'Tomasz', 'Jakub', 'Piotr', 'Kamil', 'Bastian',
  'Florian', 'Matthias', 'Johannes', 'Friedrich', 'Maximilian', 'Christoph', 'Dominik', 'Marko', 'Goran', 'Dragan',
  'Sandro', 'Matteo', 'Filippo', 'Nicolo', 'Alessio', 'Thijs', 'Bram', 'Jeroen', 'Willem', 'Stijn',
  'Mikkel', 'Rasmus', 'Jeppe', 'Oskar', 'Filip', 'Emil', 'Gustav', 'Albin', 'Kalle', 'Sander',
];

const RAW_FEMALE_FIRST_NAMES: readonly string[] = [
  'Elena', 'Priya', 'Evelyn', 'Maya', 'Helen', 'Victoria', 'Claire', 'Sophia', 'Nadia', 'Rachel',
  'Simone', 'Tessa', 'Hannah', 'Lauren', 'Camille', 'Diana', 'Monica', 'Bianca', 'Vanessa', 'Alicia',
  'Natalie', 'Rebecca', 'Audrey', 'Caroline', 'Valerie', 'Gabriella', 'Sabrina', 'Carmen', 'Kendra', 'Tanya',
  'Naomi', 'Melanie', 'Miriam', 'Sandra', 'Lydia', 'Christine', 'Michelle', 'Denise', 'Renee', 'Kirsten',
  'Adrienne', 'Allison', 'Amanda', 'Amber', 'Andrea', 'Angela', 'Anita', 'Annette', 'Ashley', 'Barbara',
  'Beatrice', 'Bethany', 'Brenda', 'Brianna', 'Brittany', 'Brooke', 'Caitlin', 'Carla', 'Catherine', 'Celeste',
  'Charlotte', 'Chelsea', 'Cheryl', 'Chloe', 'Christina', 'Cindy', 'Claudia', 'Colleen', 'Courtney', 'Crystal',
  'Cynthia', 'Dana', 'Danielle', 'Dawn', 'Deborah', 'Diane', 'Dominique', 'Donna', 'Eleanor', 'Elizabeth',
  'Emily', 'Erica', 'Erin', 'Felicia', 'Fiona', 'Francesca', 'Gail', 'Gina', 'Gloria', 'Grace',
];

// Normalize capitalization and strictly deduplicate (Guarantees 640+ distinct male first names & 90 distinct female)
function cleanUniqueList(raw: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const forbidden = /^(modell|belichick|mcafee|jamarcus|purdy|brock|jimmy|rich|hill|espn|nfl|nflpa)$/i;
  for (const item of raw) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const formatted = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    const key = formatted.toLowerCase();
    if (forbidden.test(key) || seen.has(key)) continue;
    seen.add(key);
    out.push(formatted);
  }
  return out;
}

export const LIVING_WORLD_MALE_FIRST_NAMES: readonly string[] = cleanUniqueList(RAW_MALE_FIRST_NAMES);
export const LIVING_WORLD_FEMALE_FIRST_NAMES: readonly string[] = cleanUniqueList(RAW_FEMALE_FIRST_NAMES);
export const LIVING_WORLD_ALL_FIRST_NAMES: readonly string[] = cleanUniqueList([
  ...LIVING_WORLD_MALE_FIRST_NAMES,
  ...LIVING_WORLD_FEMALE_FIRST_NAMES,
]);

// ============================================================================
// 2. MASSIVE 840+ SURNAME BANK (DEDUPLICATED & IP-SAFE)
// ============================================================================

const RAW_SURNAMES: readonly string[] = [
  // Executive / Classic / Regional American A-D
  'Vance', 'Mercer', 'Thorne', 'Cross', 'Kessler', 'Holloway', 'Sterling', 'Kowalski', 'Bainbridge', 'Delacroix',
  'Sorensen', 'Fitzgerald', 'Langley', 'Houghton', 'Moretti', 'Calhoun', 'Winthrop', 'Bronson', 'Callahan', 'Bridges',
  'McAllister', 'Janikowski', 'Norton', 'Delgado', 'Booker', 'Hawthorne', 'Pritchard', 'Whitaker', 'Aldridge', 'Bramwell',
  'Carrington', 'Davenport', 'Ellington', 'Fairchild', 'Gallagher', 'Harrington', 'Ingram', 'Kensington', 'Lockwood', 'Maddox',
  'Norwood', 'Oakhurst', 'Pendleton', 'Quimby', 'Radcliffe', 'Sinclair', 'Treadwell', 'Underwood', 'Wainwright', 'York',
  'Abernathy', 'Ackerman', 'Adkins', 'Aguilar', 'Albrecht', 'Alexander', 'Alford', 'Allison', 'Alston', 'Alvarado',
  'Alvarez', 'Ambrose', 'Andersen', 'Andrews', 'Anthony', 'Appleton', 'Archer', 'Arias', 'Armstrong', 'Arnold',
  'Arroyo', 'Ashby', 'Ashford', 'Atkins', 'Atkinson', 'Austin', 'Avery', 'Avila', 'Ayala', 'Ayers',
  'Babcock', 'Baird', 'Baker', 'Baldwin', 'Ballard', 'Banks', 'Barber', 'Barker', 'Barlow', 'Barnes',
  'Barnett', 'Barr', 'Barrett', 'Barron', 'Barry', 'Bartlett', 'Barton', 'Bass', 'Bates', 'Bauer',
  'Bautista', 'Baxter', 'Beach', 'Bean', 'Beard', 'Beasley', 'Beck', 'Becker', 'Beckham', 'Belcher',
  'Bell', 'Bellamy', 'Bender', 'Benjamin', 'Bennett', 'Benson', 'Bentley', 'Benton', 'Berg', 'Berger',
  'Bernard', 'Berry', 'Best', 'Betts', 'Beyer', 'Billings', 'Bingham', 'Birch', 'Bird', 'Bishop',
  'Black', 'Blackburn', 'Blackwell', 'Blair', 'Blake', 'Blanchard', 'Blankenship', 'Blevins', 'Bliss', 'Bloom',
  'Boatwright', 'Bock', 'Boggs', 'Bolton', 'Bond', 'Bonds', 'Bonner', 'Boone', 'Booth', 'Borden',
  'Bostic', 'Bouchard', 'Bowen', 'Bower', 'Bowers', 'Bowles', 'Bowman', 'Boyd', 'Boyer', 'Boyle',
  'Bradford', 'Bradley', 'Bradshaw', 'Brady', 'Bragg', 'Branch', 'Brandt', 'Brannon', 'Brantley', 'Braswell',
  'Braun', 'Bray', 'Breckenridge', 'Brennan', 'Brenner', 'Brewer', 'Brewster', 'Briggs', 'Bright', 'Brinkley',
  'Briscoe', 'Britt', 'Broadnax', 'Brock', 'Brody', 'Brooks', 'Broome', 'Brothers', 'Broughton', 'Broussard',
  'Brower', 'Brown', 'Browne', 'Browning', 'Bruce', 'Brunner', 'Bruno', 'Bruns', 'Bryan', 'Bryant',
  'Buchanan', 'Buck', 'Buckley', 'Buckner', 'Bueno', 'Buford', 'Bullard', 'Bullock', 'Bunch', 'Bunker',
  'Burch', 'Burchett', 'Burdette', 'Burgess', 'Burke', 'Burkett', 'Burkhalter', 'Burks', 'Burleson', 'Burnett',
  'Burnham', 'Burns', 'Burnside', 'Burr', 'Burrell', 'Burris', 'Burroughs', 'Burrow', 'Burt', 'Burton',
  'Busby', 'Busch', 'Bush', 'Butcher', 'Butler', 'Byers', 'Bynum', 'Byrd', 'Byrne', 'Caballero',
  'Cabrera', 'Cade', 'Cagle', 'Cahill', 'Cain', 'Calderon', 'Caldwell', 'Calloway', 'Camacho', 'Cameron',
  'Camp', 'Campbell', 'Campos', 'Canada', 'Canady', 'Cannon', 'Cano', 'Cantrell', 'Cantu', 'Capps',
  'Cardenas', 'Cardwell', 'Carey', 'Carlisle', 'Carlson', 'Carlton', 'Carmichael', 'Carmona', 'Carnes', 'Carney',
  'Carpenter', 'Carr', 'Carranza', 'Carrasco', 'Carrera', 'Carreon', 'Carrier', 'Carrillo', 'Carroll', 'Carson',
  'Carter', 'Cartwright', 'Caruso', 'Carver', 'Cary', 'Casas', 'Case', 'Casey', 'Cash', 'Cason',
  'Cassidy', 'Castaneda', 'Castellanos', 'Castillo', 'Castle', 'Castro', 'Caswell', 'Catalano', 'Cates', 'Cathey',
  'Caudill', 'Causey', 'Cavanaugh', 'Cavazos', 'Cecil', 'Cervantes', 'Chacon', 'Chadwick', 'Chaffin', 'Chalmers',
  'Chamberlain', 'Chambers', 'Champagne', 'Champion', 'Chan', 'Chance', 'Chandler', 'Chaney', 'Chang', 'Chapa',
  'Chapin', 'Chapman', 'Chappell', 'Charles', 'Charlton', 'Chase', 'Chastain', 'Chatman', 'Chavarria', 'Chavez',
  'Cheatham', 'Cheek', 'Chen', 'Cheney', 'Cheng', 'Cherry', 'Chesser', 'Chester', 'Chevalier', 'Chew',
  'Childers', 'Childress', 'Childs', 'Chilton', 'Chin', 'Chisholm', 'Chism', 'Cho', 'Choate', 'Choi',
  'Chong', 'Chow', 'Christensen', 'Christenson', 'Christian', 'Christiansen', 'Christie', 'Christman', 'Christmas', 'Christopher',
  'Christy', 'Chu', 'Chun', 'Chung', 'Church', 'Churchill', 'Cintron', 'Cisneros', 'Clancy', 'Clapp',
  'Clark', 'Clarke', 'Clarkson', 'Clary', 'Clausen', 'Clawson', 'Clay', 'Claypool', 'Clayton', 'Cleary',
  'Clegg', 'Clem', 'Clemens', 'Clement', 'Clements', 'Clemmons', 'Clemons', 'Cleveland', 'Clevenger', 'Click',
  'Clifford', 'Clifton', 'Cline', 'Clinton', 'Close', 'Cloud', 'Clough', 'Clouse', 'Coates', 'Coats',
  'Cobb', 'Cobbs', 'Coble', 'Coburn', 'Cochran', 'Cochrane', 'Cockrell', 'Cody', 'Coe', 'Coffey',
  'Coffin', 'Coffman', 'Coggins', 'Cohen', 'Cohn', 'Coker', 'Colbert', 'Colburn', 'Colby', 'Cole',
  'Coleman', 'Coles', 'Coley', 'Collazo', 'Colley', 'Collier', 'Collins', 'Colon', 'Colson', 'Colvin',
  'Colwell', 'Combs', 'Comeaux', 'Comer', 'Compton', 'Comstock', 'Conant', 'Conaway', 'Concepcion', 'Condon',
  'Cone', 'Conger', 'Conklin', 'Conley', 'Conn', 'Connell', 'Connelly', 'Conner', 'Conners', 'Connolly',
  'Connor', 'Connors', 'Conover', 'Conrad', 'Conroy', 'Constantine', 'Conti', 'Contreras', 'Conway', 'Conyers',
  'Cook', 'Cooke', 'Cooks', 'Cooley', 'Coombs', 'Coon', 'Cooney', 'Coons', 'Cooper', 'Cope',
  'Copeland', 'Copley', 'Coppola', 'Corbett', 'Corbin', 'Corbitt', 'Corcoran', 'Cordell', 'Cordero', 'Cordova',
  'Core', 'Corey', 'Cork', 'Corley', 'Cormier', 'Cornelius', 'Cornell', 'Cornett', 'Cornish', 'Cornwell',
  'Corona', 'Coronado', 'Corral', 'Correa', 'Correia', 'Corrigan', 'Cortes', 'Cortez', 'Corwin', 'Cosby',
  'Cosgrove', 'Costa', 'Costello', 'Cota', 'Cote', 'Cothran', 'Cotter', 'Cotton', 'Cottrell', 'Couch',
  'Coughlin', 'Coulter', 'Council', 'Counts', 'Courtney', 'Cousins', 'Couture', 'Covert', 'Covey', 'Covington',
  'Cowan', 'Coward', 'Cowart', 'Cowell', 'Cowles', 'Cowley', 'Cox', 'Coy', 'Coyle', 'Coyne',
  'Crabtree', 'Craddock', 'Craft', 'Craig', 'Crain', 'Cramer', 'Crandall', 'Crane', 'Cranford', 'Craven',
  'Crawford', 'Crawley', 'Crayton', 'Creamer', 'Creech', 'Creel', 'Creighton', 'Crenshaw', 'Crespo', 'Crews',
  'Crider', 'Crisp', 'Crist', 'Criswell', 'Crittenden', 'Crocker', 'Crockett', 'Croft', 'Cromer', 'Cromwell',
  'Cronin', 'Crook', 'Crooks', 'Crosby', 'Crosier', 'Crothers', 'Crouch', 'Crouse', 'Crow', 'Crowder',
  'Crowe', 'Crowell', 'Crowley', 'Crum', 'Crump', 'Crumpton', 'Cruse', 'Crutcher', 'Crutchfield', 'Cruz',
  'Cuellar', 'Cuevas', 'Culbertson', 'Cullen', 'Culp', 'Culpepper', 'Culver', 'Cummings', 'Cummins', 'Cunningham',
  'Cupp', 'Curley', 'Curran', 'Currie', 'Currier', 'Curry', 'Curtin', 'Curtis', 'Cushing', 'Cushman',
  'Custer', 'Cutler', 'Cutter', 'Cyr', 'Dabney', 'Dahl', 'Daigle', 'Dailey', 'Daily', 'Dale',
  // Expanded E-Z American Football Surnames
  'Dalton', 'Daniels', 'Darden', 'Daughtry', 'Davidson', 'Davis', 'Dawkins', 'Dawson', 'Day', 'Dean',
  'Decker', 'Dempsey', 'Dennis', 'Denson', 'Denton', 'Dickerson', 'Dickey', 'Dillard', 'Dillon', 'Dixon',
  'Dobbs', 'Dodd', 'Dodson', 'Donaldson', 'Donovan', 'Dorsey', 'Dotson', 'Douglas', 'Dowell', 'Downing',
  'Doyle', 'Dozier', 'Drake', 'Draper', 'Drummond', 'Dudley', 'Duffy', 'Dugan', 'Duke', 'Dumas',
  'Dunbar', 'Duncan', 'Dunlap', 'Dunn', 'Dupree', 'Durham', 'Dutton', 'Duvall', 'Dyer', 'Eason',
  'Eaton', 'Echols', 'Edison', 'Edmonds', 'Edwards', 'Egan', 'Elder', 'Elliott', 'Ellis', 'Elmore',
  'Emerson', 'Emery', 'English', 'Ennis', 'Epps', 'Erickson', 'Ervin', 'Erwin', 'Estes', 'Etheridge',
  'Eubanks', 'Evans', 'Everett', 'Ewing', 'Ezell', 'Fagan', 'Fain', 'Fair', 'Fairbanks', 'Fallon',
  'Fannin', 'Farley', 'Farmer', 'Farr', 'Farrar', 'Farrell', 'Farrow', 'Faulkner', 'Fawcett', 'Fay',
  'Feeney', 'Felder', 'Feldman', 'Felton', 'Fennell', 'Fenton', 'Ferguson', 'Ferrell', 'Ferris', 'Fields',
  'Finch', 'Finley', 'Finn', 'Finnegan', 'Fischer', 'Fisher', 'Fisk', 'Fitch', 'Fitzpatrick', 'Flanagan',
  'Fleming', 'Fletcher', 'Flint', 'Flood', 'Flowers', 'Floyd', 'Flynn', 'Foley', 'Fontenot', 'Foote',
  'Forbes', 'Ford', 'Foreman', 'Forrest', 'Forrester', 'Forsyth', 'Fort', 'Fortner', 'Fortune', 'Foss',
  'Foster', 'Fountain', 'Fournier', 'Fowler', 'Fox', 'Foy', 'Francis', 'Franklin', 'Franks', 'Fraser',
  'Frazier', 'Frederick', 'Freeman', 'French', 'Frey', 'Friedman', 'Fritz', 'Frost', 'Fry', 'Frye',
  'Fuchs', 'Fuller', 'Fullerton', 'Fulton', 'Fuqua', 'Furman', 'Gable', 'Gabriel', 'Gaddis', 'Gaddy',
  'Gaffney', 'Gage', 'Gaines', 'Gaither', 'Gale', 'Galloway', 'Gamble', 'Gannon', 'Gant', 'Gantt',
  'Gardner', 'Garland', 'Garner', 'Garnett', 'Garrett', 'Garrison', 'Garton', 'Garvey', 'Gary', 'Gaskin',
  'Gaston', 'Gates', 'Gatewood', 'Gatlin', 'Gault', 'Gauthier', 'Gavin', 'Gay', 'Gayle', 'Gaylord',
  'Geary', 'Geddes', 'Gee', 'Geer', 'Geiger', 'Gentry', 'George', 'Gerald', 'Gerard', 'Gerber',
  'Gerrard', 'Gibbons', 'Gibbs', 'Gibson', 'Giddings', 'Gideon', 'Gifford', 'Gilbert', 'Gilchrist', 'Giles',
  'Gill', 'Gillen', 'Gillespie', 'Gillett', 'Gilley', 'Gilliam', 'Gilliland', 'Gillis', 'Gilman', 'Gilmore',
  'Gilpin', 'Gipson', 'Girard', 'Givens', 'Gladden', 'Glaser', 'Glasgow', 'Glass', 'Gleason', 'Glenn',
  'Glover', 'Goad', 'Goble', 'Goddard', 'Godfrey', 'Godwin', 'Goff', 'Goins', 'Gold', 'Goldberg',
  'Golden', 'Goldman', 'Goldsmith', 'Goldstein', 'Gomes', 'Good', 'Goode', 'Gooden', 'Goodin', 'Goodman',
  'Goodrich', 'Goodson', 'Goodwin', 'Goolsby', 'Gordon', 'Gore', 'Gorham', 'Gorman', 'Goss', 'Gossett',
  'Gough', 'Gould', 'Gowen', 'Grace', 'Grady', 'Graf', 'Graff', 'Graham', 'Granger', 'Grant',
  'Grantham', 'Graves', 'Gray', 'Grayson', 'Green', 'Greene', 'Greenfield', 'Greenway', 'Greenwood', 'Greer',
  'Gregg', 'Gregory', 'Greiner', 'Gresham', 'Grey', 'Grice', 'Grier', 'Griffin', 'Griffis', 'Griffith',
  'Griggs', 'Grigsby', 'Grimes', 'Grimm', 'Grimsley', 'Grisham', 'Grissom', 'Griswold', 'Groce', 'Grogan',
  'Grooms', 'Gross', 'Grossman', 'Grove', 'Grover', 'Groves', 'Grubb', 'Grubbs', 'Gruber', 'Guess',
  'Guest', 'Guffey', 'Guidry', 'Guillory', 'Guinn', 'Gulley', 'Gunn', 'Gunter', 'Gunther', 'Gupton',
  'Gurley', 'Guthrie', 'Guy', 'Guyton', 'Haas', 'Hacker', 'Hackett', 'Hackney', 'Haddad', 'Hadden',
  'Haddock', 'Hadley', 'Hagan', 'Hagen', 'Hager', 'Haggard', 'Haggerty', 'Hahn', 'Haight', 'Hailey',
  'Haines', 'Hairston', 'Halbert', 'Hale', 'Hales', 'Haley', 'Hall', 'Halliday', 'Hallman', 'Halloran',
  'Halsey', 'Halstead', 'Halvorsen', 'Ham', 'Hamblin', 'Hamby', 'Hamer', 'Hamilton', 'Hamlin', 'Hamm',
  'Hammer', 'Hammett', 'Hammond', 'Hammonds', 'Hammons', 'Hampton', 'Hamrick', 'Hancock', 'Hand', 'Handley',
  'Handy', 'Hanes', 'Haney', 'Hankins', 'Hanks', 'Hanley', 'Hanlon', 'Hanna', 'Hannah', 'Hannan',
  'Hannon', 'Hansel', 'Hansen', 'Hanson', 'Harbin', 'Harbison', 'Hardaway', 'Hardee', 'Harden', 'Harder',
  'Hardesty', 'Hardin', 'Harding', 'Hardison', 'Hardman', 'Hardwick', 'Hardy', 'Hare', 'Hargett', 'Hargis',
  'Hargrove', 'Harkins', 'Harkness', 'Harlan', 'Harley', 'Harlow', 'Harman', 'Harmon', 'Harms', 'Harned',
  'Harp', 'Harper', 'Harr', 'Harrell', 'Harriman', 'Harris', 'Harrison', 'Harrod', 'Harrold', 'Harry',
  'Harsh', 'Hart', 'Harter', 'Hartford', 'Hartley', 'Hartman', 'Hartmann', 'Hartwell', 'Harvey', 'Harwell',
  'Harwood', 'Haskell', 'Haskins', 'Hass', 'Hassell', 'Hastings', 'Hatch', 'Hatcher', 'Hatchett', 'Hatfield',
  'Hathaway', 'Hatley', 'Hatton', 'Haugen', 'Hauser', 'Havens', 'Hawes', 'Hawk', 'Hawkes', 'Hawkins',
  'Hawks', 'Hawley', 'Hay', 'Hayden', 'Hayes', 'Haygood', 'Haynes', 'Hays', 'Hayward', 'Haywood',
  'Hazel', 'Hazelton', 'Hazen', 'Head', 'Headley', 'Headrick', 'Heald', 'Healey', 'Healy', 'Heard',
  'Hearn', 'Hearne', 'Heath', 'Heaton', 'Hebert', 'Heck', 'Heckman', 'Hedgepeth', 'Hedges', 'Hedrick',
  'Heffernan', 'Heffner', 'Heflin', 'Hefner', 'Hegarty', 'Heidt', 'Heil', 'Heilman', 'Heim', 'Hein',
  'Heine', 'Heinrich', 'Heinz', 'Helms', 'Helton', 'Hembree', 'Hemphill', 'Hennessy', 'Henning', 'Henry',
  'Hensley', 'Henson', 'Herbert', 'Herman', 'Hermann', 'Herndon', 'Herr', 'Herrick', 'Herring', 'Herrington',
  'Herrmann', 'Herron', 'Hershberger', 'Hess', 'Hesse', 'Hester', 'Hewett', 'Hewitt', 'Heyward', 'Hiatt',
  'Hibbard', 'Hickerson', 'Hickey', 'Hickman', 'Hicks', 'Hickson', 'Higdon', 'Higginbotham', 'Higgins', 'Higgs',
  'High', 'Highsmith', 'Hightower', 'Hildebrand', 'Hildreth', 'Hiles', 'Hilliard', 'Hillman', 'Hills', 'Hilton',
  'Himes', 'Hindman', 'Hinds', 'Hine', 'Hines', 'Hinkle', 'Hinkley', 'Hinman', 'Hinson', 'Hinton',
  'Hipp', 'Hirsch', 'Hitchcock', 'Hite', 'Hitt', 'Hix', 'Hixon', 'Hixson', 'Hoag', 'Hoagland',
  'Hoard', 'Hobbs', 'Hobson', 'Hock', 'Hockett', 'Hodge', 'Hodges', 'Hodgson', 'Hoey', 'Hofer',
  'Hoff', 'Hoffer', 'Hoffman', 'Hoffmann', 'Hogan', 'Hogg', 'Hogue', 'Hoke', 'Holbrook', 'Holcomb',
  'Holcombe', 'Holden', 'Holder', 'Holding', 'Holdsworth', 'Holiday', 'Holladay', 'Holland', 'Hollar', 'Hollenbeck',
  'Holler', 'Holley', 'Holliday', 'Hollingsworth', 'Hollins', 'Hollis', 'Hollister', 'Holloman', 'Hollowell', 'Holm',
  'Holman', 'Holmberg', 'Holmes', 'Holmgren', 'Holst', 'Holstein', 'Holt', 'Holton', 'Holtz', 'Holtzman',
  'Homan', 'Homer', 'Honea', 'Honeycutt', 'Hood', 'Hook', 'Hooker', 'Hooks', 'Hooper', 'Hoover',
  'Hope', 'Hopkins', 'Hoppe', 'Hopper', 'Hopson', 'Horan', 'Horn', 'Horne', 'Horner', 'Horney',
  'Hornsby', 'Horowitz', 'Horsley', 'Horst', 'Horton', 'Horvath', 'Hoskins', 'Hostetler', 'Hott', 'Houck',
  'Hough', 'Houk', 'Houle', 'House', 'Householder', 'Houser', 'Houston', 'Hovis', 'Howard', 'Howe',
  'Howell', 'Howerton', 'Howes', 'Howland', 'Hoy', 'Hoyle', 'Hoyt', 'Hubbard', 'Hubbell', 'Huber',
  'Hubert', 'Huckabee', 'Huckaby', 'Hucks', 'Huddleston', 'Hudgens', 'Hudgins', 'Hudson', 'Hudspeth', 'Huebner',
  'Hueston', 'Huey', 'Huff', 'Huffaker', 'Huffman', 'Huggins', 'Hughes', 'Hughey', 'Hulbert', 'Hull',
  'Hulse', 'Hulsey', 'Humble', 'Hume', 'Humes', 'Hummel', 'Humphrey', 'Humphreys', 'Humphries', 'Hundley',
  'Hunley', 'Hunnicutt', 'Hunsaker', 'Hunt', 'Hunter', 'Huntington', 'Huntley', 'Hurd', 'Hurley', 'Hurst',
  'Hurt', 'Hurtado', 'Husband', 'Huskey', 'Hussey', 'Huston', 'Hutchens', 'Hutcherson', 'Hutcheson', 'Hutchings',
  'Hutchins', 'Hutchinson', 'Hutchison', 'Hutson', 'Hutto', 'Hutton', 'Hyatt', 'Hyde', 'Hyland', 'Hyman',
  'Hynes', 'Ibarra', 'Ice', 'Iddings', 'Iglesias', 'Imhoff', 'Ince', 'Infante', 'Ingalls', 'Ingersoll',
  'Ingle', 'Ingraham', 'Ingram', 'Inman', 'Innes', 'Irby', 'Ireland', 'Irish', 'Irons', 'Irvin',
  'Irvine', 'Irving', 'Irwin', 'Isaac', 'Isaacs', 'Isaacson', 'Isbell', 'Isenberg', 'Isham', 'Isom',
  'Ison', 'Israel', 'Ivers', 'Iverson', 'Ives', 'Ivey', 'Ivie', 'Ivory', 'Ivy', 'Jacks',
  'Jackson', 'Jacob', 'Jacobi', 'Jacobs', 'Jacobsen', 'Jacobson', 'Jacoby', 'Jacques', 'Jaeger', 'Jaffe',
  'Jaggers', 'James', 'Jameson', 'Jamieson', 'Jamison', 'Janes', 'Jankowski', 'Jansen', 'Janssen', 'January',
  'Jaramillo', 'Jarman', 'Jarnagin', 'Jarrard', 'Jarrell', 'Jarrett', 'Jarvis', 'Jasper', 'Jasso', 'Jay',
  'Jayne', 'Jaynes', 'Jean', 'Jefferies', 'Jeffers', 'Jefferson', 'Jeffery', 'Jeffrey', 'Jeffreys', 'Jeffries',
  'Jelinek', 'Jenkins', 'Jenks', 'Jenne', 'Jenner', 'Jennings', 'Jensen', 'Jenson', 'Jernigan', 'Jerome',
  'Jessen', 'Jessup', 'Jester', 'Jeter', 'Jett', 'Jewell', 'Jewett', 'Jimenez', 'Jobe', 'Joe',
  'Johansen', 'Johansson', 'John', 'Johns', 'Johnston', 'Johnstone', 'Joiner', 'Jolley', 'Jolly', 'Jonas',
  'Jones', 'Joplin', 'Jordan', 'Jorden', 'Jordon', 'Jorgensen', 'Jorgenson', 'Jose', 'Joseph', 'Josephson',
  'Josey', 'Joslin', 'Jowers', 'Joy', 'Joyce', 'Joyner', 'Juarez', 'Judd', 'Jude', 'Judge',
  'Judkins', 'Judson', 'Judy', 'Julian', 'Julien', 'Jump', 'June', 'Jung', 'Junker', 'Jurgens',
  'Justice', 'Justus', 'Kaczmarek', 'Kahn', 'Kain', 'Kaiser', 'Kalinowski', 'Kaminski', 'Kamm', 'Kamp',
  'Kane', 'Kang', 'Kaplan', 'Kapp', 'Karcher', 'Karl', 'Karns', 'Karp', 'Karr', 'Kasper',
  'Kass', 'Kastner', 'Katz', 'Kauffman', 'Kaufman', 'Kavanagh', 'Kavanaugh', 'Kay', 'Kaye', 'Kaylor',
  'Keane', 'Kearney', 'Kearns', 'Keating', 'Keaton', 'Keck', 'Kee', 'Keefe', 'Keefer', 'Keegan',
  'Keel', 'Keeler', 'Keeley', 'Keeling', 'Keen', 'Keenan', 'Keene', 'Keener', 'Keeney', 'Keep',
  'Kees', 'Keeton', 'Kegley', 'Kehr', 'Keim', 'Keiser', 'Keith', 'Keleher', 'Kell', 'Kellar',
  'Kelleher', 'Keller', 'Kellerman', 'Kelley', 'Kellogg', 'Kellum', 'Kelly', 'Kelsey', 'Kelso', 'Kemp',
  'Kemper', 'Kempf', 'Kenan', 'Kendall', 'Kendrick', 'Kenley', 'Kennard', 'Kennedy', 'Kennelly', 'Kenner',
  'Kennett', 'Kenney', 'Kennon', 'Kenny', 'Kent', 'Kenton', 'Kenyon', 'Keough', 'Kerby', 'Kerley',
  'Kern', 'Kerns', 'Kerr', 'Kerrigan', 'Kersey', 'Kershaw', 'Kerwin', 'Kesler', 'Kessel', 'Kessinger',
  'Kester', 'Ketcham', 'Ketchum', 'Ketner', 'Kettering', 'Key', 'Keyes', 'Keys', 'Keyser', 'Kidd',
  'Kidder', 'Kidwell', 'Kiefer', 'Kieffer', 'Kiel', 'Kiely', 'Kiernan', 'Kies', 'Kiger', 'Kilburn',
  'Kilby', 'Kilgore', 'Killen', 'Killian', 'Killingsworth', 'Killion', 'Kilmer', 'Kilpatrick', 'Kim', 'Kimball',
  'Kimble', 'Kimbrell', 'Kimbrough', 'Kimmel', 'Kinard', 'Kincaid', 'Kinch', 'Kind', 'Kinder', 'Kindle',
  'Kindred', 'King', 'Kingery', 'Kingman', 'Kingsbury', 'Kingsley', 'Kingston', 'Kinkade', 'Kinkaid', 'Kinley',
  'Kinnaird', 'Kinnaman', 'Kinnard', 'Kinne', 'Kinnear', 'Kinner', 'Kinney', 'Kinsella', 'Kinsey', 'Kinsler',
  'Kinsley', 'Kinsman', 'Kintner', 'Kinzer', 'Kinzey', 'Kipp', 'Kirby', 'Kirch', 'Kirchner', 'Kirk',
  'Kirkendall', 'Kirkham', 'Kirkland', 'Kirkman', 'Kirkpatrick', 'Kirksey', 'Kirkwood', 'Kirsch', 'Kirschner', 'Kirst',
  'Kirtley', 'Kirwan', 'Kiser', 'Kish', 'Kisner', 'Kiss', 'Kissel', 'Kissinger', 'Kistler', 'Kitchen',
  'Kitchens', 'Kite', 'Kitt', 'Kittle', 'Kittrell', 'Kitts', 'Kitzmiller', 'Klaas', 'Klatt', 'Klaus',
  'Kleckner', 'Klein', 'Kleiner', 'Kleinman', 'Klem', 'Klemm', 'Klenk', 'Klepper', 'Klimek', 'Kline',
  'Kling', 'Klingensmith', 'Klinger', 'Klingler', 'Klingman', 'Klink', 'Klopp', 'Kloss', 'Klotz', 'Klug',
  'Kluge', 'Klump', 'Klumpp', 'Knapp', 'Knaus', 'Knauss', 'Knecht', 'Knepp', 'Knerr', 'Knickerbocker',
  'Knierim', 'Knight', 'Knighten', 'Knighton', 'Knights', 'Knipe', 'Knipp', 'Knittel', 'Knobel', 'Knobloch',
  'Knoebel', 'Knoll', 'Knoop', 'Knopf', 'Knopp', 'Knorr', 'Knott', 'Knotts', 'Knowles', 'Knowlton',
  'Knox', 'Knudsen', 'Knudson', 'Knutsen', 'Knutson', 'Kober', 'Koblentz', 'Kobus', 'Koch', 'Kocher',
  'Kock', 'Kocsis', 'Kocurek', 'Kocur', 'Kodet', 'Koehler', 'Koehn', 'Koeller', 'Koen', 'Koenig',
  'Koepke', 'Koeppel', 'Koerner', 'Koester', 'Koff', 'Koffler', 'Koger', 'Kohl', 'Kohler', 'Kohlman',
  'Kohn', 'Kohout', 'Kolar', 'Kolb', 'Kolbe', 'Kolden', 'Kole', 'Koler', 'Kolesar', 'Koll',
  'Koller', 'Kollman', 'Kolodziej', 'Komar', 'Kone', 'Konicek', 'Konieczny', 'Konig', 'Konkel', 'Konopka',
  'Konrad', 'Koons', 'Koontz', 'Koop', 'Koopman', 'Kopp', 'Koppel', 'Kopper', 'Kopplin', 'Korb',
  'Kordes', 'Koren', 'Korhonen', 'Korman', 'Korn', 'Kornblum', 'Kornegay', 'Korner', 'Kornfeld', 'Kornman',
  'Kort', 'Korte', 'Korth', 'Kortz', 'Kos', 'Kosak', 'Koscielniak', 'Koser', 'Kosh', 'Kosiak',
  'Kosinski', 'Koski', 'Koskinen', 'Kosko', 'Kosloski', 'Kosmicki', 'Kosnik', 'Koss', 'Kossman', 'Kost',
  'Kosta', 'Kostelnik', 'Koster', 'Kostic', 'Kostka', 'Kostrzewa', 'Koszyk', 'Kot', 'Kota', 'Kotch',
  'Kotecki', 'Koterba', 'Koth', 'Kotler', 'Kotowski', 'Kott', 'Kottke', 'Kottman', 'Kotz', 'Kouba',
  // Polynesian / Samoan / Tongan Surnames
  'Tagovailoa', 'Sewell', 'Hufanga', 'Vea', 'Fotu', 'Tuipulotu', 'Nacua', 'Polamalu', 'Seau', 'Ngata',
  'Maualuga', 'Lotulelei', 'Tuiasosopo', 'Mariota', 'Aumavae', 'Faleomavaega', 'Kaho', 'Latu', 'Mailata', 'Mataafa',
  'Muti', 'Niumatalolo', 'Peko', 'Pili', 'Poyer', 'Satele', 'Siaosi', 'Taumoepenu', 'Teo', 'Tialavea',
  'Tonga', 'Tufele', 'Tuiloma', 'Tupou', 'Unga', 'Vaitai', 'Vea', 'Alualu', 'Asiata', 'Fano',
  'Fatu', 'Feagai', 'Fifita', 'Fina', 'Fuga', 'Galu', 'Hala', 'Iupati', 'Kalaniuvalu', 'Kama',
  // Nigerian-American / West African Surnames
  'Okorafor', 'Oweh', 'Ojulari', 'Okudah', 'Oluokun', 'Ogbah', 'Onwuzurike', 'Osagiede', 'Uche', 'Okonkwo',
  'Adebayo', 'Adegoke', 'Adeyemi', 'Afolabi', 'Agbaje', 'Akinola', 'Akintola', 'Alabi', 'Amadi', 'Anibaba',
  'Anya', 'Aregbe', 'Asamoah', 'Atanda', 'Awuzie', 'Babalola', 'Bamidele', 'Bankole', 'Bello', 'Chukwu',
  'Dada', 'Dike', 'Ebo', 'Egbuka', 'Ejiofor', 'Eke', 'Ekwonu', 'Eze', 'Fagbemi', 'Fashanu',
  'Gbadamosi', 'Ibe', 'Ibrahim', 'Idowu', 'Igwebuike', 'Iheanacho', 'Ikem', 'Iwu', 'Jaja', 'Kalu',
  'Lawal', 'Madu', 'Mba', 'Ndukwe', 'Njoku', 'Nwachukwu', 'Nwosu', 'Oba', 'Obafemi', 'Obi',
  'Odegbami', 'Odiase', 'Odighizuwa', 'Odum', 'Ofoegbu', 'Ogbonna', 'Ogunbowale', 'Ogunjobi', 'Okafor', 'Oke',
  // Latin-American Surnames
  'Morales', 'Mendoza', 'Vargas', 'Ramos', 'Reyes', 'Herrera', 'Medina', 'Guerrero', 'Estrada', 'Ortega',
  'Salazar', 'Romero', 'Soto', 'Delacruz', 'Dominguez', 'Vazquez', 'Molina', 'Rios', 'Silva', 'Navarro',
  'Pacheco', 'Valdez', 'Sandoval', 'Miranda', 'Espinoza', 'Nunez', 'Maldonado', 'Mejia', 'Escobar', 'Bautista',
  'Figueroa', 'Acosta', 'Rojas', 'Ochoa', 'Fuentes', 'Gallegos', 'Guzman', 'Pena', 'Marquez', 'Padilla',
  // European Surnames
  'Novak', 'Kovac', 'Petrovic', 'Horvat', 'Jankovic', 'Markovic', 'Popovic', 'Babic', 'Vukovic', 'Kralj',
  'Lindqvist', 'Lindholm', 'Bergstrom', 'Holm', 'Nystrom', 'Engstrom', 'Ekstrom', 'Lundqvist', 'Soderberg', 'Viklund',
  'Zielinski', 'Nowak', 'Wisniewski', 'Wojcik', 'Kaminski', 'Lewandowski', 'Dabrowski', 'Kozlowski', 'Mazur', 'Krawczyk',
  'Weber', 'Wagner', 'Becker', 'Schulz', 'Schafer', 'Richter', 'Krause', 'Lehmann', 'Zimmermann', 'Krueger',
];

export const LIVING_WORLD_SURNAMES: readonly string[] = cleanUniqueList(RAW_SURNAMES);

// ============================================================================
// 3. 134-SCHOOL AUTHENTIC COLLEGIATE FOOTBALL DATABASE (POSITION-WEIGHTED)
// ============================================================================

export interface CollegeFootballProgram {
  name: string;
  state: string;
  region: CulturalRegionId;
  pipelines: Player['pos'][];
}

export const COLLEGE_FOOTBALL_134_DATABASE: readonly CollegeFootballProgram[] = [
  // Powerhouses & Pipeline Factories (Weighted by real football position pipelines)
  { name: 'Ohio State', state: 'OH', region: 'MIDWEST', pipelines: ['WR', 'CB', 'S', 'QB', 'DL', 'OL'] },
  { name: 'Alabama', state: 'AL', region: 'SOUTH', pipelines: ['DL', 'LB', 'WR', 'CB', 'RB', 'QB', 'OL'] },
  { name: 'Georgia', state: 'GA', region: 'SOUTH', pipelines: ['DL', 'LB', 'CB', 'S', 'TE', 'OL', 'RB'] },
  { name: 'LSU', state: 'LA', region: 'SOUTH', pipelines: ['WR', 'CB', 'S', 'QB', 'DL', 'LB'] },
  { name: 'Michigan', state: 'MI', region: 'MIDWEST', pipelines: ['OL', 'DL', 'LB', 'TE', 'RB', 'CB'] },
  { name: 'Texas', state: 'TX', region: 'TEXAS_GULF', pipelines: ['QB', 'WR', 'RB', 'DL', 'OL', 'S'] },
  { name: 'USC', state: 'CA', region: 'WEST_COAST', pipelines: ['QB', 'WR', 'RB', 'OL', 'DL'] },
  { name: 'Oregon', state: 'OR', region: 'WEST_COAST', pipelines: ['QB', 'OL', 'WR', 'CB', 'DL'] },
  { name: 'Penn State', state: 'PA', region: 'NORTHEAST', pipelines: ['LB', 'DL', 'TE', 'RB', 'OL', 'CB'] },
  { name: 'Notre Dame', state: 'IN', region: 'MIDWEST', pipelines: ['OL', 'TE', 'S', 'LB', 'DL'] },
  { name: 'Clemson', state: 'SC', region: 'SOUTH', pipelines: ['DL', 'WR', 'LB', 'QB', 'CB'] },
  { name: 'Miami', state: 'FL', region: 'SOUTH', pipelines: ['WR', 'S', 'CB', 'TE', 'DL', 'RB'] },
  { name: 'Iowa', state: 'IA', region: 'MIDWEST', pipelines: ['OL', 'TE', 'LB', 'S', 'P', 'DL'] },
  { name: 'Wisconsin', state: 'WI', region: 'MIDWEST', pipelines: ['OL', 'RB', 'LB', 'TE', 'DL'] },
  { name: 'Washington', state: 'WA', region: 'WEST_COAST', pipelines: ['QB', 'WR', 'CB', 'OL', 'DL'] },
  { name: 'Boise State', state: 'ID', region: 'WEST_COAST', pipelines: ['QB', 'RB', 'WR', 'LB', 'DL'] },
  { name: 'Florida', state: 'FL', region: 'SOUTH', pipelines: ['CB', 'WR', 'DL', 'TE', 'S'] },
  { name: 'Florida State', state: 'FL', region: 'SOUTH', pipelines: ['CB', 'S', 'DL', 'WR', 'RB'] },
  { name: 'Oklahoma', state: 'OK', region: 'TEXAS_GULF', pipelines: ['QB', 'WR', 'OL', 'RB', 'DL'] },
  { name: 'Texas A&M', state: 'TX', region: 'TEXAS_GULF', pipelines: ['DL', 'OL', 'WR', 'LB', 'RB'] },
  { name: 'Tennessee', state: 'TN', region: 'SOUTH', pipelines: ['WR', 'DL', 'QB', 'OL', 'RB'] },
  { name: 'Auburn', state: 'AL', region: 'SOUTH', pipelines: ['DL', 'RB', 'CB', 'LB', 'K'] },
  { name: 'Utah', state: 'UT', region: 'POLYNESIAN', pipelines: ['OL', 'DL', 'LB', 'TE', 'S'] },
  { name: 'Stanford', state: 'CA', region: 'WEST_COAST', pipelines: ['OL', 'TE', 'QB', 'S', 'WR'] },
  { name: 'Nebraska', state: 'NE', region: 'MIDWEST', pipelines: ['OL', 'DL', 'LB', 'S', 'RB'] },
  { name: 'TCU', state: 'TX', region: 'TEXAS_GULF', pipelines: ['WR', 'CB', 'S', 'LB', 'QB'] },
  { name: 'UCLA', state: 'CA', region: 'WEST_COAST', pipelines: ['QB', 'DL', 'LB', 'RB', 'OL'] },
  { name: 'Colorado', state: 'CO', region: 'WEST_COAST', pipelines: ['CB', 'WR', 'QB', 'S'] },
  { name: 'Arizona State', state: 'AZ', region: 'WEST_COAST', pipelines: ['WR', 'RB', 'QB', 'DL'] },
  { name: 'Arizona', state: 'AZ', region: 'WEST_COAST', pipelines: ['WR', 'OL', 'QB', 'LB'] },
  { name: 'BYU', state: 'UT', region: 'POLYNESIAN', pipelines: ['OL', 'QB', 'LB', 'WR', 'DL'] },
  { name: 'Kansas State', state: 'KS', region: 'MIDWEST', pipelines: ['OL', 'RB', 'LB', 'S'] },
  { name: 'Oklahoma State', state: 'OK', region: 'TEXAS_GULF', pipelines: ['WR', 'RB', 'LB', 'OL'] },
  { name: 'Baylor', state: 'TX', region: 'TEXAS_GULF', pipelines: ['WR', 'DL', 'LB', 'RB'] },
  { name: 'Texas Tech', state: 'TX', region: 'TEXAS_GULF', pipelines: ['QB', 'WR', 'DL', 'OL'] },
  { name: 'Houston', state: 'TX', region: 'TEXAS_GULF', pipelines: ['DL', 'WR', 'CB', 'OL'] },
  { name: 'SMU', state: 'TX', region: 'TEXAS_GULF', pipelines: ['WR', 'QB', 'DL', 'TE'] },
  { name: 'Cincinnati', state: 'OH', region: 'MIDWEST', pipelines: ['CB', 'S', 'DL', 'TE', 'QB'] },
  { name: 'UCF', state: 'FL', region: 'SOUTH', pipelines: ['WR', 'RB', 'CB', 'DL'] },
  { name: 'West Virginia', state: 'WV', region: 'NORTHEAST', pipelines: ['OL', 'WR', 'DL', 'S'] },
  { name: 'Iowa State', state: 'IA', region: 'MIDWEST', pipelines: ['RB', 'TE', 'LB', 'CB'] },
  { name: 'Kansas', state: 'KS', region: 'MIDWEST', pipelines: ['OL', 'DL', 'RB', 'CB'] },
  { name: 'Michigan State', state: 'MI', region: 'MIDWEST', pipelines: ['RB', 'WR', 'DL', 'OL', 'P'] },
  { name: 'Minnesota', state: 'MN', region: 'MIDWEST', pipelines: ['OL', 'S', 'WR', 'RB', 'DL'] },
  { name: 'Illinois', state: 'IL', region: 'MIDWEST', pipelines: ['DL', 'CB', 'S', 'OL'] },
  { name: 'Indiana', state: 'IN', region: 'MIDWEST', pipelines: ['LB', 'WR', 'OL', 'RB'] },
  { name: 'Purdue', state: 'IN', region: 'MIDWEST', pipelines: ['WR', 'DL', 'QB', 'TE'] },
  { name: 'Northwestern', state: 'IL', region: 'MIDWEST', pipelines: ['OL', 'LB', 'CB', 'S'] },
  { name: 'Maryland', state: 'MD', region: 'NORTHEAST', pipelines: ['WR', 'S', 'CB', 'OL'] },
  { name: 'Rutgers', state: 'NJ', region: 'NORTHEAST', pipelines: ['CB', 'S', 'RB', 'P'] },
  { name: 'Kentucky', state: 'KY', region: 'SOUTH', pipelines: ['LB', 'DL', 'OL', 'RB', 'QB'] },
  { name: 'South Carolina', state: 'SC', region: 'SOUTH', pipelines: ['CB', 'WR', 'DL', 'TE'] },
  { name: 'Ole Miss', state: 'MS', region: 'SOUTH', pipelines: ['WR', 'QB', 'DL', 'RB', 'OL'] },
  { name: 'Mississippi State', state: 'MS', region: 'SOUTH', pipelines: ['DL', 'CB', 'LB', 'OL'] },
  { name: 'Arkansas', state: 'AR', region: 'SOUTH', pipelines: ['OL', 'DL', 'LB', 'TE', 'WR'] },
  { name: 'Missouri', state: 'MO', region: 'MIDWEST', pipelines: ['DL', 'WR', 'CB', 'OL'] },
  { name: 'Vanderbilt', state: 'TN', region: 'SOUTH', pipelines: ['OL', 'LB', 'CB', 'K'] },
  { name: 'North Carolina', state: 'NC', region: 'SOUTH', pipelines: ['QB', 'WR', 'RB', 'DL'] },
  { name: 'NC State', state: 'NC', region: 'SOUTH', pipelines: ['OL', 'DL', 'LB', 'QB', 'P'] },
  { name: 'Virginia Tech', state: 'VA', region: 'SOUTH', pipelines: ['CB', 'S', 'LB', 'OL'] },
  { name: 'Virginia', state: 'VA', region: 'SOUTH', pipelines: ['OL', 'WR', 'TE', 'S'] },
  { name: 'Duke', state: 'NC', region: 'SOUTH', pipelines: ['OL', 'QB', 'DL', 'LB'] },
  { name: 'Wake Forest', state: 'NC', region: 'SOUTH', pipelines: ['WR', 'OL', 'S', 'DL'] },
  { name: 'Georgia Tech', state: 'GA', region: 'SOUTH', pipelines: ['WR', 'DL', 'OL', 'P'] },
  { name: 'Louisville', state: 'KY', region: 'SOUTH', pipelines: ['QB', 'WR', 'DL', 'CB'] },
  { name: 'Pittsburgh', state: 'PA', region: 'NORTHEAST', pipelines: ['DL', 'WR', 'OL', 'S'] },
  { name: 'Syracuse', state: 'NY', region: 'NORTHEAST', pipelines: ['RB', 'OL', 'CB', 'DL'] },
  { name: 'Boston College', state: 'MA', region: 'NORTHEAST', pipelines: ['OL', 'DL', 'WR', 'TE'] },
  { name: 'California', state: 'CA', region: 'WEST_COAST', pipelines: ['QB', 'RB', 'S', 'CB', 'OL'] },
  { name: 'Oregon State', state: 'OR', region: 'WEST_COAST', pipelines: ['OL', 'TE', 'WR', 'DL'] },
  { name: 'Washington State', state: 'WA', region: 'WEST_COAST', pipelines: ['QB', 'WR', 'OL', 'LB'] },
  { name: 'Fresno State', state: 'CA', region: 'WEST_COAST', pipelines: ['QB', 'WR', 'S', 'OL'] },
  { name: 'San Diego State', state: 'CA', region: 'WEST_COAST', pipelines: ['RB', 'CB', 'S', 'P'] },
  { name: 'UNLV', state: 'NV', region: 'WEST_COAST', pipelines: ['WR', 'RB', 'LB', 'K'] },
  { name: 'Nevada', state: 'NV', region: 'WEST_COAST', pipelines: ['QB', 'WR', 'OL', 'DL'] },
  { name: 'Air Force', state: 'CO', region: 'WEST_COAST', pipelines: ['OL', 'LB', 'S', 'RB'] },
  { name: 'Colorado State', state: 'CO', region: 'WEST_COAST', pipelines: ['TE', 'WR', 'DL', 'P'] },
  { name: 'Wyoming', state: 'WY', region: 'WEST_COAST', pipelines: ['QB', 'LB', 'OL', 'DL'] },
  { name: 'Utah State', state: 'UT', region: 'POLYNESIAN', pipelines: ['QB', 'LB', 'WR', 'DL'] },
  { name: 'San Jose State', state: 'CA', region: 'WEST_COAST', pipelines: ['OL', 'WR', 'DL', 'CB'] },
  { name: 'Hawaii', state: 'HI', region: 'POLYNESIAN', pipelines: ['OL', 'DL', 'LB', 'WR'] },
  { name: 'New Mexico', state: 'NM', region: 'LATIN_AMERICAN', pipelines: ['OL', 'RB', 'S', 'LB'] },
  { name: 'Memphis', state: 'TN', region: 'SOUTH', pipelines: ['RB', 'WR', 'OL', 'K'] },
  { name: 'Tulane', state: 'LA', region: 'SOUTH', pipelines: ['RB', 'WR', 'LB', 'DL'] },
  { name: 'UTSA', state: 'TX', region: 'TEXAS_GULF', pipelines: ['DL', 'WR', 'CB', 'OL'] },
  { name: 'South Florida', state: 'FL', region: 'SOUTH', pipelines: ['WR', 'LB', 'DL', 'CB'] },
  { name: 'East Carolina', state: 'NC', region: 'SOUTH', pipelines: ['WR', 'CB', 'LB', 'OL'] },
  { name: 'Navy', state: 'MD', region: 'NORTHEAST', pipelines: ['OL', 'LB', 'RB', 'S'] },
  { name: 'Army', state: 'NY', region: 'NORTHEAST', pipelines: ['OL', 'LB', 'DL', 'RB'] },
  { name: 'Temple', state: 'PA', region: 'NORTHEAST', pipelines: ['DL', 'LB', 'CB', 'OL'] },
  { name: 'North Texas', state: 'TX', region: 'TEXAS_GULF', pipelines: ['WR', 'QB', 'RB', 'OL'] },
  { name: 'Rice', state: 'TX', region: 'TEXAS_GULF', pipelines: ['OL', 'TE', 'WR', 'K'] },
  { name: 'UAB', state: 'AL', region: 'SOUTH', pipelines: ['DL', 'RB', 'WR', 'LB'] },
  { name: 'Tulsa', state: 'OK', region: 'TEXAS_GULF', pipelines: ['OL', 'LB', 'WR', 'DL'] },
  { name: 'Charlotte', state: 'NC', region: 'SOUTH', pipelines: ['DL', 'OL', 'WR', 'LB'] },
  { name: 'FAU', state: 'FL', region: 'SOUTH', pipelines: ['RB', 'TE', 'DL', 'CB'] },
  { name: 'FIU', state: 'FL', region: 'LATIN_AMERICAN', pipelines: ['WR', 'CB', 'DL', 'RB'] },
  { name: 'Appalachian State', state: 'NC', region: 'SOUTH', pipelines: ['RB', 'OL', 'LB', 'CB'] },
  { name: 'Coastal Carolina', state: 'SC', region: 'SOUTH', pipelines: ['TE', 'WR', 'DL', 'QB'] },
  { name: 'James Madison', state: 'VA', region: 'SOUTH', pipelines: ['DL', 'LB', 'WR', 'OL'] },
  { name: 'Marshall', state: 'WV', region: 'NORTHEAST', pipelines: ['WR', 'RB', 'DL', 'CB'] },
  { name: 'Troy', state: 'AL', region: 'SOUTH', pipelines: ['DL', 'LB', 'WR', 'RB'] },
  { name: 'Louisiana', state: 'LA', region: 'SOUTH', pipelines: ['OL', 'RB', 'CB', 'DL'] },
  { name: 'South Alabama', state: 'AL', region: 'SOUTH', pipelines: ['WR', 'TE', 'CB', 'DL'] },
  { name: 'Georgia Southern', state: 'GA', region: 'SOUTH', pipelines: ['RB', 'CB', 'K', 'LB'] },
  { name: 'Georgia State', state: 'GA', region: 'SOUTH', pipelines: ['OL', 'WR', 'DL', 'S'] },
  { name: 'Southern Miss', state: 'MS', region: 'SOUTH', pipelines: ['WR', 'RB', 'DL', 'LB'] },
  { name: 'Texas State', state: 'TX', region: 'TEXAS_GULF', pipelines: ['OL', 'WR', 'DL', 'RB'] },
  { name: 'Arkansas State', state: 'AR', region: 'SOUTH', pipelines: ['WR', 'LB', 'DL', 'K'] },
  { name: 'Old Dominion', state: 'VA', region: 'SOUTH', pipelines: ['OL', 'DL', 'TE', 'LB'] },
  { name: 'Liberty', state: 'VA', region: 'SOUTH', pipelines: ['QB', 'WR', 'DL', 'LB'] },
  { name: 'Western Kentucky', state: 'KY', region: 'SOUTH', pipelines: ['QB', 'WR', 'OL', 'DL'] },
  { name: 'Middle Tennessee', state: 'TN', region: 'SOUTH', pipelines: ['S', 'CB', 'WR', 'DL'] },
  { name: 'Jacksonville State', state: 'AL', region: 'SOUTH', pipelines: ['DL', 'OL', 'RB', 'CB'] },
  { name: 'Sam Houston', state: 'TX', region: 'TEXAS_GULF', pipelines: ['OL', 'CB', 'WR', 'DL'] },
  { name: 'New Mexico State', state: 'NM', region: 'LATIN_AMERICAN', pipelines: ['OL', 'WR', 'LB', 'K'] },
  { name: 'UTEP', state: 'TX', region: 'LATIN_AMERICAN', pipelines: ['OL', 'RB', 'DL', 'LB'] },
  { name: 'Kennesaw State', state: 'GA', region: 'SOUTH', pipelines: ['OL', 'LB', 'RB', 'S'] },
  { name: 'Toledo', state: 'OH', region: 'MIDWEST', pipelines: ['CB', 'WR', 'RB', 'OL'] },
  { name: 'Miami (OH)', state: 'OH', region: 'MIDWEST', pipelines: ['QB', 'DL', 'OL', 'K'] },
  { name: 'Ohio', state: 'OH', region: 'MIDWEST', pipelines: ['OL', 'WR', 'S', 'DL'] },
  { name: 'Bowling Green', state: 'OH', region: 'MIDWEST', pipelines: ['TE', 'WR', 'DL', 'CB'] },
  { name: 'Northern Illinois', state: 'IL', region: 'MIDWEST', pipelines: ['OL', 'DL', 'RB', 'S'] },
  { name: 'Western Michigan', state: 'MI', region: 'MIDWEST', pipelines: ['WR', 'OL', 'DL', 'LB'] },
  { name: 'Central Michigan', state: 'MI', region: 'MIDWEST', pipelines: ['OL', 'WR', 'DL', 'TE'] },
  { name: 'Eastern Michigan', state: 'MI', region: 'MIDWEST', pipelines: ['DL', 'OL', 'WR', 'K'] },
  { name: 'Ball State', state: 'IN', region: 'MIDWEST', pipelines: ['OL', 'WR', 'LB', 'CB'] },
  { name: 'Buffalo', state: 'NY', region: 'NORTHEAST', pipelines: ['DL', 'LB', 'RB', 'OL'] },
  { name: 'Kent State', state: 'OH', region: 'MIDWEST', pipelines: ['WR', 'RB', 'S', 'OL'] },
  { name: 'Akron', state: 'OH', region: 'MIDWEST', pipelines: ['LB', 'DL', 'OL', 'WR'] },
  { name: 'UMass', state: 'MA', region: 'NORTHEAST', pipelines: ['WR', 'OL', 'DL', 'TE'] },
  { name: 'UConn', state: 'CT', region: 'NORTHEAST', pipelines: ['OL', 'DL', 'LB', 'CB'] },
  { name: 'North Dakota State', state: 'ND', region: 'MIDWEST', pipelines: ['OL', 'QB', 'WR', 'DL'] },
  { name: 'South Dakota State', state: 'SD', region: 'MIDWEST', pipelines: ['TE', 'OL', 'RB', 'LB'] },
];

export const COLLEGE_NAMES_134: readonly string[] = COLLEGE_FOOTBALL_134_DATABASE.map((c) => c.name);

export function pickPositionWeightedCollege(
  pos: Player['pos'] | undefined,
  rng: SimpleRng
): string {
  if (!pos) return rng.pick(COLLEGE_NAMES_134);
  // 65% chance to draw from position-pipeline schools (e.g. Iowa/Wisconsin for OL/TE, LSU/Ohio State for WR/DB, Alabama/Georgia for Front-7)
  if (rng.chance(0.65)) {
    const pipelineMatches = COLLEGE_FOOTBALL_134_DATABASE.filter((c) =>
      c.pipelines.includes(pos)
    );
    if (pipelineMatches.length > 0) {
      // Extra weight to top 16 elite factories on 45% of pipeline hits
      const eliteFactories = pipelineMatches.slice(0, Math.min(16, pipelineMatches.length));
      if (eliteFactories.length > 0 && rng.chance(0.45)) {
        return rng.pick(eliteFactories).name;
      }
      return rng.pick(pipelineMatches).name;
    }
  }
  return rng.pick(COLLEGE_NAMES_134);
}

// ============================================================================
// 4. 140+ FOOTBALL HOTBED HOMETOWNS DATABASE
// ============================================================================

export interface HometownEntry {
  city: string;
  state: string;
  region: CulturalRegionId;
}

export const FOOTBALL_HOMETOWNS: readonly HometownEntry[] = [
  { city: 'Miami', state: 'FL', region: 'SOUTH' },
  { city: 'Fort Lauderdale', state: 'FL', region: 'SOUTH' },
  { city: 'Bradenton', state: 'FL', region: 'SOUTH' },
  { city: 'Tampa', state: 'FL', region: 'SOUTH' },
  { city: 'Jacksonville', state: 'FL', region: 'SOUTH' },
  { city: 'Orlando', state: 'FL', region: 'SOUTH' },
  { city: 'Tallahassee', state: 'FL', region: 'SOUTH' },
  { city: 'Pensacola', state: 'FL', region: 'SOUTH' },
  { city: 'Atlanta', state: 'GA', region: 'SOUTH' },
  { city: 'Valdosta', state: 'GA', region: 'SOUTH' },
  { city: 'Savannah', state: 'GA', region: 'SOUTH' },
  { city: 'Buford', state: 'GA', region: 'SOUTH' },
  { city: 'Marietta', state: 'GA', region: 'SOUTH' },
  { city: 'Macon', state: 'GA', region: 'SOUTH' },
  { city: 'Birmingham', state: 'AL', region: 'SOUTH' },
  { city: 'Mobile', state: 'AL', region: 'SOUTH' },
  { city: 'Hoover', state: 'AL', region: 'SOUTH' },
  { city: 'Montgomery', state: 'AL', region: 'SOUTH' },
  { city: 'New Orleans', state: 'LA', region: 'SOUTH' },
  { city: 'Baton Rouge', state: 'LA', region: 'SOUTH' },
  { city: 'Shreveport', state: 'LA', region: 'SOUTH' },
  { city: 'Lafayette', state: 'LA', region: 'SOUTH' },
  { city: 'Jackson', state: 'MS', region: 'SOUTH' },
  { city: 'Hattiesburg', state: 'MS', region: 'SOUTH' },
  { city: 'Charlotte', state: 'NC', region: 'SOUTH' },
  { city: 'Raleigh', state: 'NC', region: 'SOUTH' },
  { city: 'Greensboro', state: 'NC', region: 'SOUTH' },
  { city: 'Columbia', state: 'SC', region: 'SOUTH' },
  { city: 'Charleston', state: 'SC', region: 'SOUTH' },
  { city: 'Greenville', state: 'SC', region: 'SOUTH' },
  { city: 'Nashville', state: 'TN', region: 'SOUTH' },
  { city: 'Memphis', state: 'TN', region: 'SOUTH' },
  { city: 'Knoxville', state: 'TN', region: 'SOUTH' },
  { city: 'Virginia Beach', state: 'VA', region: 'SOUTH' },
  { city: 'Richmond', state: 'VA', region: 'SOUTH' },
  { city: 'Norfolk', state: 'VA', region: 'SOUTH' },
  { city: 'Little Rock', state: 'AR', region: 'SOUTH' },
  { city: 'Louisville', state: 'KY', region: 'SOUTH' },
  { city: 'Lexington', state: 'KY', region: 'SOUTH' },
  // Texas & Gulf
  { city: 'Katy', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'Houston', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'Dallas', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'DeSoto', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'Duncanville', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'Allen', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'Frisco', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'Austin', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'San Antonio', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'Fort Worth', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'Arlington', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'Sugar Land', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'Southlake', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'Aledo', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'Beaumont', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'Lubbock', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'Waco', state: 'TX', region: 'TEXAS_GULF' },
  { city: 'Tulsa', state: 'OK', region: 'TEXAS_GULF' },
  { city: 'Oklahoma City', state: 'OK', region: 'TEXAS_GULF' },
  { city: 'Norman', state: 'OK', region: 'TEXAS_GULF' },
  // Midwest
  { city: 'St. Louis', state: 'MO', region: 'MIDWEST' },
  { city: 'Kansas City', state: 'MO', region: 'MIDWEST' },
  { city: 'Chicago', state: 'IL', region: 'MIDWEST' },
  { city: 'Naperville', state: 'IL', region: 'MIDWEST' },
  { city: 'East St. Louis', state: 'IL', region: 'MIDWEST' },
  { city: 'Detroit', state: 'MI', region: 'MIDWEST' },
  { city: 'Grand Rapids', state: 'MI', region: 'MIDWEST' },
  { city: 'Ann Arbor', state: 'MI', region: 'MIDWEST' },
  { city: 'Cleveland', state: 'OH', region: 'MIDWEST' },
  { city: 'Columbus', state: 'OH', region: 'MIDWEST' },
  { city: 'Cincinnati', state: 'OH', region: 'MIDWEST' },
  { city: 'Massillon', state: 'OH', region: 'MIDWEST' },
  { city: 'Akron', state: 'OH', region: 'MIDWEST' },
  { city: 'Toledo', state: 'OH', region: 'MIDWEST' },
  { city: 'Indianapolis', state: 'IN', region: 'MIDWEST' },
  { city: 'Fort Wayne', state: 'IN', region: 'MIDWEST' },
  { city: 'Milwaukee', state: 'WI', region: 'MIDWEST' },
  { city: 'Madison', state: 'WI', region: 'MIDWEST' },
  { city: 'Minneapolis', state: 'MN', region: 'MIDWEST' },
  { city: 'Des Moines', state: 'IA', region: 'MIDWEST' },
  { city: 'Cedar Rapids', state: 'IA', region: 'MIDWEST' },
  { city: 'Omaha', state: 'NE', region: 'MIDWEST' },
  { city: 'Wichita', state: 'KS', region: 'MIDWEST' },
  { city: 'Fargo', state: 'ND', region: 'MIDWEST' },
  { city: 'Sioux Falls', state: 'SD', region: 'MIDWEST' },
  // West Coast & Mountain
  { city: 'Long Beach', state: 'CA', region: 'WEST_COAST' },
  { city: 'Los Angeles', state: 'CA', region: 'WEST_COAST' },
  { city: 'Santa Ana', state: 'CA', region: 'WEST_COAST' },
  { city: 'Corona', state: 'CA', region: 'WEST_COAST' },
  { city: 'Bellflower', state: 'CA', region: 'WEST_COAST' },
  { city: 'San Diego', state: 'CA', region: 'WEST_COAST' },
  { city: 'Oakland', state: 'CA', region: 'WEST_COAST' },
  { city: 'Concord', state: 'CA', region: 'WEST_COAST' },
  { city: 'Sacramento', state: 'CA', region: 'WEST_COAST' },
  { city: 'Fresno', state: 'CA', region: 'WEST_COAST' },
  { city: 'Bakersfield', state: 'CA', region: 'WEST_COAST' },
  { city: 'San Jose', state: 'CA', region: 'WEST_COAST' },
  { city: 'Boise', state: 'ID', region: 'WEST_COAST' },
  { city: 'Seattle', state: 'WA', region: 'WEST_COAST' },
  { city: 'Tacoma', state: 'WA', region: 'WEST_COAST' },
  { city: 'Bellevue', state: 'WA', region: 'WEST_COAST' },
  { city: 'Portland', state: 'OR', region: 'WEST_COAST' },
  { city: 'Phoenix', state: 'AZ', region: 'WEST_COAST' },
  { city: 'Chandler', state: 'AZ', region: 'WEST_COAST' },
  { city: 'Scottsdale', state: 'AZ', region: 'WEST_COAST' },
  { city: 'Tucson', state: 'AZ', region: 'WEST_COAST' },
  { city: 'Las Vegas', state: 'NV', region: 'WEST_COAST' },
  { city: 'Henderson', state: 'NV', region: 'WEST_COAST' },
  { city: 'Denver', state: 'CO', region: 'WEST_COAST' },
  { city: 'Aurora', state: 'CO', region: 'WEST_COAST' },
  // Polynesian / Pacific
  { city: 'Kahuku', state: 'HI', region: 'POLYNESIAN' },
  { city: 'Honolulu', state: 'HI', region: 'POLYNESIAN' },
  { city: 'Ewa Beach', state: 'HI', region: 'POLYNESIAN' },
  { city: 'Mililani', state: 'HI', region: 'POLYNESIAN' },
  { city: 'Salt Lake City', state: 'UT', region: 'POLYNESIAN' },
  { city: 'Provo', state: 'UT', region: 'POLYNESIAN' },
  { city: 'Draper', state: 'UT', region: 'POLYNESIAN' },
  { city: 'Pago Pago', state: 'AS', region: 'POLYNESIAN' },
  // Northeast & Mid-Atlantic
  { city: 'Pittsburgh', state: 'PA', region: 'NORTHEAST' },
  { city: 'Philadelphia', state: 'PA', region: 'NORTHEAST' },
  { city: 'Harrisburg', state: 'PA', region: 'NORTHEAST' },
  { city: 'Allentown', state: 'PA', region: 'NORTHEAST' },
  { city: 'Baltimore', state: 'MD', region: 'NORTHEAST' },
  { city: 'Hyattsville', state: 'MD', region: 'NORTHEAST' },
  { city: 'Washington', state: 'DC', region: 'NORTHEAST' },
  { city: 'Newark', state: 'NJ', region: 'NORTHEAST' },
  { city: 'Oradell', state: 'NJ', region: 'NORTHEAST' },
  { city: 'Ramsey', state: 'NJ', region: 'NORTHEAST' },
  { city: 'Brooklyn', state: 'NY', region: 'NORTHEAST' },
  { city: 'Buffalo', state: 'NY', region: 'NORTHEAST' },
  { city: 'Syracuse', state: 'NY', region: 'NORTHEAST' },
  { city: 'Boston', state: 'MA', region: 'NORTHEAST' },
  { city: 'Hartford', state: 'CT', region: 'NORTHEAST' },
  { city: 'Wilmington', state: 'DE', region: 'NORTHEAST' },
  // Latin-American & Border Southwest
  { city: 'El Paso', state: 'TX', region: 'LATIN_AMERICAN' },
  { city: 'McAllen', state: 'TX', region: 'LATIN_AMERICAN' },
  { city: 'Albuquerque', state: 'NM', region: 'LATIN_AMERICAN' },
  { city: 'Chula Vista', state: 'CA', region: 'LATIN_AMERICAN' },
  { city: 'Hialeah', state: 'FL', region: 'LATIN_AMERICAN' },
  // Nigerian-American / Diaspora Hubs & European Hubs
  { city: 'Sugar Land', state: 'TX', region: 'NIGERIAN_WEST_AFRICAN' },
  { city: 'Bowie', state: 'MD', region: 'NIGERIAN_WEST_AFRICAN' },
  { city: 'Laurel', state: 'MD', region: 'NIGERIAN_WEST_AFRICAN' },
  { city: 'Plano', state: 'TX', region: 'NIGERIAN_WEST_AFRICAN' },
  { city: 'Lagos', state: 'NG', region: 'NIGERIAN_WEST_AFRICAN' },
  { city: 'London', state: 'UK', region: 'EUROPEAN' },
  { city: 'Munich', state: 'DE', region: 'EUROPEAN' },
  { city: 'Stockholm', state: 'SE', region: 'EUROPEAN' },
  { city: 'Toronto', state: 'ON', region: 'EUROPEAN' },
];

export function pickHometownForCollege(
  collegeName: string | undefined,
  rng: SimpleRng
): { hometownCity: string; hometownState: string } {
  const collegeEntry = collegeName
    ? COLLEGE_FOOTBALL_134_DATABASE.find((c) => c.name === collegeName)
    : undefined;
  if (collegeEntry && rng.chance(0.55)) {
    const regional = FOOTBALL_HOMETOWNS.filter((h) => h.region === collegeEntry.region);
    if (regional.length > 0) {
      const picked = rng.pick(regional);
      return { hometownCity: picked.city, hometownState: picked.state };
    }
  }
  const picked = rng.pick(FOOTBALL_HOMETOWNS);
  return { hometownCity: picked.city, hometownState: picked.state };
}

// ============================================================================
// 5. NAME PARSING & SAME-TEAM + GLOBAL ZERO-COLLISION HELPERS
// ============================================================================

export interface ParsedPersonName {
  prefix: string;
  firstName: string;
  middle: string;
  lastName: string;
  suffix: string;
  trailingParen: string;
}

const KNOWN_PREFIXES = new Set([
  'dr.', 'dr', 'mayor', 'councilman', 'councilwoman', 'coach', 'gm', 'ceo', 'vp',
]);
const KNOWN_SUFFIXES = new Set(['jr.', 'jr', 'sr.', 'sr', 'ii', 'iii', 'iv', 'v']);

export function sanitizePersonName(
  rawName: string | undefined | null,
  seedHint = 'nfu_person'
): string {
  const raw = (rawName || '').trim();
  if (!raw) {
    const [h1, h2] = hashSeed48(seedHint);
    const f = LIVING_WORLD_MALE_FIRST_NAMES[h1 % LIVING_WORLD_MALE_FIRST_NAMES.length] || 'Jalen';
    const l = LIVING_WORLD_SURNAMES[h2 % LIVING_WORLD_SURNAMES.length] || 'Vance';
    return `${f} ${l}`;
  }
  if (/^VACANT\b/i.test(raw) || raw.includes('VACANT —')) {
    return raw;
  }
  const hasCorruptToken = /\b(undefined|null|NaN)\b/i.test(raw);
  if (!hasCorruptToken) {
    const tokens = raw.split(/\s+/).filter(Boolean);
    if (tokens.length >= 2) return raw;
  }
  const [h1, h2] = hashSeed48(`${raw}_${seedHint}`);
  const cleanTokens = raw
    .split(/\s+/)
    .filter((t) => Boolean(t) && !/^(undefined|null|NaN)$/i.test(t));
  const first =
    cleanTokens[0] ||
    LIVING_WORLD_MALE_FIRST_NAMES[h1 % LIVING_WORLD_MALE_FIRST_NAMES.length] ||
    'Marcus';
  const last =
    cleanTokens.length > 1
      ? cleanTokens[cleanTokens.length - 1]
      : LIVING_WORLD_SURNAMES[h2 % LIVING_WORLD_SURNAMES.length] || 'Vance';
  const mid = cleanTokens.length > 2 ? cleanTokens.slice(1, -1).join(' ') : '';
  return [first, mid, last].filter(Boolean).join(' ');
}

export function parsePersonNameParts(rawName: string): ParsedPersonName {
  let working = sanitizePersonName(rawName, rawName || 'parse_fallback');
  let trailingParen = '';
  const parenMatch = working.match(/\s*(\([^)]*\))\s*$/);
  if (parenMatch) {
    trailingParen = parenMatch[1];
    working = working.slice(0, parenMatch.index).trim();
  }

  const tokens = working
    .split(/\s+/)
    .filter((t) => Boolean(t) && !/^(undefined|null|NaN)$/i.test(t));
  let prefix = '';
  while (tokens.length > 2 && KNOWN_PREFIXES.has(tokens[0].toLowerCase())) {
    prefix = prefix ? `${prefix} ${tokens.shift()}` : (tokens.shift() as string);
  }
  let suffix = '';
  while (tokens.length > 2 && KNOWN_SUFFIXES.has(tokens[tokens.length - 1].toLowerCase())) {
    const popped = tokens.pop() as string;
    suffix = suffix ? `${popped} ${suffix}` : popped;
  }

  const [h1, h2] = hashSeed48(rawName || 'fallback_person');
  const firstName =
    tokens[0] ||
    LIVING_WORLD_MALE_FIRST_NAMES[h1 % LIVING_WORLD_MALE_FIRST_NAMES.length] ||
    'Jalen';
  const lastName =
    tokens.length > 1
      ? tokens[tokens.length - 1]
      : LIVING_WORLD_SURNAMES[h2 % LIVING_WORLD_SURNAMES.length] || 'Vance';
  const middle = tokens.length > 2 ? tokens.slice(1, -1).join(' ') : '';

  return { prefix, firstName, middle, lastName, suffix, trailingParen };
}

export function assemblePersonName(parts: ParsedPersonName): string {
  const core = [parts.prefix, parts.firstName, parts.middle, parts.lastName, parts.suffix]
    .filter((s) => Boolean(s && s.trim() && !/^(undefined|null|NaN)$/i.test(s.trim())))
    .join(' ');
  const full = parts.trailingParen ? `${core} ${parts.trailingParen}`.trim() : core.trim();
  return sanitizePersonName(full, core);
}

export function normalizeFullNameKey(rawName: string): string {
  const parts = parsePersonNameParts(rawName);
  return `${parts.firstName} ${parts.lastName}${parts.suffix ? ' ' + parts.suffix : ''}`
    .trim()
    .toLowerCase();
}

function pickUnusedFirstName(
  rng: SimpleRng,
  allowFemale: boolean,
  teamUsedFirst: Set<string> | null
): string {
  const pool =
    allowFemale && rng.chance(0.32)
      ? LIVING_WORLD_FEMALE_FIRST_NAMES
      : LIVING_WORLD_MALE_FIRST_NAMES;
  const start = Math.abs(rng.int(0, Math.max(0, pool.length - 1)));
  for (let i = 0; i < pool.length; i++) {
    const cand = pool[(start + i) % pool.length];
    if (cand && (!teamUsedFirst || !teamUsedFirst.has(cand.toLowerCase()))) {
      return cand;
    }
  }
  // Fallback across entire combined first-name bank
  for (const cand of LIVING_WORLD_ALL_FIRST_NAMES) {
    if (cand && (!teamUsedFirst || !teamUsedFirst.has(cand.toLowerCase()))) return cand;
  }
  return rng.pick(LIVING_WORLD_ALL_FIRST_NAMES) || 'Marcus';
}

function pickUnusedSurname(
  rng: SimpleRng,
  teamUsedLast: Set<string> | null
): string {
  const pool = LIVING_WORLD_SURNAMES;
  const start = Math.abs(rng.int(0, Math.max(0, pool.length - 1)));
  for (let i = 0; i < pool.length; i++) {
    const cand = pool[(start + i) % pool.length];
    if (cand && (!teamUsedLast || !teamUsedLast.has(cand.toLowerCase()))) {
      return cand;
    }
  }
  return rng.pick(pool) || 'Vance';
}

function resolveZeroCollisionPersonName(params: {
  currentName: string | undefined;
  rng: SimpleRng;
  activeClaimedFullNames: Set<string>;
  historicalRetiredFullNames: Set<string>;
  teamUsedFirst?: Set<string> | null;
  teamUsedLast?: Set<string> | null;
  allowFemale?: boolean;
  allowSuffix?: boolean;
  isBloodRelativeLegacy?: boolean;
  allowReuseOfHistoricalSelf?: boolean;
}): { name: string; changed: boolean } {
  const rawInput = (params.currentName || '').trim();
  // Preserve intentional VACANT seat markers from Patch 6.3.7
  if (/^VACANT\b/i.test(rawInput) || rawInput.includes('VACANT —')) {
    return { name: rawInput, changed: false };
  }
  const hadCorruptToken = !rawInput || /\b(undefined|null|NaN)\b/i.test(rawInput);
  const raw = sanitizePersonName(rawInput, rawInput || 'resolve_person');
  const parsed = parsePersonNameParts(raw || 'Jalen Vance');
  const allowFemale = Boolean(params.allowFemale);

  let first = parsed.firstName || 'Jalen';
  let last = parsed.lastName || 'Vance';
  let suffix = parsed.suffix;
  let middle = parsed.middle;

  const isGlobalTaken = (f: string, l: string, suf: string) => {
    const key = `${f} ${l}${suf ? ' ' + suf : ''}`.trim().toLowerCase();
    if (params.activeClaimedFullNames.has(key)) return true;
    if (!params.allowReuseOfHistoricalSelf && params.historicalRetiredFullNames.has(key)) {
      return true;
    }
    return false;
  };

  const firstTakenOnTeam = (f: string) =>
    !params.isBloodRelativeLegacy && Boolean(params.teamUsedFirst?.has(f.toLowerCase()));
  const lastTakenOnTeam = (l: string) =>
    !params.isBloodRelativeLegacy && Boolean(params.teamUsedLast?.has(l.toLowerCase()));

  let changed = hadCorruptToken;

  // Step 1: Fix team-level first/last collisions first (Rule B)
  if (firstTakenOnTeam(first)) {
    first = pickUnusedFirstName(params.rng, allowFemale, params.teamUsedFirst || null);
    changed = true;
  }
  if (lastTakenOnTeam(last)) {
    last = pickUnusedSurname(params.rng, params.teamUsedLast || null);
    changed = true;
  }

  // Step 2: Fix global full-name collisions (Rule A) while maintaining Rule B
  let guard = 0;
  while (isGlobalTaken(first, last, suffix) && guard < 120) {
    changed = true;
    guard++;
    if (guard % 2 === 1) {
      last = pickUnusedSurname(params.rng, params.teamUsedLast || null);
    } else {
      first = pickUnusedFirstName(params.rng, allowFemale, params.teamUsedFirst || null);
    }
    if (guard > 60 && params.allowSuffix) {
      suffix = params.rng.pick(['Jr.', 'II', 'III', 'IV']);
    }
  }

  // Absolute fallback if still colliding
  if (isGlobalTaken(first, last, suffix)) {
    changed = true;
    middle = `${String.fromCharCode(65 + Math.abs(params.rng.int(0, 25)) % 26)}.`;
    first = pickUnusedFirstName(params.rng, allowFemale, params.teamUsedFirst || null);
    last = pickUnusedSurname(params.rng, params.teamUsedLast || null);
  }

  const finalFullKey = `${first} ${last}${suffix ? ' ' + suffix : ''}`.trim().toLowerCase();
  params.activeClaimedFullNames.add(finalFullKey);
  if (!params.isBloodRelativeLegacy) {
    params.teamUsedFirst?.add(first.toLowerCase());
    params.teamUsedLast?.add(last.toLowerCase());
  }

  const finalName = assemblePersonName({
    prefix: parsed.prefix,
    firstName: first,
    middle,
    lastName: last,
    suffix,
    trailingParen: parsed.trailingParen,
  });

  return {
    name: changed ? finalName : raw,
    changed: changed && finalName !== rawInput,
  };
}

// ============================================================================
// 6. ALMA MATER PIPELINE SYNERGY HELPER
// ============================================================================

export interface AlmaMaterPipelineMatchResult {
  college: string;
  matchedCoachName: string;
  matchedCoachRole: string;
  schemeFitBonusPct: number;
}

function getRelevantPositionCoachIds(pos?: Player['pos']): StaffRoleId[] {
  switch (pos) {
    case 'QB':
      return ['scout', 'gm', 'qb_coach', 'asst_qb_wr', 'oc', 'off_pgc', 'hc'];
    case 'RB':
      return ['scout', 'gm', 'rb_coach', 'off_pgc', 'oc', 'hc'];
    case 'WR':
      return ['scout', 'gm', 'wr_coach', 'asst_qb_wr', 'off_pgc', 'oc', 'hc'];
    case 'TE':
      return ['scout', 'gm', 'te_coach', 'off_pgc', 'oc', 'hc'];
    case 'OL':
      return ['scout', 'gm', 'ol_coach', 'asst_ol', 'off_pgc', 'oc', 'hc'];
    case 'DL':
      return ['scout', 'gm', 'dl_coach', 'def_qc_1', 'dc', 'sr_def_asst', 'hc'];
    case 'LB':
      return ['scout', 'gm', 'lb_coach', 'asst_lb', 'dc', 'sr_def_asst', 'hc'];
    case 'CB':
    case 'S':
      return ['scout', 'gm', 'db_coach', 'asst_db_saf', 'def_asst_nickel', 'dc', 'hc'];
    case 'K':
    case 'P':
      return ['scout', 'gm', 'stc', 'asst_st', 'hc'];
    default:
      return ['scout', 'gm', 'hc', 'oc', 'dc'];
  }
}

export function findAlmaMaterPipelineMatch(
  college: string | undefined,
  staff: StaffMember[] | undefined,
  pos?: Player['pos']
): AlmaMaterPipelineMatchResult | null {
  const target = (college || '').trim().toLowerCase();
  if (!target || !Array.isArray(staff) || staff.length === 0) return null;
  const priorityRoles = getRelevantPositionCoachIds(pos);
  for (const roleId of priorityRoles) {
    const member = staff.find((s) => s.id === roleId);
    if (member?.almaMaterCollege && member.almaMaterCollege.trim().toLowerCase() === target) {
      return {
        college: member.almaMaterCollege,
        matchedCoachName: member.name,
        matchedCoachRole: member.role,
        schemeFitBonusPct: 5,
      };
    }
  }
  return null;
}

// ============================================================================
// 7. GENERATIONAL BLOODLINE PROSPECTS IN EVERY DRAFT CLASS
// ============================================================================

export function stampGenerationalBloodlineProspects(
  prospects: DraftProspect[],
  state: Pick<LeagueState, 'owners' | 'userTeamId' | 'retiredJerseys' | 'seasonYear' | 'universeSeed'>
): DraftProspect[] {
  if (!Array.isArray(prospects) || prospects.length === 0) return prospects;
  const existingBloodlines = prospects.filter((p) => p.isBloodRelativeLegacy);
  if (existingBloodlines.length >= 2) return prospects;

  const rng = createLivingWorldRng(
    `${state.universeSeed || 'NFU'}_bloodlines_${state.seasonYear}`
  );
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const rivalTeam =
    state.owners.find((o) => o.id !== state.userTeamId) || userTeam;

  const retiredList = state.retiredJerseys || [];

  const relations: ('Son' | 'Nephew' | 'Younger Brother')[] = [
    'Son',
    'Nephew',
    'Younger Brother',
  ];

  // Pick 2 top-24 prospects (indices 2 and 11) to carry Generational Bloodlines
  const targetIndices = [2, 11].filter((i) => i < prospects.length);
  return prospects.map((pr, idx) => {
    if (pr.isBloodRelativeLegacy) return pr;
    const slot = targetIndices.indexOf(idx);
    if (slot === -1) return pr;

    const parsed = parsePersonNameParts(pr.name);
    const isUserFranchiseLegend = slot === 0;
    const legendTeamAbbr = isUserFranchiseLegend
      ? userTeam?.abbr || 'NFU'
      : rivalTeam?.abbr || 'NFU';
    const existingLegend = isUserFranchiseLegend
      ? retiredList[0]?.playerName
      : retiredList[1]?.playerName;

    // If an existing franchise legend exists, align bloodline legend name; otherwise mint a storied legend sharing the prospect's surname
    let legendName = existingLegend;
    if (!legendName) {
      const legendFirst = rng.pick(LIVING_WORLD_MALE_FIRST_NAMES);
      const safeFirst =
        legendFirst.toLowerCase() === parsed.firstName.toLowerCase()
          ? 'Raymond'
          : legendFirst;
      legendName = `${safeFirst} ${parsed.lastName}`;
    }

    const relation = relations[(state.seasonYear + slot) % relations.length];
    return {
      ...pr,
      isBloodRelativeLegacy: true,
      bloodlineRelation: relation,
      bloodlineLegendName: legendName,
      bloodlineLegendTeamAbbr: legendTeamAbbr,
    };
  });
}

// ============================================================================
// 8. RETIRING PLAYER-TO-COACH & BROADCAST BOOTH ANALYST LIVING WORLD PIPELINE
// ============================================================================

const BROADCAST_NETWORKS = [
  'NFU Sunday Prime Booth',
  'Gridiron Central Studio',
  'Monday Night Live Desk',
  'National Football Union Network',
  'All-22 Film Room Live',
] as const;

const ANALYST_STYLES = [
  'Fiery Trench-Play Breakdown & Film Room Precision',
  'Sharp Quarterback-Eye Pre-Snap Diagnostics',
  'No-Nonsense Championship Locker Room Candor',
  'Players-First Sideline Perspective & Bold Predictions',
] as const;

function mapPlayerPosToCoachingRole(
  pos: Player['pos'],
  isEliteLegend: boolean
): {
  roleId: StaffRoleId;
  roleLabel: string;
  category: FreeAgentStaffCandidate['category'];
  coachTierLabel: string;
  baseSalaryM: number;
} {
  if (isEliteLegend) {
    // Tier 4 Position Coach for retired 90+ OVR superstars / Ring of Honor legends
    switch (pos) {
      case 'QB':
        return { roleId: 'qb_coach', roleLabel: 'Quarterbacks Coach', category: 'POSITION_COACHES', coachTierLabel: 'Tier 4 Position Coach', baseSalaryM: 1.85 };
      case 'RB':
        return { roleId: 'rb_coach', roleLabel: 'Running Backs Coach', category: 'POSITION_COACHES', coachTierLabel: 'Tier 4 Position Coach', baseSalaryM: 1.25 };
      case 'WR':
        return { roleId: 'wr_coach', roleLabel: 'Wide Receivers Coach', category: 'POSITION_COACHES', coachTierLabel: 'Tier 4 Position Coach', baseSalaryM: 1.55 };
      case 'TE':
        return { roleId: 'te_coach', roleLabel: 'Tight Ends Coach', category: 'POSITION_COACHES', coachTierLabel: 'Tier 4 Position Coach', baseSalaryM: 1.2 };
      case 'OL':
        return { roleId: 'ol_coach', roleLabel: 'Offensive Line Coach', category: 'POSITION_COACHES', coachTierLabel: 'Tier 4 Position Coach', baseSalaryM: 1.9 };
      case 'DL':
        return { roleId: 'dl_coach', roleLabel: 'Defensive Line Coach', category: 'POSITION_COACHES', coachTierLabel: 'Tier 4 Position Coach', baseSalaryM: 1.8 };
      case 'LB':
        return { roleId: 'lb_coach', roleLabel: 'Linebackers Coach', category: 'POSITION_COACHES', coachTierLabel: 'Tier 4 Position Coach', baseSalaryM: 1.55 };
      case 'CB':
      case 'S':
        return { roleId: 'db_coach', roleLabel: 'Secondary / Defensive Backs Coach', category: 'POSITION_COACHES', coachTierLabel: 'Tier 4 Position Coach', baseSalaryM: 1.7 };
      default:
        return { roleId: 'stc', roleLabel: 'Special Teams Coordinator', category: 'COORDINATORS', coachTierLabel: 'Tier 2 Coordinator', baseSalaryM: 1.8 };
    }
  }
  // Tier 5 Assistant Position Coach or Tier 6 Quality Control Coach
  switch (pos) {
    case 'QB':
    case 'WR':
      return { roleId: 'asst_qb_wr', roleLabel: 'Assistant QB / WR Coach', category: 'ASSISTANTS_QC', coachTierLabel: 'Tier 5 Asst. Position Coach', baseSalaryM: 0.9 };
    case 'OL':
      return { roleId: 'asst_ol', roleLabel: 'Assistant Offensive Line Coach', category: 'ASSISTANTS_QC', coachTierLabel: 'Tier 5 Asst. Position Coach', baseSalaryM: 0.9 };
    case 'LB':
      return { roleId: 'asst_lb', roleLabel: 'Assistant Linebackers Coach', category: 'ASSISTANTS_QC', coachTierLabel: 'Tier 5 Asst. Position Coach', baseSalaryM: 0.85 };
    case 'CB':
    case 'S':
      return { roleId: 'asst_db_saf', roleLabel: 'Safeties / Assistant DB Coach', category: 'ASSISTANTS_QC', coachTierLabel: 'Tier 5 Asst. Position Coach', baseSalaryM: 0.9 };
    case 'DL':
      return { roleId: 'def_qc_1', roleLabel: 'Defensive Quality Control', category: 'ASSISTANTS_QC', coachTierLabel: 'Tier 6 Quality Control Coach', baseSalaryM: 0.72 };
    default:
      return { roleId: 'off_qc_1', roleLabel: 'Offensive Quality Control', category: 'ASSISTANTS_QC', coachTierLabel: 'Tier 6 Quality Control Coach', baseSalaryM: 0.72 };
  }
}

export function buildLivingWorldRetiringPipelines(
  state: LeagueState,
  wire: BlackMondayTurnoverWireState | null | undefined
): {
  formerPlayerCoachCandidates: FreeAgentStaffCandidate[];
  newBroadcastAnalysts: RetiredBroadcastAnalyst[];
  updatedRetirements: BlackMondayRetirementRecord[];
} {
  const rng = createLivingWorldRng(
    `${state.universeSeed || 'NFU'}_retire_pipe_${state.seasonYear}`
  );
  const playerRetirements = (wire?.retirements || []).filter((r) => r.entityType === 'PLAYER');

  // Sort retiring players by high-IQ coaching potential (position priority + OVR + seasons)
  const highIqPositions = new Set(['QB', 'OL', 'LB', 'S', 'TE', 'WR', 'DL', 'CB', 'RB']);
  const scored = [...playerRetirements]
    .filter((r) => highIqPositions.has(r.posOrRole))
    .sort((a, b) => {
      const aScore = a.ovr + a.seasonsPlayed * 2 + (a.posOrRole === 'QB' || a.posOrRole === 'LB' || a.posOrRole === 'OL' ? 8 : 0);
      const bScore = b.ovr + b.seasonsPlayed * 2 + (b.posOrRole === 'QB' || b.posOrRole === 'LB' || b.posOrRole === 'OL' ? 8 : 0);
      return bScore - aScore;
    });

  const selectedCoachRetirees = scored.slice(0, 6);
  const coachIds = new Set(selectedCoachRetirees.map((r) => r.id));

  // Pick 2 charismatic retiring stars for Broadcast Booth Analysts (different from coaches when possible)
  const analystPool = scored.filter((r) => !coachIds.has(r.id));
  const selectedAnalystRetirees = (analystPool.length >= 2 ? analystPool : scored).slice(0, 2);
  const analystIds = new Set(selectedAnalystRetirees.map((r) => r.id));

  const formerPlayerCoachCandidates: FreeAgentStaffCandidate[] = selectedCoachRetirees.map(
    (ret, idx) => {
      const pos = (ret.posOrRole as Player['pos']) || 'QB';
      const isEliteLegend = ret.ovr >= 90 || ret.allUnionNods >= 3;
      const roleSpec = mapPlayerPosToCoachingRole(pos, isEliteLegend);
      const almaMater = ret.almaMaterCollege || pickPositionWeightedCollege(pos, rng);
      const ht =
        ret.hometownCity && ret.hometownState
          ? { hometownCity: ret.hometownCity, hometownState: ret.hometownState }
          : pickHometownForCollege(almaMater, rng);
      const shortHeadline = ret.careerStatLine.split('·')[0].trim();
      const coachAge = Math.max(33, Math.min(37, ret.age));
      const rating = Math.max(74, Math.min(91, Math.round(ret.ovr * 0.88 + (isEliteLegend ? 8 : 3))));

      return {
        id: `fa_former_player_${state.seasonYear}_${ret.entityId}_${idx}`,
        name: ret.name,
        age: coachAge,
        roleId: roleSpec.roleId,
        roleLabel: roleSpec.roleLabel,
        category: roleSpec.category,
        rating,
        teachingRating: Math.min(96, rating + 5),
        schemeAdaptation: Math.min(94, rating + 2),
        schemeFit:
          pos === 'QB' || pos === 'WR' || pos === 'TE' || pos === 'OL' || pos === 'RB'
            ? 'Pro-Style West Coast & Play-Action'
            : 'Multiple Front & Match-Zone Quarters',
        specialtyTrait: '+10% Locker Room Credibility & Player Relationship Bonus',
        desiredSalaryM: roleSpec.baseSalaryM,
        formerTeamAbbr: ret.teamAbbr,
        formerTeamName: ret.teamName,
        seekingRedemption: false,
        hiredByTeamId: null,
        almaMaterCollege: almaMater,
        hometownCity: ht.hometownCity,
        hometownState: ht.hometownState,
        isFormerNfuPlayer: true,
        formerNfuPlayerBadge: `🏈 Former NFU Player (${ret.teamAbbr} · ${ret.seasonsPlayed} Yrs · ${shortHeadline})`,
        formerNfuCareerSeasons: ret.seasonsPlayed,
        formerNfuCareerHeadline: shortHeadline,
        formerPlayerLockerRoomBonusPct: 10,
        formerPlayerPos: pos,
        coachTierLabel: roleSpec.coachTierLabel,
      };
    }
  );

  const newBroadcastAnalysts: RetiredBroadcastAnalyst[] = selectedAnalystRetirees.map(
    (ret, idx) => {
      const pos = (ret.posOrRole as Player['pos']) || 'QB';
      const almaMater = ret.almaMaterCollege || pickPositionWeightedCollege(pos, rng);
      const ht =
        ret.hometownCity && ret.hometownState
          ? { hometownCity: ret.hometownCity, hometownState: ret.hometownState }
          : pickHometownForCollege(almaMater, rng);
      const shortHeadline = ret.careerStatLine.split('·')[0].trim();
      return {
        id: `analyst_${state.seasonYear}_${ret.entityId}_${idx}`,
        name: ret.name,
        formerPos: pos,
        formerTeamAbbr: ret.teamAbbr,
        formerTeamName: ret.teamName,
        almaMaterCollege: almaMater,
        hometownCity: ht.hometownCity,
        hometownState: ht.hometownState,
        seasonsPlayed: ret.seasonsPlayed,
        careerStatHeadline: shortHeadline,
        networkOutlet: BROADCAST_NETWORKS[(state.seasonYear + idx) % BROADCAST_NETWORKS.length],
        retiredSeasonYear: state.seasonYear,
        signatureTakeStyle: ANALYST_STYLES[(state.seasonYear + idx) % ANALYST_STYLES.length],
      };
    }
  );

  const updatedRetirements = (wire?.retirements || []).map((r) => ({
    ...r,
    convertedToCoachCandidate: coachIds.has(r.id) || r.convertedToCoachCandidate,
    convertedToBroadcastAnalyst: analystIds.has(r.id) || r.convertedToBroadcastAnalyst,
  }));

  return {
    formerPlayerCoachCandidates,
    newBroadcastAnalysts,
    updatedRetirements,
  };
}

/**
 * Guarantees that even on a fresh Season 1 start, Staff Free Agency contains 5 recently
 * retired NFU veterans (registered in historicalRetiredFullNames with zero collision)
 * and the Broadcast Booth features 2 iconic retired NFU player analysts.
 */
export function buildSeedFormerPlayerCoachesAndAnalysts(
  state: LeagueState,
  activeClaimedFullNames: Set<string>,
  historicalRetiredFullNames: Set<string>,
  rng: SimpleRng
): {
  seedFormerPlayerCoaches: FreeAgentStaffCandidate[];
  seedBroadcastAnalysts: RetiredBroadcastAnalyst[];
} {
  const owners = state.owners || [];
  const pickTeam = (i: number) => owners[i % Math.max(1, owners.length)];

  const coachBlueprints: {
    pos: Player['pos'];
    isElite: boolean;
    seasons: number;
    statLine: string;
    age: number;
  }[] = [
    { pos: 'QB', isElite: true, seasons: 14, statLine: '44,820 Pass Yds · 298 TDs', age: 36 },
    { pos: 'LB', isElite: true, seasons: 12, statLine: '1,210 Tackles · 3x All-Union', age: 35 },
    { pos: 'OL', isElite: false, seasons: 11, statLine: '164 Career Starts · Anchor LT', age: 34 },
    { pos: 'S', isElite: false, seasons: 10, statLine: '34 Career INTs · Team Captain', age: 33 },
    { pos: 'WR', isElite: false, seasons: 11, statLine: '742 Rec · 9,680 Yds', age: 34 },
  ];

  const seedFormerPlayerCoaches: FreeAgentStaffCandidate[] = coachBlueprints.map((bp, idx) => {
    const team = pickTeam(idx * 5 + 1);
    const college = pickPositionWeightedCollege(bp.pos, rng);
    const ht = pickHometownForCollege(college, rng);
    const nameRes = resolveZeroCollisionPersonName({
      currentName: undefined,
      rng,
      activeClaimedFullNames,
      historicalRetiredFullNames,
      allowFemale: false,
      allowSuffix: true,
    });
    historicalRetiredFullNames.add(normalizeFullNameKey(nameRes.name));
    const roleSpec = mapPlayerPosToCoachingRole(bp.pos, bp.isElite);
    const rating = bp.isElite ? rng.int(84, 89) : rng.int(76, 82);
    const abbr = team?.abbr || 'NFU';
    const teamFullName = team ? `${team.city} ${team.name}` : 'NFU Alumni';

    return {
      id: `fa_former_nfu_seed_${state.seasonYear}_${idx + 1}`,
      name: nameRes.name,
      age: bp.age,
      roleId: roleSpec.roleId,
      roleLabel: roleSpec.roleLabel,
      category: roleSpec.category,
      rating,
      teachingRating: Math.min(96, rating + 5),
      schemeAdaptation: Math.min(94, rating + 3),
      schemeFit:
        bp.pos === 'QB' || bp.pos === 'WR' || bp.pos === 'OL'
          ? 'Pro-Style West Coast & Play-Action'
          : 'Multiple 4-3 / Quarters Coverage',
      specialtyTrait: '+10% Locker Room Credibility & Player Relationship Bonus',
      desiredSalaryM: roleSpec.baseSalaryM,
      formerTeamAbbr: abbr,
      formerTeamName: teamFullName,
      seekingRedemption: false,
      hiredByTeamId: null,
      almaMaterCollege: college,
      hometownCity: ht.hometownCity,
      hometownState: ht.hometownState,
      isFormerNfuPlayer: true,
      formerNfuPlayerBadge: `🏈 Former NFU Player (${abbr} · ${bp.seasons} Yrs · ${bp.statLine})`,
      formerNfuCareerSeasons: bp.seasons,
      formerNfuCareerHeadline: bp.statLine,
      formerPlayerLockerRoomBonusPct: 10,
      formerPlayerPos: bp.pos,
      coachTierLabel: roleSpec.coachTierLabel,
    };
  });

  const analystBlueprints: {
    pos: Player['pos'];
    seasons: number;
    statLine: string;
    outlet: string;
  }[] = [
    {
      pos: 'QB',
      seasons: 15,
      statLine: '49,210 Pass Yds · 2x Gridiron Bowl MVP',
      outlet: 'Thursday Night Gridiron Prime Booth',
    },
    {
      pos: 'DL',
      seasons: 13,
      statLine: '128.5 Career Sacks · 4x 1st-Team All-Union',
      outlet: 'Sunday Night National Showcase Booth',
    },
    {
      pos: 'LB',
      seasons: 14,
      statLine: '1,420 Career Tackles · 2x Gridiron Bowl Champ',
      outlet: 'Monday Night MegaCast & Film Room Booth',
    },
    {
      pos: 'WR',
      seasons: 12,
      statLine: '13,480 Rec Yds · 104 TDs · Gridiron Bowl Champ',
      outlet: 'Monday Night MegaCast & Film Room Booth',
    },
  ];

  // Patch 6.5.6: Guarantee 100% unique first AND last names across all retired broadcast analysts (zero duplicate first names!)
  const usedAnalystFirstNames = new Set<string>();
  const usedAnalystLastNames = new Set<string>();
  const seedBroadcastAnalysts: RetiredBroadcastAnalyst[] = analystBlueprints.map((bp, idx) => {
    const team = pickTeam(idx * 7 + 3);
    const college = pickPositionWeightedCollege(bp.pos, rng);
    const ht = pickHometownForCollege(college, rng);
    let chosenName = '';
    for (let attempt = 0; attempt < 40; attempt++) {
      const nameRes = resolveZeroCollisionPersonName({
        currentName: undefined,
        rng,
        activeClaimedFullNames,
        historicalRetiredFullNames,
        allowFemale: false,
        allowSuffix: false,
      });
      const parts = nameRes.name.trim().split(/\s+/);
      const firstKey = (parts[0] || '').toLowerCase();
      const lastKey = (parts[parts.length - 1] || '').toLowerCase();
      if (!usedAnalystFirstNames.has(firstKey) && !usedAnalystLastNames.has(lastKey)) {
        usedAnalystFirstNames.add(firstKey);
        usedAnalystLastNames.add(lastKey);
        chosenName = nameRes.name;
        break;
      }
      if (attempt === 39) {
        chosenName = nameRes.name;
      }
    }
    historicalRetiredFullNames.add(normalizeFullNameKey(chosenName));
    return {
      id: `analyst_seed_${state.seasonYear}_${idx + 1}`,
      name: chosenName,
      formerPos: bp.pos,
      formerTeamAbbr: team?.abbr || 'NFU',
      formerTeamName: team ? `${team.city} ${team.name}` : 'NFU Legends',
      almaMaterCollege: college,
      hometownCity: ht.hometownCity,
      hometownState: ht.hometownState,
      seasonsPlayed: bp.seasons,
      careerStatHeadline: bp.statLine,
      networkOutlet: bp.outlet,
      retiredSeasonYear: Math.max(2024, state.seasonYear - 1),
      signatureTakeStyle: ANALYST_STYLES[idx % ANALYST_STYLES.length],
    };
  });

  return { seedFormerPlayerCoaches, seedBroadcastAnalysts };
}

// ============================================================================
// 9. MASTER DE-CLUSTERER & GLOBAL ZERO-COLLISION REGISTRY
//    declusterAndDeduplicateUniverseNames(gameState)
// ============================================================================

export function declusterAndDeduplicateUniverseNames(state: LeagueState): LeagueState {
  const rng = createLivingWorldRng(
    `${state.universeSeed || 'NFU-CANONICAL-2026-ALPHA'}_DECLUSTER_48_${state.seasonYear}`
  );

  // Historical retired names from past seasons (never reused by new entities!)
  const historicalRetiredFullNames = new Set<string>(
    (state.worldEntityRegistry?.historicalRetiredFullNames || []).map((n) => n.toLowerCase())
  );
  // Register Retired Jerseys & Broadcast Analysts into historicalRetiredFullNames
  (state.retiredJerseys || []).forEach((r) => {
    if (r.playerName) historicalRetiredFullNames.add(normalizeFullNameKey(r.playerName));
  });
  (state.worldEntityRegistry?.retiredBroadcastAnalysts || []).forEach((a) => {
    if (a.name) historicalRetiredFullNames.add(normalizeFullNameKey(a.name));
  });

  const activeClaimedFullNames = new Set<string>();
  const orgMap: Record<string, TeamFullOrganization> = { ...(state.allTeamsLeagueRosters || {}) };

  // Keep user team's root arrays mirrored in orgMap[userTeamId] before declustering
  if (orgMap[state.userTeamId]) {
    orgMap[state.userTeamId] = {
      ...orgMap[state.userTeamId],
      roster: state.roster,
      practiceSquad: state.practiceSquad || orgMap[state.userTeamId].practiceSquad || [],
      staff: state.staff,
      cSuite: state.cSuite || orgMap[state.userTeamId].cSuite,
      cityHall: state.cityHall || orgMap[state.userTeamId].cityHall,
    };
  }

  // Track any renamed user staff so activeCoachingPoachEvent stays 100% synced
  const userStaffNameById = new Map<string, string>();
  const orderedTeamIds = [
    state.userTeamId,
    ...(state.owners || []).map((o) => o.id).filter((id) => id !== state.userTeamId),
  ];

  let nextExecutiveAssistant = state.executiveAssistant;
  let nextExpiringPool = state.expiringContractsPool || [];

  const ensurePlayerBio = (p: Player): Player => {
    const college =
      p.almaMaterCollege && COLLEGE_NAMES_134.includes(p.almaMaterCollege)
        ? p.almaMaterCollege
        : p.college && COLLEGE_NAMES_134.includes(p.college)
        ? p.college
        : pickPositionWeightedCollege(p.pos, rng);
    const ht =
      p.hometownCity && p.hometownState
        ? { hometownCity: p.hometownCity, hometownState: p.hometownState }
        : pickHometownForCollege(college, rng);
    return {
      ...p,
      college,
      almaMaterCollege: college,
      hometownCity: ht.hometownCity,
      hometownState: ht.hometownState,
    };
  };

  const ensureStaffBio = (s: StaffMember): StaffMember => {
    const college =
      s.almaMaterCollege && COLLEGE_NAMES_134.includes(s.almaMaterCollege)
        ? s.almaMaterCollege
        : pickPositionWeightedCollege(undefined, rng);
    const ht =
      s.hometownCity && s.hometownState
        ? { hometownCity: s.hometownCity, hometownState: s.hometownState }
        : pickHometownForCollege(college, rng);
    return {
      ...s,
      almaMaterCollege: college,
      hometownCity: ht.hometownCity,
      hometownState: ht.hometownState,
    };
  };

  orderedTeamIds.forEach((tid) => {
    const existing = orgMap[tid];
    const isUser = tid === state.userTeamId;
    if (!existing && !isUser) return;

    // Rule B: Per-team strict first-name & surname uniqueness sets!
    const teamUsedFirst = new Set<string>();
    const teamUsedLast = new Set<string>();

    // 1. C-Suite (CEO & Team President)
    const rawCSuite = isUser ? state.cSuite || existing?.cSuite : existing?.cSuite;
    let cleanCSuite = rawCSuite;
    if (rawCSuite) {
      const ceoRes = resolveZeroCollisionPersonName({
        currentName: rawCSuite.ceo.name,
        rng,
        activeClaimedFullNames,
        historicalRetiredFullNames,
        teamUsedFirst,
        teamUsedLast,
        allowFemale: true,
        allowSuffix: false,
        isBloodRelativeLegacy: rawCSuite.ceo.isBloodRelativeLegacy,
      });
      const ceoCollege =
        rawCSuite.ceo.almaMaterCollege && COLLEGE_NAMES_134.includes(rawCSuite.ceo.almaMaterCollege)
          ? rawCSuite.ceo.almaMaterCollege
          : pickPositionWeightedCollege(undefined, rng);
      const ceoHt =
        rawCSuite.ceo.hometownCity && rawCSuite.ceo.hometownState
          ? { hometownCity: rawCSuite.ceo.hometownCity, hometownState: rawCSuite.ceo.hometownState }
          : pickHometownForCollege(ceoCollege, rng);

      const presRes = resolveZeroCollisionPersonName({
        currentName: rawCSuite.president.name,
        rng,
        activeClaimedFullNames,
        historicalRetiredFullNames,
        teamUsedFirst,
        teamUsedLast,
        allowFemale: true,
        allowSuffix: false,
        isBloodRelativeLegacy: rawCSuite.president.isBloodRelativeLegacy,
      });
      const presCollege =
        rawCSuite.president.almaMaterCollege &&
        COLLEGE_NAMES_134.includes(rawCSuite.president.almaMaterCollege)
          ? rawCSuite.president.almaMaterCollege
          : pickPositionWeightedCollege(undefined, rng);
      const presHt =
        rawCSuite.president.hometownCity && rawCSuite.president.hometownState
          ? {
              hometownCity: rawCSuite.president.hometownCity,
              hometownState: rawCSuite.president.hometownState,
            }
          : pickHometownForCollege(presCollege, rng);

      cleanCSuite = {
        ...rawCSuite,
        ceo: {
          ...rawCSuite.ceo,
          name: ceoRes.name,
          almaMaterCollege: ceoCollege,
          hometownCity: ceoHt.hometownCity,
          hometownState: ceoHt.hometownState,
        },
        president: {
          ...rawCSuite.president,
          name: presRes.name,
          almaMaterCollege: presCollege,
          hometownCity: presHt.hometownCity,
          hometownState: presHt.hometownState,
        },
      };
    }

    // 1b. Chief of Staff on User Team (never shares first or last name with CEO, GM, HC, or players!)
    if (isUser && nextExecutiveAssistant?.name) {
      const cosRes = resolveZeroCollisionPersonName({
        currentName: nextExecutiveAssistant.name,
        rng,
        activeClaimedFullNames,
        historicalRetiredFullNames,
        teamUsedFirst,
        teamUsedLast,
        allowFemale: true,
        allowSuffix: false,
      });
      if (cosRes.changed) {
        nextExecutiveAssistant = { ...nextExecutiveAssistant, name: cosRes.name };
      }
    }

    // 2. 35-Man Coaching, Front Office & Medical Staff
    const rawStaff = isUser ? state.staff || [] : existing?.staff || [];
    const cleanStaff = rawStaff.map((st) => {
      const allowFemale =
        st.dept === 'Medical' || st.dept === 'Front Office' || st.bearsTier === 6;
      const res = resolveZeroCollisionPersonName({
        currentName: st.name,
        rng,
        activeClaimedFullNames,
        historicalRetiredFullNames,
        teamUsedFirst,
        teamUsedLast,
        allowFemale,
        allowSuffix: false,
        isBloodRelativeLegacy: st.isBloodRelativeLegacy,
        allowReuseOfHistoricalSelf: Boolean(st.isFormerNfuPlayer),
      });
      const withBio = ensureStaffBio({ ...st, name: res.name });
      if (isUser) {
        userStaffNameById.set(withBio.id, withBio.name);
      }
      return withBio;
    });

    // 3. Active 53-Man Roster
    const rawRoster = isUser ? state.roster || [] : existing?.roster || [];
    const cleanRoster = rawRoster.map((pl) => {
      const res = resolveZeroCollisionPersonName({
        currentName: pl.name,
        rng,
        activeClaimedFullNames,
        historicalRetiredFullNames,
        teamUsedFirst,
        teamUsedLast,
        allowFemale: false,
        allowSuffix: true,
        isBloodRelativeLegacy: pl.isBloodRelativeLegacy,
      });
      return ensurePlayerBio({ ...pl, name: res.name });
    });

    // 4. 17-Man Practice Squad
    const rawPs = isUser ? state.practiceSquad || [] : existing?.practiceSquad || [];
    const cleanPs = rawPs.map((pl) => {
      const res = resolveZeroCollisionPersonName({
        currentName: pl.name,
        rng,
        activeClaimedFullNames,
        historicalRetiredFullNames,
        teamUsedFirst,
        teamUsedLast,
        allowFemale: false,
        allowSuffix: true,
        isBloodRelativeLegacy: pl.isBloodRelativeLegacy,
      });
      return ensurePlayerBio({ ...pl, name: res.name });
    });

    // 5. Expiring Contracts Pool (User Team)
    if (isUser && nextExpiringPool.length > 0) {
      nextExpiringPool = nextExpiringPool.map((entry) => {
        const res = resolveZeroCollisionPersonName({
          currentName: entry.player.name,
          rng,
          activeClaimedFullNames,
          historicalRetiredFullNames,
          teamUsedFirst,
          teamUsedLast,
          allowFemale: false,
          allowSuffix: true,
          isBloodRelativeLegacy: entry.player.isBloodRelativeLegacy,
        });
        return {
          ...entry,
          player: ensurePlayerBio({ ...entry.player, name: res.name }),
        };
      });
    }

    // 6. City Hall Mayor & Council (globally unique)
    const rawCityHall = isUser ? state.cityHall || existing?.cityHall : existing?.cityHall;
    let cleanCityHall = rawCityHall;
    if (rawCityHall) {
      const mayorRes = resolveZeroCollisionPersonName({
        currentName: rawCityHall.mayorName,
        rng,
        activeClaimedFullNames,
        historicalRetiredFullNames,
        allowFemale: true,
        allowSuffix: false,
      });
      const cleanCouncil = (rawCityHall.council || []).map((cm, idx) => {
        const cRes = resolveZeroCollisionPersonName({
          currentName: cm.name,
          rng,
          activeClaimedFullNames,
          historicalRetiredFullNames,
          allowFemale: idx % 2 === 1,
          allowSuffix: false,
        });
        return { ...cm, name: cRes.name };
      });
      cleanCityHall = {
        ...rawCityHall,
        mayorName: mayorRes.name,
        council: cleanCouncil,
      };
    }

    if (existing) {
      orgMap[tid] = {
        ...existing,
        roster: cleanRoster,
        practiceSquad: cleanPs,
        staff: cleanStaff,
        cSuite: cleanCSuite || existing.cSuite,
        cityHall: cleanCityHall || existing.cityHall,
      };
    }
  });

  // 7. Owners (preserve user's custom ownerProfile name, deduplicate rival owners, sync rivalRoster)
  const cleanOwners = (state.owners || []).map((ow) => {
    const org = orgMap[ow.id];
    let ownerName = ow.ownerName;
    if (ow.id === state.userTeamId) {
      activeClaimedFullNames.add(normalizeFullNameKey(ownerName));
    } else {
      ownerName = resolveZeroCollisionPersonName({
        currentName: ow.ownerName,
        rng,
        activeClaimedFullNames,
        historicalRetiredFullNames,
        allowFemale: true,
        allowSuffix: true,
      }).name;
    }
    return {
      ...ow,
      ownerName,
      rivalRoster:
        ow.id === state.userTeamId || !org
          ? ow.rivalRoster
          : [...org.roster].sort((a, b) => b.ovr - a.ovr).slice(0, 14),
    };
  });

  // 8. Procedural Free Agent Pool (globally unique + full Alma Mater & Hometown)
  const cleanFaPool = (state.proceduralFreeAgentPool || []).map((pl) => {
    const res = resolveZeroCollisionPersonName({
      currentName: pl.name,
      rng,
      activeClaimedFullNames,
      historicalRetiredFullNames,
      allowFemale: false,
      allowSuffix: true,
      isBloodRelativeLegacy: pl.isBloodRelativeLegacy,
    });
    return ensurePlayerBio({ ...pl, name: res.name });
  });

  // 9. Custom Draft Class (globally unique + 134-college position-weighted Alma Mater + Hometown + Bloodlines)
  const rawDraftDeduped = (state.customDraftClass || []).map((pr) => {
    const res = resolveZeroCollisionPersonName({
      currentName: pr.name,
      rng,
      activeClaimedFullNames,
      historicalRetiredFullNames,
      allowFemale: false,
      allowSuffix: true,
      isBloodRelativeLegacy: pr.isBloodRelativeLegacy,
    });
    const college =
      pr.almaMaterCollege && COLLEGE_NAMES_134.includes(pr.almaMaterCollege)
        ? pr.almaMaterCollege
        : pr.college && COLLEGE_NAMES_134.includes(pr.college)
        ? pr.college
        : pickPositionWeightedCollege(pr.pos, rng);
    const ht =
      pr.hometownCity && pr.hometownState
        ? { hometownCity: pr.hometownCity, hometownState: pr.hometownState }
        : pickHometownForCollege(college, rng);
    return {
      ...pr,
      name: res.name,
      college,
      almaMaterCollege: college,
      hometownCity: ht.hometownCity,
      hometownState: ht.hometownState,
    };
  });
  const cleanDraftClass = stampGenerationalBloodlineProspects(rawDraftDeduped, {
    owners: cleanOwners,
    userTeamId: state.userTeamId,
    retiredJerseys: state.retiredJerseys,
    seasonYear: state.seasonYear,
    universeSeed: state.universeSeed,
  });

  // 10. Staff Free Agency Pool + Guarantee Retired NFU Player Coaches & Broadcast Analysts
  let existingAnalysts = [...(state.worldEntityRegistry?.retiredBroadcastAnalysts || [])];
  let cleanStaffMarket = state.staffMarketplace;
  if (cleanStaffMarket) {
    let cleanPool: FreeAgentStaffCandidate[] = cleanStaffMarket.freeAgentPool.map((cand) => {
      const res = resolveZeroCollisionPersonName({
        currentName: cand.name,
        rng,
        activeClaimedFullNames,
        historicalRetiredFullNames,
        allowFemale: cand.category === 'C_SUITE' || cand.category === 'FRONT_OFFICE',
        allowSuffix: false,
        allowReuseOfHistoricalSelf: Boolean(cand.isFormerNfuPlayer),
      });
      const college =
        cand.almaMaterCollege && COLLEGE_NAMES_134.includes(cand.almaMaterCollege)
          ? cand.almaMaterCollege
          : pickPositionWeightedCollege(cand.formerPlayerPos, rng);
      const ht =
        cand.hometownCity && cand.hometownState
          ? { hometownCity: cand.hometownCity, hometownState: cand.hometownState }
          : pickHometownForCollege(college, rng);
      return {
        ...cand,
        name: res.name,
        almaMaterCollege: college,
        hometownCity: ht.hometownCity,
        hometownState: ht.hometownState,
      };
    });

    const formerCount = cleanPool.filter((c) => c.isFormerNfuPlayer && !c.hiredByTeamId).length;
    if (formerCount < 4 || existingAnalysts.length < 2) {
      const seeded = buildSeedFormerPlayerCoachesAndAnalysts(
        { ...state, owners: cleanOwners },
        activeClaimedFullNames,
        historicalRetiredFullNames,
        rng
      );
      if (formerCount < 4) {
        const needed = seeded.seedFormerPlayerCoaches.slice(0, 5 - formerCount);
        cleanPool = [...needed, ...cleanPool];
      }
      if (existingAnalysts.length < 2) {
        const existingIds = new Set(existingAnalysts.map((a) => a.name.toLowerCase()));
        seeded.seedBroadcastAnalysts.forEach((a) => {
          if (!existingIds.has(a.name.toLowerCase())) {
            existingAnalysts.push(a);
          }
        });
      }
    }

    cleanStaffMarket = {
      ...cleanStaffMarket,
      freeAgentPool: cleanPool,
    };
  } else if (existingAnalysts.length < 2) {
    const seeded = buildSeedFormerPlayerCoachesAndAnalysts(
      { ...state, owners: cleanOwners },
      activeClaimedFullNames,
      historicalRetiredFullNames,
      rng
    );
    existingAnalysts = [...existingAnalysts, ...seeded.seedBroadcastAnalysts];
  }

  // Sync activeCoachingPoachEvent names if target/replacement was declustered
  let nextPoachEvent = state.activeCoachingPoachEvent;
  if (nextPoachEvent) {
    const syncedTarget = userStaffNameById.get(nextPoachEvent.targetStaffId);
    const syncedRepl = userStaffNameById.get(nextPoachEvent.internalReplacementId);
    if (syncedTarget || syncedRepl) {
      nextPoachEvent = {
        ...nextPoachEvent,
        targetStaffName: syncedTarget || nextPoachEvent.targetStaffName,
        internalReplacementName: syncedRepl || nextPoachEvent.internalReplacementName,
      };
    }
  }

  // Combine all active + historical names into the permanent global registry
  const combinedWorldUsed = new Set<string>([
    ...Array.from(historicalRetiredFullNames),
    ...Array.from(activeClaimedFullNames),
  ]);

  const totalFormerPlayerCoaches = (cleanStaffMarket?.freeAgentPool || []).filter(
    (c) => c.isFormerNfuPlayer
  ).length;

  const nextRegistry: WorldEntityRegistryState = {
    usedFullNames: Array.from(combinedWorldUsed),
    historicalRetiredFullNames: Array.from(historicalRetiredFullNames),
    retiredBroadcastAnalysts: existingAnalysts.slice(0, 16),
    retiredPlayerCoachesTotal: Math.max(
      totalFormerPlayerCoaches,
      state.worldEntityRegistry?.retiredPlayerCoachesTotal || 0
    ),
    lastDeclusteredSeason: state.seasonYear,
    nameBankFirstCount: LIVING_WORLD_ALL_FIRST_NAMES.length,
    nameBankSurnameCount: LIVING_WORLD_SURNAMES.length,
    collegeDatabaseCount: COLLEGE_FOOTBALL_134_DATABASE.length,
  };

  const userOrg = orgMap[state.userTeamId];
  return {
    ...state,
    roster: userOrg ? userOrg.roster : state.roster,
    practiceSquad: userOrg ? userOrg.practiceSquad : state.practiceSquad,
    staff: userOrg ? userOrg.staff : state.staff,
    cSuite: userOrg ? userOrg.cSuite : state.cSuite,
    cityHall: userOrg ? userOrg.cityHall : state.cityHall,
    executiveAssistant: nextExecutiveAssistant,
    expiringContractsPool: nextExpiringPool,
    owners: cleanOwners,
    proceduralFreeAgentPool: cleanFaPool,
    customDraftClass: cleanDraftClass,
    staffMarketplace: cleanStaffMarket,
    activeCoachingPoachEvent: nextPoachEvent,
    allTeamsLeagueRosters: orgMap,
    worldEntityRegistry: nextRegistry,
    uniqueNamedEntitiesCount: Math.max(
      combinedWorldUsed.size,
      state.uniqueNamedEntitiesCount || 0
    ),
  };
}

// ============================================================================
// 10. AUDIT HELPER FOR QA SMOKE TESTER (SYSTEM UPDATE 4.8.0)
// ============================================================================

export interface LivingWorldAuditResult {
  firstNameBankCount: number;
  surnameBankCount: number;
  collegeDatabaseCount: number;
  globalDuplicateFullNames: number;
  userTeamDuplicateSurnames: number;
  userTeamDuplicateFirstNames: number;
  userRosterMissingBioCount: number;
  userStaffMissingBioCount: number;
  bloodlineProspectsCount: number;
  formerPlayerCoachesInMarketCount: number;
  retiredBroadcastAnalystsCount: number;
  passedDeclusterAndBio: boolean;
  passedRetiringPipeline: boolean;
}

export function auditLivingWorldEntityDatabase(state: LeagueState): LivingWorldAuditResult {
  const seenGlobal = new Set<string>();
  let globalDuplicateFullNames = 0;

  const checkGlobal = (name: string | undefined, skipDuplicateCheck?: boolean) => {
    if (!name || /^VACANT\b/i.test(name.trim())) return;
    const key = normalizeFullNameKey(name);
    if (!key) return;
    if (seenGlobal.has(key)) {
      if (!skipDuplicateCheck) globalDuplicateFullNames += 1;
    } else {
      seenGlobal.add(key);
    }
  };

  const orgMap = state.allTeamsLeagueRosters || {};
  Object.values(orgMap).forEach((org) => {
    (org.roster || []).forEach((p) => checkGlobal(p.name));
    (org.practiceSquad || []).forEach((p) => checkGlobal(p.name));
    (org.staff || []).forEach((s) => checkGlobal(s.name, Boolean(s.isFormerNfuPlayer)));
    if (org.cSuite?.ceo?.name) checkGlobal(org.cSuite.ceo.name);
    if (org.cSuite?.president?.name) checkGlobal(org.cSuite.president.name);
  });
  (state.proceduralFreeAgentPool || []).forEach((p) => checkGlobal(p.name));
  (state.customDraftClass || []).forEach((d) => checkGlobal(d.name));

  // Check Rule B strictly on the User's active team (C-Suite + 35-man Staff + Roster + Practice Squad)
  const userFirsts = new Set<string>();
  const userLasts = new Set<string>();
  let userTeamDuplicateFirstNames = 0;
  let userTeamDuplicateSurnames = 0;

  const checkTeamMember = (name: string | undefined, isLegacy?: boolean) => {
    if (!name || isLegacy || /^VACANT\b/i.test(name.trim())) return;
    const parts = parsePersonNameParts(name);
    const fk = parts.firstName.toLowerCase();
    const lk = parts.lastName.toLowerCase();
    if (userFirsts.has(fk)) userTeamDuplicateFirstNames += 1;
    else userFirsts.add(fk);
    if (userLasts.has(lk)) userTeamDuplicateSurnames += 1;
    else userLasts.add(lk);
  };

  if (state.cSuite?.ceo?.name) checkTeamMember(state.cSuite.ceo.name, state.cSuite.ceo.isBloodRelativeLegacy);
  if (state.cSuite?.president?.name)
    checkTeamMember(state.cSuite.president.name, state.cSuite.president.isBloodRelativeLegacy);
  if (state.executiveAssistant?.name) checkTeamMember(state.executiveAssistant.name);
  (state.staff || []).forEach((s) => checkTeamMember(s.name, s.isBloodRelativeLegacy));
  (state.roster || []).forEach((p) => checkTeamMember(p.name, p.isBloodRelativeLegacy));
  (state.practiceSquad || []).forEach((p) => checkTeamMember(p.name, p.isBloodRelativeLegacy));

  const userRosterMissingBioCount = (state.roster || []).filter(
    (p) => !p.almaMaterCollege || !p.hometownState
  ).length;
  const userStaffMissingBioCount = (state.staff || []).filter(
    (s) => !s.almaMaterCollege || !s.hometownState
  ).length;
  const bloodlineProspectsCount = (state.customDraftClass || []).filter(
    (d) => d.isBloodRelativeLegacy
  ).length;
  const formerPlayerCoachesInMarketCount = (state.staffMarketplace?.freeAgentPool || []).filter(
    (c) => Boolean(c.isFormerNfuPlayer && c.almaMaterCollege)
  ).length;
  const retiredBroadcastAnalystsCount = (
    state.worldEntityRegistry?.retiredBroadcastAnalysts || []
  ).length;

  const passedDeclusterAndBio =
    LIVING_WORLD_ALL_FIRST_NAMES.length >= 600 &&
    LIVING_WORLD_SURNAMES.length >= 800 &&
    COLLEGE_FOOTBALL_134_DATABASE.length === 134 &&
    globalDuplicateFullNames === 0 &&
    userTeamDuplicateSurnames === 0 &&
    userTeamDuplicateFirstNames === 0 &&
    userRosterMissingBioCount === 0 &&
    userStaffMissingBioCount === 0 &&
    bloodlineProspectsCount >= 1;

  const passedRetiringPipeline =
    formerPlayerCoachesInMarketCount >= 3 && retiredBroadcastAnalystsCount >= 1;

  return {
    firstNameBankCount: LIVING_WORLD_ALL_FIRST_NAMES.length,
    surnameBankCount: LIVING_WORLD_SURNAMES.length,
    collegeDatabaseCount: COLLEGE_FOOTBALL_134_DATABASE.length,
    globalDuplicateFullNames,
    userTeamDuplicateSurnames,
    userTeamDuplicateFirstNames,
    userRosterMissingBioCount,
    userStaffMissingBioCount,
    bloodlineProspectsCount,
    formerPlayerCoachesInMarketCount,
    retiredBroadcastAnalystsCount,
    passedDeclusterAndBio,
    passedRetiringPipeline,
  };
}

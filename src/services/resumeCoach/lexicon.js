// Word lists for the resume coach. Everything here is plain data so the rules
// stay readable and the lists are easy to extend.

const words = (value) => value.trim().split(/\s+/);

// Action verbs in base form, grouped by what the writer is trying to say.
export const VERB_GROUPS = {
  lead: words(
    "lead manage direct supervise mentor coach coordinate head oversee guide train recruit hire chair delegate mobilize unite",
  ),
  build: words(
    "build develop design engineer create launch implement architect ship deliver establish found introduce prototype program deploy automate integrate migrate refactor configure construct assemble install formulate devise invent",
  ),
  improve: words(
    "improve increase reduce accelerate optimize streamline strengthen boost cut decrease expand grow raise save simplify modernize upgrade enhance consolidate eliminate maximize minimize double triple exceed outperform shorten lower lift scale revitalize",
  ),
  analyze: words(
    "analyze evaluate assess research investigate measure audit forecast identify diagnose test validate model map survey quantify track monitor examine review benchmark calculate interpret verify uncover",
  ),
  communicate: words(
    "present write author negotiate persuade advise brief document publish pitch facilitate collaborate partner consult educate teach translate edit draft report represent clarify moderate promote",
  ),
  operate: words(
    "organize plan schedule execute administer process maintain operate resolve support handle secure source procure budget allocate prioritize standardize produce run serve inspect repair troubleshoot debug reconcile",
  ),
  achieve: words(
    "sell win close generate acquire retain convert earn achieve capture award drive spearhead pioneer champion initiate transform revamp redesign restructure overhaul rebuild rewrite complete attain surpass",
  ),
};

export const GROUP_LABELS = {
  lead: "leading people",
  build: "building something",
  improve: "improving a result",
  analyze: "analysis",
  communicate: "communication",
  operate: "running operations",
  achieve: "an achievement",
};

const IRREGULAR_PAST = {
  lead: "led",
  build: "built",
  rebuild: "rebuilt",
  grow: "grew",
  cut: "cut",
  write: "wrote",
  rewrite: "rewrote",
  teach: "taught",
  run: "ran",
  sell: "sold",
  win: "won",
  drive: "drove",
  oversee: "oversaw",
  found: "founded",
};

const DOUBLING = new Set(
  words("plan ship map program cut run win debug"),
);

const VOWELS = "aeiou";
const consonantY = (base) =>
  base.endsWith("y") && !VOWELS.includes(base[base.length - 2]);

export const pastOf = (base) => {
  if (IRREGULAR_PAST[base]) return IRREGULAR_PAST[base];
  if (DOUBLING.has(base)) return `${base}${base.slice(-1)}ed`;
  if (base.endsWith("e")) return `${base}d`;
  if (consonantY(base)) return `${base.slice(0, -1)}ied`;
  return `${base}ed`;
};

export const gerundOf = (base) => {
  if (DOUBLING.has(base)) return `${base}${base.slice(-1)}ing`;
  if (base.endsWith("e") && !base.endsWith("ee")) return `${base.slice(0, -1)}ing`;
  return `${base}ing`;
};

export const thirdPersonOf = (base) => {
  if (/(s|x|z|ch|sh)$/.test(base)) return `${base}es`;
  if (consonantY(base)) return `${base.slice(0, -1)}ies`;
  return `${base}s`;
};

// Every inflected form mapped back to its base verb and group.
export const VERB_FORMS = new Map();
Object.entries(VERB_GROUPS).forEach(([group, verbs]) => {
  verbs.forEach((base) => {
    const add = (form, tense) => {
      if (!VERB_FORMS.has(form)) VERB_FORMS.set(form, { base, tense, group });
    };
    // Past first so words such as "cut" read as a finished action.
    add(pastOf(base), "past");
    add(base, "base");
    add(gerundOf(base), "gerund");
    add(thirdPersonOf(base), "third");
  });
});

// Base forms that are just as often nouns or adjectives at the start of a
// line ("Lead developer", "Research assistant"). Tense rules skip these.
export const AMBIGUOUS_BASE = new Set(
  words(
    "lead research design support process plan schedule budget model map pitch report review document audit survey forecast test source draft brief champion pioneer head guide coach chair program prototype engineer architect partner benchmark cut double triple award present author train staff direct secure complete lower lift scale close",
  ),
);

// Openers that describe a duty instead of an action.
export const WEAK_OPENERS = [
  { pattern: /^responsible for\b/i, phrase: "Responsible for", rewritable: true, group: "lead" },
  { pattern: /^(?:my )?(?:duties|responsibilities) (?:included?|were|are|involved?)\b:?/i, phrase: "Duties included", rewritable: true, group: "operate" },
  { pattern: /^tasked with\b/i, phrase: "Tasked with", rewritable: true, group: "achieve" },
  { pattern: /^in charge of\b/i, phrase: "In charge of", rewritable: true, group: "lead" },
  { pattern: /^(?:was |were )?involved (?:in|with)\b/i, phrase: "Involved in", rewritable: true, group: "achieve" },
  { pattern: /^participated in\b/i, phrase: "Participated in", rewritable: true, group: "communicate" },
  { pattern: /^worked (?:on|with|in|as|for|to|closely)\b/i, phrase: "Worked on", group: "build" },
  { pattern: /^helped(?: to| with| in)?\b/i, phrase: "Helped", group: "improve" },
  { pattern: /^assisted(?: with| in| to)?\b/i, phrase: "Assisted", group: "operate" },
  { pattern: /^contributed to\b/i, phrase: "Contributed to", group: "build" },
  { pattern: /^(?:did|made|got|took part in|dealt with|looked after)\b/i, phrase: "a general verb", group: "operate" },
  { pattern: /^(?:used|utili[sz]ed|leveraged)\b/i, phrase: "Used", group: "build" },
  { pattern: /^(?:tried|attempted|was able|were able) to\b/i, phrase: "Tried to", group: "achieve" },
  { pattern: /^(?:gained|have|had|possess(?:ed)?) (?:experience|knowledge|exposure)\b/i, phrase: "Gained experience", group: "build" },
];

export const FILLER_PATTERNS = [
  [/\betc\.?(?=\s|$|[,;)])/i, "etc."],
  [/\band so on\b/i, "and so on"],
  [/\bvarious\b/i, "various"],
  [/\bseveral\b/i, "several"],
  [/\bnumerous\b/i, "numerous"],
  [/\ba (?:lot|number|variety|range) of\b/i, "a lot of"],
  [/\bmany different\b/i, "many different"],
  [/\b(?:things|stuff)\b/i, "things"],
  [/\bas (?:needed|required|necessary)\b/i, "as needed"],
  [/\bon a daily basis\b/i, "on a daily basis"],
  [/\bin order to\b/i, "in order to"],
  [/\b(?:very|really|extremely|incredibly) \w+\b/i, "an intensifier"],
  [/\b(?:successfully|effectively|efficiently)\b/i, "an unproven adverb"],
];

export const BUZZWORDS = [
  "team player",
  "hard-working",
  "hard working",
  "hardworking",
  "detail-oriented",
  "detail oriented",
  "results-driven",
  "results driven",
  "results-oriented",
  "results oriented",
  "go-getter",
  "self-starter",
  "self starter",
  "self-motivated",
  "self motivated",
  "highly motivated",
  "think outside the box",
  "outside the box",
  "synergy",
  "synergies",
  "dynamic",
  "passionate",
  "proven track record",
  "track record",
  "go-to person",
  "fast learner",
  "quick learner",
  "strong work ethic",
  "excellent communication skills",
  "good communication skills",
  "people person",
  "thought leader",
  "best of breed",
  "value add",
  "wear many hats",
  "seasoned professional",
  "guru",
  "ninja",
  "rockstar",
];

// Traits that are claims rather than skills when listed on their own.
export const SOFT_SKILL_CLICHES = new Set(
  [
    "hard working",
    "hardworking",
    "hard-working",
    "team player",
    "fast learner",
    "quick learner",
    "motivated",
    "self-motivated",
    "punctual",
    "honest",
    "reliable",
    "friendly",
    "dedicated",
    "passionate",
    "enthusiastic",
    "positive attitude",
    "detail oriented",
    "detail-oriented",
    "multitasking",
    "multi-tasking",
  ].map((item) => item.toLowerCase()),
);

// Frequent resume misspellings and the spelling to use instead.
export const TYPOS = {
  recieve: "receive",
  recieved: "received",
  acheive: "achieve",
  acheived: "achieved",
  acheivement: "achievement",
  achivement: "achievement",
  seperate: "separate",
  seperated: "separated",
  managment: "management",
  mangement: "management",
  manger: "manager",
  responsibile: "responsible",
  responsiblity: "responsibility",
  responsibilty: "responsibility",
  definately: "definitely",
  occured: "occurred",
  occurence: "occurrence",
  experiance: "experience",
  experianced: "experienced",
  succesful: "successful",
  successfull: "successful",
  succesfully: "successfully",
  sucessful: "successful",
  liason: "liaison",
  liase: "liaise",
  enviroment: "environment",
  enviroments: "environments",
  developement: "development",
  devlopment: "development",
  maintainance: "maintenance",
  maintenence: "maintenance",
  proffesional: "professional",
  profesional: "professional",
  knowlege: "knowledge",
  teh: "the",
  adress: "address",
  bussiness: "business",
  buisness: "business",
  calender: "calendar",
  collegue: "colleague",
  collegues: "colleagues",
  commited: "committed",
  comittee: "committee",
  commitee: "committee",
  comunication: "communication",
  communciation: "communication",
  excelent: "excellent",
  goverment: "government",
  independant: "independent",
  occassion: "occasion",
  recomend: "recommend",
  reccomend: "recommend",
  refered: "referred",
  relevent: "relevant",
  accomodate: "accommodate",
  accomodation: "accommodation",
  acomplish: "accomplish",
  acomplished: "accomplished",
  analize: "analyze",
  begining: "beginning",
  beleive: "believe",
  cordinate: "coordinate",
  cordinated: "coordinated",
  cirriculum: "curriculum",
  curriculm: "curriculum",
  efficent: "efficient",
  existance: "existence",
  foriegn: "foreign",
  gaurantee: "guarantee",
  immediatly: "immediately",
  implimented: "implemented",
  impliment: "implement",
  improvment: "improvement",
  intergrate: "integrate",
  intergrated: "integrated",
  lisence: "license",
  neccessary: "necessary",
  necesary: "necessary",
  negociate: "negotiate",
  oppurtunity: "opportunity",
  oportunity: "opportunity",
  perfomance: "performance",
  performence: "performance",
  persue: "pursue",
  priviledge: "privilege",
  proccess: "process",
  proffesor: "professor",
  programing: "programming",
  recuitment: "recruitment",
  refference: "reference",
  shedule: "schedule",
  strenght: "strength",
  supervisior: "supervisor",
  techincal: "technical",
  tecnical: "technical",
  thier: "their",
  untill: "until",
  wich: "which",
  writting: "writing",
  alot: "a lot",
  recieving: "receiving",
  planing: "planning",
  targetted: "targeted",
  benefitted: "benefited",
  focussed: "focused",
  langauge: "language",
  langauges: "languages",
  stratergy: "strategy",
  stategy: "strategy",
  anaylsis: "analysis",
  analysys: "analysis",
  custumer: "customer",
  costumer: "customer",
  costumers: "customers",
};

// Mistyped versions of common email domains.
export const EMAIL_DOMAIN_TYPOS = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.comm": "gmail.com",
  "gmaill.com": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "hotnail.com": "hotmail.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "outlok.com": "outlook.com",
  "outloo.com": "outlook.com",
  "outlook.con": "outlook.com",
  "iclod.com": "icloud.com",
  "icloud.con": "icloud.com",
};

// Personal details that many countries advise leaving off a resume.
export const SENSITIVE_PATTERNS = [
  [/\b(?:date of birth|d\.?o\.?b\.?|born on)\b/i, "date of birth"],
  [/\b(?:marital status|married|unmarried|single \(marital\))\b/i, "marital status"],
  [/\b(?:religion|caste)\s*[:-]/i, "religion"],
  [/\b(?:father'?s?|mother'?s?|husband'?s?) name\b/i, "family details"],
  [/\b(?:passport|aadhaar|aadhar|pan|ssn|social security|national id)\s*(?:no|number|#)?\s*[:.-]?\s*[a-z]{0,5}\d{4,}/i, "an identity number"],
  [/\bage\s*[:-]\s*\d{2}\b/i, "age"],
];

export const OBJECTIVE_PATTERN =
  /\b(?:seeking|looking for|in search of|to obtain|to secure|aspiring to (?:get|obtain|secure)|want(?:ing)? to (?:get|obtain|join|work))\b[^.]{0,60}\b(?:position|role|opportunity|job|career|internship|organi[sz]ation|company)\b/i;

export const PASSIVE_PATTERN =
  /\b(?:was|were|is|are|been|being|be)\s+(?:\w+ly\s+)?(?:\w{3,}ed|built|made|given|done|led|run|written|taken|held|sent|grown|driven|chosen|won|sold|taught|kept|found|paid|brought)\b(?!\s+(?:to|in|at|on)\s+(?:the\s+)?(?:company|team|office)\b)/i;

export const METRIC_PATTERN =
  /\d|%|[$€£₹]|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|dozen|hundred|thousand|million|billion|half|doubled?|tripled?|quadrupled)\b/i;

export const PRONOUN_PATTERN = /\b(?:I|I'm|I've|I'd|[Mm]y|[Mm]yself|[Ww]e|[Oo]ur|me)\b/;

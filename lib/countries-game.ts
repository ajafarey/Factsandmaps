import {
  FLAGSHIP_ALMANAC,
  formatPopulationLabel,
  type AlmanacQuizQuestion,
  type CountryAlmanacData,
} from "@/lib/country-almanac";
import { calculateDistanceKm } from "@/lib/geo";
import worldCountriesRaw from "@/lib/world-countries-index.json";
import type { TierId } from "@/types/game";

export type { AlmanacQuizQuestion, CountryAlmanacData };
export { formatPopulationLabel };

export interface WorldCountryIndexEntry {
  id: string;
  iso2: string;
  name: string;
  atlasName: string | null;
  region: "Africa" | "Americas" | "Asia" | "Europe" | "Middle East" | "Oceania";
  subregion: string;
  areaKm2: number;
  population?: number;
  spanKm: number;
  landlocked: boolean;
  borderCount: number;
  languages: string[];
  centerLat: number;
  centerLng: number;
  capital: {
    name: string;
    latitude: number;
    longitude: number;
  };
}

export interface CountryCity {
  name: string;
  isCapital: boolean;
  latitude: number;
  longitude: number;
  /** Memorable geographic + cultural clue shown in study mode & city map prompt */
  clue: string;
}

export interface CountryFactQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  rationale: string;
}

export interface CountryProfile {
  id: string;
  iso2: string;
  name: string;
  /** Exact matching properties.name in world-atlas/countries-110m.json (null for tiny microstates/islands) */
  atlasName: string | null;
  region: "Africa" | "Americas" | "Asia" | "Europe" | "Middle East" | "Oceania";
  subregion?: string;
  areaKm2?: number;
  population?: number;
  languages?: string[];
  landlocked?: boolean;
  borderCount?: number;
  /** Approximate country width (km) used to calibrate fair Pin Drop scoring inside the country's borders */
  spanKm: number;
  /** Center [lng, lat] & zoom framing */
  focusOverride?: {
    centerLng: number;
    centerLat: number;
    zoom: number;
  };
  /** True when the country already has rich hand-crafted cities & facts; false triggers cached /api/country-profile enrichment */
  hasCuratedDeepProfile?: boolean;
  flagSummary: string;
  capital: CountryCity;
  cities: CountryCity[]; // 1-3 major non-capital cities (enriched to 3 via /api/country-profile)
  almanac?: CountryAlmanacData;
  extraQuizQuestions?: AlmanacQuizQuestion[];
  factsByTier: {
    kindergarten: string[];
    explorer: string[];
    curious: string[];
    deep_diver: string[];
  };
  factQuiz: CountryFactQuestion;
}

const FLAGSHIP_PROFILES_RAW: Array<Omit<CountryProfile, "iso2">> = [
  {
    id: "japan",
    name: "Japan",
    atlasName: "Japan",
    region: "Asia",
    spanKm: 1800,
    focusOverride: { centerLng: 138.2, centerLat: 36.2, zoom: 4.3 },
    flagSummary:
      "A crimson circle on pure white — the Nisshōki ('sun-mark flag'), symbolizing the rising sun over the Pacific.",
    capital: {
      name: "Tokyo",
      isCapital: true,
      latitude: 35.6762,
      longitude: 139.6503,
      clue: "World's most populous metro area, sitting on Tokyo Bay on the east coast of Honshu.",
    },
    cities: [
      {
        name: "Kyoto",
        isCapital: false,
        latitude: 35.0116,
        longitude: 135.7681,
        clue: "Japan's historic imperial capital for over 1,000 years, nestled inland in central-west Honshu.",
      },
      {
        name: "Osaka",
        isCapital: false,
        latitude: 34.6937,
        longitude: 135.5023,
        clue: "Bustling port and street-food capital right on Osaka Bay, just southwest of Kyoto.",
      },
      {
        name: "Sapporo",
        isCapital: false,
        latitude: 43.0618,
        longitude: 141.3545,
        clue: "Famous for giant winter snow sculptures on Japan's northernmost main island, Hokkaido.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Japan is made of more than 14,000 islands — with four big main islands shaped like a sea dragon!",
        "Super-fast bullet trains called Shinkansen zoom between cities at nearly 200 miles per hour.",
        "Every spring, families picnic under pink cherry blossom trees called sakura.",
      ],
      explorer: [
        "Japan sits on the Pacific Ring of Fire, giving it snowy Mount Fuji and thousands of natural hot springs (onsen).",
        "Tokyo used to be a small fishing village called Edo before becoming one of Earth's largest cities.",
        "Japan's bullet trains have run for 60 years with an average delay of less than one minute!",
      ],
      curious: [
        "Japan is an archipelago of four primary islands (Hokkaido, Honshu, Shikoku, Kyushu) plus thousands of smaller islets.",
        "For over two centuries (1639–1853), Japan enforced a policy of near-total isolation called Sakoku before rapid modernization.",
        "Home to the world's oldest continuously operating hotel (founded in 705 CE) and a pioneering high-speed rail network.",
      ],
      deep_diver: [
        "Following the 1868 Meiji Restoration, Japan transformed from a feudal shogunate into an industrial power in a single generation.",
        "Kyoto's grid street plan (Heian-kyō, 794 CE) was modeled directly on Tang Dynasty China's capital Chang'an.",
        "Tectonic subduction along the Japan Trench makes Japan a global leader in seismic-resistant engineering and early warning systems.",
      ],
    },
    factQuiz: {
      question: "Which historic Japanese city served as the imperial capital for over 1,000 years before Tokyo?",
      options: ["Kyoto", "Sapporo", "Osaka", "Yokohama"],
      correctIndex: 0,
      rationale: "Kyoto (Heian-kyō) was Japan's imperial capital from 794 until 1868, when the court moved east to Tokyo.",
    },
  },
  {
    id: "france",
    name: "France",
    atlasName: "France",
    region: "Europe",
    spanKm: 950,
    focusOverride: { centerLng: 2.3, centerLat: 46.6, zoom: 4.6 },
    flagSummary:
      "Three vertical bands of blue, white, and red — the Tricolore born during the 1789 French Revolution.",
    capital: {
      name: "Paris",
      isCapital: true,
      latitude: 48.8566,
      longitude: 2.3522,
      clue: "Built along the winding Seine River in northern France, famed for the Eiffel Tower and the Louvre.",
    },
    cities: [
      {
        name: "Marseille",
        isCapital: false,
        latitude: 43.2965,
        longitude: 5.3698,
        clue: "France's oldest city (founded by Greek sailors ~600 BCE) and major Mediterranean port in the far south.",
      },
      {
        name: "Lyon",
        isCapital: false,
        latitude: 45.764,
        longitude: 4.8357,
        clue: "Where the Rhône and Saône rivers meet in east-central France — famed for silk weaving and cinema.",
      },
      {
        name: "Bordeaux",
        isCapital: false,
        latitude: 44.8378,
        longitude: -0.5792,
        clue: "Historic Atlantic-side port city in southwestern France along the Garonne River.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "France is shaped a bit like a 6-sided hexagon and touches both the Atlantic Ocean and the warm Mediterranean Sea!",
        "The Eiffel Tower in Paris is taller than 80 giraffes stacked head-to-toe and grows a tiny bit taller in summer heat.",
        "French bakers bake millions of crisp, warm baguettes every single morning.",
      ],
      explorer: [
        "France is the most visited country on Earth, welcoming over 90 million travelers a year.",
        "Because of its overseas islands around the globe, France actually spans 12 different time zones — more than any other country!",
        "The Lumière brothers invented early movie projections in Lyon in 1895.",
      ],
      curious: [
        "Counting its overseas departments and territories across three oceans, France spans 12 time zones — the most of any nation.",
        "The metric system (meters, grams, liters) was formalized in France during the 1790s to standardize chaotic local measurements.",
        "Marseille was founded around 600 BCE by Greek colonists from Phocaea, making it France's oldest city.",
      ],
      deep_diver: [
        "France's Napoleonic Civil Code (1804) became the structural template for legal systems across Europe, Latin America, and parts of Asia.",
        "Including overseas territories, France's longest land border isn't with Spain or Germany — it is with Brazil (French Guiana).",
        "Lyon's 1804 Jacquard punched-card silk loom directly inspired Charles Babbage and Ada Lovelace's concepts of programmable computing.",
      ],
    },
    factQuiz: {
      question: "Including its overseas territories, France holds a surprising world record for having the most what?",
      options: ["Time zones (12)", "Volcanoes", "Deserts", "Freshwater lakes"],
      correctIndex: 0,
      rationale: "Thanks to overseas territories from the Caribbean to the Pacific, France spans 12 time zones — more than any other country.",
    },
  },
  {
    id: "italy",
    name: "Italy",
    atlasName: "Italy",
    region: "Europe",
    spanKm: 1100,
    focusOverride: { centerLng: 12.6, centerLat: 42.3, zoom: 4.5 },
    flagSummary:
      "Vertical green, white, and red stripes — Il Tricolore, symbolizing hills and plains, snowy Alps, and courage.",
    capital: {
      name: "Rome",
      isCapital: true,
      latitude: 41.9028,
      longitude: 12.4964,
      clue: "The 'Eternal City' along the Tiber River in west-central Italy, home to the Colosseum.",
    },
    cities: [
      {
        name: "Venice",
        isCapital: false,
        latitude: 45.4408,
        longitude: 12.3155,
        clue: "Built across more than 100 lagoon islands with canals instead of roads in northeastern Italy.",
      },
      {
        name: "Milan",
        isCapital: false,
        latitude: 45.4642,
        longitude: 9.19,
        clue: "Design, fashion, and finance hub on the fertile plains of northwestern Italy below the Alps.",
      },
      {
        name: "Naples",
        isCapital: false,
        latitude: 40.8518,
        longitude: 14.2681,
        clue: "Sunny southern coastal city beside Mount Vesuvius — the birthplace of modern pizza!",
      },
    ],
    factsByTier: {
      kindergarten: [
        "On a map, Italy looks just like a tall rain boot kicking a football-shaped island called Sicily!",
        "In Venice, people ride boats called gondolas instead of cars down watery streets.",
        "Pizza Margherita was invented in Naples with green basil, white cheese, and red tomatoes — matching Italy's flag!",
      ],
      explorer: [
        "Italy has more UNESCO World Heritage cultural and natural sites (60) than any other country on Earth.",
        "Two tiny independent countries sit completely inside Italy's borders: Vatican City and San Marino!",
        "The piano, violin, eyeglasses, and the first electric battery were all invented in Italy.",
      ],
      curious: [
        "Italy contains two sovereign microstates entirely inside its borders: Vatican City (inside Rome) and San Marino.",
        "Italy holds the world's largest collection of UNESCO World Heritage sites — spanning ancient Rome to the Renaissance.",
        "Modern musical notation (piano, forte, allegro) is written in Italian because Renaissance Italian composers standardized it.",
      ],
      deep_diver: [
        "Italy only unified as a single modern nation-state in 1861 (the Risorgimento) after centuries of competing city-states like Venice, Florence, and Genoa.",
        "Renaissance Venetian merchants pioneered double-entry accounting (Luca Pacioli, 1494) and early patent law (1474).",
        "Rome's volcanic-ash marine concrete (opus caementicium) continues to outlast modern Portland cement in coastal environments.",
      ],
    },
    factQuiz: {
      question: "Which coastal Italian city near Mount Vesuvius is famous as the birthplace of modern pizza?",
      options: ["Naples", "Milan", "Venice", "Turin"],
      correctIndex: 0,
      rationale: "Modern flatbread pizza with tomato sauce and mozzarella originated in Naples in the 18th and 19th centuries.",
    },
  },
  {
    id: "uk",
    name: "United Kingdom",
    atlasName: "United Kingdom",
    region: "Europe",
    spanKm: 950,
    focusOverride: { centerLng: -2.6, centerLat: 54.4, zoom: 4.6 },
    flagSummary:
      "The Union Jack — layering the red cross of St. George (England), white saltire of St. Andrew (Scotland), and red saltire of St. Patrick (Ireland).",
    capital: {
      name: "London",
      isCapital: true,
      latitude: 51.5074,
      longitude: -0.1278,
      clue: "Sitting along the River Thames in southeastern England, home to Big Ben and Greenwich.",
    },
    cities: [
      {
        name: "Edinburgh",
        isCapital: false,
        latitude: 55.9533,
        longitude: -3.1883,
        clue: "Scotland's dramatic hilltop castle capital on the eastern coast in the north.",
      },
      {
        name: "Manchester",
        isCapital: false,
        latitude: 53.4808,
        longitude: -2.2426,
        clue: "Industrial Revolution powerhouse in northwestern England, famous for music and football.",
      },
      {
        name: "Belfast",
        isCapital: false,
        latitude: 54.5973,
        longitude: -5.9301,
        clue: "Northern Ireland's historic shipbuilding port across the Irish Sea to the west.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "The United Kingdom joins four nations together on green islands: England, Scotland, Wales, and Northern Ireland!",
        "London has bright red double-decker buses and the oldest underground subway train in the world.",
        "Nowhere in the UK are you more than 70 miles away from the ocean!",
      ],
      explorer: [
        "London's Underground (the 'Tube') opened in 1863 — the very first subway system on Earth.",
        "The Prime Meridian (0° longitude) runs right through Greenwich in London, setting the baseline for world time zones.",
        "The UK gave the world steam railways, the World Wide Web's inventor, and the rules of modern soccer and tennis.",
      ],
      curious: [
        "Greenwich in southeast London marks 0° longitude (the Prime Meridian), agreed upon globally in 1884 for mapping and time zones.",
        "Opened in 1863, the London Underground was the world's first subterranean passenger railway — originally pulled by steam engines!",
        "The Channel Tunnel (Chunnel) runs 31 miles beneath the English Channel, linking Britain to France by high-speed train.",
      ],
      deep_diver: [
        "Britain's 1215 Magna Carta and 1689 Bill of Rights shaped constitutional limits on executive authority across the globe.",
        "Abundant shallow coal deposits, navigable canals, and Watt's 1769 steam condenser positioned northern Britain as the crucible of the Industrial Revolution.",
        "Bletchley Park north of London housed Alan Turing's codebreaking team, catalyzing electronic digital computing.",
      ],
    },
    factQuiz: {
      question: "What global navigation and timekeeping line runs right through Greenwich in London?",
      options: [
        "The Prime Meridian (0° longitude)",
        "The Equator (0° latitude)",
        "The Tropic of Cancer",
        "The International Date Line",
      ],
      correctIndex: 0,
      rationale: "Greenwich in London marks 0° longitude — the Prime Meridian used to anchor world maps and all 24 time zones.",
    },
  },
  {
    id: "germany",
    name: "Germany",
    atlasName: "Germany",
    region: "Europe",
    spanKm: 850,
    focusOverride: { centerLng: 10.4, centerLat: 51.2, zoom: 4.7 },
    flagSummary:
      "Horizontal stripes of black, red, and gold — historic colors symbolizing unity, freedom, and democracy.",
    capital: {
      name: "Berlin",
      isCapital: true,
      latitude: 52.52,
      longitude: 13.405,
      clue: "Reunified capital in northeastern Germany, home to the Brandenburg Gate and Museum Island.",
    },
    cities: [
      {
        name: "Munich",
        isCapital: false,
        latitude: 48.1351,
        longitude: 11.582,
        clue: "Bavaria's southern gateway near the snowy Alps, famed for science museums and music.",
      },
      {
        name: "Hamburg",
        isCapital: false,
        latitude: 53.5511,
        longitude: 9.9937,
        clue: "Major northern maritime port on the Elbe River — with more bridges than Venice and Amsterdam combined!",
      },
      {
        name: "Cologne",
        isCapital: false,
        latitude: 50.9375,
        longitude: 6.9603,
        clue: "2,000-year-old Rhine River city in western Germany crowned by its twin-spired Gothic cathedral.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Germany has more than 20,000 fairytale castles perched on hills and beside rivers!",
        "The very first modern printing press for books and the very first gummy bears were both invented in Germany.",
        "Berlin actually has more bridges across its rivers and canals than Venice!",
      ],
      explorer: [
        "Germany borders nine different European countries — more neighbors than almost anywhere else in Europe.",
        "Johannes Gutenberg's printing press (Mainz), X-rays (Würzburg), and Bertha Benz's first road trip (Mannheim) all happened here.",
        "Germany has over 1,500 different varieties of crusty breads and pretzels!",
      ],
      curious: [
        "Sitting at the crossroads of Central Europe, Germany shares land borders with nine neighboring countries.",
        "Hamburg has roughly 2,500 bridges — more than any other city in Europe.",
        "Germany's Bauhaus design school (founded in 1919) reshaped modern furniture, buildings, and everyday typography worldwide.",
      ],
      deep_diver: [
        "Before unifying in 1871, German-speaking lands comprised hundreds of sovereign principalities and free imperial cities within the Holy Roman Empire.",
        "Divided by the Berlin Wall from 1961 to 1989, Berlin's peaceful reunification became a defining turning point of the late 20th century.",
        "German research universities pioneered the modern Humboldtian model uniting teaching with laboratory research.",
      ],
    },
    factQuiz: {
      question: "Which northern German port city has more bridges (~2,500) than Venice and Amsterdam combined?",
      options: ["Hamburg", "Munich", "Cologne", "Stuttgart"],
      correctIndex: 0,
      rationale: "Crisscrossed by the Elbe River and canals, Hamburg boasts around 2,500 bridges — the most of any city in Europe.",
    },
  },
  {
    id: "spain",
    name: "Spain",
    atlasName: "Spain",
    region: "Europe",
    spanKm: 950,
    focusOverride: { centerLng: -3.7, centerLat: 40.3, zoom: 4.6 },
    flagSummary:
      "Red, wide golden yellow, and red horizontal bands with the Spanish coat of arms — known as La Rojigualda.",
    capital: {
      name: "Madrid",
      isCapital: true,
      latitude: 40.4168,
      longitude: -3.7038,
      clue: "High-plateau capital right in the geographic center of Spain, home to the Prado Museum.",
    },
    cities: [
      {
        name: "Barcelona",
        isCapital: false,
        latitude: 41.3874,
        longitude: 2.1686,
        clue: "Mediterranean coastal city in northeastern Spain famous for Antoni Gaudí's Sagrada Família.",
      },
      {
        name: "Seville",
        isCapital: false,
        latitude: 37.3891,
        longitude: -5.9845,
        clue: "Sun-drenched Andalusian city in southern Spain known for flamenco, orange trees, and tiled palaces.",
      },
      {
        name: "Bilbao",
        isCapital: false,
        latitude: 43.263,
        longitude: -2.935,
        clue: "Green northern Basque port city along the Bay of Biscay, home to the gleaming titanium Guggenheim Museum.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "In Barcelona, builders have been working on a giant fairytale church called Sagrada Família for over 140 years!",
        "Spain is the world's #1 grower of olives — making nearly half of all olive oil on Earth.",
        "Spanish is spoken by more than 500 million people across Spain and the Americas!",
      ],
      explorer: [
        "Madrid sits over 2,100 feet above sea level, making it one of the highest capital cities in Europe.",
        "Spain's Alhambra palace in Granada blends dazzling geometric tile art, fountains, and mountain views.",
        "In 1519–1522, the Magellan-Elcano expedition launched from Spain and completed the first voyage all the way around Earth.",
      ],
      curious: [
        "Spain produces nearly half of the world's olive oil and boasts Europe's longest high-speed rail network.",
        "For nearly 800 years, medieval Al-Andalus (centered in Córdoba, Seville, and Granada) was a powerhouse of astronomy, architecture, and translation.",
        "Barcelona's Sagrada Família has been under construction since 1882 — longer than it took to build the Great Pyramid of Giza!",
      ],
      deep_diver: [
        "The Toledo School of Translators in 12th–13th century Spain transmitted Arabic, Greek, and Indian scientific works into Latin, catalyzing European universities.",
        "Spain's modern constitutional framework balances national unity with 17 autonomous communities, recognizing Catalan, Basque, and Galician alongside Castilian.",
        "The 1519–1522 circumnavigation financed by Spain proved the vast scale of the Pacific Ocean and linked global maritime trade.",
      ],
    },
    factQuiz: {
      question: "Where in Spain is the capital city of Madrid located?",
      options: [
        "Right in the geographic center on a high plateau",
        "On the far northeastern Mediterranean coast",
        "On the southern tip near Africa",
        "On the northern Atlantic coast",
      ],
      correctIndex: 0,
      rationale: "King Philip II chose Madrid in 1561 largely because it sits near the exact geographic center of the Iberian Peninsula.",
    },
  },
  {
    id: "greece",
    name: "Greece",
    atlasName: "Greece",
    region: "Europe",
    spanKm: 750,
    focusOverride: { centerLng: 23.8, centerLat: 38.6, zoom: 4.8 },
    flagSummary:
      "Nine blue and white stripes with a white cross in the upper corner — evoking the Aegean Sea and bright sky.",
    capital: {
      name: "Athens",
      isCapital: true,
      latitude: 37.9838,
      longitude: 23.7275,
      clue: "One of the world's oldest cities in southern mainland Greece, crowned by the Parthenon on the Acropolis.",
    },
    cities: [
      {
        name: "Thessaloniki",
        isCapital: false,
        latitude: 40.6401,
        longitude: 22.9444,
        clue: "Vibrant seaside port in northern Greece linking the Aegean Sea with the Balkans.",
      },
      {
        name: "Heraklion",
        isCapital: false,
        latitude: 35.3387,
        longitude: 25.1442,
        clue: "Capital of Greece's largest southern island, Crete — right beside the ancient Minoan palace of Knossos.",
      },
      {
        name: "Patras",
        isCapital: false,
        latitude: 38.2466,
        longitude: 21.7346,
        clue: "Western gateway port on the northern Peloponnese peninsula looking out toward Italy.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Greece has around 6,000 sunny islands sparkling in blue seas — though people live on only about 200 of them!",
        "The very first Olympic Games were held in ancient Greece nearly 3,000 years ago.",
        "The Parthenon temple sits high on a rocky hill right in the middle of Athens!",
      ],
      explorer: [
        "Ancient Greece invented the Olympic Games, marathon races, outdoor theaters, and the word 'democracy.'",
        "Because mountains divide the mainland and seas surround its islands, Greeks became legendary sailors and shipbuilders.",
        "The 2,000-year-old Antikythera Mechanism — an ancient brass gear computer for tracking eclipses — was found off a Greek island!",
      ],
      curious: [
        "Greece has more than 8,400 miles of coastline — the longest in the Mediterranean basin — and over 2,000 islands.",
        "Classical Greece gave English thousands of everyday words including geography, democracy, theater, astronomy, and marathon.",
        "Crete's Palace of Knossos (home of the Minoans ~2000 BCE) featured multi-story buildings and terracotta plumbing pipes.",
      ],
      deep_diver: [
        "Greece's mountainous geography fostered independent city-states (poleis) like Athens and Sparta rather than a single early centralized monarchy.",
        "The Greek alphabet added dedicated vowel letters to the Phoenician script around 800 BCE, transforming written literature and philosophy.",
        "Modern Greece sits at a pivotal Mediterranean crossroads bridging classical Antiquity, the Byzantine Empire, Ottoman rule, and modern Europe.",
      ],
    },
    factQuiz: {
      question: "Heraklion — beside the ancient Minoan Palace of Knossos — sits on which large southern Greek island?",
      options: ["Crete", "Rhodes", "Corfu", "Santorini"],
      correctIndex: 0,
      rationale: "Crete is Greece's largest island in the southern Aegean Sea and was the heartland of the Bronze Age Minoan civilization.",
    },
  },
  {
    id: "sweden",
    name: "Sweden",
    atlasName: "Sweden",
    region: "Europe",
    spanKm: 1550,
    focusOverride: { centerLng: 16.5, centerLat: 62.5, zoom: 3.9 },
    flagSummary:
      "A bright golden Nordic cross offset toward the hoist on deep royal blue sky.",
    capital: {
      name: "Stockholm",
      isCapital: true,
      latitude: 59.3293,
      longitude: 18.0686,
      clue: "Built across 14 islands connected by 57 bridges on Sweden's eastern Baltic coast.",
    },
    cities: [
      {
        name: "Gothenburg",
        isCapital: false,
        latitude: 57.7089,
        longitude: 11.9746,
        clue: "Scandinavia's biggest seaport on Sweden's southwestern coast facing Denmark.",
      },
      {
        name: "Malmö",
        isCapital: false,
        latitude: 55.605,
        longitude: 13.0038,
        clue: "Southern coastal city linked directly to Copenhagen, Denmark by the dramatic Øresund Bridge.",
      },
      {
        name: "Kiruna",
        isCapital: false,
        latitude: 67.8558,
        longitude: 20.2253,
        clue: "Far northern Arctic town famous for the Northern Lights and the Midnight Sun.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Stockholm is built on 14 islands — and in the far north of Sweden, the sun stays up even at midnight in summer!",
        "Sweden has nearly 100,000 sparkling lakes and thick green forests full of moose and reindeer.",
        "Every winter in northern Sweden, artists carve a brand-new Icehotel out of giant frozen river blocks!",
      ],
      explorer: [
        "Sweden invented the modern three-point car seatbelt (and gave the patent away free to save lives!), the zipper, and Minecraft.",
        "The Nobel Prizes in Physics, Chemistry, Medicine, and Literature are awarded every year in Stockholm.",
        "Sweden recycles so efficiently that less than 1% of household trash ends up in landfills!",
      ],
      curious: [
        "Swedish engineer Nils Bohlin invented the three-point seatbelt in 1959 — and Volvo opened the patent to every automaker for free.",
        "Sweden has more islands (over 267,000) than any other country on Earth, though fewer than 1,000 are inhabited.",
        "The Swedish custom of 'Allemansrätten' grants everyone the legal right to roam, hike, and pick wild berries respectfully in nature.",
      ],
      deep_diver: [
        "Sweden's 1766 Freedom of the Press Act was the world's first constitutional statute guaranteeing public access to official records and press freedom.",
        "In 1661, Stockholm Banco issued Europe's first official printed paper banknotes.",
        "Arctic town Kiruna is currently relocating entire historic buildings two miles east to accommodate underground iron-ore subsidence.",
      ],
    },
    factQuiz: {
      question: "Which life-saving car safety invention was created in Sweden and shared royalty-free with the world?",
      options: [
        "The three-point seatbelt",
        "The rubber tire",
        "The windshield wiper",
        "The rearview mirror",
      ],
      correctIndex: 0,
      rationale: "Swedish engineer Nils Bohlin invented the three-point seatbelt in 1959, and the design was opened freely to all automakers.",
    },
  },
  {
    id: "switzerland",
    name: "Switzerland",
    atlasName: "Switzerland",
    region: "Europe",
    spanKm: 350,
    focusOverride: { centerLng: 8.2, centerLat: 46.8, zoom: 5.0 },
    flagSummary:
      "A bold white equilateral cross centered on bright red — one of only two square national flags in the world!",
    capital: {
      name: "Bern",
      isCapital: true,
      latitude: 46.948,
      longitude: 7.4474,
      clue: "Medieval riverside city in west-central Switzerland (not Zurich!) where Albert Einstein worked at the patent office.",
    },
    cities: [
      {
        name: "Zurich",
        isCapital: false,
        latitude: 47.3769,
        longitude: 8.5417,
        clue: "Switzerland's largest city, sitting on Lake Zurich in the north-central region.",
      },
      {
        name: "Geneva",
        isCapital: false,
        latitude: 46.2044,
        longitude: 6.1432,
        clue: "International diplomacy hub on Lake Geneva at Switzerland's far southwestern tip — right beside CERN!",
      },
      {
        name: "Basel",
        isCapital: false,
        latitude: 47.5596,
        longitude: 7.5886,
        clue: "Rhine River arts and science city in northwestern Switzerland where France, Germany, and Switzerland meet.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Switzerland is full of snowy Alpine peaks, sparkling blue lakes, and bright red mountain trains!",
        "Its flag is a neat square with a white plus sign — the Red Cross flag reversed its colors to honor Switzerland.",
        "People in Switzerland speak four different languages: German, French, Italian, and Romansh!",
      ],
      explorer: [
        "Many people guess Zurich or Geneva, but Switzerland's actual capital city is Bern!",
        "The World Wide Web was invented at CERN near Geneva, and Albert Einstein developed Relativity while working in Bern.",
        "The Gotthard Base Tunnel cuts 35 miles straight through the Swiss Alps — the longest railway tunnel on Earth.",
      ],
      curious: [
        "Switzerland is one of only two nations with a square national flag (the other is Vatican City).",
        "Four national languages (German, French, Italian, and Romansh) are spoken across its 26 self-governing cantons.",
        "Both the International Red Cross (1863) and the World Wide Web (CERN, 1989) were born in Geneva.",
      ],
      deep_diver: [
        "Swiss neutrality, formally recognized at the 1815 Congress of Vienna, enabled Geneva to host the League of Nations, UN agencies, and the Geneva Conventions.",
        "Switzerland's direct democracy lets citizens trigger national referendums and constitutional initiatives via petition.",
        "Precision watchmaking grew in the Jura mountains after 16th-century Huguenot refugees paired goldsmithing with micro-mechanics.",
      ],
    },
    factQuiz: {
      question: "Although Zurich is larger and Geneva is world-famous, which city is Switzerland's capital?",
      options: ["Bern", "Zurich", "Geneva", "Basel"],
      correctIndex: 0,
      rationale: "Bern was chosen as Switzerland's federal seat in 1848 because it bridged German- and French-speaking regions.",
    },
  },
  {
    id: "turkey",
    name: "Turkey",
    atlasName: "Turkey",
    region: "Middle East",
    spanKm: 1550,
    focusOverride: { centerLng: 35.2, centerLat: 39.0, zoom: 4.0 },
    flagSummary:
      "A white crescent moon and five-pointed star on vibrant crimson red (Ay Yıldız).",
    capital: {
      name: "Ankara",
      isCapital: true,
      latitude: 39.9334,
      longitude: 32.8597,
      clue: "Highland capital in central Anatolia — chosen in 1923 over coastal Istanbul.",
    },
    cities: [
      {
        name: "Istanbul",
        isCapital: false,
        latitude: 41.0082,
        longitude: 28.9784,
        clue: "Historic megacity in northwestern Turkey straddling the Bosphorus Strait across BOTH Europe and Asia!",
      },
      {
        name: "Izmir",
        isCapital: false,
        latitude: 38.4237,
        longitude: 27.1428,
        clue: "Sunny Aegean port on Turkey's far western coast near ancient Ephesus.",
      },
      {
        name: "Antalya",
        isCapital: false,
        latitude: 36.8969,
        longitude: 30.7133,
        clue: "Turquoise Mediterranean coastal city tucked beneath the Taurus Mountains in southern Turkey.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Istanbul is a magic city where you can take a 10-minute ferry boat from Europe straight over to Asia!",
        "In Cappadocia, hundreds of colorful hot-air balloons float above fairy-tale stone chimneys every sunrise.",
        "Tulip flowers actually came from Turkey before they ever became famous in the Netherlands!",
      ],
      explorer: [
        "Turkey's capital is Ankara in the center of the country — NOT Istanbul, even though Istanbul is much larger!",
        "Göbekli Tepe in southeastern Turkey has 11,500-year-old carved stone pillars — twice as old as Stonehenge!",
        "The world's very first stamped metal coins were minted in ancient Lydia in western Turkey.",
      ],
      curious: [
        "Istanbul is the only major metropolis in the world straddling two continents (Europe and Asia), divided by the Bosphorus Strait.",
        "Anatolia was home to Göbekli Tepe, Troy, the Hittite Empire, ancient Lydia's first coins, Byzantium/Constantinople, and the Ottoman Empire.",
        "The Dutch tulip craze began in the 1500s with wild tulip bulbs originally cultivated in Ottoman Turkey.",
      ],
      deep_diver: [
        "Mustafa Kemal Atatürk relocated the capital from imperial Constantinople (Istanbul) to central Anatolian Ankara in 1923 to anchor the new Turkish Republic.",
        "Controlling the Bosphorus and Dardanelles straits has made Anatolia a strategic maritime hinge between the Black Sea and Mediterranean for three millennia.",
        "Ancient Anatolian metallurgy pioneered both Bronze Age tin-copper alloying and early Iron Age smelting.",
      ],
    },
    factQuiz: {
      question: "Which city is Turkey's capital — located inland in central Anatolia rather than on the Bosphorus?",
      options: ["Ankara", "Istanbul", "Izmir", "Antalya"],
      correctIndex: 0,
      rationale: "While Istanbul is Turkey's largest city, Ankara in central Anatolia has been the capital since 1923.",
    },
  },
  {
    id: "egypt",
    name: "Egypt",
    atlasName: "Egypt",
    region: "Africa",
    spanKm: 1100,
    focusOverride: { centerLng: 30.8, centerLat: 26.8, zoom: 4.3 },
    flagSummary:
      "Red, white, and black horizontal bands with the golden Eagle of Saladin centered on the white stripe.",
    capital: {
      name: "Cairo",
      isCapital: true,
      latitude: 30.0444,
      longitude: 31.2357,
      clue: "Bustling Nile capital in northern Egypt right where the river fans out into its green delta, beside the Pyramids of Giza.",
    },
    cities: [
      {
        name: "Alexandria",
        isCapital: false,
        latitude: 31.2001,
        longitude: 29.9187,
        clue: "Mediterranean port city in northwestern Egypt — ancient home of the Great Library and Lighthouse.",
      },
      {
        name: "Luxor",
        isCapital: false,
        latitude: 25.6872,
        longitude: 32.6396,
        clue: "Open-air museum city along the southern Nile (ancient Thebes) near the Valley of the Kings.",
      },
      {
        name: "Aswan",
        isCapital: false,
        latitude: 24.0889,
        longitude: 32.8998,
        clue: "Granite-island city in Egypt's far south where the mighty Nile enters from Lake Nasser.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "More than 95% of Egypt's people live right along the green banks of the giant Nile River!",
        "The Great Pyramid of Giza was built over 4,500 years ago and was the tallest building on Earth for nearly 4,000 years.",
        "Ancient Egyptians invented toothpaste, paper-like papyrus scrolls, and the 365-day calendar!",
      ],
      explorer: [
        "The Suez Canal in northeastern Egypt connects the Mediterranean and Red Seas, saving ships a huge trip around Africa.",
        "Ancient Alexandria built a towering lighthouse with mirrors so ships could spot it from 30 miles away.",
        "Egyptian hieroglyphs remained a mystery for over 1,400 years until the Rosetta Stone unlocked them in 1822!",
      ],
      curious: [
        "Egypt spans two continents: almost all of it lies in northeastern Africa, while the Sinai Peninsula sits in Asia.",
        "Opened in 1869, the 120-mile Suez Canal carries roughly 12% of global seaborne trade.",
        "In 1021 CE, Cairo scholar Ibn al-Haytham ran dark-room light experiments that pioneered both the camera obscura and the scientific method.",
      ],
      deep_diver: [
        "Because the Nile flows north from East Africa to the Mediterranean, ancient Egyptians called the southern highlands 'Upper Egypt' and the northern delta 'Lower Egypt.'",
        "The 1960s Aswan High Dam ended seasonal Nile floods, generated hydroelectric power, and prompted a UNESCO campaign to relocate Abu Simbel's temples.",
        "Cairo's Al-Azhar (founded 970 CE) is one of the world's oldest continually active universities.",
      ],
    },
    factQuiz: {
      question: "Which northern Mediterranean port city in Egypt was famed for its Great Library and ancient Lighthouse?",
      options: ["Alexandria", "Luxor", "Aswan", "Giza"],
      correctIndex: 0,
      rationale: "Alexandria on Egypt's Mediterranean coast housed both the Library of Alexandria and the Pharos Lighthouse.",
    },
  },
  {
    id: "morocco",
    name: "Morocco",
    atlasName: "Morocco",
    region: "Africa",
    spanKm: 1100,
    focusOverride: { centerLng: -6.8, centerLat: 31.8, zoom: 4.3 },
    flagSummary:
      "A crisp five-pointed green star (the Seal of Solomon) centered on deep crimson red.",
    capital: {
      name: "Rabat",
      isCapital: true,
      latitude: 34.0209,
      longitude: -6.8416,
      clue: "Coastal capital on Morocco's northwestern Atlantic shore (not Casablanca!).",
    },
    cities: [
      {
        name: "Casablanca",
        isCapital: false,
        latitude: 33.5731,
        longitude: -7.5898,
        clue: "Morocco's largest economic city and Atlantic port just southwest of Rabat.",
      },
      {
        name: "Marrakech",
        isCapital: false,
        latitude: 31.6295,
        longitude: -7.9811,
        clue: "The 'Red City' of colorful spice markets sitting inland at the foot of the snowy Atlas Mountains.",
      },
      {
        name: "Fez",
        isCapital: false,
        latitude: 34.0181,
        longitude: -5.0078,
        clue: "Historic northern inland city famed for its labyrinthine medieval medina and al-Qarawiyyin University.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "In Morocco you can visit sunny Atlantic beaches, snowy Atlas mountains, AND giant golden Sahara sand dunes!",
        "Goats in southwestern Morocco actually climb right up into argan trees to nibble tasty fruit!",
        "The world's oldest still-open university was started by a woman named Fatima in Fez over 1,100 years ago.",
      ],
      explorer: [
        "Only 9 miles of water (the Strait of Gibraltar) separates northern Morocco from southern Spain — you can see Europe across the sea!",
        "Morocco's capital is Rabat, even though Casablanca and Marrakech are often more famous.",
        "Moroccan explorer Ibn Battuta (born in Tangier in 1304) traveled 75,000 miles — three times farther than Marco Polo!",
      ],
      curious: [
        "Founded in Fez in 859 CE by Fatima al-Fihri, al-Qarawiyyin is recognized by UNESCO as the oldest continually operating university in the world.",
        "Morocco was the very first country in the world to formally recognize the United States in 1777.",
        "The Moroccan Sahara's Noor Ouarzazate complex is one of the largest concentrated solar power plants on Earth.",
      ],
      deep_diver: [
        "Tangier-born jurist Ibn Battuta dictated his Rihla after a 29-year journey across Africa, Eurasia, and Southeast Asia — a vital 14th-century primary source.",
        "The 1786 Moroccan-American Treaty of Friendship remains the longest unbroken treaty in United States diplomatic history.",
        "Fez's historic medina (Fes el-Bali) is among the largest car-free urban zones in the world, preserving medieval guild architecture.",
      ],
    },
    factQuiz: {
      question: "Which city is Morocco's capital on the northwestern Atlantic coast?",
      options: ["Rabat", "Casablanca", "Marrakech", "Fez"],
      correctIndex: 0,
      rationale: "Rabat is Morocco's capital, while Casablanca is its largest city and commercial center.",
    },
  },
  {
    id: "nigeria",
    name: "Nigeria",
    atlasName: "Nigeria",
    region: "Africa",
    spanKm: 1150,
    focusOverride: { centerLng: 8.2, centerLat: 9.2, zoom: 4.3 },
    flagSummary:
      "Three vertical bands of green, white, and green — representing lush farmland and peace.",
    capital: {
      name: "Abuja",
      isCapital: true,
      latitude: 9.0765,
      longitude: 7.3986,
      clue: "Purpose-built capital right in the center of Nigeria beside towering Zuma Rock.",
    },
    cities: [
      {
        name: "Lagos",
        isCapital: false,
        latitude: 6.5244,
        longitude: 3.3792,
        clue: "Africa's largest megacity and music/film powerhouse, built on Atlantic coastal islands in southwestern Nigeria.",
      },
      {
        name: "Kano",
        isCapital: false,
        latitude: 12.0022,
        longitude: 8.592,
        clue: "1,000-year-old walled caravan and textile city in northern Nigeria.",
      },
      {
        name: "Ibadan",
        isCapital: false,
        latitude: 7.3775,
        longitude: 3.947,
        clue: "Historic southwestern cultural and university city lying just northeast of Lagos.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Nigeria has more people than any other country in Africa — and more than 500 different languages are spoken there!",
        "Nigeria makes so many exciting movies in 'Nollywood' that it produces more films each year than Hollywood!",
        "Over 2,500 years ago, artists in Nigeria sculpted amazing clay faces called Nok sculptures.",
      ],
      explorer: [
        "Nigeria's capital moved from coastal Lagos to centrally located Abuja in 1991 so it would be fair for every region.",
        "Afrobeats music from Lagos has taken over playlists and stadiums all around the globe!",
        "The ancient Kingdom of Benin (in southern Nigeria) crafted breathtaking bronze plaques prized in museums worldwide.",
      ],
      curious: [
        "Home to over 220 million people and more than 500 living languages, Nigeria is Africa's most populous nation.",
        "Nigeria's Nollywood film industry ranks among the world's top two producers by annual film volume alongside India's Bollywood.",
        "The Nok culture of central Nigeria mastered both expressive terracotta sculpture and iron smelting as early as ~900 BCE.",
      ],
      deep_diver: [
        "Ancient Kano functioned for centuries as the southern terminus of trans-Saharan indigo-textile and leather trade networks.",
        "Planned in the 1970s and inaugurated in 1991, Abuja was placed at Nigeria's geographic center to promote federal neutrality across diverse regions.",
        "The brass plaques of the Benin Kingdom (16th–17th centuries) are central to modern global museum restitution debates.",
      ],
    },
    factQuiz: {
      question: "Which centrally located city replaced Lagos as Nigeria's capital in 1991?",
      options: ["Abuja", "Kano", "Ibadan", "Port Harcourt"],
      correctIndex: 0,
      rationale: "Abuja was purpose-built in the geographic center of Nigeria and became the official capital in December 1991.",
    },
  },
  {
    id: "south_africa",
    name: "South Africa",
    atlasName: "South Africa",
    region: "Africa",
    spanKm: 1500,
    focusOverride: { centerLng: 24.5, centerLat: -29.0, zoom: 4.0 },
    flagSummary:
      "A bold green Y-shape uniting black, gold, red, white, and blue — symbolizing diverse peoples coming together on one road.",
    capital: {
      name: "Pretoria",
      isCapital: true,
      latitude: -25.7479,
      longitude: 28.2293,
      clue: "Executive capital in northeastern South Africa, famous for purple jacaranda trees every spring.",
    },
    cities: [
      {
        name: "Cape Town",
        isCapital: false,
        latitude: -33.9249,
        longitude: 18.4241,
        clue: "Legislative capital at the dramatic southwestern tip beneath flat-topped Table Mountain — with beach penguins!",
      },
      {
        name: "Johannesburg",
        isCapital: false,
        latitude: -26.2041,
        longitude: 28.0473,
        clue: "South Africa's largest city and economic hub just south of Pretoria in the northeast.",
      },
      {
        name: "Durban",
        isCapital: false,
        latitude: -29.8587,
        longitude: 31.0218,
        clue: "Warm Indian Ocean surfing port on South Africa's eastern coast.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Wild African penguins waddle right onto sunny sandy beaches near Cape Town!",
        "South Africa is called the 'Rainbow Nation' and has 12 official languages — including South African Sign Language!",
        "Scientists found some of the earliest human campfires ever discovered in a cave in South Africa.",
      ],
      explorer: [
        "South Africa is the ONLY country in the world with THREE capitals: Pretoria (executive), Cape Town (parliament), and Bloemfontein (courts)!",
        "The world's very first successful human heart transplant took place in Cape Town in 1967.",
        "South Africa's Kruger National Park is bigger than some whole countries and home to elephants, lions, and rhinos.",
      ],
      curious: [
        "South Africa uniquely splits its government across three capitals: Pretoria (executive), Cape Town (legislative), and Bloemfontein (judicial).",
        "Two tiny sovereign kingdoms — Lesotho (completely enclosed) and Eswatini — sit nestled alongside South Africa's borders.",
        "Wonderwerk Cave and Blombos Cave in South Africa hold some of humanity's earliest evidence of controlled fire and symbolic art.",
      ],
      deep_diver: [
        "Following decades of anti-apartheid struggle, South Africa's peaceful 1994 democratic transition under Nelson Mandela drafted one of the world's most progressive constitutions.",
        "The 1886 Witwatersrand gold discovery sparked Johannesburg's rapid rise and reshaped southern African labor and political history.",
        "The Cape Floristic Region around Table Mountain is the smallest yet one of the most biodiverse floral kingdoms on Earth.",
      ],
    },
    factQuiz: {
      question: "South Africa is uniquely famous among nations for having how many capital cities?",
      options: ["Three (Pretoria, Cape Town, Bloemfontein)", "Zero", "One", "Five"],
      correctIndex: 0,
      rationale: "South Africa divides executive (Pretoria), legislative (Cape Town), and judicial (Bloemfontein) powers across three capitals.",
    },
  },
  {
    id: "india",
    name: "India",
    atlasName: "India",
    region: "Asia",
    spanKm: 2800,
    focusOverride: { centerLng: 79.0, centerLat: 22.0, zoom: 3.1 },
    flagSummary:
      "Saffron, white, and green stripes with the 24-spoke navy blue Ashoka Chakra wheel of law and motion in the center.",
    capital: {
      name: "New Delhi",
      isCapital: true,
      latitude: 28.6139,
      longitude: 77.209,
      clue: "Capital city along the Yamuna River in northern India, home to India Gate and the Red Fort.",
    },
    cities: [
      {
        name: "Mumbai",
        isCapital: false,
        latitude: 19.076,
        longitude: 72.8777,
        clue: "India's financial powerhouse and home of Bollywood cinema on the western Arabian Sea coast.",
      },
      {
        name: "Bengaluru",
        isCapital: false,
        latitude: 12.9716,
        longitude: 77.5946,
        clue: "Leafy southern plateau metropolis known as the 'Silicon Valley of India' and hub of India's space agency.",
      },
      {
        name: "Kolkata",
        isCapital: false,
        latitude: 22.5726,
        longitude: 88.3639,
        clue: "Literary and artistic capital on the eastern Hooghly River delta near the Bay of Bengal.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Chess, Snakes and Ladders, and the number ZERO were all invented in India!",
        "India is home to the sparkling white marble Taj Mahal and majestic Bengal tigers.",
        "In 2023, India landed a real robot rover right near the South Pole of the Moon!",
      ],
      explorer: [
        "India is the world's most populous nation (over 1.4 billion people) and largest democracy, with 22 officially recognized languages.",
        "Mathematician Brahmagupta wrote the rules for zero (0) in India in 628 CE — powering all modern math and computers!",
        "India's Chandrayaan-3 mission made India the first country ever to land softly near the Moon's South Pole.",
      ],
      curious: [
        "The base-10 numeral system (0–9), chess (chaturanga), yoga, and early cotton weaving all originated on the Indian subcontinent.",
        "India's railway system carries more than 20 million passengers every single day across mountains, deserts, and deltas.",
        "The 24-spoke wheel on India's flag is modeled after Emperor Ashoka's 3rd-century BCE stone pillar at Sarnath.",
      ],
      deep_diver: [
        "Ancient Indian astronomers like Aryabhata (499 CE) calculated planetary periods and Earth's axial rotation centuries before Renaissance Europe.",
        "India's 1947 independence movement under Mahatma Gandhi and diverse leaders pioneered large-scale nonviolent civil resistance globally.",
        "Bengaluru's evolution from a 19th-century garden cantonment into a global software and aerospace hub exemplifies post-1991 economic transformation.",
      ],
    },
    factQuiz: {
      question: "Which southern Indian city is famous as 'the Silicon Valley of India' and headquarters of its space program?",
      options: ["Bengaluru", "Mumbai", "Kolkata", "Jaipur"],
      correctIndex: 0,
      rationale: "Bengaluru (Bangalore) in southern India is the nation's leading technology, science, and space-research hub.",
    },
  },
  {
    id: "china",
    name: "China",
    atlasName: "China",
    region: "Asia",
    spanKm: 4200,
    focusOverride: { centerLng: 104.0, centerLat: 35.5, zoom: 2.5 },
    flagSummary:
      "Vibrant red with one large golden star and four smaller stars curving around it in the upper-left corner.",
    capital: {
      name: "Beijing",
      isCapital: true,
      latitude: 39.9042,
      longitude: 116.4074,
      clue: "Northern capital home to the Forbidden City and nearby mountain stretches of the Great Wall.",
    },
    cities: [
      {
        name: "Shanghai",
        isCapital: false,
        latitude: 31.2304,
        longitude: 121.4737,
        clue: "Futuristic global port and skyscraper hub on the eastern coast where the Yangtze River meets the sea.",
      },
      {
        name: "Xi'an",
        isCapital: false,
        latitude: 34.3416,
        longitude: 108.9398,
        clue: "Ancient Silk Road starting point in central China, guarding thousands of life-sized Terracotta Warriors.",
      },
      {
        name: "Chengdu",
        isCapital: false,
        latitude: 30.5728,
        longitude: 104.0668,
        clue: "Southwestern Sichuan city famed for giant panda sanctuaries and inventing the world's first paper money!",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Wild giant pandas live almost nowhere else on Earth except the misty bamboo forests around Chengdu in China!",
        "Paper, kites, the compass, and silk cloth were all invented in ancient China.",
        "The Great Wall of China winds over mountains for more than 13,000 miles!",
      ],
      explorer: [
        "China's 'Four Great Inventions' — paper, printing, the magnetic compass, and gunpowder — reshaped the entire world.",
        "Even though China is huge enough to span five natural time zones, the entire country runs on one single clock: Beijing Time!",
        "In Xi'an, farmers digging a well in 1974 accidentally uncovered an underground army of 8,000 clay Terracotta Warriors.",
      ],
      curious: [
        "Despite spanning roughly the same width as the continental United States, all of China operates on a single official time zone (Beijing Time).",
        "China operates over 28,000 miles of high-speed rail — more than two-thirds of the world's entire high-speed rail network.",
        "Chengdu in Sichuan was where Song Dynasty merchants introduced Jiaozi (~1024 CE), the world's first government-backed paper banknotes.",
      ],
      deep_diver: [
        "Xi'an (ancient Chang'an) anchored the eastern terminus of the Silk Road and was one of the world's first million-person planned metropolises during the Tang Dynasty.",
        "From Cai Lun's papermaking (105 CE) and Bi Sheng's ceramic movable type (~1040 CE) to Shen Kuo's compass (1088 CE), Chinese technological synthesis transformed Eurasian trade.",
        "China's Grand Canal (over 1,100 miles long) remains the world's longest artificial waterway, connecting the Yangtze and Yellow River basins.",
      ],
    },
    factQuiz: {
      question: "Which central Chinese city was the eastern starting point of the Silk Road and home to the Terracotta Warriors?",
      options: ["Xi'an", "Shanghai", "Chengdu", "Shenzhen"],
      correctIndex: 0,
      rationale: "Xi'an (formerly Chang'an) launched Silk Road caravans westward and sits beside Emperor Qin Shi Huang's Terracotta Army.",
    },
  },
  {
    id: "south_korea",
    name: "South Korea",
    atlasName: "South Korea",
    region: "Asia",
    spanKm: 450,
    focusOverride: { centerLng: 127.8, centerLat: 36.2, zoom: 5.0 },
    flagSummary:
      "The Taegeukgi — a red-and-blue yin-yang circle of harmony framed by four black trigrams on white.",
    capital: {
      name: "Seoul",
      isCapital: true,
      latitude: 37.5665,
      longitude: 126.978,
      clue: "High-tech metropolis with centuries-old palaces along the Han River in northwestern South Korea.",
    },
    cities: [
      {
        name: "Busan",
        isCapital: false,
        latitude: 35.1796,
        longitude: 129.0756,
        clue: "South Korea's vibrant second-largest city, major port, and beach hub on the far southeastern coast.",
      },
      {
        name: "Gyeongju",
        isCapital: false,
        latitude: 35.8562,
        longitude: 129.2247,
        clue: "Historic southeastern 'museum without walls' that served as the Silla Kingdom capital for nearly 1,000 years.",
      },
      {
        name: "Gwangju",
        isCapital: false,
        latitude: 35.1595,
        longitude: 126.8526,
        clue: "Arts, cuisine, and democracy landmark city in southwestern South Korea.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "South Korea's alphabet (Hangul) was invented by a kind king so every kid and grown-up could learn to read in a single morning!",
        "South Korea shares K-pop music, delicious barbecue, and speedy robots with the whole world.",
        "In Seoul, ancient wooden palaces with curved roofs stand right next to gleaming glass skyscrapers!",
      ],
      explorer: [
        "King Sejong created the Hangul alphabet in 1443 by shaping letters to match how your mouth and tongue form each sound!",
        "Korea printed the world's oldest surviving metal movable-type book (Jikji) in 1377 — 70 years before Gutenberg.",
        "South Korea has some of the fastest internet speeds and highest robot density on Earth.",
      ],
      curious: [
        "Hangul is one of the very few writing systems in history deliberately engineered on scientific phonetic principles (1443 CE).",
        "Gyeongju's Cheomseongdae (built ~647 CE) is the oldest surviving astronomical observatory tower in East Asia.",
        "In just two generations since the 1960s, South Korea achieved the 'Miracle on the Han River,' becoming a global leader in microchips, shipbuilding, and culture.",
      ],
      deep_diver: [
        "King Sejong's Hunminjeongeum ('The Proper Sounds for the Instruction of the People') explicitly aimed to democratize literacy beyond classical Chinese scholars.",
        "Goryeo Dynasty artisans cast bronze movable type in the 13th–14th centuries (producing the 1377 Jikji) alongside celadon ceramics.",
        "Modern South Korea's export-oriented semiconductor and battery ecosystems anchor critical links in global digital infrastructure.",
      ],
    },
    factQuiz: {
      question: "What makes Korea's Hangul alphabet (created in 1443) so remarkable among world writing systems?",
      options: [
        "Its letter shapes mirror the position of the mouth and tongue when speaking",
        "It uses 5,000 animal pictures",
        "It can only be written from bottom to top",
        "It has no vowels at all",
      ],
      correctIndex: 0,
      rationale: "King Sejong and his scholars scientifically designed Hangul letter shapes to mimic vocal organs so anyone could learn to read quickly.",
    },
  },
  {
    id: "thailand",
    name: "Thailand",
    atlasName: "Thailand",
    region: "Asia",
    spanKm: 1650,
    focusOverride: { centerLng: 100.8, centerLat: 13.5, zoom: 4.1 },
    flagSummary:
      "Five horizontal stripes of red, white, double-width navy blue, white, and red — the Thong Trairong ('Tricolor Flag').",
    capital: {
      name: "Bangkok",
      isCapital: true,
      latitude: 13.7563,
      longitude: 100.5018,
      clue: "Golden-temple metropolis on the Chao Phraya River near the Gulf of Thailand in central Thailand.",
    },
    cities: [
      {
        name: "Chiang Mai",
        isCapital: false,
        latitude: 18.7883,
        longitude: 98.9853,
        clue: "Misty northern mountain city surrounded by historic moats, lanterns, and elephant sanctuaries.",
      },
      {
        name: "Phuket",
        isCapital: false,
        latitude: 7.8804,
        longitude: 98.3923,
        clue: "Thailand's largest tropical island on the southwestern Andaman Sea coast.",
      },
      {
        name: "Ayutthaya",
        isCapital: false,
        latitude: 14.3692,
        longitude: 100.5877,
        clue: "Ancient river-island capital just north of Bangkok, once one of the world's largest trading cities in 1700.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Thailand is the land of gentle Asian elephants, golden temples, and floating river boat markets!",
        "Bangkok's full ceremonial name is the longest city name in the world — 168 letters long!",
        "Every April, everyone celebrates Thai New Year (Songkran) with the world's biggest friendly water-splash festival!",
      ],
      explorer: [
        "Thailand is the ONLY country in Southeast Asia that was never colonized by a European power!",
        "Locals call Bangkok 'Krung Thep' ('City of Angels'), and its full traditional name holds the Guinness record at 168 letters.",
        "Around 1700 CE, the historic Thai capital of Ayutthaya had roughly one million residents — rivaling London and Paris.",
      ],
      curious: [
        "Through shrewd 19th-century diplomacy under Kings Mongkut and Chulalongkorn, Siam (modern Thailand) remained the sole Southeast Asian nation never colonized by Europe.",
        "Siamese cats, jasmine rice, and the vibrant floating markets of the Chao Phraya basin all originate here.",
        "Thailand's northern city of Chiang Mai was founded in 1296 as the capital of the Lanna Kingdom.",
      ],
      deep_diver: [
        "17th-century Ayutthaya hosted diplomatic embassies from France, Japan, Persia, and Portugal, serving as a cosmopolitan Southeast Asian entrepôt.",
        "Thailand's modernizers selectively adopted Western cartography, railways, and legal codes to preserve sovereignty between British Burma and French Indochina.",
        "The country's geography spans northern Shan Highlands, the fertile central Chao Phraya rice bowl, the Khorat Plateau, and the southern Malay Peninsula.",
      ],
    },
    factQuiz: {
      question: "What historical distinction does Thailand uniquely hold in Southeast Asia?",
      options: [
        "It was the only Southeast Asian country never colonized by a European power",
        "It is the smallest country in Asia",
        "It has no coastline",
        "It lies in the Southern Hemisphere",
      ],
      correctIndex: 0,
      rationale: "Skillful diplomacy and modernization allowed Siam (Thailand) to preserve its independence during the colonial era.",
    },
  },
  {
    id: "australia",
    name: "Australia",
    atlasName: "Australia",
    region: "Oceania",
    spanKm: 4000,
    focusOverride: { centerLng: 134.0, centerLat: -26.5, zoom: 2.5 },
    flagSummary:
      "Deep blue featuring the Union Jack, the seven-pointed Commonwealth Star, and the Southern Cross constellation.",
    capital: {
      name: "Canberra",
      isCapital: true,
      latitude: -35.2809,
      longitude: 149.13,
      clue: "Purpose-built inland capital in southeastern Australia — chosen as a peaceful compromise between Sydney and Melbourne!",
    },
    cities: [
      {
        name: "Sydney",
        isCapital: false,
        latitude: -33.8688,
        longitude: 151.2093,
        clue: "Harbor city on the southeastern Pacific coast famed for its white sail-shaped Opera House.",
      },
      {
        name: "Melbourne",
        isCapital: false,
        latitude: -37.8136,
        longitude: 144.9631,
        clue: "Arts, sports, and coffee capital on Port Phillip Bay at the far southeastern corner of mainland Australia.",
      },
      {
        name: "Perth",
        isCapital: false,
        latitude: -31.9505,
        longitude: 115.8605,
        clue: "Sun-drenched Indian Ocean city on Australia's far southwestern coast — one of the world's most isolated major cities.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Australia is BOTH a country AND a whole continent — and it has more kangaroos than people!",
        "Koalas, wombats, and duck-billed platypuses live wild only in Australia.",
        "The Great Barrier Reef off Australia's northeastern coast is so big astronauts can see it from space!",
      ],
      explorer: [
        "Sydney and Melbourne couldn't agree which should be capital — so Australia built a brand-new capital city (Canberra) right between them!",
        "Aboriginal and Torres Strait Islander peoples have lived in Australia for over 65,000 years — Earth's oldest continuous cultures.",
        "Australian scientists invented Wi-Fi technology while studying radio waves from black holes!",
      ],
      curious: [
        "Canberra was purpose-designed in 1913 specifically to settle the fierce rivalry between Sydney and Melbourne over becoming the capital.",
        "Over 80% of Australia's mammals, reptiles, and frogs exist nowhere else on Earth due to tens of millions of years of continental isolation.",
        "In the 1990s, Australian radio-astronomy researchers at CSIRO developed core math that made modern Wi-Fi possible.",
      ],
      deep_diver: [
        "Archaeological evidence at Madjedbebe confirms human arrival in Sahul (ancient Australia–New Guinea) ~65,000 years ago via deliberate sea crossings.",
        "Walter Burley Griffin and Marion Mahony Griffin's geometric garden-city blueprint shaped Canberra around Lake Burley Griffin.",
        "The Great Barrier Reef spans over 1,400 miles of coral ecosystems and serves as a critical barometer for ocean warming.",
      ],
    },
    factQuiz: {
      question: "Why was Canberra built as Australia's capital city in 1913?",
      options: [
        "As a compromise between rival cities Sydney and Melbourne",
        "Because it is on the far western coast near Perth",
        "Because it was the oldest European fort",
        "Because it sits on the Great Barrier Reef",
      ],
      correctIndex: 0,
      rationale: "Neither Sydney nor Melbourne would concede to the other, so Australia designed Canberra right between them!",
    },
  },
  {
    id: "usa",
    name: "United States",
    atlasName: "United States of America",
    region: "Americas",
    spanKm: 4300,
    focusOverride: { centerLng: -96.5, centerLat: 39.2, zoom: 2.5 },
    flagSummary:
      "The Stars and Stripes — 13 alternating red and white stripes for the original colonies and 50 white stars on blue for the states.",
    capital: {
      name: "Washington, D.C.",
      isCapital: true,
      latitude: 38.9072,
      longitude: -77.0369,
      clue: "Federal capital along the Potomac River on the central East Coast, home to the Smithsonian and National Mall.",
    },
    cities: [
      {
        name: "New York City",
        isCapital: false,
        latitude: 40.7128,
        longitude: -74.006,
        clue: "America's largest city on an Atlantic harbor in the Northeast, home to the Statue of Liberty and UN headquarters.",
      },
      {
        name: "Chicago",
        isCapital: false,
        latitude: 41.8781,
        longitude: -87.6298,
        clue: "Midwestern hub on the southwestern shore of Lake Michigan — birthplace of the modern steel skyscraper!",
      },
      {
        name: "San Francisco",
        isCapital: false,
        latitude: 37.7749,
        longitude: -122.4194,
        clue: "Hilly California bay city on the West Coast, famous for the Golden Gate Bridge and nearby Silicon Valley.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "The United States has 50 states — stretching from snowy Alaska and tropical Hawaii to the Grand Canyon!",
        "The Statue of Liberty in New York Harbor was a giant birthday friendship gift from France.",
        "America's National Parks protect giant redwood trees taller than 30-story buildings!",
      ],
      explorer: [
        "Yellowstone (1872) was the very first national park in the world, inspiring parks across every continent.",
        "Chicago built the world's first steel-framed skyscraper (1885), and New York City's residents speak over 800 languages!",
        "From Kitty Hawk's first airplane to the Apollo 11 Moon landing and the silicon transistor, US labs sparked major modern breakthroughs.",
      ],
      curious: [
        "New York City is the most linguistically diverse city on Earth, with more than 800 languages spoken across its five boroughs.",
        "Established in 1872, Yellowstone National Park pioneered the global conservation model of protecting wilderness for public enjoyment.",
        "Washington, D.C. is a federal district rather than a state, deliberately designed in 1790 along the Potomac River.",
      ],
      deep_diver: [
        "The 1787 US Constitution established a federal republic with separation of powers and checks and balances that influenced constitutional design worldwide.",
        "Bell Labs in New Jersey and Silicon Valley in California drove the 20th-century semiconductor, solar-cell, and personal-computing revolutions.",
        "Before European colonization, Indigenous civilizations like Cahokia (near modern St. Louis) built monumental earthen cities trading across the continent.",
      ],
    },
    factQuiz: {
      question: "Which Midwestern US city on Lake Michigan pioneered the world's first steel-framed skyscraper in 1885?",
      options: ["Chicago", "San Francisco", "Washington, D.C.", "Miami"],
      correctIndex: 0,
      rationale: "Chicago's Home Insurance Building (1885) used a structural steel frame, launching the modern skyscraper skyline.",
    },
  },
  {
    id: "canada",
    name: "Canada",
    atlasName: "Canada",
    region: "Americas",
    spanKm: 4800,
    focusOverride: { centerLng: -96.0, centerLat: 56.5, zoom: 2.3 },
    flagSummary:
      "Two bright red vertical bars flanking a white square with an iconic 11-pointed red maple leaf.",
    capital: {
      name: "Ottawa",
      isCapital: true,
      latitude: 45.4215,
      longitude: -75.6972,
      clue: "Southeastern river capital where the Rideau Canal freezes into a giant winter skating rink!",
    },
    cities: [
      {
        name: "Toronto",
        isCapital: false,
        latitude: 43.6532,
        longitude: -79.3832,
        clue: "Canada's largest city on Lake Ontario in the southeast, topped by the soaring CN Tower.",
      },
      {
        name: "Vancouver",
        isCapital: false,
        latitude: 49.2827,
        longitude: -123.1207,
        clue: "Pacific seaport in far southwestern Canada framed by evergreen mountains and ocean inlets.",
      },
      {
        name: "Montreal",
        isCapital: false,
        latitude: 45.5017,
        longitude: -73.5673,
        clue: "Bilingual French-and-English island metropolis on the St. Lawrence River just east of Ottawa.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Canada is the second-largest country on Earth and has MORE lakes than every other country combined!",
        "Every winter in Ottawa, a frozen canal turns into a 5-mile ice-skating highway to school and work!",
        "Canada makes about 70% of all pure maple syrup poured onto pancakes around the world.",
      ],
      explorer: [
        "Canada has the longest coastline of any country on Earth — touching the Atlantic, Pacific, AND Arctic Oceans!",
        "Basketball (James Naismith), insulin for diabetes (Banting & Best), and the Canadarm space robot were all Canadian breakthroughs.",
        "Many guess Toronto, but Canada's capital is actually Ottawa!",
      ],
      curious: [
        "Canada holds over half of the world's natural lakes and boasts the longest coastline on Earth (over 125,000 miles).",
        "In 1921, University of Toronto researchers Frederick Banting and Charles Best discovered insulin — and sold the patent for \$1 to save millions of lives.",
        "Canada is officially bilingual in English and French, and Montreal is one of the world's largest French-speaking cities.",
      ],
      deep_diver: [
        "Queen Victoria selected Ottawa as Canada's capital in 1857 to sit safely inland along the border between English-speaking Ontario and French-speaking Quebec.",
        "Canadian railway engineer Sandford Fleming championed the 1884 global system of 24 synchronized standard time zones.",
        "Canada's Bay of Fundy experiences the highest ocean tidal range on Earth — rising and falling up to 53 feet twice daily.",
      ],
    },
    factQuiz: {
      question: "Which city is Canada's capital — famous for its frozen Rideau Canal skating rink?",
      options: ["Ottawa", "Toronto", "Vancouver", "Montreal"],
      correctIndex: 0,
      rationale: "Ottawa in southeastern Ontario was chosen in 1857 as Canada's capital along the Ontario–Quebec border.",
    },
  },
  {
    id: "mexico",
    name: "Mexico",
    atlasName: "Mexico",
    region: "Americas",
    spanKm: 2600,
    focusOverride: { centerLng: -102.0, centerLat: 23.5, zoom: 3.1 },
    flagSummary:
      "Vertical green, white, and red stripes featuring the historic coat of arms: an eagle perched on a prickly-pear cactus.",
    capital: {
      name: "Mexico City",
      isCapital: true,
      latitude: 19.4326,
      longitude: -99.1332,
      clue: "High-altitude megacity in south-central Mexico built right over the ancient Aztec island capital of Tenochtitlan.",
    },
    cities: [
      {
        name: "Guadalajara",
        isCapital: false,
        latitude: 20.6597,
        longitude: -103.3496,
        clue: "Western highland cultural city celebrated as the birthplace of mariachi music.",
      },
      {
        name: "Monterrey",
        isCapital: false,
        latitude: 25.6866,
        longitude: -100.3161,
        clue: "Northeastern industrial and university city surrounded by jagged mountain peaks.",
      },
      {
        name: "Mérida",
        isCapital: false,
        latitude: 20.9674,
        longitude: -89.5926,
        clue: "Yucatán Peninsula city in southeastern Mexico near the Maya pyramids of Chichén Itzá.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Chocolate, corn, tomatoes, avocados, and vanilla were all first grown in ancient Mexico!",
        "Every winter, millions of bright orange monarch butterflies fly thousands of miles to sleep in Mexico's mountain forests.",
        "Mexico City was built right on top of an ancient floating Aztec island city!",
      ],
      explorer: [
        "The eagle on Mexico's flag tells the Aztec legend of how they chose the exact island spot to build Tenochtitlan (modern Mexico City).",
        "The giant asteroid that ended the age of the dinosaurs 66 million years ago struck right off Mexico's Yucatán Peninsula!",
        "Mexico's Chichén Itzá pyramid casts a shadow shaped like a slithering serpent every spring and autumn equinox.",
      ],
      curious: [
        "Mexico City sits over 7,300 feet above sea level in a mountain valley — built directly over the drained lakebed of Aztec Tenochtitlan.",
        "Ancient Mesoamerican farmers in Mexico domesticated maize (corn), beans, squash, cacao (chocolate), vanilla, and chili peppers.",
        "Mexican engineer Guillermo González Camarena patented one of the world's earliest color television systems in 1940 at age 23.",
      ],
      deep_diver: [
        "Around 1500 CE, Aztec Tenochtitlan's chinampa floating gardens and causeways supported an estimated 200,000+ residents — larger than most European capitals.",
        "Mexico is one of the world's 'megadiverse' nations, hosting roughly 10–12% of Earth's known terrestrial species.",
        "Near Mérida on the Yucatán coast lies the buried Chicxulub impact crater that triggered the K–Pg mass extinction 66 million years ago.",
      ],
    },
    factQuiz: {
      question: "Mexico City was built directly over the ancient island capital of which Mesoamerican empire?",
      options: ["The Aztec Empire (Tenochtitlan)", "The Inca Empire", "The Roman Empire", "The Khmer Empire"],
      correctIndex: 0,
      rationale: "Modern Mexico City rises directly atop Tenochtitlan, the grand island capital of the Aztec Empire.",
    },
  },
  {
    id: "brazil",
    name: "Brazil",
    atlasName: "Brazil",
    region: "Americas",
    spanKm: 4300,
    focusOverride: { centerLng: -52.5, centerLat: -14.2, zoom: 2.5 },
    flagSummary:
      "A golden diamond on lush green framing a starry blue sky globe crossed by the banner 'Ordem e Progresso.'",
    capital: {
      name: "Brasília",
      isCapital: true,
      latitude: -15.7975,
      longitude: -47.8919,
      clue: "Futuristic airplane-shaped capital built in 1960 right in Brazil's central highlands (not Rio!).",
    },
    cities: [
      {
        name: "Rio de Janeiro",
        isCapital: false,
        latitude: -22.9068,
        longitude: -43.1729,
        clue: "Dramatic Atlantic bay city in southeastern Brazil famous for Sugarloaf Mountain, beaches, and Carnival.",
      },
      {
        name: "São Paulo",
        isCapital: false,
        latitude: -23.5505,
        longitude: -46.6333,
        clue: "South America's largest megacity and economic engine, sitting slightly inland west of Rio.",
      },
      {
        name: "Manaus",
        isCapital: false,
        latitude: -3.119,
        longitude: -60.0217,
        clue: "Gateway city deep inside the northern Amazon Rainforest where the dark Rio Negro meets the sandy Amazon.",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Brazil holds most of the giant Amazon Rainforest — home to colorful toucans, sloths, jaguars, and pink river dolphins!",
        "Seen from an airplane, Brazil's capital city Brasília is shaped just like a giant bird or jet plane!",
        "Brazil is the only country in South America where people speak Portuguese!",
      ],
      explorer: [
        "Brazil is the largest country in South America — bordering EVERY South American country except Chile and Ecuador!",
        "The Amazon River carries more water into the ocean than the next seven largest rivers on Earth combined.",
        "Brazil built its futuristic capital Brasília from scratch in just 41 months to move development inland from Rio de Janeiro.",
      ],
      curious: [
        "Designed by architect Oscar Niemeyer and planner Lúcio Costa, Brasília became Brazil's capital in 1960 and is shaped like an airplane from above.",
        "Brazil holds roughly 60% of the Amazon Rainforest and is the most biodiverse country on Earth.",
        "Unlike its Spanish-speaking neighbors, Brazil is the world's largest Portuguese-speaking nation.",
      ],
      deep_diver: [
        "The 1494 Treaty of Tordesillas divided Atlantic claims between Spain and Portugal, explaining why Portuguese took root across Brazil.",
        "Near Manaus, the 'Meeting of Waters' sees the dark Rio Negro and sediment-rich Solimões flow side-by-side without mixing for over four miles due to temperature and density differences.",
        "Brazil pioneered large-scale sugarcane ethanol biofuels and hydroelectric power, giving it one of the world's cleanest electricity mixes.",
      ],
    },
    factQuiz: {
      question: "Which purpose-built central city replaced Rio de Janeiro as Brazil's capital in 1960?",
      options: ["Brasília", "São Paulo", "Manaus", "Salvador"],
      correctIndex: 0,
      rationale: "Brasília was built in Brazil's central plateau in 1960 with an iconic airplane-shaped urban plan.",
    },
  },
  {
    id: "peru",
    name: "Peru",
    atlasName: "Peru",
    region: "Americas",
    spanKm: 1900,
    focusOverride: { centerLng: -75.0, centerLat: -9.8, zoom: 3.6 },
    flagSummary:
      "Three bold vertical bands of red, white, and red — inspired by the red-and-white wings of Andean flamingos.",
    capital: {
      name: "Lima",
      isCapital: true,
      latitude: -12.0464,
      longitude: -77.0428,
      clue: "Cliffside Pacific coastal capital in central-west Peru, celebrated as one of the world's great food cities.",
    },
    cities: [
      {
        name: "Cusco",
        isCapital: false,
        latitude: -13.5319,
        longitude: -71.9675,
        clue: "High Andean stone capital of the Inca Empire in southeastern Peru, gateway to Machu Picchu.",
      },
      {
        name: "Arequipa",
        isCapital: false,
        latitude: -16.409,
        longitude: -71.5375,
        clue: "The 'White City' built from pale volcanic stone beneath snowy El Misti volcano in southern Peru.",
      },
      {
        name: "Iquitos",
        isCapital: false,
        latitude: -3.7437,
        longitude: -73.2516,
        clue: "Northeastern Amazon jungle port — the largest city in the world that cannot be reached by road!",
      },
    ],
    factsByTier: {
      kindergarten: [
        "Peru is home to fluffy llamas and alpacas, rainbow-striped mountains, and the cloud-top stone city of Machu Picchu!",
        "Potatoes were first grown in Peru thousands of years ago — today Peru grows more than 3,000 colorful kinds!",
        "The jungle city of Iquitos in Peru has no roads leading to it — you can only arrive by boat or airplane!",
      ],
      explorer: [
        "The Inca Empire built over 25,000 miles of mountain highways and rope suspension bridges from their capital at Cusco.",
        "Instead of writing on paper, Inca record-keepers tied clever knotted colored cords called quipu to track numbers and messages!",
        "The mighty Amazon River actually begins high up in Peru's Andes Mountains.",
      ],
      curious: [
        "Peru is the birthplace of the potato — preserving over 3,000 heirloom varieties cultivated across terraced Andean slopes.",
        "Iquitos in Peru's Amazon basin (nearly 500,000 people) is the largest city on Earth inaccessible by road, reachable only by river or air.",
        "Inca masons at Cusco and Machu Picchu fitted giant polygonal granite stones so tightly without mortar that even a credit card won't fit between them.",
      ],
      deep_diver: [
        "Caral-Supe north of Lima (~3000 BCE) is the oldest known urban civilization in the Americas, predating the Inca by over four millennia.",
        "The Inca Qhapaq Ñan road network and freeze-dried chuño potato storage allowed the empire to administer diverse coastal, mountain, and jungle ecological zones.",
        "Andean seismic masonry uses slightly angled trapezoidal walls and interlocking stones that flex safely during major earthquakes.",
      ],
    },
    factQuiz: {
      question: "Which high Andean Peruvian city served as the historic capital of the Inca Empire and gateway to Machu Picchu?",
      options: ["Cusco", "Lima", "Iquitos", "Trujillo"],
      correctIndex: 0,
      rationale: "Cusco in the southeastern Andes was the capital of the Inca Empire (Tawantinsuyu) and leads into the Sacred Valley and Machu Picchu.",
    },
  },
];

function computeIdealCountryZoom(areaKm2: number): number {
  if (areaKm2 >= 5_000_000) return 2.3;
  if (areaKm2 >= 2_000_000) return 2.8;
  if (areaKm2 >= 800_000) return 3.4;
  if (areaKm2 >= 250_000) return 4.1;
  if (areaKm2 >= 70_000) return 4.7;
  if (areaKm2 >= 15_000) return 5.4;
  return 6.2;
}

function buildBaselineCountryProfile(
  entry: WorldCountryIndexEntry
): CountryProfile {
  const langList =
    entry.languages.length > 0
      ? entry.languages.join(", ")
      : "local national languages";
  const coastFact = entry.landlocked
    ? `${entry.name} is landlocked, surrounded completely by ${entry.borderCount || "neighboring"} bordering countries.`
    : entry.borderCount === 0
      ? `${entry.name} is an island nation surrounded by ocean waters in ${entry.subregion}.`
      : `${entry.name} has ocean coastline and shares land borders with ${entry.borderCount} neighbor${entry.borderCount === 1 ? "" : "s"}.`;

  const areaStr = entry.areaKm2.toLocaleString("en-US");
  const distractorRegions = [
    "Northern Europe",
    "Southeast Asia",
    "South America",
    "West Africa",
    "Polynesia",
    "Central Asia",
  ].filter((r) => r.toLowerCase() !== entry.subregion.toLowerCase());

  const popLabel = formatPopulationLabel(entry.population);
  const popOptions = Array.from(
    new Set([
      popLabel,
      entry.population && entry.population > 50_000_000
        ? "~2.5 million"
        : "~180 million",
      entry.population && entry.population < 5_000_000
        ? "~45 million"
        : "~650 thousand",
      "~1.4 billion",
    ])
  ).slice(0, 4);

  const primaryLang = entry.languages[0] ?? "Local national language";
  const langDistractors = [
    "Icelandic",
    "Maori",
    "Basque",
    "Swahili",
    "Japanese",
    "Portuguese",
  ].filter(
    (l) => !entry.languages.some((el) => el.toLowerCase() === l.toLowerCase())
  );

  const borderAnswer = entry.landlocked
    ? `Landlocked (${entry.borderCount} bordering countries)`
    : entry.borderCount === 0
      ? "Island nation with no land borders"
      : `Coastal nation bordering ${entry.borderCount} neighbor${entry.borderCount === 1 ? "" : "s"}`;
  const borderDistractors = [
    "Landlocked in Central Asia with 14 borders",
    "Located entirely on Antarctica",
    "Island nation in the Arctic Circle",
    "Coastal nation with 0 neighbors",
  ].filter((d) => d !== borderAnswer);

  return {
    id: entry.id,
    iso2: entry.iso2,
    name: entry.name,
    atlasName: entry.atlasName,
    region: entry.region,
    subregion: entry.subregion,
    areaKm2: entry.areaKm2,
    population: entry.population,
    languages: entry.languages,
    landlocked: entry.landlocked,
    borderCount: entry.borderCount,
    spanKm: entry.spanKm,
    focusOverride: {
      centerLng: entry.centerLng,
      centerLat: entry.centerLat,
      zoom: computeIdealCountryZoom(entry.areaKm2),
    },
    hasCuratedDeepProfile: false,
    flagSummary: `The official national flag of ${entry.name}, representing its heritage and identity in ${entry.subregion}.`,
    capital: {
      name: entry.capital.name,
      isCapital: true,
      latitude: entry.capital.latitude,
      longitude: entry.capital.longitude,
      clue: `The capital city of ${entry.name}, located in ${entry.subregion}.`,
    },
    cities: [],
    almanac: {
      wildlife: `Diverse native ecosystems and regional wildlife thriving across ${entry.name}'s landscapes in ${entry.subregion}.`,
      sports: `Popular international and local community sports celebrated across ${entry.name}.`,
      famousPeople: `Notable historical figures, artists, scientists, and athletes from ${entry.name}.`,
      resources: `Local agriculture, regional trade, and natural resources spanning ${areaStr} km².`,
      foodAndCulture: `Distinctive culinary and cultural traditions shared in ${langList}.`,
    },
    extraQuizQuestions: [
      {
        category: "Population & Geography",
        question: `Roughly how many people live in ${entry.name}?`,
        options: popOptions,
        correctIndex: 0,
        rationale: `${entry.name} has an estimated population of ${popLabel}.`,
      },
      {
        category: "Population & Geography",
        question: `Which of these languages is officially or widely spoken in ${entry.name}?`,
        options: [primaryLang, ...langDistractors.slice(0, 3)],
        correctIndex: 0,
        rationale: `Languages spoken in ${entry.name} include ${langList}.`,
      },
      {
        category: "Resources",
        question: `Which geographic statement best describes ${entry.name}'s borders?`,
        options: [borderAnswer, ...borderDistractors.slice(0, 3)],
        correctIndex: 0,
        rationale: coastFact,
      },
    ],
    factsByTier: {
      kindergarten: [
        `${entry.name} is a country in ${entry.subregion}, and its capital city is ${entry.capital.name}!`,
        `People in ${entry.name} speak ${langList}.`,
        coastFact,
      ],
      explorer: [
        `${entry.name} sits in ${entry.subregion} with its capital at ${entry.capital.name}.`,
        coastFact,
        `Languages spoken here include ${langList}, across roughly ${areaStr} square kilometers.`,
      ],
      curious: [
        `${entry.name} is located in ${entry.subregion} and spans approximately ${areaStr} km² with ${entry.capital.name} as its capital.`,
        coastFact,
        `Primary languages spoken in ${entry.name} include ${langList}.`,
      ],
      deep_diver: [
        `Situated in ${entry.subregion} (${areaStr} km²), ${entry.name} is governed from its capital ${entry.capital.name}.`,
        coastFact,
        `Its linguistic heritage reflects ${langList} shaped by regional trade and historical geography.`,
      ],
    },
    factQuiz: {
      question: `In which world subregion is ${entry.name} located?`,
      options: [entry.subregion, ...distractorRegions.slice(0, 3)],
      correctIndex: 0,
      rationale: `${entry.name} sits in ${entry.subregion}, with ${entry.capital.name} as its capital city.`,
    },
  };
}

const FLAGSHIP_BY_ID = new Map(FLAGSHIP_PROFILES_RAW.map((p) => [p.id, p]));
const WORLD_INDEX = worldCountriesRaw as WorldCountryIndexEntry[];

export const COUNTRY_PROFILES: CountryProfile[] = WORLD_INDEX.map((entry) => {
  const flagship = FLAGSHIP_BY_ID.get(entry.id);
  if (flagship) {
    const almanacEntry = FLAGSHIP_ALMANAC[entry.id];
    return {
      ...flagship,
      iso2: entry.iso2,
      subregion: entry.subregion,
      areaKm2: entry.areaKm2,
      population: entry.population,
      languages: entry.languages,
      landlocked: entry.landlocked,
      borderCount: entry.borderCount,
      almanac: almanacEntry?.almanac,
      extraQuizQuestions: almanacEntry?.extraQuestions,
      hasCuratedDeepProfile: true,
    };
  }
  return buildBaselineCountryProfile(entry);
});

export const COUNTRY_REGIONS = [
  "All",
  "Africa",
  "Americas",
  "Asia",
  "Europe",
  "Middle East",
  "Oceania",
] as const;

export function getCountryById(id: string): CountryProfile | undefined {
  return COUNTRY_PROFILES.find((c) => c.id === id);
}

/** Picks 3 plausible distractor countries for the Flag Quiz (deterministic by country id + optional seed) */
export function pickFlagQuizChoices(country: CountryProfile): CountryProfile[] {
  const others = COUNTRY_PROFILES.filter((c) => c.id !== country.id);
  // Prefer a mix of same-region and visually interesting global flags
  let seed = 0;
  for (let i = 0; i < country.id.length; i++) {
    seed = (seed * 31 + country.id.charCodeAt(i)) % 100000;
  }
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const shuffled = [...others];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const choices = [country, ...shuffled.slice(0, 3)];
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return choices;
}

/**
 * Evaluates a Pin Drop inside a single country's borders, scaled fairly to the
 * country's physical span AND the player's Discovery Tier. Awards 10–50 Recall XP.
 */
export function evaluateCountryCityPinDrop(params: {
  guessLat: number;
  guessLng: number;
  targetLat: number;
  targetLng: number;
  countrySpanKm: number;
  tier: TierId;
}): {
  distanceKm: number;
  distanceMiles: number;
  xpEarned: number;
  rating: string;
} {
  const distanceKm = calculateDistanceKm(
    params.guessLat,
    params.guessLng,
    params.targetLat,
    params.targetLng
  );
  const distanceMiles = distanceKm * 0.621371;

  const tierGenerosity: Record<TierId, number> = {
    kindergarten: 1.75,
    explorer: 1.35,
    curious: 1.0,
    deep_diver: 0.78,
  };
  const mult = tierGenerosity[params.tier];

  // Perfect radius scales to ~11% of country width (clamped 45–340 km), max radius ~55% of width
  const perfectKm = Math.max(45, Math.min(340, params.countrySpanKm * 0.11)) * mult;
  const maxKm = Math.max(240, Math.min(2200, params.countrySpanKm * 0.65)) * mult;

  let xpEarned: number;
  if (distanceKm <= perfectKm) {
    xpEarned = 50;
  } else if (distanceKm >= maxKm) {
    xpEarned = 10;
  } else {
    const ratio = (distanceKm - perfectKm) / (maxKm - perfectKm);
    xpEarned = Math.round(50 - ratio * 40);
  }
  xpEarned = Math.max(10, Math.min(50, xpEarned));

  let rating = "On the Map!";
  if (xpEarned >= 46) rating = "Pinpoint Cartographer!";
  else if (xpEarned >= 36) rating = "Sharp Compass!";
  else if (xpEarned >= 24) rating = "Close Neighborhood!";
  else rating = "Good Exploration!";

  return {
    distanceKm,
    distanceMiles,
    xpEarned,
    rating,
  };
}

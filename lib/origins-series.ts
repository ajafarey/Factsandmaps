import type { StoryCard, SubjectTag, TierId } from "@/types/game";

export interface OriginsEpoch {
  id: string;
  number: number;
  title: string;
  spanLabel: string;
  description: string;
  accentBg: string;
  accentText: string;
}

export interface OriginsFutureRipple {
  id: string;
  title: string;
  yearLabel: string;
  locationName: string;
  latitude: number;
  longitude: number;
  connectionSummary: string;
  topicPrompt: string;
  /** Optional link to a later core chapter in the chronological saga */
  linkedChapterId?: string;
}

export interface OriginsChapter {
  id: string;
  chapterNumber: number;
  epochId: string;
  title: string;
  subtitle: string;
  year: number;
  yearLabel: string;
  keyFigure: string;
  category: "invention" | "person" | "event" | "breakthrough";
  locationName: string;
  historicalTerritory: string;
  modernCountry: string;
  region: string;
  latitude: number;
  longitude: number;
  subjectTag: SubjectTag;
  summary: string;
  sparkedByIds: string[];
  topicPrompt: string;
  whyItMattersFallback: string;
  imageSearchQuery: string;
  futureRipples: OriginsFutureRipple[];
}

export const ORIGINS_EPOCHS: OriginsEpoch[] = [
  {
    id: "dawn",
    number: 1,
    title: "The Dawn of Humanity",
    spanLabel: "~1,000,000 BCE – 3,000 BCE",
    description:
      "Fire, farming, and the wheel — the first breakthroughs that turned early humans from wanderers into builders.",
    accentBg: "bg-amber-50 border-amber-300/70",
    accentText: "text-amber-900",
  },
  {
    id: "foundations",
    number: 2,
    title: "Cities, Writing & Materials",
    spanLabel: "3,200 BCE – 200 CE",
    description:
      "Writing preserved memory, bronze and iron reshaped tools, and paper let ideas travel across empires.",
    accentBg: "bg-orange-50 border-orange-300/70",
    accentText: "text-terracotta-700",
  },
  {
    id: "crossroads",
    number: 3,
    title: "Global Crossroads & Knowledge",
    spanLabel: "500 CE – 1600 CE",
    description:
      "Zero and algebra, the printing press, and ocean navigation connected continents and multiplied human learning.",
    accentBg: "bg-emerald-50 border-emerald-300/70",
    accentText: "text-emerald-900",
  },
  {
    id: "science_industry",
    number: 4,
    title: "Science, Power & Medicine",
    spanLabel: "1600 CE – 1900 CE",
    description:
      "Experiments unlocked the laws of nature, steam engines transformed travel and work, and germ theory saved hundreds of millions of lives.",
    accentBg: "bg-sky-50 border-sky-300/70",
    accentText: "text-atlas-800",
  },
  {
    id: "connected_world",
    number: 5,
    title: "Electricity, Computing & the Web",
    spanLabel: "1879 CE – Today",
    description:
      "Electric grids, programmable computers, and the World Wide Web built the interconnected world you live in today.",
    accentBg: "bg-indigo-50 border-indigo-300/70",
    accentText: "text-indigo-900",
  },
];

export const ORIGINS_CHAPTERS: OriginsChapter[] = [
  {
    id: "ch-01-fire",
    chapterNumber: 1,
    epochId: "dawn",
    title: "Taming Fire & Early Stone Tools",
    subtitle: "Humanity's first technology and campfire classrooms",
    year: -1000000,
    yearLabel: "~1,000,000 BCE",
    keyFigure: "Early Human Pioneers",
    category: "breakthrough",
    locationName: "Wonderwerk Cave, South Africa",
    historicalTerritory: "Prehistoric Southern Africa",
    modernCountry: "South Africa",
    region: "Africa",
    latitude: -27.8458,
    longitude: 23.5533,
    subjectTag: "Inventions & Engineering",
    summary:
      "Learning to control fire unlocked cooked food, warmth in cold climates, protection from predators, and the first evenings spent sharing stories.",
    sparkedByIds: [],
    topicPrompt:
      "How early humans first tamed fire at Wonderwerk Cave (~1,000,000 BCE), shaped stone tools, cooked food to fuel bigger brains, and gathered around campfires to share knowledge",
    whyItMattersFallback:
      "Cooking food, heating homes, baking bricks, and smelting every metal we rely on today all began with humanity learning to control fire.",
    imageSearchQuery: "Wonderwerk Cave fire stone tools prehistoric",
    futureRipples: [
      {
        id: "ripple-01-cooking",
        title: "How Cooking Helped Grow the Human Brain",
        yearLabel: "~400,000 BCE",
        locationName: "Qesem Cave, Levant",
        latitude: 32.111,
        longitude: 34.978,
        connectionSummary:
          "Cooked food released far more calories with less chewing, freeing energy that helped human brains grow larger and more inventive.",
        topicPrompt:
          "How regular campfire cooking around 400,000 BCE transformed human nutrition, social cooperation, and brain evolution",
      },
      {
        id: "ripple-01-pottery",
        title: "Kiln-Fired Pottery & Storing Food for Winter",
        yearLabel: "~18,000 BCE",
        locationName: "Xianrendong Cave, China",
        latitude: 28.73,
        longitude: 117.22,
        connectionSummary:
          "Controlling high fire temperatures let early potters bake wet clay into waterproof bowls and jars for boiling stews and storing grain.",
        topicPrompt:
          "The world's oldest fired pottery at Xianrendong Cave in China (~18,000 BCE) and how fire-baked clay changed cooking and food storage",
      },
      {
        id: "ripple-01-metallurgy",
        title: "Turning Rock into Metal: Bronze & Iron",
        yearLabel: "~3,000 BCE",
        locationName: "Anatolia, Turkey",
        latitude: 39.0,
        longitude: 34.0,
        connectionSummary:
          "Thousands of years later, even hotter furnaces melted copper, tin, and iron ore out of stone—launching the Age of Metals.",
        topicPrompt:
          "How ancient furnaces evolved from campfires into bronze and iron smelting in Anatolia",
        linkedChapterId: "ch-05-metallurgy",
      },
    ],
  },
  {
    id: "ch-02-agriculture",
    chapterNumber: 2,
    epochId: "dawn",
    title: "The First Farmers: The Agricultural Revolution",
    subtitle: "Planting seeds that grew into permanent villages and cities",
    year: -9500,
    yearLabel: "~9,500 BCE",
    keyFigure: "Neolithic Cultivators",
    category: "event",
    locationName: "Fertile Crescent (Jericho & Göbekli Tepe)",
    historicalTerritory: "Neolithic Fertile Crescent",
    modernCountry: "Turkey / Palestine",
    region: "Middle East",
    latitude: 37.2232,
    longitude: 38.9224,
    subjectTag: "Daily Life & Culture",
    summary:
      "After the last Ice Age warmed Earth, communities in the Fertile Crescent—and independently in China, the Americas, and Africa—domesticated wild grains and animals.",
    sparkedByIds: ["ch-01-fire"],
    topicPrompt:
      "The Neolithic Agricultural Revolution (~9,500 BCE) in the Fertile Crescent, how early farmers domesticated wild wheat, barley, and livestock, and why food surpluses made permanent villages possible",
    whyItMattersFallback:
      "Nearly every meal you eat—from bread and rice to corn and dairy—comes from crops and livestock first domesticated by Neolithic farmers.",
    imageSearchQuery: "Gobekli Tepe Neolithic Fertile Crescent agriculture",
    futureRipples: [
      {
        id: "ripple-02-cities",
        title: "The First Cities & Irrigation Canals",
        yearLabel: "~4,000 BCE",
        locationName: "Uruk, Mesopotamia (Iraq)",
        latitude: 31.3222,
        longitude: 45.6361,
        connectionSummary:
          "Steady grain surpluses let thousands of people live together as bakers, weavers, builders, and astronomers instead of hunting all day.",
        topicPrompt:
          "How farming surpluses and river irrigation canals gave rise to Uruk, one of humanity's first great cities in ancient Mesopotamia",
      },
      {
        id: "ripple-02-writing",
        title: "Counting Grain Led to the First Writing",
        yearLabel: "~3,200 BCE",
        locationName: "Uruk, Iraq",
        latitude: 31.3222,
        longitude: 45.6361,
        connectionSummary:
          "Managing huge shared harvests required keeping track of sacks of barley and herds—which directly inspired clay tokens and the first script.",
        topicPrompt:
          "How tracking farm harvests in Mesopotamia directly led to the invention of cuneiform writing",
        linkedChapterId: "ch-04-writing",
      },
      {
        id: "ripple-02-global-crops",
        title: "Independent Farming Breakthroughs in Rice & Maize",
        yearLabel: "~7,000 BCE",
        locationName: "Yangtze Valley & Oaxaca",
        latitude: 30.0,
        longitude: 120.0,
        connectionSummary:
          "Farmers in East Asia domesticated rice and farmers in Mesoamerica transformed wild teosinte grass into corn, feeding billions today.",
        topicPrompt:
          "How ancient farmers in China domesticated rice and Indigenous farmers in Mexico transformed wild teosinte into maize (corn)",
      },
    ],
  },
  {
    id: "ch-03-wheel",
    chapterNumber: 3,
    epochId: "dawn",
    title: "The Wheel, Axle & Early Pottery",
    subtitle: "First spun to shape clay, then turned into transport and gears",
    year: -3500,
    yearLabel: "~3,500 BCE",
    keyFigure: "Ancient Potters & Wheelwrights",
    category: "invention",
    locationName: "Southern Mesopotamia & Ljubljana Marshes",
    historicalTerritory: "Ancient Sumer & Copper Age Europe",
    modernCountry: "Iraq / Slovenia",
    region: "Middle East",
    latitude: 31.5,
    longitude: 45.9,
    subjectTag: "Inventions & Engineering",
    summary:
      "The tricky breakthrough wasn't a round disk—it was the smooth wheel-and-axle joint! Invented first as a potter's turntable, it soon rolled heavy loads across continents.",
    sparkedByIds: ["ch-02-agriculture"],
    topicPrompt:
      "The invention of the potter's wheel and the wheel-and-axle (~3,500 BCE), including the Ljubljana Marshes Wooden Wheel, and why fitting an axle smoothly was such an ingenious engineering breakthrough",
    whyItMattersFallback:
      "From bicycles and trains to wind turbines, gears, and electric motors, the wheel-and-axle remains the heart of almost every machine that moves.",
    imageSearchQuery: "Ljubljana Marshes Wheel ancient Sumerian chariot wheel",
    futureRipples: [
      {
        id: "ripple-03-roads",
        title: "Paved Highways & the Ancient Royal Road",
        yearLabel: "~500 BCE",
        locationName: "Susa to Sardis (Persia)",
        latitude: 32.1942,
        longitude: 48.2436,
        connectionSummary:
          "Wheeled carts needed smooth, graded roads—inspiring the Persian Royal Road and later the Roman highway network with relay post stations.",
        topicPrompt:
          "How wheeled travel led Persia to build the 1,600-mile Royal Road and the world's first high-speed postal relay system",
      },
      {
        id: "ripple-03-waterwheel",
        title: "Waterwheels & Harnessing River Power",
        yearLabel: "~250 BCE",
        locationName: "Alexandria & Ancient Mediterranean",
        latitude: 31.2001,
        longitude: 29.9187,
        connectionSummary:
          "Engineers realized flowing water could spin wheels automatically to grind grain and saw wood—humanity's first non-muscle power source.",
        topicPrompt:
          "How ancient engineers turned wheels into waterwheels and gears to grind flour and power early mills across the Mediterranean and China",
      },
      {
        id: "ripple-03-steam",
        title: "Putting Steam Behind Wheels: The First Trains",
        yearLabel: "1825 CE",
        locationName: "Stockton & Darlington, England",
        latitude: 54.5685,
        longitude: -1.3187,
        connectionSummary:
          "Millennia later, coupling steam pistons to flanged iron wheels created locomotives that shrank travel from weeks to hours.",
        topicPrompt:
          "How combining steam engines with iron wheels launched the Stockton and Darlington Railway in 1825",
        linkedChapterId: "ch-11-steam",
      },
    ],
  },
  {
    id: "ch-04-writing",
    chapterNumber: 4,
    epochId: "foundations",
    title: "The Birth of Writing: Cuneiform & Hieroglyphs",
    subtitle: "Turning spoken words into lasting human memory",
    year: -3200,
    yearLabel: "~3,200 BCE",
    keyFigure: "Sumerian & Egyptian Scribes",
    category: "invention",
    locationName: "Uruk, Ancient Sumer (Iraq)",
    historicalTerritory: "Ancient Sumer",
    modernCountry: "Iraq",
    region: "Middle East",
    latitude: 31.3222,
    longitude: 45.6361,
    subjectTag: "Daily Life & Culture",
    summary:
      "By pressing reed styluses into wet clay tablets, Sumerian scribes gave humanity a way to store laws, recipes, math, astronomy, and epic stories across generations.",
    sparkedByIds: ["ch-02-agriculture"],
    topicPrompt:
      "The invention of cuneiform writing in ancient Uruk (~3,200 BCE) and Egyptian hieroglyphs, how clay accounting marks became full written language, and the earliest recorded human authors like Enheduanna",
    whyItMattersFallback:
      "Without writing, every generation would have to rediscover science, medicine, and history from scratch—every text message and book descends from those first clay tablets.",
    imageSearchQuery: "Sumerian cuneiform clay tablet Uruk British Museum",
    futureRipples: [
      {
        id: "ripple-04-laws",
        title: "Hammurabi's Code & Written Public Laws",
        yearLabel: "~1754 BCE",
        locationName: "Babylon, Iraq",
        latitude: 32.5364,
        longitude: 44.4208,
        connectionSummary:
          "Once words could be carved in stone, rulers published laws where citizens could see them—establishing the idea that rules should be written down.",
        topicPrompt:
          "The Code of Hammurabi (~1754 BCE) carved on a basalt stele in Babylon and how written public laws shaped justice systems",
      },
      {
        id: "ripple-04-alphabet",
        title: "The Phoenician Alphabet Makes Reading Accessible",
        yearLabel: "~1050 BCE",
        locationName: "Byblos, Lebanon",
        latitude: 34.1236,
        longitude: 35.6511,
        connectionSummary:
          "Instead of memorizing thousands of picture symbols, Phoenician sea traders streamlined writing into 22 sound letters—the ancestor of modern alphabets.",
        topicPrompt:
          "How Phoenician maritime merchants created a 22-letter phonetic alphabet (~1050 BCE) that spread to Greek, Latin, Arabic, and Hebrew scripts",
      },
      {
        id: "ripple-04-paper",
        title: "From Heavy Clay to Lightweight Paper",
        yearLabel: "105 CE",
        locationName: "Luoyang, China",
        latitude: 34.6197,
        longitude: 112.454,
        connectionSummary:
          "Writing spread dramatically faster once Han China perfected lightweight, foldable paper made from plant fibers.",
        topicPrompt:
          "Cai Lun and the invention of papermaking in Han Dynasty China in 105 CE",
        linkedChapterId: "ch-06-paper",
      },
    ],
  },
  {
    id: "ch-05-metallurgy",
    chapterNumber: 5,
    epochId: "foundations",
    title: "Bronze, Iron & the First Metalsmiths",
    subtitle: "Discovering how fire and ore forged durable tools and trade",
    year: -3000,
    yearLabel: "~3,000 – 1,200 BCE",
    keyFigure: "Anatolian & Mesopotamian Smiths",
    category: "invention",
    locationName: "Anatolia (Central Turkey)",
    historicalTerritory: "Bronze Age Anatolia",
    modernCountry: "Turkey",
    region: "Middle East",
    latitude: 39.9,
    longitude: 34.6,
    subjectTag: "Inventions & Engineering",
    summary:
      "Mixing soft copper with tin created tough bronze—forcing distant lands to trade tin and copper across thousands of miles—before ironworking made sturdy tools everyday items.",
    sparkedByIds: ["ch-01-fire"],
    topicPrompt:
      "How ancient metalsmiths created bronze by alloying copper and tin (~3,000 BCE), the long-distance Bronze Age trade networks that connected civilizations, and the later transition to iron tools (~1,200 BCE)",
    whyItMattersFallback:
      "Everything from stainless steel kitchenware and surgical instruments to copper electrical wiring and bridges rests on ancient metallurgy.",
    imageSearchQuery: "Ancient Bronze Age artifacts Anatolian metallurgy museum",
    futureRipples: [
      {
        id: "ripple-05-coins",
        title: "The First Stamped Metal Coins in Ancient Lydia",
        yearLabel: "~600 BCE",
        locationName: "Sardis, Turkey",
        latitude: 38.4883,
        longitude: 28.0403,
        connectionSummary:
          "Metalworkers began stamping guaranteed weights of gold-silver alloy into uniform coins, making everyday trade fast and trustworthy.",
        topicPrompt:
          "How the Kingdom of Lydia (~600 BCE) invented the world's first stamped metal coins and transformed everyday commerce",
      },
      {
        id: "ripple-05-iron-plow",
        title: "Iron Plows & Farming Tough New Soils",
        yearLabel: "~500 BCE",
        locationName: "Ancient China & Eurasia",
        latitude: 34.26,
        longitude: 108.94,
        connectionSummary:
          "Strong cast-iron plowshares cut through heavy northern soils that wooden plows couldn't budge, feeding growing populations.",
        topicPrompt:
          "How ancient Chinese cast-iron plows and blast furnaces revolutionized farming and toolmaking",
      },
      {
        id: "ripple-05-steel",
        title: "Mass-Produced Steel & the First Skyscrapers",
        yearLabel: "1856 CE",
        locationName: "Sheffield, England & Chicago, USA",
        latitude: 53.3811,
        longitude: -1.4701,
        connectionSummary:
          "Blowing air through molten iron via the Bessemer process made steel affordable, enabling suspension bridges, railways, and steel-framed cities.",
        topicPrompt:
          "Henry Bessemer's 1856 steelmaking process and how affordable steel built modern railways, bridges, and skyscrapers",
      },
    ],
  },
  {
    id: "ch-06-paper",
    chapterNumber: 6,
    epochId: "foundations",
    title: "Cai Lun & the Invention of Paper",
    subtitle: "Turning tree bark and old rags into the carrier of civilization",
    year: 105,
    yearLabel: "105 CE",
    keyFigure: "Cai Lun",
    category: "person",
    locationName: "Luoyang, China",
    historicalTerritory: "Han Dynasty China",
    modernCountry: "China",
    region: "Asia",
    latitude: 34.6197,
    longitude: 112.454,
    subjectTag: "Inventions & Engineering",
    summary:
      "Before paper, books were written on heavy bamboo strips or expensive silk and animal skins. Han court official Cai Lun refined pulp papermaking, making knowledge light and affordable.",
    sparkedByIds: ["ch-04-writing"],
    topicPrompt:
      "Cai Lun and the refinement of papermaking in Luoyang during the Han Dynasty (105 CE), how mulberry bark and hemp pulp replaced bamboo slips and silk, and how paper spread along the Silk Road",
    whyItMattersFallback:
      "Paper made notebooks, maps, money, books, and public education affordable across the globe—and still inspires how we organize digital documents.",
    imageSearchQuery: "Cai Lun papermaking Han Dynasty China ancient paper",
    futureRipples: [
      {
        id: "ripple-06-baghdad",
        title: "Paper Mills & the House of Wisdom in Baghdad",
        yearLabel: "~800 CE",
        locationName: "Baghdad, Iraq",
        latitude: 33.3152,
        longitude: 44.3661,
        connectionSummary:
          "When papermaking reached Central Asia and Baghdad along the Silk Road, bookshops and great translation libraries flourished across the Islamic world.",
        topicPrompt:
          "How Silk Road paper mills fueled the Abbasid House of Wisdom in Baghdad and preserved Greek, Indian, and Persian science",
        linkedChapterId: "ch-07-math-wisdom",
      },
      {
        id: "ripple-06-paper-money",
        title: "Jiaozi: The World's First Paper Money",
        yearLabel: "~1024 CE",
        locationName: "Chengdu, Song Dynasty China",
        latitude: 30.5728,
        longitude: 104.0668,
        connectionSummary:
          "Merchants tired of hauling heavy iron coins began trading printed paper receipts—inventing the banknotes used around the world today.",
        topicPrompt:
          "How Song Dynasty merchants in Sichuan invented Jiaozi, the world's first government-backed paper currency (~1024 CE)",
      },
      {
        id: "ripple-06-printing",
        title: "Paper Meets Movable Type: Gutenberg's Press",
        yearLabel: "1440 CE",
        locationName: "Mainz, Germany",
        latitude: 49.9929,
        longitude: 8.2473,
        connectionSummary:
          "Without affordable paper arriving in Europe, Gutenberg's printing press could never have sparked a continent-wide explosion of books.",
        topicPrompt:
          "How affordable European paper mills made Johannes Gutenberg's movable-type printing press possible in 1440",
        linkedChapterId: "ch-08-printing",
      },
    ],
  },
  {
    id: "ch-07-math-wisdom",
    chapterNumber: 7,
    epochId: "crossroads",
    title: "Zero, Algebra & the House of Wisdom",
    subtitle: "The numbers and equations that power modern science and code",
    year: 820,
    yearLabel: "628 – 820 CE",
    keyFigure: "Brahmagupta & Al-Khwarizmi",
    category: "person",
    locationName: "Bhinmal, India & Baghdad, Iraq",
    historicalTerritory: "Gupta/Post-Gupta India & Abbasid Caliphate",
    modernCountry: "India / Iraq",
    region: "Middle East",
    latitude: 33.3152,
    longitude: 44.3661,
    subjectTag: "Science & Medicine",
    summary:
      "Indian mathematician Brahmagupta formalized the rules for zero as a real number, and Baghdad scholar Al-Khwarizmi united Indian numerals with algebra—giving us both the word 'algebra' and 'algorithm.'",
    sparkedByIds: ["ch-04-writing", "ch-06-paper"],
    topicPrompt:
      "How Indian mathematician Brahmagupta formalized zero (628 CE) and Persian scholar Muhammad ibn Musa al-Khwarizmi at Baghdad's House of Wisdom (820 CE) created algebra and popularized Hindu-Arabic numerals—inspiring the word algorithm",
    whyItMattersFallback:
      "The digits 0 through 9 on your phone, every recipe-like software algorithm, and the algebra behind bridges, rockets, and banking all descend directly from this collaboration across India and Baghdad.",
    imageSearchQuery: "Al-Khwarizmi algebra manuscript House of Wisdom Baghdad",
    futureRipples: [
      {
        id: "ripple-07-fibonacci",
        title: "Fibonacci Brings Hindu-Arabic Numerals to Europe",
        yearLabel: "1202 CE",
        locationName: "Pisa, Italy",
        latitude: 43.7228,
        longitude: 10.4017,
        connectionSummary:
          "Merchant's son Leonardo of Pisa learned base-10 math in North Africa and published Liber Abaci, replacing clunky Roman numerals with 0–9.",
        topicPrompt:
          "How Leonardo Fibonacci's 1202 book Liber Abaci introduced Hindu-Arabic numerals (0–9) to European merchants and bankers",
      },
      {
        id: "ripple-07-optics",
        title: "Ibn al-Haytham & the First Experimental Optics",
        yearLabel: "1021 CE",
        locationName: "Cairo, Egypt",
        latitude: 30.0444,
        longitude: 31.2357,
        connectionSummary:
          "Working in the same scholarly tradition, Ibn al-Haytham used dark-room experiments to prove how light enters the eye—pioneering cameras and the scientific method.",
        topicPrompt:
          "Ibn al-Haytham's Book of Optics (1021 CE), the camera obscura, and his pioneering use of controlled scientific experiments",
      },
      {
        id: "ripple-07-computing",
        title: "From Al-Khwarizmi's Algorithms to Modern Computers",
        yearLabel: "1843 – 1945 CE",
        locationName: "London & Bletchley Park, UK",
        latitude: 51.5074,
        longitude: -0.1278,
        connectionSummary:
          "Step-by-step algebraic procedures evolved directly into computer algorithms written by Ada Lovelace and Alan Turing.",
        topicPrompt:
          "How Al-Khwarizmi's step-by-step calculation methods became the foundation of Ada Lovelace and Alan Turing's computer algorithms",
        linkedChapterId: "ch-14-computing",
      },
    ],
  },
  {
    id: "ch-08-printing",
    chapterNumber: 8,
    epochId: "crossroads",
    title: "Johannes Gutenberg & the Printing Press",
    subtitle: "Unlocking books for millions instead of a wealthy few",
    year: 1440,
    yearLabel: "~1440 CE",
    keyFigure: "Johannes Gutenberg",
    category: "person",
    locationName: "Mainz, Germany",
    historicalTerritory: "Holy Roman Empire",
    modernCountry: "Germany",
    region: "Europe",
    latitude: 49.9929,
    longitude: 8.2473,
    subjectTag: "Inventions & Engineering",
    summary:
      "Building on earlier East Asian woodblock and movable-type printing (like Korea's Jikji), goldsmith Johannes Gutenberg combined reusable metal letter molds, oil-based ink, and a wine-style press to print books at revolutionary speed.",
    sparkedByIds: ["ch-04-writing", "ch-06-paper"],
    topicPrompt:
      "Johannes Gutenberg's movable metal-type printing press in Mainz (~1440 CE), acknowledging earlier Chinese and Korean movable type (Bi Sheng and Jikji), and how cheaper printed books sparked literacy and shared science",
    whyItMattersFallback:
      "Public schools, newspapers, textbooks, and open scientific peer review all became possible once ordinary people could afford printed pages.",
    imageSearchQuery: "Gutenberg printing press Mainz movable type",
    futureRipples: [
      {
        id: "ripple-08-journals",
        title: "The World's First Scientific Journals",
        yearLabel: "1665 CE",
        locationName: "London, England & Paris, France",
        latitude: 51.5074,
        longitude: -0.1278,
        connectionSummary:
          "Printed journals let scientists across different countries check each other's experiments and build on discoveries instead of keeping secrets.",
        topicPrompt:
          "How the launch of Philosophical Transactions in 1665 turned printing into the engine of modern peer-reviewed science",
        linkedChapterId: "ch-10-scientific-method",
      },
      {
        id: "ripple-08-newspapers",
        title: "Newspapers, Public Libraries & Mass Literacy",
        yearLabel: "1605 – 1731 CE",
        locationName: "Strasbourg & Philadelphia",
        latitude: 48.5734,
        longitude: 7.7521,
        connectionSummary:
          "Affordable print gave rise to the first weekly newspapers and Benjamin Franklin's lending library, turning reading into a daily civic habit.",
        topicPrompt:
          "How the printing press led to the world's first newspaper in Strasbourg (1605) and public lending libraries",
      },
      {
        id: "ripple-08-web",
        title: "From Printed Pages to Hyperlinks on the Web",
        yearLabel: "1989 CE",
        locationName: "CERN, Geneva, Switzerland",
        latitude: 46.233,
        longitude: 6.0557,
        connectionSummary:
          "Five centuries after Gutenberg democratized printed books, the World Wide Web let anyone publish and link knowledge instantly across the planet.",
        topicPrompt:
          "How Tim Berners-Lee's World Wide Web continued Gutenberg's revolution in sharing human knowledge",
        linkedChapterId: "ch-15-web",
      },
    ],
  },
  {
    id: "ch-09-navigation",
    chapterNumber: 9,
    epochId: "crossroads",
    title: "Compasses, Voyages & Connecting the Continents",
    subtitle: "When distant oceans became a single global web of exchange",
    year: 1492,
    yearLabel: "1405 – 1522 CE",
    keyFigure: "Zheng He & Global Navigators",
    category: "event",
    locationName: "Nanjing, China & Iberian Atlantic",
    historicalTerritory: "Ming Dynasty & Age of Maritime Voyages",
    modernCountry: "China / Portugal / Spain",
    region: "Asia",
    latitude: 32.0603,
    longitude: 118.7969,
    subjectTag: "Exploration & Voyages",
    summary:
      "Chinese magnetic compasses, Arab astrolabes, and ocean-going ships enabled Zheng He's Indian Ocean fleets and the transatlantic voyages that permanently linked the Americas, Africa, Europe, and Asia—for both exchange and profound upheaval.",
    sparkedByIds: ["ch-05-metallurgy", "ch-07-math-wisdom"],
    topicPrompt:
      "How Chinese magnetic compasses, star-measuring astrolabes, Zheng He's Ming treasure fleets (1405), and oceanic voyages connected the world's continents into a single global network, including the foods, maps, and huge human impacts that followed",
    whyItMattersFallback:
      "Italian tomato sauce, Irish potatoes, Swiss chocolate, and global sea trade only exist because ocean navigation linked crops and cultures across hemispheres.",
    imageSearchQuery: "Ming treasure ship Zheng He magnetic compass astrolabe",
    futureRipples: [
      {
        id: "ripple-09-columbian",
        title: "The Global Food Swap: Potatoes, Tomatoes & Corn",
        yearLabel: "1500s – 1700s CE",
        locationName: "Andes, Mexico & Europe",
        latitude: -13.5319,
        longitude: -71.9675,
        connectionSummary:
          "Crops domesticated in the Americas—potatoes, tomatoes, corn, and cacao—transformed diets across Europe, Asia, and Africa, while wheat and coffee crossed the other way.",
        topicPrompt:
          "How the Columbian Exchange swapped potatoes, tomatoes, corn, cacao, wheat, and coffee between the Americas and Afro-Eurasia and changed world cuisines forever",
      },
      {
        id: "ripple-09-chronometer",
        title: "John Harrison's Marine Clock Solves Longitude",
        yearLabel: "1761 CE",
        locationName: "London & Jamaica",
        latitude: 51.4769,
        longitude: -0.0005,
        connectionSummary:
          "Crossing open oceans required knowing exact east-west position; carpenter John Harrison built a sea-proof watch that saved thousands of ships.",
        topicPrompt:
          "How self-taught clockmaker John Harrison invented the marine chronometer (H4) to solve the longitude problem at sea",
      },
      {
        id: "ripple-09-gps",
        title: "From Star Astrolabes to GPS Satellites",
        yearLabel: "1978 – 1995 CE",
        locationName: "Global Orbit",
        latitude: 28.3922,
        longitude: -80.6077,
        connectionSummary:
          "The ancient quest to pinpoint your exact spot on Earth eventually moved into orbit with atomic clocks aboard GPS satellites.",
        topicPrompt:
          "How centuries of ocean navigation and precision timekeeping led to modern satellite GPS navigation",
      },
    ],
  },
  {
    id: "ch-10-scientific-method",
    chapterNumber: 10,
    epochId: "science_industry",
    title: "Galileo, Newton & the Scientific Revolution",
    subtitle: "Testing nature with telescopes, experiments, and universal laws",
    year: 1609,
    yearLabel: "1609 – 1687 CE",
    keyFigure: "Galileo Galilei & Isaac Newton",
    category: "person",
    locationName: "Padua, Italy & Cambridge, England",
    historicalTerritory: "Republic of Venice & Kingdom of England",
    modernCountry: "Italy / United Kingdom",
    region: "Europe",
    latitude: 45.4064,
    longitude: 11.8768,
    subjectTag: "Science & Medicine",
    summary:
      "Galileo pointed a telescope at Jupiter's moons and tested falling objects; Newton showed that the very same gravity pulling an apple down also guides planets in orbit.",
    sparkedByIds: ["ch-07-math-wisdom", "ch-08-printing"],
    topicPrompt:
      "Galileo Galilei's 1609 telescope observations in Padua and Isaac Newton's 1687 laws of motion and universal gravitation, showing how repeatable experiments transformed how humanity discovers truth",
    whyItMattersFallback:
      "Modern weather forecasts, airplane wing design, bridge engineering, and moon landings all run on Newton's laws and the experimental scientific method.",
    imageSearchQuery: "Galileo telescope Padua Isaac Newton Principia",
    futureRipples: [
      {
        id: "ripple-10-steam",
        title: "Turning Heat Physics into Steam Power",
        yearLabel: "1769 CE",
        locationName: "Glasgow, Scotland",
        latitude: 55.8642,
        longitude: -4.2518,
        connectionSummary:
          "Understanding air pressure and heat energy allowed instrument maker James Watt to build efficient steam engines.",
        topicPrompt:
          "How scientific experiments on atmospheric pressure and heat led James Watt to build the modern steam engine",
        linkedChapterId: "ch-11-steam",
      },
      {
        id: "ripple-10-microscope",
        title: "Antonie van Leeuwenhoek Discovers Invisible Microbes",
        yearLabel: "1676 CE",
        locationName: "Delft, Netherlands",
        latitude: 52.0116,
        longitude: 4.3571,
        connectionSummary:
          "Using tiny hand-ground lenses like a reverse telescope, a Dutch cloth merchant glimpsed bacteria in a drop of pond water for the first time.",
        topicPrompt:
          "How Antonie van Leeuwenhoek used homemade microscopes in 1676 to discover bacteria and invisible microscopic life",
        linkedChapterId: "ch-12-medicine",
      },
      {
        id: "ripple-10-spaceflight",
        title: "Using Newton's Laws to Reach the Moon",
        yearLabel: "1969 CE",
        locationName: "Houston & Sea of Tranquility",
        latitude: 29.5593,
        longitude: -95.09,
        connectionSummary:
          "Three centuries after Principia, mathematicians like Katherine Johnson used Newton's exact orbital equations to guide Apollo astronauts safely to the Moon and back.",
        topicPrompt:
          "How Katherine Johnson and NASA engineers used Isaac Newton's orbital mechanics to plot the Apollo 11 Moon landing",
      },
    ],
  },
  {
    id: "ch-11-steam",
    chapterNumber: 11,
    epochId: "science_industry",
    title: "James Watt & the Steam Engine",
    subtitle: "Unlocking mechanical power that reshaped work, cities, and travel",
    year: 1769,
    yearLabel: "1769 CE",
    keyFigure: "James Watt",
    category: "person",
    locationName: "Glasgow & Birmingham, Britain",
    historicalTerritory: "Great Britain (Industrial Revolution)",
    modernCountry: "United Kingdom",
    region: "Europe",
    latitude: 55.8642,
    longitude: -4.2518,
    subjectTag: "Inventions & Engineering",
    summary:
      "For most of history, work relied on human muscle, animals, wind, or rivers. James Watt's separate condenser made steam engines dramatically more efficient—launching the Industrial Revolution.",
    sparkedByIds: ["ch-03-wheel", "ch-10-scientific-method"],
    topicPrompt:
      "How Scottish instrument maker James Watt improved the steam engine in 1769 with a separate condenser, powering factories, railways, and steamships and transforming everyday life around the world",
    whyItMattersFallback:
      "From standardized time zones created for train schedules to the modern steam turbines that still generate most of the world's electricity, the steam age reshaped daily life—and also began the fossil-fuel climate challenge we are solving today.",
    imageSearchQuery: "James Watt steam engine Boulton Watt Industrial Revolution",
    futureRipples: [
      {
        id: "ripple-11-timezones",
        title: "Trains Invented Standard Time Zones",
        yearLabel: "1847 – 1884 CE",
        locationName: "London & Washington, D.C.",
        latitude: 51.4769,
        longitude: -0.0005,
        connectionSummary:
          "When every town kept its own sun time, fast steam trains couldn't publish safe timetables—so the world invented synchronized time zones.",
        topicPrompt:
          "How fast steam railways forced countries to replace local sun clocks with synchronized standard time zones in the 1800s",
      },
      {
        id: "ripple-11-labor",
        title: "Factory Cities, Public Schools & the Weekend",
        yearLabel: "1833 – 1926 CE",
        locationName: "Manchester & Detroit",
        latitude: 53.4808,
        longitude: -2.2426,
        connectionSummary:
          "Rapid industrial cities sparked child-labor laws, mandatory public schooling, safer workplaces, and the two-day weekend.",
        topicPrompt:
          "How the Industrial Revolution sparked social reforms that banned child factory labor, expanded public schools, and created the modern weekend",
      },
      {
        id: "ripple-11-electricity",
        title: "Spinning Turbines to Make Electricity",
        yearLabel: "1882 – 1893 CE",
        locationName: "New York & Niagara Falls, USA",
        latitude: 43.0962,
        longitude: -79.0377,
        connectionSummary:
          "Engineers hooked steam and water turbines to electromagnetic generators—turning mechanical rotation into clean wire-borne electricity.",
        topicPrompt:
          "How steam and hydroelectric turbines powered the world's first electric grids",
        linkedChapterId: "ch-13-electricity",
      },
    ],
  },
  {
    id: "ch-12-medicine",
    chapterNumber: 12,
    epochId: "science_industry",
    title: "Germ Theory, Vaccines & Modern Medicine",
    subtitle: "Discovering invisible microbes and doubling human life expectancy",
    year: 1861,
    yearLabel: "1796 – 1885 CE",
    keyFigure: "Edward Jenner & Louis Pasteur",
    category: "breakthrough",
    locationName: "Gloucestershire, England & Paris, France",
    historicalTerritory: "19th-Century Britain & France",
    modernCountry: "United Kingdom / France",
    region: "Europe",
    latitude: 48.8566,
    longitude: 2.3522,
    subjectTag: "Science & Medicine",
    summary:
      "Edward Jenner pioneered the smallpox vaccine (building on centuries of earlier variolation in Asia, Africa, and the Ottoman Empire), and Louis Pasteur proved that microscopic germs—not 'bad air'—caused spoilage and disease.",
    sparkedByIds: ["ch-10-scientific-method"],
    topicPrompt:
      "How Edward Jenner's smallpox vaccine (1796), Louis Pasteur's germ theory and pasteurization (1860s), and Joseph Lister's sterile surgery revolutionized medicine and saved hundreds of millions of lives",
    whyItMattersFallback:
      "Washing your hands, drinking pasteurized milk, safe hospital surgeries, and childhood vaccines all flow directly from germ theory—which helped double average human life expectancy.",
    imageSearchQuery: "Louis Pasteur laboratory Paris germ theory vaccine",
    futureRipples: [
      {
        id: "ripple-12-sanitation",
        title: "Clean Drinking Water & Modern City Sewers",
        yearLabel: "1854 – 1900 CE",
        locationName: "London, England",
        latitude: 51.5133,
        longitude: -0.1366,
        connectionSummary:
          "Once John Snow and germ theorists proved cholera spread through dirty water, cities built filtered water mains and underground sewers.",
        topicPrompt:
          "How John Snow's 1854 cholera map and germ theory led cities worldwide to build clean drinking water systems",
      },
      {
        id: "ripple-12-penicillin",
        title: "Alexander Fleming's Lucky Mold: Penicillin",
        yearLabel: "1928 – 1943 CE",
        locationName: "London & Oxford, England",
        latitude: 51.5174,
        longitude: -0.1743,
        connectionSummary:
          "Knowing bacteria caused deadly infections led Fleming, Florey, Chain, and Heatley to turn a stray petri-dish mold into the first mass-produced antibiotic.",
        topicPrompt:
          "How Alexander Fleming, Howard Florey, and Ernst Chain turned a stray mold into penicillin and launched the antibiotic era",
      },
      {
        id: "ripple-12-dna",
        title: "Unlocking DNA & Modern Precision Medicine",
        yearLabel: "1953 – Today",
        locationName: "Cambridge & London, England",
        latitude: 52.2053,
        longitude: 0.1218,
        connectionSummary:
          "Understanding cells and microbes opened the door for Rosalind Franklin, Watson, Crick, and modern geneticists to read the double-helix code of life.",
        topicPrompt:
          "How Rosalind Franklin's Photo 51 and the discovery of DNA's double helix launched modern genetics and mRNA vaccines",
      },
    ],
  },
  {
    id: "ch-13-electricity",
    chapterNumber: 13,
    epochId: "connected_world",
    title: "Harnessing Electricity & Lighting the Night",
    subtitle: "Turning invisible magnetic waves into power grids and bright cities",
    year: 1879,
    yearLabel: "1831 – 1893 CE",
    keyFigure: "Michael Faraday, Thomas Edison & Nikola Tesla",
    category: "invention",
    locationName: "London, Menlo Park & Niagara Falls",
    historicalTerritory: "United States & Britain",
    modernCountry: "United States",
    region: "North America",
    latitude: 40.5632,
    longitude: -74.3375,
    subjectTag: "Inventions & Engineering",
    summary:
      "Michael Faraday discovered how spinning magnets create electric current; Edison's team (including Lewis Latimer) perfected practical lighting systems; and Nikola Tesla's alternating current carried electricity across entire regions.",
    sparkedByIds: ["ch-10-scientific-method", "ch-11-steam"],
    topicPrompt:
      "How Michael Faraday's electromagnetic induction (1831), Thomas Edison and Lewis Latimer's practical incandescent lighting (1879), and Nikola Tesla's AC power grid at Niagara Falls electrified modern civilization",
    whyItMattersFallback:
      "Every light switch, refrigerator, hospital monitor, subway train, and phone charger in your life runs on the AC power grid perfected in the late 1800s.",
    imageSearchQuery: "Thomas Edison Menlo Park Nikola Tesla Niagara Falls electricity",
    futureRipples: [
      {
        id: "ripple-13-radio",
        title: "Wireless Radio Connects Voices Across Oceans",
        yearLabel: "1895 – 1920 CE",
        locationName: "Bologna, Italy & St. John's, Canada",
        latitude: 44.4949,
        longitude: 11.3426,
        connectionSummary:
          "Mastering electromagnetism let inventors send music, news, and ship-rescue signals invisibly through the air without a single wire.",
        topicPrompt:
          "How electromagnetic physics led to wireless radio broadcasts and saved lives at sea",
      },
      {
        id: "ripple-13-computing",
        title: "From Electric Switches to Electronic Computers",
        yearLabel: "1943 – 1947 CE",
        locationName: "Bletchley Park & Bell Labs, USA",
        latitude: 51.9977,
        longitude: -0.7407,
        connectionSummary:
          "Scientists realized tiny electric switches—first vacuum tubes, then silicon transistors—could represent 1s and 0s at lightning speed.",
        topicPrompt:
          "How electric switches and the 1947 Bell Labs transistor launched the electronic computing revolution",
        linkedChapterId: "ch-14-computing",
      },
      {
        id: "ripple-13-solar",
        title: "Clean Solar & Wind Grids for the Future",
        yearLabel: "1954 – Today",
        locationName: "Murray Hill, USA & Global",
        latitude: 40.6836,
        longitude: -74.4012,
        connectionSummary:
          "In 1954, engineers built the first practical silicon solar cell—starting the shift toward powering our electric grid straight from sunlight and wind.",
        topicPrompt:
          "The invention of the first practical silicon solar cell at Bell Labs in 1954 and how renewable energy is reshaping global power grids",
      },
    ],
  },
  {
    id: "ch-14-computing",
    chapterNumber: 14,
    epochId: "connected_world",
    title: "Ada Lovelace, Alan Turing & the Birth of Computing",
    subtitle: "Teaching machines to follow logic, code, and imagination",
    year: 1936,
    yearLabel: "1843 – 1947 CE",
    keyFigure: "Ada Lovelace, Alan Turing & Grace Hopper",
    category: "person",
    locationName: "London & Bletchley Park, England",
    historicalTerritory: "United Kingdom",
    modernCountry: "United Kingdom",
    region: "Europe",
    latitude: 51.9977,
    longitude: -0.7407,
    subjectTag: "Inventions & Engineering",
    summary:
      "Ada Lovelace wrote the first published computer program and foresaw machines composing music; Alan Turing defined the mathematical blueprint for universal computers; and Grace Hopper helped humans write code in readable words.",
    sparkedByIds: ["ch-07-math-wisdom", "ch-13-electricity"],
    topicPrompt:
      "How Ada Lovelace envisioned general-purpose programmable machines (1843), Alan Turing formalized universal computation and broke Enigma at Bletchley Park (1936–1945), and Grace Hopper pioneered readable programming languages",
    whyItMattersFallback:
      "The phone, tablet, or laptop in front of you is a direct descendant of Turing's universal machine—able to switch from a map to a musical instrument to a history teacher just by loading new software.",
    imageSearchQuery: "Ada Lovelace Alan Turing Bletchley Park early computer",
    futureRipples: [
      {
        id: "ripple-14-microchip",
        title: "The Silicon Microchip & Shrinking Room-Sized Computers",
        yearLabel: "1958 – 1971 CE",
        locationName: "Dallas & Silicon Valley, USA",
        latitude: 37.3875,
        longitude: -122.0575,
        connectionSummary:
          "Packing millions of microscopic transistors onto a fingernail-sized silicon chip turned room-sized mainframes into pocket smartphones.",
        topicPrompt:
          "How Jack Kilby, Robert Noyce, and Federico Faggin packed circuits onto silicon microchips and guided the Apollo Moon computer",
      },
      {
        id: "ripple-14-web",
        title: "Linking Computers Together: The World Wide Web",
        yearLabel: "1989 CE",
        locationName: "CERN, Geneva, Switzerland",
        latitude: 46.233,
        longitude: 6.0557,
        connectionSummary:
          "Once millions of computers existed, linking them into a shared, open web of pages created the modern information age.",
        topicPrompt:
          "Tim Berners-Lee and the creation of the World Wide Web at CERN in 1989",
        linkedChapterId: "ch-15-web",
      },
      {
        id: "ripple-14-ai",
        title: "Can Machines Learn? From Turing's Question to Modern AI",
        yearLabel: "1950 – Today",
        locationName: "Manchester, England & Global",
        latitude: 53.4808,
        longitude: -2.2426,
        connectionSummary:
          "In 1950, Alan Turing asked 'Can machines think?'—sparking decades of neural-network research powering modern translation, medicine, and discovery tools.",
        topicPrompt:
          "How Alan Turing's 1950 paper on machine intelligence sparked the rise of neural networks and modern AI",
      },
    ],
  },
  {
    id: "ch-15-web",
    chapterNumber: 15,
    epochId: "connected_world",
    title: "Tim Berners-Lee & the World Wide Web",
    subtitle: "Weaving all human knowledge into one open global library",
    year: 1989,
    yearLabel: "1989 – 1993 CE",
    keyFigure: "Tim Berners-Lee",
    category: "person",
    locationName: "CERN, Geneva, Switzerland",
    historicalTerritory: "Switzerland (International Research Lab)",
    modernCountry: "Switzerland",
    region: "Europe",
    latitude: 46.233,
    longitude: 6.0557,
    subjectTag: "Inventions & Engineering",
    summary:
      "Frustrated by scientists losing track of files across different computers, Tim Berners-Lee invented URLs, HTTP, and HTML—and gave the World Wide Web to humanity royalty-free in 1993.",
    sparkedByIds: ["ch-08-printing", "ch-14-computing"],
    topicPrompt:
      "How British computer scientist Tim Berners-Lee invented the World Wide Web (HTML, HTTP, URLs) at CERN in 1989 and why CERN's 1993 decision to release it royalty-free changed every corner of modern life",
    whyItMattersFallback:
      "From video calls with family across oceans to digital maps, online classrooms, and exploring Facts&Maps right now, the open Web completed the journey from campfire stories to a shared global library.",
    imageSearchQuery: "Tim Berners-Lee CERN NeXT computer first web server",
    futureRipples: [
      {
        id: "ripple-15-encyclopedias",
        title: "Open Knowledge & Collaborative Global Libraries",
        yearLabel: "2001 – Today",
        locationName: "Global",
        latitude: 37.7749,
        longitude: -122.4194,
        connectionSummary:
          "An open, royalty-free Web allowed museums, archives, and volunteers in over 300 languages to share free encyclopedias and digitized historical collections.",
        topicPrompt:
          "How the open World Wide Web enabled free collaborative encyclopedias, museum open-access archives, and global online learning",
      },
      {
        id: "ripple-15-maps",
        title: "Satellite Earth & Interactive Digital Atlases",
        yearLabel: "2005 – Today",
        locationName: "Global",
        latitude: 47.3769,
        longitude: 8.5417,
        connectionSummary:
          "Combining the Web, GPS satellites, and centuries of cartography put zoomable maps of the entire planet inside everyone's pocket.",
        topicPrompt:
          "How the Web and Earth-observation satellites transformed paper atlases into live interactive world maps",
      },
    ],
  },
];

export function getOriginsChapterById(id: string): OriginsChapter | undefined {
  return ORIGINS_CHAPTERS.find((c) => c.id === id);
}

export function getNextOriginsChapter(
  currentChapterId: string
): OriginsChapter | undefined {
  const idx = ORIGINS_CHAPTERS.findIndex((c) => c.id === currentChapterId);
  if (idx === -1 || idx + 1 >= ORIGINS_CHAPTERS.length) return undefined;
  return ORIGINS_CHAPTERS[idx + 1];
}

export function getPreviousOriginsChapter(
  currentChapterId: string
): OriginsChapter | undefined {
  const idx = ORIGINS_CHAPTERS.findIndex((c) => c.id === currentChapterId);
  if (idx <= 0) return undefined;
  return ORIGINS_CHAPTERS[idx - 1];
}

/**
 * Guaranteed offline / fallback StoryCard generator so "How the World Came to Be"
 * works reliably across all 4 tiers even if the live story service is temporarily unavailable.
 */
export function buildFallbackSeriesStory(
  chapter: OriginsChapter,
  tier: TierId
): StoryCard {
  const isKid = tier === "kindergarten";
  const isAdventurer = tier === "explorer";
  const isDeep = tier === "deep_diver";

  const bullets = isKid
    ? [
        `A long, long time ago (${chapter.yearLabel}), ${chapter.keyFigure} made an amazing discovery in ${chapter.locationName}.`,
        chapter.summary,
        `Because of this big idea, people in the future invented ${chapter.futureRipples[0]?.title.toLowerCase() ?? "even more wonderful things"}!`,
      ]
    : isAdventurer
      ? [
          `Time Stamp: ${chapter.yearLabel} in ${chapter.locationName} (${chapter.historicalTerritory}).`,
          chapter.summary,
          `Trailblazer Spotlight: ${chapter.keyFigure} changed what humans thought was possible.`,
          `Future Chain Reaction: This breakthrough helped spark ${chapter.futureRipples.map((r) => r.title).slice(0, 2).join(" and ")}.`,
        ]
      : [
          `In ${chapter.yearLabel} (${chapter.historicalTerritory}), ${chapter.keyFigure} unlocked a turning point in human history: ${chapter.title}.`,
          chapter.summary,
          `This breakthrough did not stand alone—it set off ripples across future centuries, directly shaping ${chapter.futureRipples.map((r) => r.title).join(", ")}.`,
          chapter.whyItMattersFallback,
        ];

  return {
    id: `origins-${chapter.id}-${tier}`,
    tier,
    title: chapter.title,
    era_label: `${chapter.yearLabel} • Chapter ${chapter.chapterNumber}`,
    year: chapter.year,
    subject_tags: [chapter.subjectTag],
    hook: chapter.subtitle,
    story_bullets: bullets,
    why_it_matters_today: chapter.whyItMattersFallback,
    source_credit: "Facts&Maps Chronological Origins Archive",
    follow_up_prompts: [
      `How did ${chapter.keyFigure} pull this off?`,
      `What changed in everyday life right afterward?`,
    ],
    image_search_query: chapter.imageSearchQuery,
    deep_dive: isDeep
      ? {
          timeline: [
            { year: chapter.yearLabel, label: `${chapter.title} (${chapter.locationName})` },
            ...chapter.futureRipples.slice(0, 2).map((r) => ({
              year: r.yearLabel,
              label: r.title,
            })),
          ],
          historical_context: `Situated in ${chapter.historicalTerritory}, this milestone built upon earlier human capabilities and lowered the barrier for subsequent innovations across distant regions.`,
          competing_interpretations: [
            {
              viewpoint: "Single-Breakthrough Catalyst",
              argument: `Emphasizes how ${chapter.keyFigure} created a decisive leap that rapidly outpaced older practices.`,
            },
            {
              viewpoint: "Gradual Collective Evolution",
              argument:
                "Highlights how generations of unnamed craftspeople, traders, and independent regions refined the ingredients before a famous turning point emerged.",
            },
          ],
          further_references: [
            `${chapter.title} — World History Encyclopedia`,
            `Smithsonian & British Museum Collections: ${chapter.historicalTerritory}`,
          ],
        }
      : null,
    quiz_questions: [
      {
        question: `What major shift did "${chapter.title}" (${chapter.yearLabel}) unlock for humanity?`,
        options: [
          chapter.summary,
          "It ended all long-distance trade between neighboring regions.",
          "It was kept secret and never influenced later inventions.",
          "It only affected polar expeditions in the 21st century.",
        ],
        correct_index: 0,
        rationale: chapter.whyItMattersFallback,
        location_pin: {
          eligible: true,
          location_name: chapter.locationName,
          latitude: chapter.latitude,
          longitude: chapter.longitude,
          hint: `Look in ${chapter.region} (${chapter.historicalTerritory}).`,
        },
      },
    ],
  };
}

export function buildFallbackRippleStory(
  chapter: OriginsChapter,
  ripple: OriginsFutureRipple,
  tier: TierId
): StoryCard {
  const isDeep = tier === "deep_diver";
  return {
    id: `origins-ripple-${ripple.id}-${tier}`,
    tier,
    title: ripple.title,
    era_label: `${ripple.yearLabel} • Future Ripple`,
    year: chapter.year + 100,
    subject_tags: [chapter.subjectTag],
    hook: `Sparked by Chapter ${chapter.chapterNumber}: ${chapter.title}`,
    story_bullets: [
      `This milestone unfolded around ${ripple.yearLabel} in ${ripple.locationName}.`,
      ripple.connectionSummary,
      `It shows how ${chapter.title} (${chapter.yearLabel}) kept echoing forward into new eras and continents.`,
    ],
    why_it_matters_today: chapter.whyItMattersFallback,
    source_credit: "Facts&Maps Chronological Origins Archive",
    follow_up_prompts: [
      `How exactly did ${chapter.title} make this possible?`,
      "What happened next in this chain of history?",
    ],
    image_search_query: `${ripple.title} ${ripple.locationName}`,
    deep_dive: isDeep
      ? {
          timeline: [
            { year: chapter.yearLabel, label: `Origin: ${chapter.title}` },
            { year: ripple.yearLabel, label: `Future Ripple: ${ripple.title}` },
          ],
          historical_context: ripple.connectionSummary,
          competing_interpretations: [
            {
              viewpoint: "Direct Technological Lineage",
              argument: `Traces a clear causal thread from ${chapter.title} directly to ${ripple.title}.`,
            },
            {
              viewpoint: "Convergent Social Demand",
              argument:
                "Argues that economic and demographic pressures in the later era were equally essential to turn earlier breakthroughs into new institutions.",
            },
          ],
          further_references: [
            `${ripple.title} — Historical Archives`,
            `Chain of Innovation from ${chapter.title}`,
          ],
        }
      : null,
    quiz_questions: [
      {
        question: `How was "${ripple.title}" connected to "${chapter.title}"?`,
        options: [
          ripple.connectionSummary,
          "They had no historical relationship at all.",
          "It reversed the original breakthrough completely.",
          "It took place before humans learned to use tools.",
        ],
        correct_index: 0,
        rationale: ripple.connectionSummary,
        location_pin: {
          eligible: true,
          location_name: ripple.locationName,
          latitude: ripple.latitude,
          longitude: ripple.longitude,
          hint: `Explore near ${ripple.locationName}.`,
        },
      },
    ],
  };
}

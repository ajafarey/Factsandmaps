export interface CountryAlmanacData {
  wildlife: string;
  sports: string;
  famousPeople: string;
  resources: string;
  foodAndCulture: string;
}

export interface AlmanacQuizQuestion {
  category: "Resources" | "Famous People" | "Wildlife" | "Sports" | "Population & Geography";
  question: string;
  options: string[];
  correctIndex: number;
  rationale: string;
}

export interface FlagshipAlmanacEntry {
  almanac: CountryAlmanacData;
  extraQuestions: AlmanacQuizQuestion[];
}

export const FLAGSHIP_ALMANAC: Record<string, FlagshipAlmanacEntry> = {
  japan: {
    almanac: {
      wildlife: "Snow monkeys (Japanese macaques) soaking in hot springs, red-crowned cranes, sika deer, and giant salamanders.",
      sports: "Sumo wrestling (national sport), baseball, judo, karate, and figure skating.",
      famousPeople: "Hayao Miyazaki (animator), Murasaki Shikibu (author of The Tale of Genji), Shohei Ohtani (baseball), Yayoi Kusama (artist).",
      resources: "Few fossil fuels, so Japan excels in robotics, precision semiconductors, automobiles, ocean fisheries, and geothermal energy.",
      foodAndCulture: "Sushi, ramen, tea ceremonies, origami, cherry blossom viewing (hanami), and bullet-train punctuality.",
    },
    extraQuestions: [
      {
        category: "Sports",
        question: "Which ancient ceremonial wrestling tradition is considered Japan's national sport?",
        options: ["Sumo wrestling", "Lacrosse", "Cricket", "Curling"],
        correctIndex: 0,
        rationale: "Sumo has roots stretching back over 1,500 years in Shinto rituals and remains Japan's revered national sport.",
      },
      {
        category: "Wildlife",
        question: "Which clever Japanese primate is famous for warming up in snowy natural hot springs?",
        options: ["Japanese macaque (snow monkey)", "Red kangaroo", "Howler monkey", "Ring-tailed lemur"],
        correctIndex: 0,
        rationale: "Japanese macaques in Nagano's Jigokudani valley famously bathe in volcanic hot springs during freezing winters.",
      },
      {
        category: "Famous People",
        question: "Which 11th-century Japanese writer authored 'The Tale of Genji', often called the world's first novel?",
        options: ["Murasaki Shikibu", "Jane Austen", "Homer", "Miguel de Cervantes"],
        correctIndex: 0,
        rationale: "Noblewoman Murasaki Shikibu wrote The Tale of Genji around 1008 CE at the imperial court in Kyoto.",
      },
    ],
  },
  france: {
    almanac: {
      wildlife: "Alpine ibex and marmots, Camargue white horses and pink flamingos, brown bears in the Pyrenees, and red foxes.",
      sports: "Football (soccer), Tour de France cycling, rugby union, tennis (French Open at Roland-Garros), and fencing.",
      famousPeople: "Marie Curie (physicist/chemist), Louis Pasteur (microbiology), Victor Hugo (writer), Claude Monet (painter), Kylian Mbappé.",
      resources: "Europe's top agricultural producer (wheat, dairy, vineyards), aerospace (Airbus), nuclear clean electricity, and high-fashion craftsmanship.",
      foodAndCulture: "Baguettes, croissants, regional cheeses, cinema (Lumière brothers), and world-renowned art museums like the Louvre.",
    },
    extraQuestions: [
      {
        category: "Sports",
        question: "Which grueling annual bicycle race winds for over 2,000 miles across mountains and valleys in France?",
        options: ["Tour de France", "Indy 500", "Iditarod", "Wimbledon"],
        correctIndex: 0,
        rationale: "First held in 1903, the Tour de France is the world's most famous multi-stage cycling race.",
      },
      {
        category: "Famous People",
        question: "Which scientist working in Paris became the first person ever to win two Nobel Prizes in two different sciences?",
        options: ["Marie Curie", "Isaac Newton", "Charles Darwin", "Galileo Galilei"],
        correctIndex: 0,
        rationale: "Polish-French scientist Marie Curie won the Nobel Prize in Physics (1903) and Chemistry (1911) for her research on radioactivity.",
      },
      {
        category: "Resources",
        question: "What clean energy source generates roughly two-thirds of France's electricity?",
        options: ["Nuclear power", "Coal mining", "Geothermal geysers", "Oil tankers"],
        correctIndex: 0,
        rationale: "France invested heavily in nuclear energy in the 1970s, giving it one of the lowest-carbon electricity grids in Europe.",
      },
    ],
  },
  italy: {
    almanac: {
      wildlife: "Marsican brown bears and Apennine wolves in mountain parks, alpine ibex, Mediterranean dolphins, and golden eagles.",
      sports: "Football (Serie A & 4 World Cups), Formula 1 racing (Ferrari at Monza), cycling (Giro d'Italia), and volleyball.",
      famousPeople: "Leonardo da Vinci, Galileo Galilei, Michelangelo, Maria Montessori (educator), Alessandro Volta (battery inventor).",
      resources: "Carrara marble, olive oil and vineyards, precision industrial machinery, luxury design, textiles, and high-speed rail engineering.",
      foodAndCulture: "Regional pasta, Neapolitan pizza, opera, espresso coffee bars, and Renaissance art in every piazza.",
    },
    extraQuestions: [
      {
        category: "Famous People",
        question: "Which Italian educator pioneered the hands-on, child-centered Montessori school method used worldwide?",
        options: ["Maria Montessori", "Ada Lovelace", "Frida Kahlo", "Florence Nightingale"],
        correctIndex: 0,
        rationale: "Physician and educator Maria Montessori opened her first 'Casa dei Bambini' in Rome in 1907.",
      },
      {
        category: "Resources",
        question: "Which prized gleaming white stone quarried in Tuscany's Carrara mountains was sculpted by Michelangelo?",
        options: ["Carrara marble", "Jade", "Obsidian", "Amber"],
        correctIndex: 0,
        rationale: "Carrara marble has been quarried in northern Italy since Roman times and was used for the Pantheon and Michelangelo's David.",
      },
      {
        category: "Sports",
        question: "Italy's iconic red Formula 1 team Ferrari races before roaring home crowds at which historic circuit near Milan?",
        options: ["Monza", "Silverstone", "Daytona", "Suzuka"],
        correctIndex: 0,
        rationale: "Built in 1922, Autodromo Nazionale Monza is one of the oldest and fastest motor-racing circuits in the world.",
      },
    ],
  },
  uk: {
    almanac: {
      wildlife: "Atlantic puffins on coastal cliffs, Highland red deer, European hedgehogs, grey seals, and red squirrels.",
      sports: "Football (Premier League), cricket, rugby, Wimbledon tennis, and golf (born in Scotland).",
      famousPeople: "William Shakespeare, Isaac Newton, Ada Lovelace, Charles Darwin, Alan Turing, Rosalind Franklin, Tim Berners-Lee.",
      resources: "North Sea offshore wind power (world leader), financial and scientific research hubs, aerospace engines, and creative industries.",
      foodAndCulture: "Afternoon tea, Sunday roasts, British theater, Beatles & rock music, and historic public museums.",
    },
    extraQuestions: [
      {
        category: "Sports",
        question: "Which famous grass-court tennis tournament has been played in London since 1877?",
        options: ["Wimbledon", "Roland-Garros", "Australian Open", "Masters Tournament"],
        correctIndex: 0,
        rationale: "Wimbledon is the world's oldest tennis championship and the only Grand Slam still played on grass.",
      },
      {
        category: "Wildlife",
        question: "Which brightly billed seabird nests in huge colonies on rocky Scottish and Welsh cliffs each summer?",
        options: ["Atlantic puffin", "Emperor penguin", "Bald eagle", "Kiwi"],
        correctIndex: 0,
        rationale: "Atlantic puffins spend winters at sea and return to coastal UK cliffs every spring to raise their chicks.",
      },
      {
        category: "Famous People",
        question: "Which British mathematician wrote the world's first published computer program in 1843?",
        options: ["Ada Lovelace", "Marie Curie", "Katherine Johnson", "Hypatia"],
        correctIndex: 0,
        rationale: "Ada Lovelace published an algorithm for Charles Babbage's Analytical Engine and foresaw general-purpose computing.",
      },
    ],
  },
  germany: {
    almanac: {
      wildlife: "European wildcats in the Black Forest, white storks, red deer, grey wolves returning to eastern woods, and North Sea harbor seals.",
      sports: "Football (Bundesliga & 4 World Cups), handball, winter biathlon, motorsport, and gymnastics.",
      famousPeople: "Johannes Gutenberg, Ludwig van Beethoven, Albert Einstein, Bertha Benz, Johann Sebastian Bach, Anne Frank.",
      resources: "Precision engineering, automobiles, renewable solar & wind turbines, pharmaceuticals, optics, and potash minerals.",
      foodAndCulture: "Over 1,500 types of breads and pretzels, classical symphonies, Christmas markets, and Bauhaus modern design.",
    },
    extraQuestions: [
      {
        category: "Famous People",
        question: "Which pioneering woman proved the automobile was practical by driving 66 miles across Germany in 1888?",
        options: ["Bertha Benz", "Amelia Earhart", "Marie Curie", "Frida Kahlo"],
        correctIndex: 0,
        rationale: "Bertha Benz drove Karl Benz's Patent-Motorwagen from Mannheim to Pforzheim, inventing brake pads along the way.",
      },
      {
        category: "Resources",
        question: "Germany is globally renowned for manufacturing what key industrial exports?",
        options: ["Precision machinery, cars, optics, and clean-energy turbines", "Tropical bananas and cocoa", "Raw crude oil", "Diamonds"],
        correctIndex: 0,
        rationale: "Germany's 'Mittelstand' engineering companies lead worldwide in industrial machines, optics, vehicles, and renewable tech.",
      },
      {
        category: "Sports",
        question: "What is the name of Germany's famous top-tier professional football (soccer) league?",
        options: ["Bundesliga", "La Liga", "Serie A", "MLS"],
        correctIndex: 0,
        rationale: "Founded in 1963, the Bundesliga boasts the highest average stadium attendance of any football league in the world.",
      },
    ],
  },
  spain: {
    almanac: {
      wildlife: "Iberian lynx (one of Earth's rarest wild cats, saved from near extinction!), golden eagles, flamingos, and brown bears.",
      sports: "Football (La Liga, Real Madrid & FC Barcelona), tennis (Rafael Nadal & Carlos Alcaraz), basketball, and cycling (Vuelta a España).",
      famousPeople: "Miguel de Cervantes (Don Quixote), Pablo Picasso, Antoni Gaudí, Rosalía, Rafael Nadal, Santiago Ramón y Cajal (neuroscience).",
      resources: "World's #1 olive oil producer, wind and solar renewable energy, citrus orchards, tourism, and high-speed rail engineering.",
      foodAndCulture: "Paella, tapas, flamenco music and dance, lively evening paseos, and dazzling Moorish-Spanish tilework.",
    },
    extraQuestions: [
      {
        category: "Wildlife",
        question: "Which spotted wild cat native to Spain and Portugal made a historic conservation comeback from fewer than 100 animals?",
        options: ["Iberian lynx", "Snow leopard", "Jaguar", "Cheetah"],
        correctIndex: 0,
        rationale: "Dedicated conservation in southern Spain lifted the Iberian lynx from fewer than 100 in 2002 to over 2,000 today!",
      },
      {
        category: "Resources",
        question: "Spain produces nearly half of the entire world's supply of which agricultural staple?",
        options: ["Olive oil", "Maple syrup", "Rice", "Rubber"],
        correctIndex: 0,
        rationale: "Andalusia's sun-baked groves make Spain by far the world's largest producer and exporter of olive oil.",
      },
      {
        category: "Famous People",
        question: "Which Spanish neuroscientist won the Nobel Prize in 1906 for proving the brain is built of individual nerve cells (neurons)?",
        options: ["Santiago Ramón y Cajal", "Louis Pasteur", "Charles Darwin", "Gregor Mendel"],
        correctIndex: 0,
        rationale: "Santiago Ramón y Cajal's intricate hand-drawn microscope sketches founded modern neuroscience.",
      },
    ],
  },
  greece: {
    almanac: {
      wildlife: "Loggerhead sea turtles nesting on island beaches, rare Mediterranean monk seals, Cretan kri-kri wild goats, and pelicans.",
      sports: "Birthplace of the Olympic Games and the Marathon; huge passion for basketball, football, and water polo.",
      famousPeople: "Hippocrates (medicine), Archimedes (math/engineering), Aristotle, Sappho (poet), Giannis Antetokounmpo.",
      resources: "World's largest merchant shipping fleet, olive oil, feta cheese, marble quarries, solar energy, and coastal tourism.",
      foodAndCulture: "Mediterranean diet (olives, yogurt, honey, oregano), open-air amphitheater drama, and island village hospitality.",
    },
    extraQuestions: [
      {
        category: "Resources",
        question: "Beyond olive oil and tourism, Greece leads the entire world in what major maritime industry?",
        options: ["Commercial merchant shipping fleet", "Arctic icebreakers", "Timber logging", "Copper mining"],
        correctIndex: 0,
        rationale: "Greek shipowners control roughly 20% of global commercial ocean-shipping capacity — continuing a 3,000-year seafaring tradition.",
      },
      {
        category: "Wildlife",
        question: "Which critically endangered marine mammal shelters in secluded rocky sea caves among the Greek islands?",
        options: ["Mediterranean monk seal", "Polar bear", "Sea otter", "Narwhal"],
        correctIndex: 0,
        rationale: "The Aegean and Ionian islands host the largest remaining population of rare Mediterranean monk seals.",
      },
      {
        category: "Sports",
        question: "Which 26.2-mile running race takes its name from a historic Greek coastal plain northeast of Athens?",
        options: ["The Marathon", "The Triathlon", "The Decathlon", "The Steeplechase"],
        correctIndex: 0,
        rationale: "The modern marathon honors the ancient legend of a messenger running from the battlefield of Marathon to Athens in 490 BCE.",
      },
    ],
  },
  sweden: {
    almanac: {
      wildlife: "Moose ('king of the forest'), Arctic reindeer herded by the Sámi people, brown bears, lynx, and Baltic grey seals.",
      sports: "Ice hockey, cross-country skiing (Vasaloppet), football, table tennis, and pole vault (Armand Duplantis).",
      famousPeople: "Alfred Nobel (Nobel Prizes), Astrid Lindgren (Pippi Longstocking), Carl Linnaeus (species naming), Greta Thunberg, ABBA.",
      resources: "Sustainable timber and paper, high-grade iron ore (Kiruna), hydroelectric & wind power, and global software/music innovation.",
      foodAndCulture: "Fika (cozy coffee-and-cinnamon-bun breaks), Midsummer celebrations, minimalist design, and the Nobel Prize banquet.",
    },
    extraQuestions: [
      {
        category: "Famous People",
        question: "Which 18th-century Swedish botanist invented the two-word Latin naming system (like Homo sapiens) used for all living species?",
        options: ["Carl Linnaeus", "Charles Darwin", "Gregor Mendel", "Louis Pasteur"],
        correctIndex: 0,
        rationale: "Carl Linnaeus created binomial nomenclature in Systema Naturae (1735), still used by biologists worldwide.",
      },
      {
        category: "Wildlife",
        question: "In northern Sweden (Sápmi), the Indigenous Sámi people have traditionally herded which Arctic animal for centuries?",
        options: ["Reindeer", "Camels", "Yaks", "Llamas"],
        correctIndex: 0,
        rationale: "Sámi reindeer herding across Sweden's northern tundra is a centuries-old cultural heritage.",
      },
      {
        category: "Resources",
        question: "What valuable mineral mined in Arctic Kiruna helped power Sweden's industrial and steel heritage?",
        options: ["Iron ore", "Diamonds", "Crude oil", "Bauxite"],
        correctIndex: 0,
        rationale: "Kiruna holds one of the world's largest underground iron-ore mines — now pioneering fossil-free green steel.",
      },
    ],
  },
  switzerland: {
    almanac: {
      wildlife: "Alpine ibex with sweeping curved horns, whistling marmots, chamois, golden eagles, and iconic St. Bernard rescue dogs.",
      sports: "Alpine skiing, tennis (Roger Federer & Martina Hingis), ice hockey, mountaineering, and traditional Swiss wrestling (Schwingen).",
      famousPeople: "Roger Federer, Leonhard Euler (mathematician), Henry Dunant (Red Cross founder), Alberto Giacometti (sculptor).",
      resources: "Abundant Alpine hydroelectricity, precision watchmaking, life-saving pharmaceuticals, banking, and particle physics at CERN.",
      foodAndCulture: "Melted cheese fondue, Swiss chocolate, punctual mountain railways, and four official languages in harmony.",
    },
    extraQuestions: [
      {
        category: "Famous People",
        question: "Which Swiss humanitarian founded the International Red Cross in Geneva in 1863 and won the very first Nobel Peace Prize?",
        options: ["Henry Dunant", "Alfred Nobel", "Nelson Mandela", "Mahatma Gandhi"],
        correctIndex: 0,
        rationale: "Horrified by wounded soldiers left unattended at Solferino, Henry Dunant organized the Red Cross and the first Geneva Convention.",
      },
      {
        category: "Resources",
        question: "Because Switzerland has snowy mountains and fast rivers instead of oil or coal, what provides over half its electricity?",
        options: ["Hydroelectric dams", "Coal power plants", "Offshore oil rigs", "Tidal waves"],
        correctIndex: 0,
        rationale: "Alpine reservoirs and meltwater turbines generate roughly 60% of Switzerland's clean electricity.",
      },
      {
        category: "Wildlife",
        question: "Which sure-footed mountain goat with dramatic ridged horns climbs near-vertical cliffs in the Swiss Alps?",
        options: ["Alpine ibex", "Springbok", "Moose", "Bison"],
        correctIndex: 0,
        rationale: "Nearly hunted to extinction in the 1800s, the Alpine ibex was successfully reintroduced across Switzerland's peaks.",
      },
    ],
  },
  turkey: {
    almanac: {
      wildlife: "Van cats with one blue and one amber eye, Anatolian leopards, flamingos on salt lakes, and loggerhead sea turtles.",
      sports: "Football (Galatasaray, Fenerbahçe, Beşiktaş), Olympic wrestling and historic Kirkpinar oil wrestling, volleyball, and archery.",
      famousPeople: "Mustafa Kemal Atatürk, Rumi (poet), Mimar Sinan (master Ottoman architect), Aziz Sancar (Nobel chemist), Orhan Pamuk.",
      resources: "World's #1 hazelnut and fig grower, boron minerals (~70% of global reserves), textiles, shipbuilding, and solar energy.",
      foodAndCulture: "Turkish tea and coffee, baklava, bustling Grand Bazaar crafts, whirling dervishes, and warm hospitality.",
    },
    extraQuestions: [
      {
        category: "Resources",
        question: "Turkey grows roughly 70% of the entire world's supply of which crunchy nut (a key ingredient in chocolate-hazelnut spreads)?",
        options: ["Hazelnuts", "Macadamia nuts", "Pecans", "Brazil nuts"],
        correctIndex: 0,
        rationale: "Orchards along Turkey's misty Black Sea coast produce around 65–70% of the world's hazelnuts.",
      },
      {
        category: "Famous People",
        question: "Which Turkish-born biochemist won the 2015 Nobel Prize in Chemistry for mapping how human cells repair damaged DNA?",
        options: ["Aziz Sancar", "Louis Pasteur", "Alexander Fleming", "Dmitri Mendeleev"],
        correctIndex: 0,
        rationale: "Aziz Sancar discovered the nucleotide excision repair mechanism that protects our DNA from UV damage.",
      },
      {
        category: "Sports",
        question: "Held continuously since the 1360s in Edirne, what is one of the world's oldest annual sporting festivals in Turkey?",
        options: ["Kırkpınar oil wrestling", "Cricket", "Ice hockey", "Surfing"],
        correctIndex: 0,
        rationale: "Kırkpınar oil wrestling (Yağlı Güreş) is recognized by UNESCO as one of the world's oldest unbroken sporting traditions.",
      },
    ],
  },
  egypt: {
    almanac: {
      wildlife: "Nile crocodiles (in southern Lake Nasser), vibrant Red Sea coral reef fish and dugongs, fennec foxes, and migrating storks.",
      sports: "Football (7-time African Cup champions & Mohamed Salah), world-dominant squash players, handball, and weightlifting.",
      famousPeople: "Cleopatra VII, Imhotep (first named architect), Naguib Mahfouz (Nobel novelist), Ahmed Zewail (Nobel chemist), Mohamed Salah.",
      resources: "Suez Canal maritime transit, Nile delta long-staple cotton and agriculture, natural gas, solar parks (Benban), and cultural tourism.",
      foodAndCulture: "Koshari (lentil-rice-pasta comfort dish), falafel (ta'ameya), ancient monumental temples, and Arab cinema.",
    },
    extraQuestions: [
      {
        category: "Sports",
        question: "Alongside football superstar Mohamed Salah, Egypt dominates the world rankings in which fast-paced indoor racket sport?",
        options: ["Squash", "Ice hockey", "Curling", "Polo"],
        correctIndex: 0,
        rationale: "Egyptian athletes consistently hold multiple top spots in both men's and women's world squash championships.",
      },
      {
        category: "Famous People",
        question: "Which Egyptian chemist won the 1999 Nobel Prize for inventing 'femtochemistry' — photographing chemical reactions in a quadrillionth of a second?",
        options: ["Ahmed Zewail", "Marie Curie", "Isaac Newton", "Albert Einstein"],
        correctIndex: 0,
        rationale: "Ahmed Zewail used ultrafast laser flashes to capture atoms rearranging in real time during chemical reactions.",
      },
      {
        category: "Resources",
        question: "Which vital 120-mile man-made waterway in Egypt carries roughly 12% of all global ocean trade?",
        options: ["The Suez Canal", "The Panama Canal", "The Grand Canal", "The Erie Canal"],
        correctIndex: 0,
        rationale: "Opened in 1869, the Suez Canal links the Mediterranean and Red Seas so ships avoid sailing around all of Africa.",
      },
    ],
  },
  morocco: {
    almanac: {
      wildlife: "Barbary macaques in cedar forests, tree-climbing goats in argan groves, desert fennec foxes, and Atlas gazelles.",
      sports: "Football (first African nation to reach a FIFA World Cup semifinal in 2022!), distance running (Hicham El Guerrouj), and Atlantic surfing.",
      famousPeople: "Ibn Battuta (legendary 14th-century traveler), Fatima al-Fihri (university founder), Hicham El Guerrouj (world-record miler).",
      resources: "World's largest phosphate reserves (vital for global farming), argan oil, citrus & olives, automotive manufacturing, and giant Saharan solar farms.",
      foodAndCulture: "Mint tea poured from high above, slow-cooked clay-pot tagines, couscous, zellige mosaic tiles, and vibrant souks.",
    },
    extraQuestions: [
      {
        category: "Sports",
        question: "In 2022, Morocco made FIFA World Cup history by becoming the first African nation ever to reach which stage?",
        options: ["The Semifinals", "The Opening Ceremony", "The Group Stage", "The Quarterfinals only"],
        correctIndex: 0,
        rationale: "Morocco thrilled fans worldwide in 2022 by defeating Spain and Portugal to reach the World Cup semifinals.",
      },
      {
        category: "Resources",
        question: "Morocco holds roughly 70% of Earth's known reserves of which mineral essential for global crop fertilizers?",
        options: ["Phosphate rock", "Tin", "Uranium", "Platinum"],
        correctIndex: 0,
        rationale: "Phosphate deposits make Morocco a cornerstone of global agriculture alongside its booming renewable solar industry.",
      },
      {
        category: "Famous People",
        question: "Which 14th-century Moroccan scholar traveled ~75,000 miles across Africa, Europe, and Asia — triple Marco Polo's distance?",
        options: ["Ibn Battuta", "Zheng He", "Ferdinand Magellan", "Vasco da Gama"],
        correctIndex: 0,
        rationale: "Born in Tangier in 1304, Ibn Battuta chronicled 29 years of journeys across 40 modern countries in his Rihla.",
      },
    ],
  },
  nigeria: {
    almanac: {
      wildlife: "Cross River gorillas (rare rainforest primates), forest elephants, African lions in Yankari reserve, and hundreds of colorful bird species.",
      sports: "Football (Super Eagles & Super Falcons), basketball (Hakeem Olajuwon), track & field sprints (Tobi Amusan), and boxing.",
      famousPeople: "Wole Soyinka (first African Nobel Laureate in Literature), Chimamanda Ngozi Adichie, Fela Kuti, Burna Boy, Ngozi Okonjo-Iweala.",
      resources: "Africa's largest oil and natural gas reserves, booming fintech & tech startups in Lagos, cocoa, yams (world's #1 grower), and Nollywood film.",
      foodAndCulture: "Jollof rice, Afrobeats global music, vibrant Ankara fabrics, Nollywood cinema, and over 500 living languages.",
    },
    extraQuestions: [
      {
        category: "Famous People",
        question: "Which Nigerian playwright and poet became the very first African winner of the Nobel Prize in Literature in 1986?",
        options: ["Wole Soyinka", "Gabriel García Márquez", "Rabindranath Tagore", "Toni Morrison"],
        correctIndex: 0,
        rationale: "Wole Soyinka won the 1986 Nobel Prize in Literature for his powerful plays and essays rooted in Yoruba heritage.",
      },
      {
        category: "Resources",
        question: "Besides energy and a booming Lagos tech scene, Nigeria is the world's #1 grower of which staple root vegetable?",
        options: ["Yams", "Blueberries", "Olives", "Cranberries"],
        correctIndex: 0,
        rationale: "Nigeria produces roughly two-thirds of the entire world's yams, celebrated in annual New Yam Festivals.",
      },
      {
        category: "Sports",
        question: "Which Nigerian-born NBA Hall of Fame center won two championships with the Houston Rockets?",
        options: ["Hakeem Olajuwon", "Wayne Gretzky", "Roger Federer", "Usain Bolt"],
        correctIndex: 0,
        rationale: "Born in Lagos, Hakeem 'The Dream' Olajuwon revolutionized NBA footwork and won back-to-back titles in 1994 and 1995.",
      },
    ],
  },
  south_africa: {
    almanac: {
      wildlife: "The 'Big Five' (lion, leopard, rhino, elephant, Cape buffalo), Boulders Beach African penguins, great white sharks, and springbok.",
      sports: "Rugby union (4-time World Cup champion Springboks!), cricket, football (hosted 2010 World Cup), and swimming.",
      famousPeople: "Nelson Mandela, Archbishop Desmond Tutu, Miriam Makeba (singer), Dr. Christiaan Barnard (heart transplant pioneer), Trevor Noah.",
      resources: "World's top platinum producer, gold, diamonds, renewable wind/solar corridors, citrus fruits, and world-class wildlife ecotourism.",
      foodAndCulture: "Braai (community barbecues), vibrant Cape Malay flavors, 12 official languages, and Ubuntu ('I am because we are').",
    },
    extraQuestions: [
      {
        category: "Sports",
        question: "South Africa's famous national rugby team — four-time Rugby World Cup champions — is nicknamed after which leaping antelope?",
        options: ["The Springboks", "The Wallabies", "The All Blacks", "The Pumas"],
        correctIndex: 0,
        rationale: "The Springboks' 1995 Rugby World Cup triumph alongside Nelson Mandela became an iconic moment of national unity.",
      },
      {
        category: "Resources",
        question: "South Africa produces roughly 70% of the world's supply of which precious metal used in clean catalytic converters and fuel cells?",
        options: ["Platinum", "Tin", "Lithium", "Mercury"],
        correctIndex: 0,
        rationale: "South Africa's Bushveld Igneous Complex holds the world's largest reserves of platinum-group metals.",
      },
      {
        category: "Wildlife",
        question: "Which unexpected tuxedoed seabird lives wild on sunny beaches right near Cape Town?",
        options: ["African penguin", "Puffin", "Flamingo only", "Albatross"],
        correctIndex: 0,
        rationale: "A beloved colony of endangered African penguins thrives along the granite boulders of Boulders Beach near Cape Town.",
      },
    ],
  },
  india: {
    almanac: {
      wildlife: "Bengal tigers, Indian elephants, one-horned rhinos in Assam, Asiatic lions in Gir Forest, and shimmering blue peacocks.",
      sports: "Cricket (massive national passion!), kabaddi, field hockey (8 Olympic golds), badminton, and chess (invented in India!).",
      famousPeople: "Mahatma Gandhi, Rabindranath Tagore, C.V. Raman (Nobel physicist), Kalpana Chawla (astronaut), Viswanathan Anand, A.P.J. Abdul Kalam.",
      resources: "Global IT software & space engineering powerhouse, world's top milk and spice producer, pharmaceuticals, cotton textiles, and solar energy.",
      foodAndCulture: "Diwali (Festival of Lights), Holi, classical dance, Bollywood cinema, and richly spiced regional cuisines from dosa to biryani.",
    },
    extraQuestions: [
      {
        category: "Sports",
        question: "Which classic strategy board game originated in ancient India around the 6th century CE as 'chaturanga'?",
        options: ["Chess", "Monopoly", "Go", "Checkers"],
        correctIndex: 0,
        rationale: "Chaturanga featured infantry, cavalry, elephants, and chariots — evolving along trade routes into modern chess!",
      },
      {
        category: "Wildlife",
        question: "India's Gir Forest in Gujarat is the last wild home on Earth for which majestic big cat?",
        options: ["Asiatic lion", "Jaguar", "Mountain lion", "Ocelot"],
        correctIndex: 0,
        rationale: "While lions once roamed from Greece to India, Gujarat's protected Gir Forest shelters the only surviving wild Asiatic lions.",
      },
      {
        category: "Famous People",
        question: "Which Indian physicist won the 1930 Nobel Prize for discovering how light changes color when scattered by molecules (the Raman Effect)?",
        options: ["C.V. Raman", "Albert Einstein", "Niels Bohr", "Max Planck"],
        correctIndex: 0,
        rationale: "Sir C.V. Raman's discovery is still used today in laser scanners, medicine, and even Mars rover mineral detectors!",
      },
    ],
  },
  china: {
    almanac: {
      wildlife: "Giant pandas, red pandas, snow leopards on the Tibetan Plateau, golden snub-nosed monkeys, and rare Yangtze finless porpoises.",
      sports: "Table tennis (ping-pong), badminton, diving, gymnastics, basketball, and traditional martial arts (wushu & tai chi).",
      famousPeople: "Cai Lun (papermaking), Tu Youyou (Nobel malaria cure), Confucius, Admiral Zheng He, Yao Ming, I.M. Pei (architect).",
      resources: "World's leading manufacturer of solar panels, EV batteries, electronics, rare-earth minerals, rice, tea, and high-speed rail.",
      foodAndCulture: "Lunar New Year dragon dances, calligraphy, regional cuisines (Sichuan, Cantonese, dim sum), and millennia-old tea culture.",
    },
    extraQuestions: [
      {
        category: "Famous People",
        question: "Which Chinese scientist won the 2015 Nobel Prize in Medicine by consulting ancient herbal texts to discover artemisinin, saving millions from malaria?",
        options: ["Tu Youyou", "Marie Curie", "Rosalind Franklin", "Ada Lovelace"],
        correctIndex: 0,
        rationale: "Pharmacologist Tu Youyou studied a 1,600-year-old sweet wormwood remedy to isolate life-saving artemisinin.",
      },
      {
        category: "Resources",
        question: "China currently leads the world in manufacturing what key clean-energy technology?",
        options: ["Solar panels and electric-vehicle batteries", "Maple syrup", "Olive oil", "Cocoa beans"],
        correctIndex: 0,
        rationale: "China produces over 75% of the world's solar modules and a majority of lithium-ion batteries driving the energy transition.",
      },
      {
        category: "Sports",
        question: "Which lightning-fast indoor racket sport is China's beloved national pastime, winning the vast majority of Olympic gold medals?",
        options: ["Table tennis (ping-pong)", "Rugby", "Polo", "Curling"],
        correctIndex: 0,
        rationale: "Millions of community tables across parks and schools have made China the undisputed powerhouse of Olympic table tennis.",
      },
    ],
  },
  south_korea: {
    almanac: {
      wildlife: "Asiatic black bears in Jirisan mountains, water deer, red-crowned cranes wintering near the DMZ, and Jeju sea haenyeo marine reefs.",
      sports: "Archery (Olympic powerhouse!), taekwondo (born in Korea), baseball, football (Son Heung-min), and global esports.",
      famousPeople: "King Sejong the Great (Hangul), Bong Joon-ho (Oscar-winning director), Kim Yuna (figure skater), BTS, Son Heung-min.",
      resources: "Global semiconductor memory chips, electric batteries, shipbuilding, automobiles, robotics, and cultural exports (K-pop & cinema).",
      foodAndCulture: "Kimchi fermentation, bibimbap, hanbok traditional dress, energetic night markets, and centuries-old celadon pottery.",
    },
    extraQuestions: [
      {
        category: "Sports",
        question: "Which Olympic martial art featuring high dynamic kicks was developed in Korea?",
        options: ["Taekwondo", "Capoeira", "Fencing", "Sumo"],
        correctIndex: 0,
        rationale: "Taekwondo ('the way of foot and fist') became an official Olympic sport in 2000 and is practiced in over 200 countries.",
      },
      {
        category: "Resources",
        question: "With few raw minerals, South Korea built one of the world's most advanced economies around which vital high-tech exports?",
        options: ["Semiconductor chips, batteries, ships, and electronics", "Crude oil and diamonds", "Coffee and cocoa", "Timber and wool"],
        correctIndex: 0,
        rationale: "Investing heavily in education and R&D turned South Korea into a global leader in memory chips, displays, and shipbuilding.",
      },
      {
        category: "Sports",
        question: "In which precision Olympic target sport has South Korea won more gold medals than every other country combined?",
        options: ["Archery", "Shot put", "Ski jumping", "Rowing"],
        correctIndex: 0,
        rationale: "Drawing on centuries of traditional Korean bowmanship, South Korea's archers have dominated the Olympics since 1984.",
      },
    ],
  },
  thailand: {
    almanac: {
      wildlife: "Asian elephants (national animal), clouded leopards, hornbills, whale sharks in the Andaman Sea, and the tiny bumblebee bat (world's smallest mammal!).",
      sports: "Muay Thai (traditional Thai boxing), sepak takraw (acrobatic rattan-ball kick volleyball!), football, and badminton.",
      famousPeople: "King Chulalongkorn (modernizer of Siam), Lisa (global pop star), Tony Jaa, Ratchanok Intanon (world badminton champion).",
      resources: "World's top natural rubber exporter, fragrant jasmine rice, electronics & automotive assembly, tropical fruit, and coastal tourism.",
      foodAndCulture: "Pad Thai, green curry, floating river markets, glowing Yi Peng sky-lantern festivals, and intricate gilded temple roofs.",
    },
    extraQuestions: [
      {
        category: "Wildlife",
        question: "Discovered in western Thailand's limestone caves, which creature holds the title of the world's smallest mammal by body length?",
        options: ["Kitti's hog-nosed (bumblebee) bat", "Pygmy elephant", "Red panda", "Meerkat"],
        correctIndex: 0,
        rationale: "Weighing about as much as a dime, Thailand's bumblebee bat is roughly 1.2 inches long!",
      },
      {
        category: "Sports",
        question: "Which traditional Thai martial art is known as 'the art of eight limbs' for using fists, elbows, knees, and shins?",
        options: ["Muay Thai", "Kendo", "Curling", "Polo"],
        correctIndex: 0,
        rationale: "Muay Thai is Thailand's national sport with centuries of heritage, ceremonial music, and global popularity.",
      },
      {
        category: "Resources",
        question: "Thailand is the world's leading exporter of which natural tree sap used to make tires and medical gloves?",
        options: ["Natural rubber", "Maple syrup", "Olive oil", "Cork"],
        correctIndex: 0,
        rationale: "Southern Thailand's tropical rubber plantations supply more natural rubber than any other nation on Earth.",
      },
    ],
  },
  australia: {
    almanac: {
      wildlife: "Kangaroos, koalas, wombats, egg-laying platypuses and echidnas, kookaburras, and Great Barrier Reef sea turtles.",
      sports: "Australian Rules Football (AFL), cricket, swimming (Olympic juggernaut!), rugby, tennis (Australian Open), and surfing.",
      famousPeople: "Cathy Freeman (Olympic sprinter), Howard Florey (penicillin co-developer), Steve Irwin, Eddie Mabo, Cate Blanchett.",
      resources: "World's #1 exporter of iron ore and lithium (key for EV batteries!), wool, wheat, solar power, and ocean science.",
      foodAndCulture: "Beach surf culture, Indigenous Dreamtime dot art, flat white coffee, outdoor barbies, and vast red-desert Outback skies.",
    },
    extraQuestions: [
      {
        category: "Wildlife",
        question: "Which bizarre Australian mammal has a duck-like bill, webbed feet, and lays eggs instead of giving live birth?",
        options: ["Platypus", "Koala", "Wombat", "Dingo"],
        correctIndex: 0,
        rationale: "The platypus and echidna are Earth's only living monotremes — egg-laying mammals native to Australia and New Guinea!",
      },
      {
        category: "Resources",
        question: "Australia is the world's top supplier of which lightweight metal critical for modern electric-car and smartphone batteries?",
        options: ["Lithium", "Mercury", "Platinum", "Tin"],
        correctIndex: 0,
        rationale: "Western Australia's hard-rock mines supply roughly half of the world's raw lithium.",
      },
      {
        category: "Famous People",
        question: "Which Australian-born scientist led the Oxford team that turned Alexander Fleming's mold into life-saving penicillin?",
        options: ["Howard Florey", "Isaac Newton", "Louis Pasteur", "Galileo Galilei"],
        correctIndex: 0,
        rationale: "Adelaide-born Howard Florey shared the 1945 Nobel Prize in Medicine for purifying and mass-producing penicillin.",
      },
    ],
  },
  usa: {
    almanac: {
      wildlife: "Bald eagles, American bison on the Great Plains, grizzly bears in Alaska, Florida manatees, and giant sequoia forests.",
      sports: "American football, basketball, baseball, ice hockey, track & field, and skateboarding (born in California).",
      famousPeople: "Katherine Johnson (NASA), Martin Luther King Jr., Wright brothers, Thomas Edison, Maya Angelou, Serena Williams.",
      resources: "Vast Midwest farmland (corn, soy, wheat), technology & AI software, aerospace, energy, cinema, and world-leading research universities.",
      foodAndCulture: "Jazz, blues, hip-hop, rock & roll, National Parks, Thanksgiving, and rich immigrant culinary traditions coast to coast.",
    },
    extraQuestions: [
      {
        category: "Famous People",
        question: "Which brilliant American mathematician verified the orbital flight paths that carried John Glenn and Apollo 11 safely through space?",
        options: ["Katherine Johnson", "Ada Lovelace", "Marie Curie", "Rosalind Franklin"],
        correctIndex: 0,
        rationale: "NASA's Katherine Johnson calculated critical orbital mechanics trajectories by hand and checked early IBM computer numbers.",
      },
      {
        category: "Wildlife",
        question: "Which giant shaggy mammal once roamed the American Great Plains in tens of millions and was saved from extinction in Yellowstone?",
        options: ["American bison", "African elephant", "Yak", "Water buffalo"],
        correctIndex: 0,
        rationale: "Yellowstone protected the last tiny wild herd of American bison in the late 1800s, helping the species rebound to hundreds of thousands.",
      },
      {
        category: "Resources",
        question: "Which pioneering conservation idea began in the United States in 1872 with Yellowstone?",
        options: ["The world's first national park", "The first subway train", "The first wind farm", "The first canal"],
        correctIndex: 0,
        rationale: "Yellowstone National Park (1872) inspired over 100 countries worldwide to protect wilderness parks for all citizens.",
      },
    ],
  },
  canada: {
    almanac: {
      wildlife: "Beavers (national animal), polar bears in Churchill, moose, killer whales (orcas) off Vancouver Island, and Canada geese.",
      sports: "Ice hockey (winter national sport), lacrosse (summer national sport, Indigenous origin!), curling, and basketball (invented by Canadian James Naismith!).",
      famousPeople: "Frederick Banting (insulin), Terry Fox, James Naismith (basketball inventor), Margaret Atwood, Wayne Gretzky, Roberta Bondar.",
      resources: "Hydroelectricity, potash (world's #1), timber, wheat, maple syrup (~70% of global supply), aerospace robotics (Canadarm), and AI research.",
      foodAndCulture: "Maple syrup, poutine, Indigenous Inuit & First Nations art, multicultural cities, and cozy winter carnivals.",
    },
    extraQuestions: [
      {
        category: "Sports",
        question: "Alongside ice hockey, which fast-paced stick-and-ball game created by Indigenous peoples is Canada's official summer national sport?",
        options: ["Lacrosse", "Cricket", "Golf", "Polo"],
        correctIndex: 0,
        rationale: "First Nations peoples played lacrosse for centuries before Canada named it its official summer national sport.",
      },
      {
        category: "Famous People",
        question: "Which Canadian physician co-discovered insulin in Toronto in 1921 and sold the patent for $1 so everyone could afford it?",
        options: ["Frederick Banting", "Edward Jenner", "Louis Pasteur", "Alexander Fleming"],
        correctIndex: 0,
        rationale: "Frederick Banting and Charles Best transformed type 1 diabetes from a fatal diagnosis into a treatable condition.",
      },
      {
        category: "Wildlife",
        question: "Which industrious dam-building mammal is Canada's official national animal (and appears on the Canadian nickel)?",
        options: ["The beaver", "The kangaroo", "The giant panda", "The koala"],
        correctIndex: 0,
        rationale: "Beavers create vital freshwater wetlands across Canada's boreal forests and shaped early Canadian trade history.",
      },
    ],
  },
  mexico: {
    almanac: {
      wildlife: "Jaguars, millions of migrating monarch butterflies, smiling pink axolotls (unique to Xochimilco!), golden eagles, and gray whales.",
      sports: "Football (soccer — hosted 2 World Cups & co-hosting 2026!), lucha libre wrestling, boxing, and ancient ulama ballgame.",
      famousPeople: "Frida Kahlo (painter), Sor Juana Inés de la Cruz (scholar), Mario Molina (Nobel ozone-layer chemist), Octavio Paz.",
      resources: "World's #1 silver producer, avocados, tomatoes, coffee, advanced automotive & aerospace manufacturing, and rich cultural heritage.",
      foodAndCulture: "UNESCO-recognized cuisine (tacos, mole, tamales), Día de los Muertos marigolds, mariachi music, and colorful folk art.",
    },
    extraQuestions: [
      {
        category: "Wildlife",
        question: "Which adorable regenerating salamander lives naturally only in the ancient lake canals of Xochimilco near Mexico City?",
        options: ["Axolotl", "Komodo dragon", "Platypus", "Puffin"],
        correctIndex: 0,
        rationale: "The axolotl can regrow lost limbs and even parts of its heart — making it a superstar of both Mexican culture and biology!",
      },
      {
        category: "Famous People",
        question: "Which Mexican chemist won the 1995 Nobel Prize for discovering how CFC sprays damaged Earth's protective ozone layer?",
        options: ["Mario Molina", "Dmitri Mendeleev", "Alfred Nobel", "Antoine Lavoisier"],
        correctIndex: 0,
        rationale: "Mario Molina's warning led directly to the 1987 Montreal Protocol, healing Earth's ozone layer.",
      },
      {
        category: "Resources",
        question: "For centuries, Mexico has been the world's leading producer of which gleaming precious metal?",
        options: ["Silver", "Platinum", "Titanium", "Uranium"],
        correctIndex: 0,
        rationale: "Historic mines from Zacatecas to Guanajuato still make Mexico the #1 silver-producing nation on Earth.",
      },
    ],
  },
  brazil: {
    almanac: {
      wildlife: "Jaguars, pink Amazon river dolphins, toucans, scarlet macaws, capybaras, sloths, and golden lion tamarins.",
      sports: "Football (5-time World Cup record holder!), beach volleyball, capoeira (Afro-Brazilian martial-art dance), and Formula 1 (Ayrton Senna).",
      famousPeople: "Pelé, Marta (football legend), Ayrton Senna, Oscar Niemeyer (architect), Alberto Santos-Dumont (aviation pioneer).",
      resources: "World's #1 coffee, orange juice, and sugarcane exporter, vast iron ore, hydroelectric & biofuel energy, and Embraer jets.",
      foodAndCulture: "Samba and bossa nova music, Rio Carnival, feijoada black-bean stew, pão de queijo cheese bread, and warm beach culture.",
    },
    extraQuestions: [
      {
        category: "Sports",
        question: "Brazil holds the all-time men's FIFA World Cup record with how many championship trophies?",
        options: ["Five", "Two", "One", "Eight"],
        correctIndex: 0,
        rationale: "Led across eras by legends like Pelé, Garrincha, and Ronaldo, Brazil has won five World Cup titles (1958, 1962, 1970, 1994, 2002).",
      },
      {
        category: "Resources",
        question: "Brazil has been the world's largest grower of which beloved morning beverage bean for over 150 years?",
        options: ["Coffee", "Tea leaves", "Olive oil", "Maple sap"],
        correctIndex: 0,
        rationale: "Brazil produces roughly one-third of all coffee brewed around the globe.",
      },
      {
        category: "Wildlife",
        question: "Which unique freshwater mammal with a rosy pink hue swims through the flooded forests of Brazil's Amazon River?",
        options: ["Amazon river dolphin (boto)", "Narwhal", "Sea otter", "Walrus"],
        correctIndex: 0,
        rationale: "Amazon river dolphins can even turn their necks side to side to weave gracefully among submerged rainforest tree trunks!",
      },
    ],
  },
  peru: {
    almanac: {
      wildlife: "Llamas, alpacas, wild vicuñas, giant Andean condors, spectacled bears, and dazzling Amazon macaws.",
      sports: "Football (soccer), surfing (ancient coastal reed-board heritage!), volleyball, and Andean mountain trekking.",
      famousPeople: "Mario Vargas Llosa (Nobel novelist), Pedro Paulet (early liquid-fuel rocket pioneer), Chabuca Granda (composer), Sofía Mulánovich (surf champion).",
      resources: "World's #2 copper producer, silver, gold, quinoa & 3,000+ heirloom potato varieties, alpaca wool, and Pacific fisheries.",
      foodAndCulture: "Ceviche, lomo saltado, woven Andean textiles, Inti Raymi sun festival in Cusco, and world-famous culinary innovation.",
    },
    extraQuestions: [
      {
        category: "Resources",
        question: "Peru is one of the world's top two producers of which reddish metal essential for electric wiring and clean-energy grids?",
        options: ["Copper", "Platinum", "Mercury", "Uranium"],
        correctIndex: 0,
        rationale: "Rich Andean mineral belts make Peru the world's #2 copper producer alongside Chile.",
      },
      {
        category: "Wildlife",
        question: "Which giant Andean scavenger with a 10-foot wingspan glides effortlessly on mountain air currents above Peru's Colca Canyon?",
        options: ["Andean condor", "Emperor penguin", "Kiwi", "Puffin"],
        correctIndex: 0,
        rationale: "The Andean condor is one of the largest flying birds on Earth and can soar for hours without flapping its wings.",
      },
      {
        category: "Famous People",
        question: "Which Peruvian engineer from Arequipa designed one of the earliest liquid-propellant rocket engines in the 1890s?",
        options: ["Pedro Paulet", "James Watt", "Nikola Tesla", "Guglielmo Marconi"],
        correctIndex: 0,
        rationale: "Pioneering visionary Pedro Paulet sketched liquid-fueled rocket planes decades before modern spaceflight!",
      },
    ],
  },
};

export function formatPopulationLabel(pop?: number): string {
  if (!pop || pop <= 0) return "Data unavailable";
  if (pop >= 1_000_000_000) {
    return `~${(pop / 1_000_000_000).toFixed(2)} billion`;
  }
  if (pop >= 1_000_000) {
    return `~${(pop / 1_000_000).toFixed(pop >= 100_000_000 ? 0 : 1)} million`;
  }
  if (pop >= 10_000) {
    return `~${Math.round(pop / 1000).toLocaleString("en-US")} thousand`;
  }
  return `~${pop.toLocaleString("en-US")}`;
}

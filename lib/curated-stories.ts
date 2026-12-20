import { isDuplicateStory } from "@/lib/dedup";
import type { StoryCard, TierId } from "@/types/game";

export const CURATED_STORIES: StoryCard[] = [
  // =========================================================================
  // TIER 1: LITTLE EXPLORER (Ages 5–7 / Kindergarten)
  // =========================================================================
  {
    id: "curated-k-pyramid",
    tier: "kindergarten",
    title: "The Giant Pyramid Taller Than 25 Giraffes!",
    image_search_query: "Great Pyramid of Giza",
    era_label: "2560 BCE • Ancient Egypt",
    year: -2560,
    subject_tags: ["Art & Architecture", "Inventions & Engineering"],
    why_it_matters_today:
      "Engineers today still study how the Great Pyramid stayed standing for over 4,500 years—and wet-sand friction tricks even help modern scientists understand how heavy materials slide!",
    hook: "Long ago, builders stacked over two million giant stone blocks without a single crane or truck!",
    story_bullets: [
      "The Great Pyramid of Giza is as tall as about 25 giraffes standing on each other's heads.",
      "Each stone block weighs as much as a big family car—and workers slid them across wet sand using wooden sleds!",
      "When it was brand new, shiny white limestone covered the outside so it sparkled like a giant diamond in the desert sun.",
      "Inside are secret hallways and big stone rooms built for a pharaoh named Khufu.",
    ],
    source_credit: "National Geographic Kids: Everything Ancient Egypt",
    follow_up_prompts: [
      "How did wet sand help move heavy blocks?",
      "Why isn't it shiny white today?",
    ],
    quiz_questions: [
      {
        question: "How did ancient builders make it easier to pull heavy stone sleds across the desert?",
        options: [
          "They poured water on the sand to make it smooth",
          "They used giant helicopters",
          "They rolled the blocks on skateboards",
          "They trained elephants to toss them",
        ],
        correct_index: 0,
        rationale: "Just a splash of water made the sand firm and slippery—kind of like packing wet sand for a sandcastle!",
        location_pin: {
          eligible: true,
          location_name: "Giza, Egypt",
          latitude: 29.9792,
          longitude: 31.1342,
          hint: "Look for sunny northeastern Africa, right where the Nile River meets the sea!",
        },
      },
      {
        question: "What made the Great Pyramid sparkle like a diamond when it was brand new?",
        options: [
          "Smooth white limestone covering the outside",
          "Thousands of glass mirrors",
          "A coat of silver paint",
          "Snow on the desert sand",
        ],
        correct_index: 0,
        rationale: "Polished white limestone blocks made the whole pyramid shine brightly in the Egyptian sun!",
        location_pin: {
          eligible: false,
          location_name: "Giza, Egypt",
          latitude: 29.9792,
          longitude: 31.1342,
          hint: "Northeastern Africa!",
        },
      },
    ],
  },
  {
    id: "curated-k-lascaux",
    tier: "kindergarten",
    title: "The Curious Dog Who Found Ice Age Paintings",
    image_search_query: "Lascaux cave paintings",
    era_label: "1940 • Ice Age Art",
    year: 1940,
    subject_tags: ["Art & Architecture", "Nature & Animals"],
    why_it_matters_today:
      "Lascaux showed the world that storytelling with pictures is one of the oldest human habits—just like drawing in a sketchbook or making movies today!",
    hook: "A playful little dog named Robot chased a rabbit into a hole and uncovered a 17,000-year-old art museum!",
    story_bullets: [
      "Four kids went exploring in the woods of France when their dog sniffed out a tiny tunnel under a fallen tree.",
      "When the kids crawled inside with a lantern, they gasped—the cave walls were covered in giant painted horses, bulls, and deer!",
      "Ice Age artists painted them by candlelight using red dirt, yellow clay, and black charcoal.",
      "Some artists even blew paint through hollow bird bones like tiny spray-paint straws!",
    ],
    source_credit: "French Ministry of Culture • Lascaux Cave Archive",
    follow_up_prompts: [
      "Can people still walk inside that cave today?",
      "Why did they paint animals on the walls?",
    ],
    quiz_questions: [
      {
        question: "Who led four kids to the secret tunnel filled with ancient cave paintings?",
        options: [
          "A curious dog named Robot",
          "A talking parrot",
          "A sleepy mountain goat",
          "A stray circus pony",
        ],
        correct_index: 0,
        rationale: "Robot the dog squeezed into a hole left by an uprooted tree and accidentally discovered one of the world's greatest art caves!",
        location_pin: {
          eligible: true,
          location_name: "Lascaux, France",
          latitude: 45.0539,
          longitude: 1.1681,
          hint: "Tap on Europe—specifically France, in western Europe!",
        },
      },
    ],
  },
  {
    id: "curated-k-trex",
    tier: "kindergarten",
    title: "Meet Sue: The School-Bus-Sized T. Rex!",
    image_search_query: "Sue dinosaur Field Museum",
    era_label: "1990 • Dinosaur Discovery",
    year: 1990,
    subject_tags: ["Science & Medicine", "Nature & Animals"],
    why_it_matters_today:
      "Because Sue's skeleton is so complete, scientists still scan its bones with hospital CT machines to learn how ancient animals grew, healed, and moved.",
    hook: "One foggy morning, a fossil hunter spotted three giant bones poking out of a cliff—and found the biggest T. rex ever!",
    story_bullets: [
      "The T. rex skeleton was named 'Sue' after Sue Hendrickson, the explorer who spotted it while waiting for a flat tire to be fixed.",
      "From nose to tail, Sue is as long as a full-sized yellow school bus, with teeth as big as bananas!",
      "Scientists found over 250 of Sue's bones—more than almost any other T. rex ever uncovered.",
      "Even though Sue lived 67 million years ago, scientists can tell from the bones that Sue survived a broken rib and a sore jaw!",
    ],
    source_credit: "The Field Museum, Chicago • SUE the T. rex Guide",
    follow_up_prompts: [
      "How fast could a T. rex run?",
      "Where can you visit Sue's skeleton today?",
    ],
    quiz_questions: [
      {
        question: "How big were Sue the T. rex's teeth?",
        options: [
          "As big as bananas!",
          "Tiny like grains of rice",
          "Flat like pancakes",
          "Shaped like square dice",
        ],
        correct_index: 0,
        rationale: "A T. rex had banana-sized serrated teeth built for crunching right through bone!",
        location_pin: {
          eligible: true,
          location_name: "Faith, South Dakota, USA",
          latitude: 45.0228,
          longitude: -102.036,
          hint: "Tap near the middle-north of North America (the United States)!",
        },
      },
    ],
  },
  {
    id: "curated-k-toys",
    tier: "kindergarten",
    title: "4,500-Year-Old Clay Carts & Toy Monkeys",
    image_search_query: "Mohenjo-daro",
    era_label: "2500 BCE • Indus Valley",
    year: -2500,
    subject_tags: ["Daily Life & Culture", "Inventions & Engineering"],
    why_it_matters_today:
      "Rolling wheels, whistles, and string toys are still in toy boxes today—and Mohenjo-daro's covered street drains inspired the idea of clean city plumbing!",
    hook: "Kids living 4,500 years ago played with miniature wheeled toy carts and climbing clay monkeys!",
    story_bullets: [
      "In the ancient city of Mohenjo-daro, archaeologists dug up tiny baked-clay ox carts with spinning wheels.",
      "They even found a clever clay monkey toy that slid up and down a string when kids tugged it!",
      "Ancient children also rolled smooth clay marbles and blew tiny bird-shaped whistles.",
      "Even thousands of years ago, kids everywhere loved toys that rolled, spun, and made silly noises.",
    ],
    source_credit: "British Museum • Indus Valley Civilization Collection",
    follow_up_prompts: [
      "What else was cool about Mohenjo-daro?",
      "What were the clay toys baked in?",
    ],
    quiz_questions: [
      {
        question: "Which clever toy did kids in ancient Mohenjo-daro play with?",
        options: [
          "A clay monkey that climbed up and down a string",
          "A wind-up plastic robot",
          "A glow-in-the-dark yo-yo",
          "A battery-powered toy train",
        ],
        correct_index: 0,
        rationale: "Ancient craftspeople drilled holes through little clay monkeys so they could zip up and down a piece of string!",
        location_pin: {
          eligible: true,
          location_name: "Mohenjo-daro, Pakistan",
          latitude: 27.3242,
          longitude: 68.1357,
          hint: "Head to South Asia—near Pakistan and northwestern India!",
        },
      },
    ],
  },

  // =========================================================================
  // TIER 2: YOUNG ADVENTURER (Ages 8–12 / Elementary & Middle School)
  // =========================================================================
  {
    id: "curated-e-concrete",
    tier: "explorer",
    title: "The Ancient Roman Concrete That Heals Itself",
    image_search_query: "Pantheon Rome dome",
    era_label: "1st Century CE • Roman Empire",
    year: 80,
    subject_tags: ["Inventions & Engineering", "Art & Architecture"],
    why_it_matters_today:
      "Modern cement production creates around 8% of global CO₂ emissions, so engineers are adapting Rome's self-healing quicklime recipe to build greener bridges and seawalls that last centuries.",
    hook: "Modern concrete crumbles in seawater after a few decades, yet Roman harbors are still standing after 2,000 years!",
    story_bullets: [
      "Roman engineers mixed volcanic ash from near Mount Vesuvius with quicklime and seawater to build massive harbors and the Pantheon dome.",
      "For centuries, scientists thought tiny white chalky specks inside Roman concrete were just sloppy mixing.",
      "In 2023, MIT researchers realized those 'lime clasts' are actually a superpower: when rainwater seeps into a crack, the lime dissolves and recrystallizes, sealing the crack shut!",
      "Incredibly, ocean waves actually make Roman sea walls stronger over time instead of weaker.",
    ],
    source_credit: "MIT News & Science Advances (2023) • Ancient Roman Concrete",
    follow_up_prompts: [
      "Can we make modern buildings with this recipe?",
      "How big is the Pantheon's unreinforced dome?",
    ],
    quiz_questions: [
      {
        question: "What secret ingredient helps 2,000-year-old Roman concrete repair its own cracks?",
        options: [
          "Tiny pockets of quicklime that recrystallize when water enters",
          "Melted iron nails hidden inside the walls",
          "Tree sap harvested from mountain pines",
          "Compressed layers of crushed seashells",
        ],
        correct_index: 0,
        rationale: "Those tiny lime chunks react with water entering a crack and turn into fresh rock-hard minerals that glue the concrete back together!",
        location_pin: {
          eligible: true,
          location_name: "Pozzuoli, Italy",
          latitude: 40.8224,
          longitude: 14.1228,
          hint: "Look for the boot-shaped peninsula in southern Europe, right on the Mediterranean coast.",
        },
      },
    ],
  },
  {
    id: "curated-e-wayfinders",
    tier: "explorer",
    title: "Polynesian Wayfinders: Crossing an Ocean Without a Compass",
    image_search_query: "Hokulea voyaging canoe",
    era_label: "1000 CE • Pacific Voyaging",
    year: 1000,
    subject_tags: ["Exploration & Voyages", "Science & Medicine"],
    why_it_matters_today:
      "Traditional wayfinding is actively taught across Hawaii and Polynesia today, inspiring modern ocean conservation voyages and celestial navigation schools.",
    hook: "Centuries before GPS, Polynesian navigators sailed thousands of miles across the open Pacific using stars, ocean swells, and seabirds.",
    story_bullets: [
      "Aboard sleek double-hulled voyaging canoes, master navigators memorized 'star compasses' tracking where over 150 stars rose and set.",
      "When clouds hid the night sky, wayfinders lay flat on the canoe hull to feel subtle rhythms of ocean swells bouncing off distant islands.",
      "Spotting a fairy tern flying home at dusk meant land was within about 30 miles—even before the island appeared over the horizon.",
      "Using pure observation, wayfinders connected a vast ocean triangle stretching from Hawaii to Aotearoa (New Zealand) to Rapa Nui.",
    ],
    source_credit: "Polynesian Voyaging Society • Hōkūleʻa Wayfinding Archives",
    follow_up_prompts: [
      "What happened when Hōkūleʻa tested this in 1976?",
      "How did they read wave patterns?",
    ],
    quiz_questions: [
      {
        question: "How could a Polynesian navigator sense a distant island on a cloudy night?",
        options: [
          "By feeling how ocean swells bounced off the island through the canoe hull",
          "By dropping an iron compass into a bowl of rainwater",
          "By listening for echoes from brass bells",
          "By trailing a giant magnet behind the boat",
        ],
        correct_index: 0,
        rationale: "Islands bend and reflect ocean swells like pebbles in a pond, and trained navigators could literally feel those ripples beneath their canoe!",
        location_pin: {
          eligible: true,
          location_name: "Raiatea, French Polynesia",
          latitude: -16.8266,
          longitude: -151.448,
          hint: "Aim out into the central South Pacific Ocean—a famous hub of Polynesian voyaging!",
        },
      },
    ],
  },
  {
    id: "curated-e-machupicchu",
    tier: "explorer",
    title: "Machu Picchu's Earthquake-Proof Puzzle Stones",
    image_search_query: "Machu Picchu",
    era_label: "1450 CE • Inca Empire",
    year: 1450,
    subject_tags: ["Inventions & Engineering", "Art & Architecture"],
    why_it_matters_today:
      "Modern seismic engineers study mortar-free flexible joints just like Inca walls when designing earthquake-resilient buildings in fault-zone cities.",
    hook: "Inca masons carved giant granite boulders so tightly together that you can't slip a credit card between them—with zero mortar!",
    story_bullets: [
      "Built high on an Andes mountain ridge, Machu Picchu sits directly on top of two active geological fault lines.",
      "Instead of gluing stones with cement, Inca builders shaped interlocking puzzle-piece walls called 'ashlar' masonry.",
      "During an earthquake, the stones bounce and dance slightly, then drop straight back into place without collapsing.",
      "Even better, the builders constructed hidden underground stone drains so heavy mountain rainstorms never wash the citadel away.",
    ],
    source_credit: "Smithsonian Magazine • Inca Engineering Marvels",
    follow_up_prompts: [
      "How did they carve granite without steel tools?",
      "Why did they build on top of a fault line?",
    ],
    quiz_questions: [
      {
        question: "Why do Machu Picchu's mortar-free walls survive big earthquakes so well?",
        options: [
          "The interlocking stones jiggle slightly and settle right back into place",
          "They are bolted together with bronze springs",
          "The walls are hollow and filled with mountain wool",
          "They float on giant wooden rafts",
        ],
        correct_index: 0,
        rationale: "Rigid cement cracks during quakes, whereas precision-fitted Inca stones absorb the shaking and lock right back together!",
        location_pin: {
          eligible: true,
          location_name: "Machu Picchu, Peru",
          latitude: -13.1631,
          longitude: -72.545,
          hint: "Head to the towering Andes Mountains along the western side of South America.",
        },
      },
    ],
  },
  {
    id: "curated-e-zhenghe",
    tier: "explorer",
    title: "Zheng He's Giant Treasure Fleet & the Royal Giraffe",
    image_search_query: "Zheng He treasure ship",
    era_label: "1414 CE • Ming Dynasty",
    year: 1414,
    subject_tags: ["Exploration & Voyages", "Trade & Commerce"],
    why_it_matters_today:
      "Watertight hull bulkheads—pioneered in Chinese shipbuilding centuries before Europe adopted them—became a standard safety design on nearly every modern ocean ship.",
    hook: "Decades before Columbus crossed the Atlantic, Admiral Zheng He sailed a wooden mega-fleet across the Indian Ocean—and brought back a giraffe!",
    story_bullets: [
      "Launched from Nanjing, Zheng He's expeditions included hundreds of ships and nearly 28,000 sailors, mapmakers, doctors, and translators.",
      "The largest 'treasure ships' were floating wooden cities with watertight compartments so a single leak wouldn't sink the vessel.",
      "Along East Africa and the Indian Ocean, the fleet traded silk and porcelain for spices, ivory, ostriches, and zebras.",
      "When envoys from Bengal gifted a giraffe from East Africa, the Ming court celebrated it as a mythical 'qilin'—a lucky omen of peace!",
    ],
    source_credit: "National Geographic History • The Voyages of Zheng He",
    follow_up_prompts: [
      "Why did China eventually stop the treasure voyages?",
      "How did watertight hull compartments work?",
    ],
    quiz_questions: [
      {
        question: "What mythical creature did the Ming court believe the gifted giraffe resembled?",
        options: [
          "A qilin, a gentle symbol of peace and good fortune",
          "A fire-breathing sea serpent",
          "A winged mountain tiger",
          "A golden phoenix",
        ],
        correct_index: 0,
        rationale: "Because giraffes were gentle, tall, and had patterned coats, Ming scholars marveled at them as living qilins!",
        location_pin: {
          eligible: true,
          location_name: "Nanjing, China",
          latitude: 32.0603,
          longitude: 118.7969,
          hint: "Look toward eastern China, near the Yangtze River where the mega-fleet was built.",
        },
      },
    ],
  },

  // =========================================================================
  // TIER 3: EVERYDAY CURIOUS (Teens & General Adults)
  // =========================================================================
  {
    id: "curated-c-marathon",
    tier: "curious",
    title: "The Chaotic 1904 Olympic Marathon",
    image_search_query: "1904 Summer Olympics marathon",
    era_label: "1904 • St. Louis Olympics",
    year: 1904,
    subject_tags: ["Daily Life & Culture", "Science & Medicine"],
    why_it_matters_today:
      "The 1904 debacle helped dismantle dangerous myths about 'purposeful dehydration' and pushed modern sports medicine toward structured aid stations, hydration science, and fair course officiating.",
    hook: "With only one water stop, dusty roads, wild dogs, and a runner hitching a car ride, the 1904 Olympic marathon was pure slapstick chaos.",
    story_bullets: [
      "Organizers scheduled the 24.85-mile race in 90°F heat on unpaved roads—and intentionally provided just ONE water well at mile 11 to 'study dehydration.'",
      "Fred Lorz cramped up at mile 9, hitched a ride in a car for 11 miles, hopped out near the finish line, and jokingly posed for winner photos before confessing.",
      "Cuban postman Félix Carvajal ran in cut-off street trousers, paused to snack on orchard apples, got a stomachache, took a nap—and still finished fourth!",
      "Eventual gold medalist Thomas Hicks had to be practically carried across the line by his trainers after being fed brandy and egg whites mid-race.",
    ],
    source_credit: "Smithsonian Magazine • 'The 1904 Olympic Marathon May Have Been the Strangest Ever'",
    follow_up_prompts: [
      "Wait—why did they think withholding water was good science?",
      "What happened to Félix Carvajal after the race?",
    ],
    quiz_questions: [
      {
        question: "Why did Fred Lorz get disqualified after crossing the 1904 Olympic marathon finish line first?",
        options: [
          "He rode 11 miles of the course in a passing car",
          "He borrowed a bicycle from a spectator",
          "He started running an hour early by mistake",
          "He ran the course in the opposite direction",
        ],
        correct_index: 0,
        rationale: "Lorz caught a lift after cramping up, waved to crowds from the car, and jogged the final miles as a prank before admitting it!",
        location_pin: {
          eligible: true,
          location_name: "St. Louis, Missouri, USA",
          latitude: 38.627,
          longitude: -90.1994,
          hint: "Hosted alongside the 1904 World's Fair along the Mississippi River in the American Midwest.",
        },
      },
    ],
  },
  {
    id: "curated-c-emuwar",
    tier: "curious",
    title: "The Great Emu War of 1932",
    image_search_query: "Emu War Australia",
    era_label: "1932 • Interwar Australia",
    year: 1932,
    subject_tags: ["Nature & Animals", "Turning Points & Mysteries"],
    why_it_matters_today:
      "Western Australia's 1,100-kilometer State Barrier Fence—expanded after the Emu War failed—still shapes wildlife conservation and agricultural land-use policy across the Outback today.",
    hook: "When 20,000 hungry emus marched onto wheat farms, the Australian military deployed machine guns—and the flightless birds still won.",
    story_bullets: [
      "After WWI, thousands of demobilized soldiers farmed wheat in Western Australia—right along the annual migration route of giant, 6-foot-tall emus.",
      "When fences failed, the Defense Minister sent Royal Australian Artillery soldiers armed with two Lewis machine guns and 10,000 rounds of ammo.",
      "The emus proved shockingly tactical: the moment a gun fired, flocks splintered into dozens of tiny fast-moving groups sprinting up to 30 mph.",
      "After a month, the military withdrew; the commander famously remarked that if they had a division with the bullet-carrying capacity of those birds, it could face any army in the world.",
    ],
    source_credit: "National Archives of Australia & The Sunday Herald (1932)",
    follow_up_prompts: [
      "How did farmers eventually solve the emu problem?",
      "Did any emus actually charge a truck?",
    ],
    quiz_questions: [
      {
        question: "What made the emus so surprisingly difficult for the artillery crew to stop?",
        options: [
          "They scattered into small, fast-moving groups as soon as firing began",
          "They flew over the soldiers' barricades at night",
          "They stole the soldiers' ration crates",
          "They only came out during heavy thunderstorms",
        ],
        correct_index: 0,
        rationale: "Breaking into tiny, agile squads racing over bumpy scrubland made mounted machine guns almost useless against them!",
        location_pin: {
          eligible: true,
          location_name: "Campion, Western Australia",
          latitude: -31.0281,
          longitude: 118.3689,
          hint: "Head to the wheatbelt region of southwestern Australia, east of Perth.",
        },
      },
    ],
  },
  {
    id: "curated-c-potato",
    tier: "curious",
    title: "Frederick the Great's Reverse-Psychology Potato Trick",
    image_search_query: "Frederick the Great potato",
    era_label: "1756 • Kingdom of Prussia",
    year: 1756,
    subject_tags: ["Daily Life & Culture", "Empires & Politics"],
    why_it_matters_today:
      "Once Europeans embraced the calorie-dense potato, recurring grain famines plunged—helping fuel modern European population growth and turning potatoes into a staple in kitchens worldwide.",
    hook: "When starving peasants refused to eat 'ugly' potatoes, King Frederick planted a royal potato patch—and ordered guards to pretend to fall asleep.",
    story_bullets: [
      "In 18th-century Prussia, grain famines were deadly, but locals distrusted New World potatoes because they grew underground and weren't mentioned in the Bible.",
      "Royal decrees ordering people to grow potatoes totally flopped—farmers grumbled that even dogs wouldn't eat them.",
      "So Frederick II flipped the script: he declared potatoes a luxury royal vegetable, planted a guarded field near Berlin, and quietly told the soldiers to be lazy watchmen.",
      "Convinced anything guarded by soldiers must be priceless, locals snuck in at night, 'stole' seed potatoes, and spread them across the entire kingdom!",
    ],
    source_credit: "Charles C. Mann • '1493' & Prussian Royal Archives",
    follow_up_prompts: [
      "Did a French pharmacist pull the exact same trick?",
      "Why do people still leave potatoes on Frederick's grave?",
    ],
    quiz_questions: [
      {
        question: "How did Frederick the Great finally convince skeptical Prussians to plant potatoes?",
        options: [
          "He guarded a royal potato field poorly so people would 'steal' them",
          "He disguised mashed potatoes inside royal wedding cakes",
          "He banned bread across Prussia for an entire winter",
          "He minted silver coins shaped like potatoes",
        ],
        correct_index: 0,
        rationale: "A little reverse psychology turned an unwanted root crop into Prussia's hottest contraband—and helped end famine!",
        location_pin: {
          eligible: true,
          location_name: "Potsdam, Germany",
          latitude: 52.3906,
          longitude: 13.0645,
          hint: "Just southwest of Berlin in northeastern Germany—home to Frederick's Sanssouci Palace.",
        },
      },
    ],
  },
  {
    id: "curated-c-strasbourg",
    tier: "curious",
    title: "The Unstoppable Dancing Plague of 1518",
    image_search_query: "Dancing plague of 1518",
    era_label: "1518 • Holy Roman Empire",
    year: 1518,
    subject_tags: ["Science & Medicine", "Turning Points & Mysteries"],
    why_it_matters_today:
      "Medical historians and psychologists still cite Strasbourg's 1518 outbreak as a landmark case study in how extreme social stress and shared cultural beliefs can trigger real physical symptoms.",
    hook: "One summer afternoon, a woman stepped into a cobblestone street and started dancing—and within a month, hundreds couldn't stop.",
    story_bullets: [
      "In July 1518, Frau Troffea began dancing silently in a narrow street of Strasbourg and kept going for days until she collapsed from exhaustion.",
      "Within a week, dozens of townspeople joined her; by August, city chronicles recorded up to 400 residents dancing nonstop in the scorching heat.",
      "Baffled city councilors tried an unusual 'cure': they hired musicians and built a wooden stage, believing dancers would shake the fever out faster.",
      "The music only made it spread—until authorities hauled dancers to a mountain shrine. Modern historians point to mass psychogenic stress during a brutal famine.",
    ],
    source_credit: "John Waller • 'A Time to Dance, a Time to Die' (Strasbourg Municipal Chronicles)",
    follow_up_prompts: [
      "Wait—could moldy rye bread have caused it?",
      "Were there other dancing outbreaks in Europe?",
    ],
    quiz_questions: [
      {
        question: "How did Strasbourg's city council initially try to cure the 1518 dancing outbreak?",
        options: [
          "By hiring musicians and building a stage so people could 'dance it out'",
          "By flooding the main square with ice-cold river water",
          "By banning shoes inside the city walls",
          "By locking all musicians in the town tower",
        ],
        correct_index: 0,
        rationale: "Physicians diagnosed 'hot blood' and prescribed more dancing—which predictably backfired and drew even bigger crowds!",
        location_pin: {
          eligible: true,
          location_name: "Strasbourg, France",
          latitude: 48.5734,
          longitude: 7.7521,
          hint: "Situated right on the Rhine River border between eastern France and southwestern Germany.",
        },
      },
    ],
  },

  // =========================================================================
  // TIER 4: DEEP DIVER (Highly Curious Adults)
  // =========================================================================
  {
    id: "curated-d-antikythera",
    tier: "deep_diver",
    title: "The Antikythera Mechanism: A 2,100-Year-Old Analog Computer",
    image_search_query: "Antikythera mechanism",
    era_label: "c. 100 BCE • Hellenistic Greece",
    year: -100,
    subject_tags: ["Inventions & Engineering", "Science & Medicine"],
    why_it_matters_today:
      "The Antikythera Mechanism shattered linear assumptions about technological progress and pushed museum conservation to pioneer non-destructive 3D X-ray tomography now used across archaeology.",
    hook: "Sponge divers salvaging a Roman shipwreck hauled up a corroded green lump of bronze that turned out to contain differential-level astronomical gearing.",
    story_bullets: [
      "Recovered in 1901 from a sunken cargo ship off a tiny Aegean island, the shoebox-sized device housed at least 30 precision-cut interlocking bronze gears.",
      "High-resolution X-ray tomography revealed a pin-and-slot epicyclic gear train that accurately modeled the Moon's elliptical orbit and changing apparent speed.",
      "Cranking a hand knob simultaneously predicted solar and lunar eclipses (via the Babylonian Saros cycle), planetary positions, and the four-year Olympic Games cycle.",
      "No surviving European clockwork matched its mechanical complexity for another 1,400 years, forcing historians to rewrite assumptions about Hellenistic engineering.",
    ],
    source_credit: "Tony Freeth et al., Nature & Scientific Reports • Antikythera Mechanism Research Project",
    deep_dive: {
      timeline: [
        { year: "c. 150–100 BCE", label: "Precision bronze gear train constructed in the Hellenistic Mediterranean." },
        { year: "c. 70–60 BCE", label: "Roman merchant vessel carrying luxury Greek art sinks off Antikythera." },
        { year: "1901", label: "Greek sponge divers salvage calcified fragments from 45 meters depth." },
        { year: "2005–2021", label: "High-resolution 3D X-ray CT scans decode hidden Greek manuals and epicyclic planetary models." },
      ],
      historical_context:
        "During the late Hellenistic period, Greek astronomy synthesized centuries of Babylonian eclipse records with geometric epicycle models. The shipwreck cargo suggests Roman elites actively collected Greek scientific marvels alongside marble sculpture.",
      competing_interpretations: [
        {
          viewpoint: "Archimedean / Corinthian Tradition",
          argument:
            "Calendar month names on the Metonic dial match Corinthian colonies like Syracuse, linking the device's intellectual lineage to Archimedes's famous mechanical planetariums described by Cicero.",
        },
        {
          viewpoint: "Rhodian Workshop (Hipparchus School)",
          argument:
            "Because the lunar anomaly gear directly encodes Hipparchus's trigonometry and the wreck carried Rhodian amphorae, other scholars place its workshop on Rhodes around 100 BCE.",
        },
      ],
      further_references: [
        "Jo Marchant — 'Decoding the Heavens: A 2,000-Year-Old Computer' (2009)",
        "Tony Freeth et al. — 'A Model of the Cosmos in the Ancient Greek Antikythera Mechanism', Scientific Reports (2021)",
      ],
    },
    follow_up_prompts: [
      "Who likely designed or built the mechanism?",
      "How did X-ray CT scans decode its hidden inscriptions?",
    ],
    quiz_questions: [
      {
        question: "What astronomical irregularity did the Antikythera Mechanism's clever pin-and-slot gear train replicate?",
        options: [
          "The Moon's variable speed along its elliptical orbit",
          "Earth's axial precession over 26,000 years",
          "The rings of Saturn tilting across seasons",
          "Halley's Comet returning every 76 years",
        ],
        correct_index: 0,
        rationale: "By coupling two slightly off-center gears with a sliding pin, Greek artisans mechanically simulated Hipparchus's lunar anomaly!",
        location_pin: {
          eligible: true,
          location_name: "Antikythera Island, Greece",
          latitude: 35.8629,
          longitude: 23.3075,
          hint: "A tiny island perched in the strait between the Peloponnese peninsula and northwestern Crete.",
        },
      },
    ],
  },
  {
    id: "curated-d-bronzeage",
    tier: "deep_diver",
    title: "The Late Bronze Age Systems Collapse",
    image_search_query: "Ugarit cuneiform tablet",
    era_label: "c. 1185 BCE • Eastern Mediterranean",
    year: -1185,
    subject_tags: ["Empires & Politics", "Trade & Commerce"],
    why_it_matters_today:
      "Economists and climate researchers still analyze the Late Bronze Age collapse as history's earliest warning about fragile global supply chains colliding with multi-year climate shocks—and its aftermath ushered in widespread ironworking.",
    hook: "Within a single lifetime, the hyper-connected empires of the Bronze Age—Mycenae, Hattusa, and Ugarit—unraveled like dominoes.",
    story_bullets: [
      "Around 1200 BCE, Mediterranean kingdoms depended on a fragile long-distance supply chain: bronze required copper from Cyprus and tin shipped all the way from Afghanistan.",
      "Clay tablets pulled straight from the still-warm kiln of Ugarit preserve frantic final pleas from King Ammurapi: 'My father, behold, the enemy's ships came here; my cities were burned.'",
      "Rather than a single invader ('the Sea Peoples'), modern paleoclimate and archaeological evidence points to a 'systems collapse'—a megadrought, earthquake storms, disrupted tin routes, and internal rebellions reinforcing each other.",
      "Writing systems like Mycenaean Linear B vanished completely for centuries, clearing the geopolitical slate for the Iron Age.",
    ],
    source_credit: "Eric H. Cline • '1177 B.C.: The Year Civilization Collapsed' (Princeton University Press)",
    deep_dive: {
      timeline: [
        { year: "c. 1350 BCE", label: "Amarna Letters reveal a tightly interwoven diplomatic network across Egypt, Hatti, and Babylon." },
        { year: "c. 1220–1190 BCE", label: "Pollen and stalagmite records show a severe multi-decade Eastern Mediterranean megadrought." },
        { year: "c. 1185 BCE", label: "Ugarit burns while SOS clay tablets bake in its palace kiln; Hattusa is abandoned." },
        { year: "1177 BCE", label: "Ramesses III repels the Sea Peoples at the Nile Delta, leaving Egypt drained as the Iron Age dawns." },
      ],
      historical_context:
        "Late Bronze Age palace economies functioned like an early globalized network dependent on long-distance maritime trade for copper and tin. That interdependence created unprecedented prosperity—and systemic fragility when multiple shocks hit simultaneously.",
      competing_interpretations: [
        {
          viewpoint: "Systems Collapse (Multi-Factor Cascade)",
          argument:
            "Historians like Eric Cline argue no single cause destroyed these empires; instead, drought, earthquakes, broken tin supply chains, rebellions, and migrations amplified one another into a cascading breakdown.",
        },
        {
          viewpoint: "Military Disruption & Asymmetric Warfare",
          argument:
            "Earlier and revisionist military historians emphasize shifts in infantry tactics—cheaper javelin and sword skirmishers overwhelming expensive chariot aristocracies—alongside coastal raids as the decisive trigger.",
        },
      ],
      further_references: [
        "Eric H. Cline — '1177 B.C.: The Year Civilization Collapsed' (Revised Edition, 2021)",
        "Robert Drews — 'The End of the Bronze Age: Changes in Warfare and the Catastrophe ca. 1200 B.C.'",
      ],
    },
    follow_up_prompts: [
      "Why did Egypt survive when Hittite & Mycenaean states fell?",
      "What made tin supply chains so fragile?",
    ],
    quiz_questions: [
      {
        question: "What eerie primary-source evidence was discovered inside a baking kiln at the ruins of Ugarit?",
        options: [
          "Clay tablets begging allies for help that were baked by the fire destroying the city",
          "A bronze treaty signed by the Sea Peoples",
          "An iron blueprint for new siege towers",
          "A gold ledger tracking missing grain ships",
        ],
        correct_index: 0,
        rationale: "The letters never left the city—the conflagration that destroyed Ugarit literally fired the wet clay tablets, preserving their SOS for 3,200 years.",
        location_pin: {
          eligible: true,
          location_name: "Ugarit (Ras Shamra), Syria",
          latitude: 35.6019,
          longitude: 35.7853,
          hint: "An ancient Levantine port on the northern Syrian Mediterranean coast, just north of modern Latakia.",
        },
      },
    ],
  },
  {
    id: "curated-d-ghostarmy",
    tier: "deep_diver",
    title: "WWII's Ghost Army: Inflatable Tanks & Sonic Deception",
    image_search_query: "Ghost Army inflatable tank",
    era_label: "1944 • European Theater",
    year: 1944,
    subject_tags: ["Conflict & Strategy", "Art & Architecture"],
    why_it_matters_today:
      "Modern military doctrine still studies the Ghost Army's fusion of visual, acoustic, and electronic deception—and several alumni went on to shape postwar American fashion, painting, and graphic design.",
    hook: "A top-secret unit of 1,100 artists, sound engineers, and fashion designers impersonated a 30,000-troop army right under enemy noses.",
    story_bullets: [
      "Officially the 23rd Headquarters Special Troops, the unit recruited painters, set designers (including future fashion icon Bill Blass), and radio actors.",
      "To trick German reconnaissance planes, they inflated rubber Sherman tanks at dusk—then intentionally left faint 'camouflage mistakes' so aerial analysts would believe they'd uncovered a real division.",
      "Half-tracks mounted with 500-pound speakers blasted wire-recorded sounds of bulldozers, tank treads, and cursing soldiers audible 15 miles away.",
      "During Operation Bettenhausen in Luxembourg, they held a 20-mile gap in Patton's line for a full week using nothing but rubber decoys, fake radio chatter, and theatrical bravado.",
    ],
    source_credit: "Rick Beyer & Elizabeth Sayles • 'The Ghost Army of World War II' (U.S. National WWII Museum)",
    deep_dive: {
      timeline: [
        { year: "Jan 1944", label: "U.S. Army activates the 23rd Headquarters Special Troops, recruiting art-school students and sound engineers." },
        { year: "Jun 1944", label: "Unit lands in Normandy days after D-Day and stages its first inflatable artillery decoys." },
        { year: "Sep 1944", label: "Operation Bettenhausen holds a 20-mile gap in Patton's Luxembourg line for a week using theatrical deception." },
        { year: "Mar 1945", label: "Operation Viersen draws German reserves away from the real Rhine crossing; unit stays classified until 1996." },
      ],
      historical_context:
        "Inspired by British deception successes in North Africa (Operation Bertram at El Alamein), Allied commanders recognized that modern aerial reconnaissance and signals intelligence could be turned into force multipliers when fed carefully staged illusions.",
      competing_interpretations: [
        {
          viewpoint: "High-Impact Tactical Force Multiplier",
          argument:
            "Declassified U.S. Army after-action reports and unit historians estimate the Ghost Army's 20+ deceptions saved 15,000–30,000 Allied lives by pinning down German divisions away from real assaults.",
        },
        {
          viewpoint: "Skeptical Intelligence Assessment",
          argument:
            "Some military analysts note that late-war German reconnaissance was already severely degraded by Allied air superiority, making it hard to isolate how much German inaction stemmed from deception versus fuel and manpower shortages.",
        },
      ],
      further_references: [
        "Rick Beyer & Elizabeth Sayles — 'The Ghost Army of World War II' (Princeton Architectural Press)",
        "U.S. Army Center of Military History — 'Official History of the 23rd Headquarters Special Troops' (Declassified 1996)",
      ],
    },
    follow_up_prompts: [
      "How did radio operators fake specific human Morse code 'fists'?",
      "When was the Ghost Army finally declassified?",
    ],
    quiz_questions: [
      {
        question: "Why did the Ghost Army deliberately leave slight flaws in how they camouflaged their inflatable tanks?",
        options: [
          "So enemy aerial analysts would feel clever 'spotting' them and trust the bait",
          "Because they ran out of netting after D-Day",
          "To help Allied bombers avoid hitting the decoys",
          "Because the rubber tanks overheated under tight tarps",
        ],
        correct_index: 0,
        rationale: "Perfectly hidden decoys don't fool anyone—slightly imperfect camouflage convinced German intelligence they had caught a real armored build-up!",
        location_pin: {
          eligible: true,
          location_name: "Luxembourg City, Luxembourg",
          latitude: 49.6116,
          longitude: 6.1319,
          hint: "Tucked right between Belgium, France, and Germany, where the Ghost Army plugged a critical gap in Patton's line.",
        },
      },
    ],
  },
  {
    id: "curated-d-greatstink",
    tier: "deep_diver",
    title: "The Great Stink of 1858 & London's Underground Revolution",
    image_search_query: "Great Stink 1858 London",
    era_label: "1858 • Victorian Era",
    year: 1858,
    subject_tags: ["Inventions & Engineering", "Science & Medicine"],
    why_it_matters_today:
      "Bazalgette's over-engineered brick sewers not only ended London cholera outbreaks—they still carry wastewater beneath central London today and inspired modern municipal sanitation codes worldwide.",
    hook: "A scorching summer turned the River Thames into an open sewer so foul that Parliament soaked its curtains in lime chloride—and finally funded modern sanitation.",
    story_bullets: [
      "Flush toilets had exploded in popularity across Victorian London, ironically routing waste straight from cesspools into the Thames—the city's own drinking-water source.",
      "When a record heatwave hit in July 1858, raw sewage fermented along the riverbanks right outside the newly built Houses of Parliament, halting debates.",
      "Within just 18 days, MPs rushed through £3 million in funding for civil engineer Joseph Bazalgette's visionary intercepting sewer network.",
      "Bazalgette quietly doubled the pipe diameter beyond 1858 population forecasts—a foresight that wiped out London cholera epidemics and still serves millions today.",
    ],
    source_credit: "Stephen Halliday • 'The Great Stink of London' & UK Parliamentary Archives",
    deep_dive: {
      timeline: [
        { year: "1854", label: "Dr. John Snow maps the Broad Street cholera outbreak, linking disease to contaminated water." },
        { year: "Jul 1858", label: "Extreme summer heat turns the sewage-choked Thames into 'The Great Stink' outside Parliament." },
        { year: "Aug 1858", label: "Parliament passes the Metropolis Management Amendment Act in 18 days, funding Joseph Bazalgette's plan." },
        { year: "1865–1875", label: "1,100 miles of street sewers and 82 miles of brick intercepting tunnels transform London public health." },
      ],
      historical_context:
        "Industrial London's population surged past 2.5 million without modern sanitation infrastructure. Ironically, the rapid adoption of Victorian flush toilets worsened river pollution by dumping household cesspools straight into storm drains feeding the Thames.",
      competing_interpretations: [
        {
          viewpoint: "Right Engineering for the Wrong Theory",
          argument:
            "Most medical historians note Parliament acted out of fear of 'miasma' (bad air), not John Snow's germ/waterborne theory—proving that a flawed scientific belief accidentally catalyzed one of history's greatest public-health breakthroughs.",
        },
        {
          viewpoint: "Urban Governance & Political Will Catalyst",
          argument:
            "Political historians emphasize that Bazalgette's plans already existed for years; the real turning point of 1858 was that the stench finally forced wealthy MPs to experience a crisis previously confined to poorer riverside parishes.",
        },
      ],
      further_references: [
        "Stephen Halliday — 'The Great Stink of London: Sir Joseph Bazalgette and the Cleansing of the Victorian Metropolis'",
        "Steven Johnson — 'The Ghost Map: The Story of London's Most Terrifying Epidemic'",
      ],
    },
    follow_up_prompts: [
      "How did John Snow's cholera map change medical thinking?",
      "What did Bazalgette's Thames Embankments also make room for?",
    ],
    quiz_questions: [
      {
        question: "What long-term engineering decision made Joseph Bazalgette's 1858 sewer system still functional over 160 years later?",
        options: [
          "He doubled the planned pipe diameters to prepare for future population growth",
          "He lined every tunnel with imported Roman bronze plates",
          "He powered the pumps entirely with Thames tidal windmills",
          "He built the tunnels above ground along railway viaducts",
        ],
        correct_index: 0,
        rationale: "Bazalgette reasoned 'we're only going to do this once,' and over-sizing the brick tunnels saved London from needing a total rebuild for more than a century!",
        location_pin: {
          eligible: true,
          location_name: "Westminster, London, UK",
          latitude: 51.4995,
          longitude: -0.1248,
          hint: "Right along the tidal bend of the River Thames in southeastern England.",
        },
      },
    ],
  },
];

const CURATED_FOLLOW_UP_ANSWERS: Record<string, Record<string, string>> = {
  "curated-k-pyramid": {
    "How did wet sand help move heavy blocks?":
      "Dry desert sand bunches up in front of a sled like snow in front of a shovel. Adding just the right splash of water made the sand grains stick together smoothly, cutting the pulling effort in half!",
    "Why isn't it shiny white today?":
      "A big earthquake hundreds of years ago loosened many of the smooth white outer stones, and people later recycled them to build new houses and mosques in nearby Cairo!",
  },
  "curated-k-lascaux": {
    "Can people still walk inside that cave today?":
      "The original cave is closed to protect the fragile paintings from warm breath and mold—but artists built an exact full-sized twin cave nearby that visitors can explore!",
    "Why did they paint animals on the walls?":
      "Historians think the cave may have been a special storytelling room where Ice Age families celebrated the animals they admired and passed down hunting wisdom.",
  },
  "curated-k-trex": {
    "How fast could a T. rex run?":
      "Scientists think a grown-up T. rex couldn't actually sprint like a cheetah because its bones were too heavy—instead, it speed-walked at around 12 miles per hour, about as fast as a quick bike ride!",
    "Where can you visit Sue's skeleton today?":
      "Sue has a giant gallery all to themselves at the Field Museum in Chicago, complete with lights that highlight every healed bone scar!",
  },
  "curated-k-toys": {
    "What else was cool about Mohenjo-daro?":
      "It was one of the world's first super-organized cities—nearly every house had its own indoor bathroom connected to covered brick street drains!",
    "What were the clay toys baked in?":
      "Craftspeople shaped soft river clay by hand and baked it inside warm brick ovens called kilns so the toys became hard as terracotta flowerpots.",
  },
  "curated-e-concrete": {
    "Can we make modern buildings with this recipe?":
      "Yes! Engineers are already testing modern 'hot-mixed' lime concrete for seawalls and bridges so they last centuries longer and cut down on carbon-heavy rebuilds.",
    "How big is the Pantheon's unreinforced dome?":
      "It spans 142 feet across—wider than a basketball court is long—and remains the largest unreinforced solid concrete dome on Earth nearly 1,900 years later!",
  },
  "curated-e-wayfinders": {
    "What happened when Hōkūleʻa tested this in 1976?":
      "Master navigator Mau Piailug guided the traditional canoe Hōkūleʻa over 2,400 miles from Hawaii to Tahiti with zero modern instruments, proving ancient voyagers navigated deliberately—not by accident!",
    "How did they read wave patterns?":
      "Wind creates long, steady ocean swells from predictable directions. When a swell hits an island, it refracts around both sides and crosses behind it, creating a distinct 'V' bounce that navigators felt beneath the hull.",
  },
  "curated-e-machupicchu": {
    "How did they carve granite without steel tools?":
      "Inca masons pounded granite blocks with harder river cobbles, wedged wooden pegs soaked in water into cracks to split boulders, and polished joints with wet sand until they fit like puzzle pieces.",
    "Why did they build on top of a fault line?":
      "Fault lines fractured the mountain rock, giving Inca builders a ready-made quarry of manageable granite boulders AND natural mountain springs right on the ridge!",
  },
  "curated-e-zhenghe": {
    "Why did China eventually stop the treasure voyages?":
      "Later Ming emperors shifted funds toward defending northern borders against Mongol raids and expanding the Grand Canal, eventually banning giant ocean-going fleets.",
    "How did watertight hull compartments work?":
      "Chinese shipwrights divided the lower hull into separate sealed wooden chambers inspired by hollow bamboo segments—so if a reef punched a hole in one section, the rest of the ship stayed afloat!",
  },
  "curated-c-marathon": {
    "Wait—why did they think withholding water was good science?":
      "Lead organizer James Sullivan subscribed to a bizarre turn-of-the-century theory called 'purposeful dehydration,' believing athletes performed tougher if denied fluids. Fortunately, the disaster helped kill that myth for good!",
    "What happened to Félix Carvajal after the race?":
      "He became a folk hero back in Cuba—he had funded his trip to St. Louis by running exhibition laps around Havana's main square for tips, and locals celebrated his fourth-place finish for decades.",
  },
  "curated-c-emuwar": {
    "How did farmers eventually solve the emu problem?":
      "Instead of artillery, Western Australia expanded a massive network of 'barrier fences' stretching over 700 miles and offered local bounties, which proved far more effective than machine guns.",
    "Did any emus actually charge a truck?":
      "Yes! Soldiers tried mounting a machine gun in the back of a moving truck to chase a flock, only for the bumpy terrain to throw off the gunner's aim—while one startled emu tangled straight into the steering gear and ran the truck into a fence!",
  },
  "curated-c-potato": {
    "Did a French pharmacist pull the exact same trick?":
      "Yes! Antoine-Augustin Parmentier learned to love potatoes as a prisoner of war in Prussia and later posted daytime guards around a Paris potato plot—with orders to go home at night—making potatoes fashionable across France.",
    "Why do people still leave potatoes on Frederick's grave?":
      "To this day, visitors to Sanssouci Palace in Potsdam place fresh potatoes on Frederick the Great's tombstone as a playful thank-you for keeping Prussia fed!",
  },
  "curated-c-strasbourg": {
    "Wait—could moldy rye bread have caused it?":
      "That's the famous 'ergotism' theory, since ergot fungus causes hallucinations and spasms—but historians note ergot also cuts blood flow to limbs, making days of rhythmic dancing physically impossible. Extreme famine-era stress fits the records much better.",
    "Were there other dancing outbreaks in Europe?":
      "Yes! Several smaller 'St. Vitus's Dance' episodes broke out along the Rhine and Moselle rivers between the 14th and 17th centuries, almost always following floods, plagues, or severe food shortages.",
  },
  "curated-d-antikythera": {
    "Who likely designed or built the mechanism?":
      "While no maker's signature survives, calendar inscriptions point to Corinthian colonies (possibly Syracuse, Archimedes's hometown) and astronomers working in the tradition of Hipparchus of Rhodes.",
    "How did X-ray CT scans decode its hidden inscriptions?":
      "In 2005, an eight-ton custom X-ray scanner named 'BladeRunner' sliced virtually through calcified bronze crusts, revealing over 3,000 tiny engraved Greek characters—essentially an owner's manual etched onto the cover plates!",
  },
  "curated-d-bronzeage": {
    "Why did Egypt survive when Hittite & Mycenaean states fell?":
      "Pharaoh Ramesses III fought off Sea Peoples invasions at the Nile Delta around 1177 BCE and benefited from the Nile's annual flood agriculture—though even Egypt emerged severely weakened and shrank inward.",
    "What made tin supply chains so fragile?":
      "Bronze requires roughly 90% copper and 10% tin, yet major tin deposits lay thousands of miles away in Central Asia and Cornwall. Once maritime raiders and drought disrupted trade hubs like Ugarit, bronze production ground to a halt, accelerating the pivot to local iron ore.",
  },
  "curated-d-ghostarmy": {
    "How did radio operators fake specific human Morse code 'fists'?":
      "Every telegrapher had a recognizable tapping rhythm—called a 'fist.' Ghost Army specialists studied real division radio operators and mimicked their exact cadence and quirks so German signal intelligence couldn't detect the swap.",
    "When was the Ghost Army finally declassified?":
      "Their exploits remained classified for over 40 years—until 1996—because the U.S. Army hoped to reuse similar deception tactics during the Cold War. In 2022, Congress awarded surviving members the Congressional Gold Medal.",
  },
  "curated-d-greatstink": {
    "How did John Snow's cholera map change medical thinking?":
      "Four years earlier, physician John Snow mapped 1854 Soho cholera deaths around the Broad Street water pump, proving cholera spread via contaminated water—not foul air ('miasma'). Ironically, fear of the smell still got the pipes built!",
    "What did Bazalgette's Thames Embankments also make room for?":
      "To house his low-level intercepting sewers along the riverbank, Bazalgette reclaimed 52 acres of mudflats—creating wide riverfront avenues that also hid gas mains, water pipes, and London's earliest District Line Underground tracks.",
  },
};

export function pickCuratedStory(
  tier: TierId,
  excludeTitles: string[] = [],
  preferredSubject?: string
): StoryCard {
  const tierPool = CURATED_STORIES.filter((s) => s.tier === tier);
  const unseenInTier = tierPool.filter(
    (s) => !isDuplicateStory(s.title, s.image_search_query, excludeTitles)
  );
  // If every curated story in this tier was already seen, pull an unseen curated story from another tier
  // (re-tagged to the active tier) before ever repeating a seen fact!
  const unseenGlobal =
    unseenInTier.length > 0
      ? unseenInTier
      : CURATED_STORIES.filter(
          (s) => !isDuplicateStory(s.title, s.image_search_query, excludeTitles)
        ).map((s) => ({ ...s, tier }));
  const candidates = unseenGlobal.length > 0 ? unseenGlobal : tierPool;

  const subjectMatches = preferredSubject
    ? candidates.filter((s) =>
        (s.subject_tags ?? []).some(
          (tag) => tag.toLowerCase() === preferredSubject.toLowerCase()
        )
      )
    : [];

  const finalPool = subjectMatches.length > 0 ? subjectMatches : candidates;
  const chosen =
    finalPool[Math.floor(Math.random() * finalPool.length)] ??
    CURATED_STORIES[0];

  // Return a clone with a fresh instance ID if replayed so React keys stay clean
  return {
    ...chosen,
    id: unseenGlobal.length > 0 ? chosen.id : `${chosen.id}-${Date.now()}`,
  };
}

export function getCuratedFollowUpAnswer(
  story: StoryCard,
  question: string
): string {
  const baseId = story.id.replace(/-\d+$/, "");
  const exact = CURATED_FOLLOW_UP_ANSWERS[baseId]?.[question];
  if (exact) return exact;

  // Friendly, Facts&Maps-branded fallback for custom typed follow-ups when offline
  return `Great curiosity about "${story.title}"! Tap one of the suggested Tell Me More questions above to explore this story further in Facts&Maps, or try your custom question again once you have a live connection.`;
}

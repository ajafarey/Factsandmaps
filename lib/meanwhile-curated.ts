import { parseStoryYear } from "@/lib/interests";
import type { MeanwhileEvent, StoryCard } from "@/types/game";

interface PeriodGroup {
  minYear: number;
  maxYear: number;
  events: MeanwhileEvent[];
}

const CURATED_MEANWHILE_GROUPS: PeriodGroup[] = [
  {
    minYear: -3200,
    maxYear: -1500,
    events: [
      {
        id: "mw-anc-indus",
        title: "Planned Brick Cities of the Indus Valley",
        year_label: "c. 2500 BCE",
        location_name: "Mohenjo-daro, Pakistan",
        region: "Asia",
        latitude: 27.3242,
        longitude: 68.1357,
        summary:
          "Urban planners along the Indus River built grid-pattern brick cities with covered street drains and standardized stone weights.",
        relationship_type: "coincidental",
        relationship_note:
          "Unfolded independently around the same centuries as Old Kingdom Egypt, though distant maritime trade linked the Indus to Mesopotamia.",
        topic_query: "Indus Valley Civilization Mohenjo-daro",
      },
      {
        id: "mw-anc-stonehenge",
        title: "Raising the Giant Sarsen Ring at Stonehenge",
        year_label: "c. 2500 BCE",
        location_name: "Wiltshire, United Kingdom",
        region: "Europe",
        latitude: 51.1789,
        longitude: -1.8262,
        summary:
          "Neolithic builders hauled 25-ton sarsen stones across southern Britain to align a monumental stone circle with the solstices.",
        relationship_type: "coincidental",
        relationship_note:
          "Happened at nearly the same time as pyramid building in Egypt, completely independently with no known contact.",
        topic_query: "Stonehenge Neolithic construction",
      },
      {
        id: "mw-anc-caral",
        title: "Pyramids and Flutes of Caral-Supe",
        year_label: "c. 2600 BCE",
        location_name: "Supe Valley, Peru",
        region: "South America",
        latitude: -10.8936,
        longitude: -77.5203,
        summary:
          "In coastal Peru, the oldest known city in the Americas raised terraced pyramids and sunken plazas without warfare or pottery.",
        relationship_type: "coincidental",
        relationship_note:
          "Developed entirely independently across the Atlantic at the very same era as ancient Egypt and Mesopotamia.",
        topic_query: "Caral-Supe civilization Peru",
      },
      {
        id: "mw-anc-ur",
        title: "Royal Tombs and Cuneiform Ledgers of Ur",
        year_label: "c. 2550 BCE",
        location_name: "Ur, Iraq",
        region: "Middle East",
        latitude: 30.9628,
        longitude: 46.1031,
        summary:
          "Sumerian scribes recorded trade, hymns, and laws in wedge-shaped cuneiform while artisans crafted gold lyres and lapis lazuli jewelry.",
        relationship_type: "connected",
        relationship_note:
          "Part of the wider Fertile Crescent & Near Eastern trade world that exchanged precious stones, timber, and craft techniques.",
        topic_query: "Royal Cemetery at Ur Mesopotamia",
      },
    ],
  },
  {
    minYear: -1499,
    maxYear: 499,
    events: [
      {
        id: "mw-cls-china",
        title: "Seismoscopes and Paper in Han Dynasty China",
        year_label: "c. 105–132 CE",
        location_name: "Luoyang, China",
        region: "Asia",
        latitude: 34.6197,
        longitude: 112.454,
        summary:
          "Court official Cai Lun refined papermaking and polymath Zhang Heng built a bronze dragon vessel that detected distant earthquakes.",
        relationship_type: "connected",
        relationship_note:
          "Connected via the early Silk Road, which moved Chinese silk westward to Rome and Mediterranean glass eastward to China.",
        topic_query: "Han Dynasty inventions Zhang Heng seismoscope",
      },
      {
        id: "mw-cls-teotihuacan",
        title: "Building the Avenue of the Dead at Teotihuacan",
        year_label: "c. 100 CE",
        location_name: "Teotihuacan, Mexico",
        region: "North America",
        latitude: 19.6925,
        longitude: -98.8438,
        summary:
          "Mesoamerican builders laid out a metropolis of over 100,000 people anchored by the colossal Pyramid of the Sun.",
        relationship_type: "coincidental",
        relationship_note:
          "Rose independently in the Americas at the exact same time Rome and Han China reached their peaks.",
        topic_query: "Teotihuacan Pyramid of the Sun",
      },
      {
        id: "mw-cls-aksum",
        title: "The Red Sea Trading Empire of Aksum",
        year_label: "c. 100–300 CE",
        location_name: "Aksum, Ethiopia",
        region: "Africa",
        latitude: 14.131,
        longitude: 38.7206,
        summary:
          "Aksumite merchants minted gold coins and carved towering stone obelisks while connecting East African ivory trade to India and Rome.",
        relationship_type: "connected",
        relationship_note:
          "Directly linked to Roman Egypt and Indian Ocean ports through monsoon maritime trade routes.",
        topic_query: "Kingdom of Aksum Ethiopia trade",
      },
      {
        id: "mw-cls-india",
        title: "The Iron Pillar & Mathematical Innovations of Classical India",
        year_label: "c. 100 BCE – 400 CE",
        location_name: "Delhi / Pataliputra, India",
        region: "Asia",
        latitude: 28.5245,
        longitude: 77.1855,
        summary:
          "Indian astronomers, metallurgists, and Buddhist universities advanced trigonometry, rust-resistant ironwork, and global maritime trade.",
        relationship_type: "connected",
        relationship_note:
          "Indian ports traded spices, cotton, and ideas directly with Mediterranean and East Asian merchants during this period.",
        topic_query: "Iron pillar of Delhi classical India",
      },
    ],
  },
  {
    minYear: 500,
    maxYear: 1599,
    events: [
      {
        id: "mw-med-mali",
        title: "Timbuktu's Manuscripts and the Mali Empire",
        year_label: "14th–16th Century",
        location_name: "Timbuktu, Mali",
        region: "Africa",
        latitude: 16.7666,
        longitude: -3.0026,
        summary:
          "Scholars at Sankore University copied hundreds of thousands of astronomy, law, and poetry manuscripts funded by trans-Saharan gold trade.",
        relationship_type: "connected",
        relationship_note:
          "West African gold flowed into Mediterranean and European mints, shaping Eurasian currency and trade maps.",
        topic_query: "Timbuktu manuscripts Sankore Mali Empire",
      },
      {
        id: "mw-med-tenochtitlan",
        title: "Floating Chinampa Gardens of Tenochtitlan",
        year_label: "c. 1450–1518",
        location_name: "Mexico City, Mexico",
        region: "North America",
        latitude: 19.4326,
        longitude: -99.1332,
        summary:
          "Mexica engineers built fertile artificial island gardens across Lake Texcoco to feed one of the largest cities on Earth.",
        relationship_type: "coincidental",
        relationship_note:
          "Flourished independently across the ocean during the same decades as the European Renaissance and Ming China.",
        topic_query: "Tenochtitlan chinampas Aztec engineering",
      },
      {
        id: "mw-med-korea",
        title: "King Sejong & the Creation of Hangul",
        year_label: "1443–1446",
        location_name: "Seoul, South Korea",
        region: "Asia",
        latitude: 37.5665,
        longitude: 126.978,
        summary:
          "Joseon scholars designed a phonetic alphabet whose letter shapes literally mirror the tongue and mouth positions used to pronounce them.",
        relationship_type: "coincidental",
        relationship_note:
          "Unfolded independently around the same decade Machu Picchu was built in Peru and Gutenberg experimented with printing in Europe.",
        topic_query: "King Sejong creation of Hangul Korea",
      },
      {
        id: "mw-med-ottoman",
        title: "Piri Reis Compiles His World Map",
        year_label: "1513",
        location_name: "Gallipoli / Istanbul, Turkey",
        region: "Middle East",
        latitude: 40.4103,
        longitude: 26.6708,
        summary:
          "Ottoman admiral and cartographer Piri Reis synthesized twenty earlier charts into a richly annotated map showing Europe, Africa, and South America.",
        relationship_type: "connected",
        relationship_note:
          "Part of the rapid 16th-century explosion of Atlantic and Mediterranean cartography sparked by global sea voyages.",
        topic_query: "Piri Reis map 1513 Ottoman cartography",
      },
    ],
  },
  {
    minYear: 1600,
    maxYear: 1899,
    events: [
      {
        id: "mw-em-japan",
        title: "Edo's Booming Woodblock Print & Urban Culture",
        year_label: "18th–19th Century",
        location_name: "Tokyo (Edo), Japan",
        region: "Asia",
        latitude: 35.6762,
        longitude: 139.6503,
        summary:
          "Edo grew into a city of over a million people with vibrant publishing houses, Kabuki theater, and meticulous recycling systems.",
        relationship_type: "coincidental",
        relationship_note:
          "Developed largely independently under Tokugawa seclusion policies until global trade reopened in the 1850s.",
        topic_query: "Edo period Tokyo urban culture ukiyo-e",
      },
      {
        id: "mw-em-cable",
        title: "Laying the First Transatlantic Telegraph Cable",
        year_label: "1858",
        location_name: "Valentia Island, Ireland",
        region: "Europe",
        latitude: 51.9244,
        longitude: -10.3547,
        summary:
          "Engineers unspooled over 2,000 miles of copper wire across the Atlantic floor, shrinking message time between Europe and North America from weeks to minutes.",
        relationship_type: "connected",
        relationship_note:
          "Part of the exact same 1850s Victorian infrastructure wave that drove London's sewer overhaul and global steamship commerce.",
        topic_query: "Transatlantic telegraph cable 1858",
      },
      {
        id: "mw-em-india",
        title: "The Great Trigonometrical Survey of India",
        year_label: "1802–1871",
        location_name: "Dehradun / Kolkata, India",
        region: "Asia",
        latitude: 22.5726,
        longitude: 88.3639,
        summary:
          "Surveyors hauled half-ton brass theodolites across the subcontinent—and mathematician Radhanath Sikdar calculated Mount Everest as Earth's highest peak.",
        relationship_type: "connected",
        relationship_note:
          "Directly tied to British imperial mapping and 19th-century global geodesy.",
        topic_query: "Great Trigonometrical Survey of India Radhanath Sikdar",
      },
      {
        id: "mw-em-brazil",
        title: "Coffee Railroads & Urban Modernization in Brazil",
        year_label: "1854–1888",
        location_name: "Rio de Janeiro, Brazil",
        region: "South America",
        latitude: -22.9068,
        longitude: -43.1729,
        summary:
          "Brazil opened its first steam railway and expanded ports feeding booming European and American coffeehouses.",
        relationship_type: "connected",
        relationship_note:
          "Linked to Victorian Europe and North America through booming Atlantic commodity trade and industrial steam technology.",
        topic_query: "First railway in Brazil 1854 Maua",
      },
    ],
  },
  {
    minYear: 1900,
    maxYear: 2100,
    events: [
      {
        id: "mw-mod-india1919",
        title: "Nonviolent Mass Protests Surge Across India",
        year_label: "1919",
        location_name: "Amritsar, India",
        region: "Asia",
        latitude: 31.634,
        longitude: 74.8723,
        summary:
          "In April 1919, nationwide strikes and the Jallianwala Bagh tragedy galvanized India's independence movement under Mahatma Gandhi.",
        relationship_type: "connected",
        relationship_note:
          "Driven by the exact same post-World War I global upheaval reshaping politics, labor, and empires across the world in 1919.",
        topic_query: "India 1919 Satyagraha independence movement",
      },
      {
        id: "mw-mod-egypt1919",
        title: "Egypt's 1919 Nationwide Revolution",
        year_label: "1919",
        location_name: "Cairo, Egypt",
        region: "Middle East",
        latitude: 30.0444,
        longitude: 31.2357,
        summary:
          "Students, workers, and pioneering women's marches united across Cairo and Alexandria to demand self-rule after WWI.",
        relationship_type: "connected",
        relationship_note:
          "Sparked by postwar self-determination hopes following the 1919 Paris Peace Conference.",
        topic_query: "Egyptian Revolution of 1919 Cairo",
      },
      {
        id: "mw-mod-china1919",
        title: "The May Fourth Movement in Beijing",
        year_label: "1919",
        location_name: "Beijing, China",
        region: "Asia",
        latitude: 39.9042,
        longitude: 116.4074,
        summary:
          "University students marched in Tiananmen Square to protest the Treaty of Versailles and launch a cultural renaissance in modern Chinese literature and science.",
        relationship_type: "connected",
        relationship_note:
          "Directly triggered by postwar treaty negotiations reshaping international borders in 1919.",
        topic_query: "May Fourth Movement 1919 Beijing",
      },
      {
        id: "mw-mod-bauhaus1919",
        title: "The Bauhaus Design School Opens in Weimar",
        year_label: "1919",
        location_name: "Weimar, Germany",
        region: "Europe",
        latitude: 50.9795,
        longitude: 11.3235,
        summary:
          "Architect Walter Gropius founded the Bauhaus, uniting fine art, craft, and clean industrial design that still shapes furniture, buildings, and apps today.",
        relationship_type: "coincidental",
        relationship_note:
          "Emerged in Germany's postwar Weimar Republic during the exact same year as major events in America and Asia, though independent of local incidents like Boston's molasses flood.",
        topic_query: "Bauhaus design school Weimar 1919",
      },
    ],
  },
];

export function getCuratedMeanwhileEvents(
  story: StoryCard,
  storyRegion: string
): MeanwhileEvent[] {
  const year = parseStoryYear(story.era_label, story.year);
  const group =
    CURATED_MEANWHILE_GROUPS.find(
      (g) => year >= g.minYear && year <= g.maxYear
    ) ?? CURATED_MEANWHILE_GROUPS[CURATED_MEANWHILE_GROUPS.length - 1];

  // Prefer events outside the exact same title and diverse across regions
  const filtered = group.events.filter(
    (e) => e.title.toLowerCase() !== story.title.toLowerCase()
  );
  const otherRegions = filtered.filter((e) => e.region !== storyRegion);
  const sameRegion = filtered.filter((e) => e.region === storyRegion);

  return [...otherRegions, ...sameRegion].slice(0, 4);
}

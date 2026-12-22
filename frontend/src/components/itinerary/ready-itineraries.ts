/* Ready-made destination itineraries shown in the right-side preview popup
 * of the Create Itinerary flow. Each trip can be previewed in either design
 * and then loaded into the wizard (destination, day plan, price, design). */
import type { DesignDay, ItineraryDesignData, ItineraryDesignId } from "./design-preview";

export type ReadyItinerary = {
  id: string;
  destination: string;
  country: string;
  title: string;
  tagline: string;
  category: string;
  route: string;
  pax: number;
  pricePerPerson: number;
  costPerPerson: number;
  coverImage: string;
  days: DesignDay[];
  inclusions: string[];
  exclusions: string[];
  photos: { url: string; caption: string }[];
};

export type ReadyDayPlan = {
  id: number;
  title: string;
  desc: string;
  hotel: string;
  meals: string;
  transport: string;
  activities: string;
  supplier: string;
  rooming: string;
  dayCost: number;
  inclusions: string[];
  exclusions: string[];
};

type RawDay = {
  title: string;
  location: string;
  subtitle: string;
  schedule: [string, string][];
  tags: string[];
};

const SAMPLE_START_DAY = 12;
const SAMPLE_MONTH_SHORT = "Mar";
const SAMPLE_MONTH_LONG = "March";
const SAMPLE_YEAR = 2026;

const PHOTO_SCENIC = "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800&q=80";
const PHOTO_EVENING = "https://images.unsplash.com/photo-1477587458883-47145ed94245?w=800&q=80";

function cover(id: string): string {
  return `https://images.unsplash.com/${id}?w=1600&q=85`;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function mk(
  id: string,
  destination: string,
  country: string,
  title: string,
  tagline: string,
  category: string,
  route: string,
  pricePerPerson: number,
  costPerPerson: number,
  coverImage: string,
  rawDays: RawDay[],
): ReadyItinerary {
  const days: DesignDay[] = rawDays.map((d, i) => ({
    dayNumber: i + 1,
    date: `${SAMPLE_START_DAY + i} ${SAMPLE_MONTH_SHORT}`,
    title: d.title,
    location: d.location,
    subtitle: d.subtitle,
    schedule: d.schedule.map(([time, text]) => ({ time, text })),
    tags: d.tags,
  }));
  const nights = Math.max(0, days.length - 1);
  return {
    id,
    destination,
    country,
    title,
    tagline,
    category,
    route,
    pax: 2,
    pricePerPerson,
    costPerPerson,
    coverImage,
    days,
    inclusions: [
      `${nights} nights accommodation in handpicked hotels`,
      "Daily breakfast as per itinerary",
      "All airport and intercity transfers",
      "Private air-conditioned vehicle for sightseeing",
      "Local guides and monument assistance",
      "24×7 on-ground trip coordinator",
    ],
    exclusions: [
      "Airfare or train fare",
      "Travel insurance",
      "Personal expenses — laundry, tips and phone calls",
      "Meals not mentioned in the itinerary",
      "Optional activities and adventure sports",
      "Camera and video fees at monuments",
      "Anything not listed under inclusions",
    ],
    photos: [
      { url: coverImage, caption: `${destination} highlights` },
      { url: PHOTO_SCENIC, caption: "Scenic views en route" },
      { url: PHOTO_EVENING, caption: "Evenings on the trip" },
    ],
  };
}

export const READY_ITINERARIES: ReadyItinerary[] = [
  mk(
    "goa",
    "Goa",
    "India",
    "Goa Beach Escape",
    "Sun, sand and Portuguese charm across North and South Goa — beach resorts, river cruises and shack dinners at your own pace.",
    "Beach",
    "North Goa · Panaji · South Goa",
    18500,
    13500,
    cover("photo-1512343879784-a960bf40e7f2"),
    [
      {
        title: "Arrival in Goa & Baga Beach",
        location: "North Goa",
        subtitle: "Airport pickup · Resort check-in · Beach evening",
        schedule: [
          ["11:00 AM", "Airport pickup and private transfer to resort"],
          ["01:00 PM", "Check-in at beach resort in Baga"],
          ["04:30 PM", "Leisure time at Baga Beach"],
          ["07:30 PM", "Dinner at a beach shack"],
        ],
        tags: ["Breakfast", "Beach Resort", "Private Transfer"],
      },
      {
        title: "North Goa Sightseeing",
        location: "North Goa",
        subtitle: "Fort Aguada · Calangute · Anjuna · Chapora",
        schedule: [
          ["09:00 AM", "Breakfast at resort"],
          ["10:00 AM", "Fort Aguada and lighthouse visit"],
          ["01:00 PM", "Lunch at Calangute"],
          ["03:00 PM", "Anjuna and Vagator viewpoints"],
          ["06:30 PM", "Sunset at Chapora Fort"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Old Goa & Mandovi Cruise",
        location: "Panaji",
        subtitle: "Churches · Fontainhas · River cruise",
        schedule: [
          ["09:00 AM", "Basilica of Bom Jesus and Se Cathedral"],
          ["12:30 PM", "Lunch in Fontainhas"],
          ["03:00 PM", "Walking tour of the Latin Quarter"],
          ["06:00 PM", "Mandovi River sunset cruise"],
        ],
        tags: ["Breakfast", "Guided"],
      },
      {
        title: "South Goa & Beach Day",
        location: "South Goa",
        subtitle: "Colva · Cabo de Rama · Palolem",
        schedule: [
          ["08:30 AM", "Scenic drive to Colva Beach"],
          ["11:00 AM", "Cabo de Rama Fort viewpoint"],
          ["01:00 PM", "Lunch at Palolem"],
          ["04:00 PM", "Free time at Palolem Beach"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Departure from Goa",
        location: "Goa",
        subtitle: "Check-out and airport transfer",
        schedule: [
          ["09:00 AM", "Breakfast and check-out"],
          ["11:00 AM", "Transfer to airport"],
        ],
        tags: ["Breakfast"],
      },
    ],
  ),
  mk(
    "manali",
    "Manali",
    "India",
    "Manali Snow & Solang",
    "Riverside stays, snow meadows and Parvati Valley cafés — a relaxed Himalayan escape with private cabs throughout.",
    "Hill Station",
    "Manali · Solang Valley · Kasol · Kullu",
    21000,
    15500,
    cover("photo-1626621341517-bbf3d9990a23"),
    [
      {
        title: "Arrival in Manali",
        location: "Manali",
        subtitle: "Bus arrival · Hotel check-in · Mall Road",
        schedule: [
          ["10:00 AM", "Arrival at Manali bus stand and hotel transfer"],
          ["01:00 PM", "Check-in at riverside hotel"],
          ["05:00 PM", "Mall Road and Hidimba Temple visit"],
          ["07:30 PM", "Dinner at an Old Manali cafe"],
        ],
        tags: ["Breakfast", "Riverside Hotel", "Private Cab"],
      },
      {
        title: "Solang Valley & Snow Point",
        location: "Solang Valley",
        subtitle: "Cable car · Snow activities · Atal Tunnel",
        schedule: [
          ["08:30 AM", "Breakfast at hotel"],
          ["09:30 AM", "Scenic drive to Solang Valley"],
          ["11:00 AM", "Cable car ride and snow activities"],
          ["02:00 PM", "Lunch at Solang"],
          ["04:00 PM", "Atal Tunnel viewpoint"],
        ],
        tags: ["Breakfast", "Private Cab"],
      },
      {
        title: "Manali Local & Old Manali",
        location: "Manali",
        subtitle: "Vashisht · Jogini Falls · Van Vihar",
        schedule: [
          ["09:00 AM", "Vashisht hot springs"],
          ["11:00 AM", "Short hike to Jogini waterfall"],
          ["02:00 PM", "Lunch in Old Manali"],
          ["05:00 PM", "Van Vihar and Beas river walk"],
        ],
        tags: ["Breakfast"],
      },
      {
        title: "Kasol & Manikaran Day Trip",
        location: "Kasol",
        subtitle: "Parvati Valley · Manikaran Sahib",
        schedule: [
          ["08:00 AM", "Drive along the Parvati Valley"],
          ["11:00 AM", "Manikaran Sahib visit"],
          ["01:30 PM", "Lunch by the Parvati river"],
          ["04:00 PM", "Explore Kasol market and cafes"],
        ],
        tags: ["Breakfast", "Private Cab"],
      },
      {
        title: "Kullu & Naggar",
        location: "Kullu",
        subtitle: "Rafting · Naggar Castle · Shawl factory",
        schedule: [
          ["09:00 AM", "Kullu shawl factory visit"],
          ["11:30 AM", "River rafting at Babeli"],
          ["02:00 PM", "Lunch by the Beas"],
          ["04:00 PM", "Naggar Castle and art gallery"],
        ],
        tags: ["Breakfast", "Adventure"],
      },
      {
        title: "Departure from Manali",
        location: "Manali",
        subtitle: "Check-out and bus transfer",
        schedule: [
          ["08:00 AM", "Breakfast and check-out"],
          ["10:00 AM", "Transfer to bus stand"],
        ],
        tags: ["Breakfast"],
      },
    ],
  ),
  mk(
    "kashmir",
    "Kashmir",
    "India",
    "Kashmir Paradise",
    "Dal Lake houseboats, Gulmarg gondolas and Pahalgam meadows — the classic Kashmir circuit with a private car and driver.",
    "Honeymoon",
    "Srinagar · Gulmarg · Pahalgam · Sonmarg",
    26500,
    19500,
    cover("photo-1566837945700-30057527ade0"),
    [
      {
        title: "Arrival in Srinagar & Shikara Ride",
        location: "Srinagar",
        subtitle: "Houseboat check-in · Dal Lake shikara ride",
        schedule: [
          ["11:00 AM", "Airport pickup and transfer to Dal Lake"],
          ["01:00 PM", "Check-in at a deluxe houseboat"],
          ["04:00 PM", "Shikara ride on Dal Lake"],
          ["07:00 PM", "Kashmiri dinner on-board"],
        ],
        tags: ["Breakfast", "Dinner", "Houseboat", "Shikara"],
      },
      {
        title: "Gulmarg Meadows",
        location: "Gulmarg",
        subtitle: "Gondola ride · Meadows · St Mary Church",
        schedule: [
          ["08:30 AM", "Drive to Gulmarg through pine forests"],
          ["10:30 AM", "Gondola ride Phase 1"],
          ["01:00 PM", "Lunch at a meadow-side restaurant"],
          ["03:00 PM", "Walk to St Mary Church"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Pahalgam Valley",
        location: "Pahalgam",
        subtitle: "Betaab Valley · Aru Valley · Chandanwari",
        schedule: [
          ["08:00 AM", "Drive via saffron fields of Pampore"],
          ["11:00 AM", "Betaab Valley sightseeing"],
          ["01:30 PM", "Lunch by the Lidder river"],
          ["03:30 PM", "Aru Valley pony ride"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Sonmarg & Thajiwas Glacier",
        location: "Sonmarg",
        subtitle: "Glacier trek · River-side lunch",
        schedule: [
          ["08:30 AM", "Drive along the Sindh river"],
          ["11:00 AM", "Pony trek to Thajiwas Glacier"],
          ["02:00 PM", "Lunch by the river"],
          ["05:00 PM", "Return drive to Srinagar"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Srinagar Old City",
        location: "Srinagar",
        subtitle: "Mughal gardens · Handicrafts",
        schedule: [
          ["09:30 AM", "Nishat Bagh terraced garden"],
          ["11:30 AM", "Shalimar Bagh visit"],
          ["02:00 PM", "Lunch in the old city"],
          ["04:00 PM", "Handicraft market and shawl weaving"],
        ],
        tags: ["Breakfast"],
      },
      {
        title: "Departure from Srinagar",
        location: "Srinagar",
        subtitle: "Check-out and airport transfer",
        schedule: [
          ["09:00 AM", "Breakfast and check-out"],
          ["11:00 AM", "Transfer to airport"],
        ],
        tags: ["Breakfast"],
      },
    ],
  ),
  mk(
    "kerala",
    "Kerala",
    "India",
    "Kerala Backwater Bliss",
    "Tea hills, spice villages, an overnight houseboat and coconut-fringed beaches — God's Own Country at an unhurried pace.",
    "Nature",
    "Kochi · Munnar · Thekkady · Alleppey · Kovalam",
    29500,
    21500,
    cover("photo-1602216056096-3b40cc0c9944"),
    [
      {
        title: "Arrival in Kochi",
        location: "Kochi",
        subtitle: "Fort Kochi · Chinese fishing nets · Kathakali",
        schedule: [
          ["11:00 AM", "Airport pickup and hotel transfer"],
          ["01:00 PM", "Hotel check-in and lunch"],
          ["04:00 PM", "Fort Kochi walk and Chinese fishing nets"],
          ["07:00 PM", "Kathakali dance performance"],
        ],
        tags: ["Breakfast", "Hotel"],
      },
      {
        title: "Kochi to Munnar",
        location: "Munnar",
        subtitle: "Waterfalls · Tea plantations",
        schedule: [
          ["08:30 AM", "Drive to Munnar via Cheeyappara"],
          ["12:30 PM", "Waterfall stop and lunch"],
          ["03:00 PM", "Tea plantation walk"],
          ["06:00 PM", "Evening at Munnar hill bazaar"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Munnar Sightseeing",
        location: "Munnar",
        subtitle: "Eravikulam park · Mattupetty Dam · Top Station",
        schedule: [
          ["09:00 AM", "Eravikulam National Park"],
          ["12:30 PM", "Lunch at a hill-view restaurant"],
          ["02:00 PM", "Mattupetty Dam and Echo Point"],
          ["05:00 PM", "Top Station viewpoint"],
        ],
        tags: ["Breakfast"],
      },
      {
        title: "Munnar to Thekkady",
        location: "Thekkady",
        subtitle: "Periyar sanctuary · Spice village",
        schedule: [
          ["08:30 AM", "Drive to Thekkady through cardamom hills"],
          ["11:30 AM", "Boat ride on Periyar Lake"],
          ["02:00 PM", "Lunch at Thekkady"],
          ["04:30 PM", "Guided spice plantation tour"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Alleppey Houseboat",
        location: "Alleppey",
        subtitle: "Backwater cruise · Houseboat stay",
        schedule: [
          ["12:00 PM", "Board private houseboat at Alleppey"],
          ["01:30 PM", "Lunch on-board"],
          ["04:00 PM", "Cruise through village canals"],
          ["07:30 PM", "Dinner on-board"],
        ],
        tags: ["All Meals", "Houseboat"],
      },
      {
        title: "Kovalam Beach",
        location: "Kovalam",
        subtitle: "Coastal drive · Lighthouse Beach",
        schedule: [
          ["09:00 AM", "Disembark after breakfast on-board"],
          ["10:00 AM", "Drive towards Kovalam"],
          ["01:00 PM", "Beach resort check-in"],
          ["04:30 PM", "Lighthouse Beach and sunset"],
        ],
        tags: ["Breakfast", "Beach Resort"],
      },
      {
        title: "Departure from Trivandrum",
        location: "Trivandrum",
        subtitle: "Ayurvedic massage · Airport transfer",
        schedule: [
          ["09:00 AM", "Breakfast and check-out"],
          ["10:30 AM", "Optional Ayurvedic massage"],
          ["01:00 PM", "Airport transfer"],
        ],
        tags: ["Breakfast"],
      },
    ],
  ),
  mk(
    "ladakh",
    "Ladakh",
    "India",
    "Ladakh High Passes",
    "Khardung La, Nubra dunes and Pangong's blue waters — a high-altitude road trip with acclimatisation days planned in.",
    "Adventure",
    "Leh · Nubra Valley · Pangong Lake · Sham Valley",
    34500,
    25500,
    cover("photo-1626263041625-b6e38fcd39e8"),
    [
      {
        title: "Arrival in Leh & Acclimatisation",
        location: "Leh",
        subtitle: "Rest day · Leh Market",
        schedule: [
          ["10:00 AM", "Airport pickup and hotel transfer"],
          ["11:30 AM", "Check-in and complete rest"],
          ["04:30 PM", "Gentle walk in Leh Market"],
          ["07:00 PM", "Dinner at the hotel"],
        ],
        tags: ["Breakfast", "Dinner", "Hotel"],
      },
      {
        title: "Leh Local Monuments",
        location: "Leh",
        subtitle: "Shanti Stupa · Thiksey · Shey Palace",
        schedule: [
          ["09:30 AM", "Shanti Stupa viewpoint"],
          ["11:00 AM", "Thiksey Monastery visit"],
          ["01:30 PM", "Lunch at a local cafe"],
          ["03:30 PM", "Shey Palace and Rancho School"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Khardung La & Nubra Valley",
        location: "Nubra Valley",
        subtitle: "Khardung La pass · Diskit · Hunder dunes",
        schedule: [
          ["08:30 AM", "Drive over Khardung La pass"],
          ["01:00 PM", "Lunch at Diskit"],
          ["03:30 PM", "Diskit Monastery visit"],
          ["05:30 PM", "Camel ride at Hunder sand dunes"],
        ],
        tags: ["Breakfast", "Dinner", "Camp"],
      },
      {
        title: "Nubra to Pangong Lake",
        location: "Pangong Lake",
        subtitle: "Shyok route · Lake-side camp",
        schedule: [
          ["08:00 AM", "Drive along the Shyok river"],
          ["01:00 PM", "Lunch stop en route"],
          ["04:00 PM", "Pangong Lake camp check-in"],
          ["07:30 PM", "Dinner under the stars"],
        ],
        tags: ["Breakfast", "Dinner", "Camp"],
      },
      {
        title: "Pangong to Leh",
        location: "Leh",
        subtitle: "Chang La pass · Hemis Monastery",
        schedule: [
          ["06:00 AM", "Sunrise at Pangong Lake"],
          ["09:00 AM", "Drive back over Chang La"],
          ["01:30 PM", "Hemis Monastery visit"],
          ["05:00 PM", "Return to Leh"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Sham Valley Excursion",
        location: "Alchi · Lamayuru",
        subtitle: "Indus Valley · Magnetic Hill · Sangam",
        schedule: [
          ["09:00 AM", "Gurudwara Pathar Sahib visit"],
          ["10:30 AM", "Magnetic Hill stop"],
          ["12:00 PM", "Sangam confluence viewpoint"],
          ["02:30 PM", "Alchi Monastery visit"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Departure from Leh",
        location: "Leh",
        subtitle: "Check-out and airport transfer",
        schedule: [
          ["08:00 AM", "Breakfast and check-out"],
          ["09:30 AM", "Transfer to airport"],
        ],
        tags: ["Breakfast"],
      },
    ],
  ),
  mk(
    "shimla",
    "Shimla",
    "India",
    "Shimla Hills & Kufri",
    "Colonial streets, pine trails and snow points — a short hill break for families and couples with a private cab.",
    "Hill Station",
    "Shimla · Kufri · Mashobra · Chail",
    14500,
    10500,
    cover("photo-1626514905820-8d0fb6f92fec"),
    [
      {
        title: "Arrival in Shimla",
        location: "Shimla",
        subtitle: "Mall Road · Ridge evening",
        schedule: [
          ["11:00 AM", "Pickup from Kalka and drive uphill"],
          ["01:00 PM", "Hotel check-in and lunch"],
          ["04:30 PM", "Mall Road and Christ Church walk"],
          ["07:00 PM", "Dinner at a Ridge-view restaurant"],
        ],
        tags: ["Breakfast", "Hotel", "Private Cab"],
      },
      {
        title: "Kufri & Mashobra",
        location: "Kufri",
        subtitle: "Snow point · Pony ride · Nature walk",
        schedule: [
          ["09:30 AM", "Drive to Kufri"],
          ["11:00 AM", "Mahasu Peak pony ride"],
          ["01:30 PM", "Lunch at Kufri"],
          ["03:30 PM", "Mashobra nature walk"],
        ],
        tags: ["Breakfast", "Private Cab"],
      },
      {
        title: "Chail & Solan",
        location: "Chail",
        subtitle: "Chail Palace · Kali Ka Tibba · Sadhupul",
        schedule: [
          ["09:30 AM", "Chail Palace visit"],
          ["12:00 PM", "Kali Ka Tibba viewpoint"],
          ["02:00 PM", "Lunch at Chail"],
          ["04:00 PM", "Cafe stop at Sadhupul stream"],
        ],
        tags: ["Breakfast", "Private Cab"],
      },
      {
        title: "Departure from Shimla",
        location: "Shimla",
        subtitle: "Jakhoo Temple · Transfer to Kalka",
        schedule: [
          ["06:30 AM", "Jakhoo Temple sunrise visit"],
          ["08:00 AM", "Breakfast and check-out"],
          ["10:30 AM", "Transfer to Kalka"],
        ],
        tags: ["Breakfast"],
      },
    ],
  ),
  mk(
    "rajasthan",
    "Rajasthan",
    "India",
    "Rajasthan Heritage Circuit",
    "Royal forts, blue-city lanes and lake palaces across Jaipur, Jodhpur and Udaipur with heritage stays throughout.",
    "Heritage",
    "Jaipur · Jodhpur · Udaipur",
    23900,
    17500,
    cover("photo-1524492412937-b28074a5d7da"),
    [
      {
        title: "Arrival in Jaipur & Old City Walk",
        location: "Jaipur",
        subtitle: "Airport pickup · Hotel check-in · Johari Bazaar",
        schedule: [
          ["11:00 AM", "Airport pickup and transfer to hotel"],
          ["01:00 PM", "Check-in at a heritage haveli"],
          ["04:00 PM", "Guided walk through Johari Bazaar and Hawa Mahal"],
          ["07:30 PM", "Dinner at Chokhi Dhani"],
        ],
        tags: ["Breakfast", "Dinner", "Heritage Stay", "Private Car"],
      },
      {
        title: "Amber Fort & City Palace",
        location: "Jaipur",
        subtitle: "Amber Fort · Jantar Mantar · Albert Hall",
        schedule: [
          ["09:30 AM", "Amber Fort and Sheesh Mahal"],
          ["01:00 PM", "Lunch at Ravla in Amer"],
          ["03:00 PM", "City Palace and Jantar Mantar"],
          ["05:30 PM", "Albert Hall Museum exterior"],
        ],
        tags: ["Breakfast", "Guided"],
      },
      {
        title: "Jaipur to Jodhpur",
        location: "Jodhpur",
        subtitle: "335 km via Ajmer · Mehrangarh sunset",
        schedule: [
          ["07:30 AM", "Breakfast and check-out"],
          ["08:30 AM", "Drive to Jodhpur via the Ajmer highway"],
          ["01:30 PM", "Lunch stop at Ajmer"],
          ["04:30 PM", "Hotel check-in and sunset at Mehrangarh ramparts"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Mehrangarh & Blue City",
        location: "Jodhpur",
        subtitle: "Fort · Jaswant Thada · Stepwell",
        schedule: [
          ["09:00 AM", "Mehrangarh Fort guided tour"],
          ["12:30 PM", "Jaswant Thada cenotaphs"],
          ["02:00 PM", "Lunch at a rooftop cafe"],
          ["04:30 PM", "Walking tour of the blue quarter and stepwell"],
        ],
        tags: ["Breakfast", "Guided"],
      },
      {
        title: "Jodhpur to Udaipur",
        location: "Udaipur",
        subtitle: "Ranakpur route · Lake Pichola boat ride",
        schedule: [
          ["08:00 AM", "Breakfast and check-out"],
          ["09:00 AM", "Scenic drive via Ranakpur"],
          ["12:30 PM", "Ranakpur Jain Temple visit"],
          ["04:00 PM", "Hotel check-in and evening boat ride on Lake Pichola"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Palaces of Udaipur",
        location: "Udaipur",
        subtitle: "City Palace · Saheliyon ki Bari · Bagore Ki Haveli",
        schedule: [
          ["09:00 AM", "City Palace complex guided tour"],
          ["12:30 PM", "Lunch at Ambrai with lake view"],
          ["03:00 PM", "Saheliyon ki Bari and Fateh Sagar Lake"],
          ["07:30 PM", "Folk dance show at Bagore Ki Haveli"],
        ],
        tags: ["Breakfast", "Guided"],
      },
      {
        title: "Udaipur at Leisure",
        location: "Udaipur",
        subtitle: "Cooking class · Shilpgram · Rooftop dinner",
        schedule: [
          ["10:00 AM", "Optional Rajasthani cooking class"],
          ["02:00 PM", "Shilpgram crafts village visit"],
          ["07:30 PM", "Private rooftop dinner at the hotel"],
        ],
        tags: ["Breakfast", "Dinner"],
      },
      {
        title: "Departure from Udaipur",
        location: "Udaipur",
        subtitle: "Check-out and airport transfer",
        schedule: [
          ["09:00 AM", "Breakfast and check-out"],
          ["11:30 AM", "Transfer to Maharana Pratap Airport"],
        ],
        tags: ["Breakfast"],
      },
    ],
  ),
  mk(
    "andaman",
    "Andaman",
    "India",
    "Andaman Island Escape",
    "Turquoise water, white-sand beaches and coral reefs across Port Blair, Havelock and Neil Island with ferry transfers included.",
    "Island",
    "Port Blair · Havelock · Neil Island",
    32500,
    24500,
    cover("photo-1507525428034-b723cf961d3e"),
    [
      {
        title: "Arrival in Port Blair",
        location: "Port Blair",
        subtitle: "Cellular Jail · Light & Sound show",
        schedule: [
          ["11:00 AM", "Airport pickup and hotel transfer"],
          ["01:00 PM", "Hotel check-in and lunch"],
          ["03:30 PM", "Cellular Jail visit"],
          ["05:00 PM", "Light and Sound show at the jail"],
        ],
        tags: ["Breakfast", "Hotel"],
      },
      {
        title: "Havelock Island",
        location: "Havelock",
        subtitle: "Ferry · Radhanagar Beach sunset",
        schedule: [
          ["08:00 AM", "Ferry to Havelock Island"],
          ["11:00 AM", "Beach resort check-in"],
          ["03:30 PM", "Radhanagar Beach"],
          ["06:00 PM", "Sunset by the sea"],
        ],
        tags: ["Breakfast", "Ferry", "Resort"],
      },
      {
        title: "Havelock Water Sports",
        location: "Havelock",
        subtitle: "Elephant Beach · Snorkelling · Kalapathar",
        schedule: [
          ["08:30 AM", "Boat ride to Elephant Beach"],
          ["10:00 AM", "Snorkelling session on the reef"],
          ["01:00 PM", "Lunch at Havelock"],
          ["04:00 PM", "Kalapathar Beach visit"],
        ],
        tags: ["Breakfast", "Snorkelling"],
      },
      {
        title: "Neil Island",
        location: "Neil Island",
        subtitle: "Bharatpur Beach · Natural bridge · Laxmanpur",
        schedule: [
          ["09:00 AM", "Ferry to Neil Island"],
          ["11:00 AM", "Resort check-in"],
          ["02:00 PM", "Bharatpur Beach"],
          ["05:30 PM", "Laxmanpur Beach sunset"],
        ],
        tags: ["Breakfast", "Ferry", "Resort"],
      },
      {
        title: "Return to Port Blair",
        location: "Port Blair",
        subtitle: "North Bay · Ross Island",
        schedule: [
          ["08:30 AM", "Ferry back to Port Blair"],
          ["11:00 AM", "North Bay coral viewing"],
          ["02:30 PM", "Ross Island visit"],
          ["05:00 PM", "Aberdeen Bazaar shopping"],
        ],
        tags: ["Breakfast", "Ferry"],
      },
      {
        title: "Departure from Port Blair",
        location: "Port Blair",
        subtitle: "Check-out and airport transfer",
        schedule: [
          ["09:00 AM", "Breakfast and check-out"],
          ["11:00 AM", "Transfer to airport"],
        ],
        tags: ["Breakfast"],
      },
    ],
  ),
  mk(
    "dubai",
    "Dubai",
    "UAE",
    "Dubai City & Desert",
    "Burj Khalifa views, a dhow dinner cruise and desert dune bashing — the perfect first-time Dubai holiday.",
    "International",
    "Dubai · Abu Dhabi",
    48000,
    37000,
    cover("photo-1512453979798-5ea266f8880c"),
    [
      {
        title: "Arrival in Dubai",
        location: "Dubai",
        subtitle: "Airport transfer · Marina dhow cruise",
        schedule: [
          ["01:00 PM", "Airport pickup and hotel transfer"],
          ["03:00 PM", "Hotel check-in and rest"],
          ["07:00 PM", "Marina dhow dinner cruise"],
        ],
        tags: ["Breakfast", "Dinner", "Hotel"],
      },
      {
        title: "Dubai City Tour",
        location: "Dubai",
        subtitle: "Burj Khalifa · Dubai Mall · Fountain show",
        schedule: [
          ["09:30 AM", "Dubai Frame visit"],
          ["12:00 PM", "Dubai Mall and Burj Khalifa At The Top"],
          ["03:30 PM", "Dubai Museum and abra ride"],
          ["07:00 PM", "Dubai Fountain show"],
        ],
        tags: ["Breakfast", "Guided"],
      },
      {
        title: "Desert Safari",
        location: "Dubai",
        subtitle: "Dune bashing · Camel ride · BBQ dinner",
        schedule: [
          ["10:00 AM", "Free morning at leisure"],
          ["03:00 PM", "Desert safari pickup"],
          ["04:30 PM", "Dune bashing in the red dunes"],
          ["06:30 PM", "Camp BBQ dinner and belly dance show"],
        ],
        tags: ["Breakfast", "Dinner", "Desert Safari"],
      },
      {
        title: "Abu Dhabi Day Trip",
        location: "Abu Dhabi",
        subtitle: "Sheikh Zayed Mosque · Ferrari World",
        schedule: [
          ["08:30 AM", "Drive to Abu Dhabi"],
          ["10:30 AM", "Sheikh Zayed Grand Mosque"],
          ["01:00 PM", "Lunch at Yas Mall"],
          ["03:00 PM", "Ferrari World optional visit"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Departure from Dubai",
        location: "Dubai",
        subtitle: "Gold Souk · Airport transfer",
        schedule: [
          ["09:00 AM", "Breakfast and check-out"],
          ["10:30 AM", "Gold and Spice Souk visit"],
          ["01:00 PM", "Airport transfer"],
        ],
        tags: ["Breakfast"],
      },
    ],
  ),
  mk(
    "bali",
    "Bali",
    "Indonesia",
    "Bali Island Retreat",
    "Rice terraces, volcano views and Nusa Penida cliffs — a balanced Bali holiday with Ubud and beach-side stays.",
    "International",
    "Ubud · Kintamani · Nusa Penida · Uluwatu",
    46000,
    35500,
    cover("photo-1537996194471-e657df975ab4"),
    [
      {
        title: "Arrival in Bali",
        location: "Ubud",
        subtitle: "Airport pickup · Ubud resort check-in",
        schedule: [
          ["01:00 PM", "Airport pickup and transfer to Ubud"],
          ["03:30 PM", "Resort check-in in Ubud"],
          ["05:30 PM", "Walk through Ubud Market and Palace"],
        ],
        tags: ["Breakfast", "Resort", "Private Transfer"],
      },
      {
        title: "Ubud Sightseeing",
        location: "Ubud",
        subtitle: "Rice terraces · Monkey Forest · Waterfall",
        schedule: [
          ["09:00 AM", "Tegallalang rice terraces"],
          ["11:30 AM", "Sacred Monkey Forest"],
          ["01:30 PM", "Lunch at a jungle cafe"],
          ["03:30 PM", "Tibumana waterfall visit"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Kintamani & Temple",
        location: "Kintamani",
        subtitle: "Volcano view · Tirta Empul",
        schedule: [
          ["08:30 AM", "Drive to Kintamani"],
          ["10:30 AM", "Mount Batur viewpoint"],
          ["12:30 PM", "Lunch with a volcano view"],
          ["03:00 PM", "Tirta Empul temple"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Nusa Penida Day Trip",
        location: "Nusa Penida",
        subtitle: "Kelingking Beach · Broken Beach",
        schedule: [
          ["07:30 AM", "Fast boat to Nusa Penida"],
          ["09:30 AM", "Kelingking Beach viewpoint"],
          ["12:30 PM", "Lunch at Nusa Penida"],
          ["02:30 PM", "Broken Beach and Angel Billabong"],
        ],
        tags: ["Breakfast", "Boat Tour"],
      },
      {
        title: "Uluwatu & Beaches",
        location: "Uluwatu",
        subtitle: "Padang Padang · Uluwatu Temple · Kecak dance",
        schedule: [
          ["09:00 AM", "Transfer to Uluwatu"],
          ["11:00 AM", "Padang Padang Beach"],
          ["04:00 PM", "Uluwatu Temple visit"],
          ["06:00 PM", "Kecak fire dance at sunset"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Departure from Bali",
        location: "Bali",
        subtitle: "Check-out and airport transfer",
        schedule: [
          ["09:00 AM", "Breakfast and check-out"],
          ["11:00 AM", "Airport transfer"],
        ],
        tags: ["Breakfast"],
      },
    ],
  ),
  mk(
    "thailand",
    "Thailand",
    "Thailand",
    "Thailand Bangkok & Phuket",
    "Bangkok temples and floating markets followed by Phuket beaches and a Phi Phi speedboat day — city and sea in one trip.",
    "International",
    "Bangkok · Phuket · Phi Phi Islands",
    38500,
    29000,
    cover("photo-1552465011-b4e21bf6e79a"),
    [
      {
        title: "Arrival in Bangkok",
        location: "Bangkok",
        subtitle: "Airport transfer · Wat Pho · Dinner cruise",
        schedule: [
          ["12:00 PM", "Airport pickup and hotel transfer"],
          ["02:00 PM", "Hotel check-in"],
          ["04:30 PM", "Wat Pho temple visit"],
          ["07:30 PM", "Chao Phraya dinner cruise"],
        ],
        tags: ["Breakfast", "Dinner", "Hotel"],
      },
      {
        title: "Bangkok City & Floating Market",
        location: "Bangkok",
        subtitle: "Grand Palace · Damnoen Saduak · Chinatown",
        schedule: [
          ["08:30 AM", "Damnoen Saduak floating market"],
          ["12:30 PM", "Lunch at a riverside restaurant"],
          ["02:00 PM", "Grand Palace and Wat Arun"],
          ["05:00 PM", "Chinatown evening walk"],
        ],
        tags: ["Breakfast", "Guided"],
      },
      {
        title: "Fly to Phuket",
        location: "Phuket",
        subtitle: "Flight · Patong Beach evening",
        schedule: [
          ["09:30 AM", "Airport transfer in Bangkok"],
          ["11:30 AM", "Flight to Phuket"],
          ["02:00 PM", "Resort check-in at Patong"],
          ["05:00 PM", "Patong Beach and Bangla Road"],
        ],
        tags: ["Breakfast", "Resort", "Private Transfer"],
      },
      {
        title: "Phi Phi Islands",
        location: "Phuket",
        subtitle: "Speedboat tour · Maya Bay · Snorkelling",
        schedule: [
          ["08:00 AM", "Speedboat to Phi Phi Islands"],
          ["10:00 AM", "Maya Bay and Pileh Lagoon"],
          ["12:30 PM", "Lunch on Phi Phi Don"],
          ["03:00 PM", "Snorkelling stop at Khai Island"],
        ],
        tags: ["Breakfast", "Speedboat"],
      },
      {
        title: "Phuket Leisure",
        location: "Phuket",
        subtitle: "Old Town · Big Buddha · Promthep Cape",
        schedule: [
          ["09:30 AM", "Phuket Old Town walk"],
          ["12:00 PM", "Lunch at a local restaurant"],
          ["02:30 PM", "Big Buddha viewpoint"],
          ["05:30 PM", "Promthep Cape sunset"],
        ],
        tags: ["Breakfast", "Private Car"],
      },
      {
        title: "Departure from Phuket",
        location: "Phuket",
        subtitle: "Check-out and airport transfer",
        schedule: [
          ["09:00 AM", "Breakfast and check-out"],
          ["11:00 AM", "Airport transfer"],
        ],
        tags: ["Breakfast"],
      },
    ],
  ),
  mk(
    "singapore",
    "Singapore",
    "Singapore",
    "Singapore City Lights",
    "Gardens by the Bay, Sentosa and the Night Safari — a compact, family-friendly city break with smooth transfers.",
    "International",
    "Singapore · Sentosa",
    52000,
    40000,
    cover("photo-1525625293386-3f8f99389edd"),
    [
      {
        title: "Arrival in Singapore",
        location: "Singapore",
        subtitle: "Airport transfer · Merlion Park · Marina Bay",
        schedule: [
          ["12:00 PM", "Airport pickup and hotel transfer"],
          ["02:00 PM", "Hotel check-in"],
          ["05:00 PM", "Merlion Park and Marina Bay walk"],
          ["07:45 PM", "Spectra light and water show"],
        ],
        tags: ["Breakfast", "Hotel", "Private Transfer"],
      },
      {
        title: "City & Gardens by the Bay",
        location: "Singapore",
        subtitle: "Chinatown · Little India · Supertrees",
        schedule: [
          ["09:30 AM", "Singapore City Gallery"],
          ["11:00 AM", "Chinatown and Little India"],
          ["02:00 PM", "Gardens by the Bay domes"],
          ["07:30 PM", "Supertree Grove light show"],
        ],
        tags: ["Breakfast", "Guided"],
      },
      {
        title: "Sentosa Island",
        location: "Sentosa",
        subtitle: "Cable car · Universal Studios · Wings of Time",
        schedule: [
          ["09:00 AM", "Cable car to Sentosa"],
          ["10:30 AM", "Universal Studios Singapore"],
          ["05:00 PM", "Siloso Beach"],
          ["07:30 PM", "Wings of Time show"],
        ],
        tags: ["Breakfast", "Cable Car"],
      },
      {
        title: "Zoo & Night Safari",
        location: "Singapore",
        subtitle: "Singapore Zoo · River Wonders · Night Safari",
        schedule: [
          ["09:00 AM", "Singapore Zoo"],
          ["01:00 PM", "Lunch at the zoo"],
          ["03:00 PM", "River Wonders"],
          ["07:00 PM", "Night Safari tram ride"],
        ],
        tags: ["Breakfast", "Tram"],
      },
      {
        title: "Departure from Singapore",
        location: "Singapore",
        subtitle: "Orchard Road · Airport transfer",
        schedule: [
          ["09:00 AM", "Breakfast and check-out"],
          ["10:30 AM", "Orchard Road shopping"],
          ["01:00 PM", "Airport transfer"],
        ],
        tags: ["Breakfast"],
      },
    ],
  ),
];

export function getReadyItinerary(id: string): ReadyItinerary {
  return READY_ITINERARIES.find((item) => item.id === id) ?? (READY_ITINERARIES[0] as ReadyItinerary);
}

/* Ready itinerary → design document data (for the right-side preview). */
export function readyItineraryToDesignData(
  item: ReadyItinerary,
  design: ItineraryDesignId,
): ItineraryDesignData {
  const days = item.days.length;
  const nights = Math.max(0, days - 1);
  const pax = Math.max(1, item.pax || 2);
  const total = Math.round(item.pricePerPerson * pax);
  const endDay = SAMPLE_START_DAY + nights;
  const hotel = Math.round(total * 0.52);
  const transport = Math.round(total * 0.25);
  const experiences = Math.round(total * 0.18);
  const gst = Math.max(0, total - hotel - transport - experiences);
  const stops = item.route
    .split(/[·→]/)
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    design,
    brandName: "Wayfarer Journeys",
    brandSub: "Journeys · Est. 2014",
    brandContact: "hello@wayfarer.in",
    brandAddress: ["C-14, Linking Road, Bandra West", "Mumbai 400050", "+91 98200 00000 · hello@wayfarer.in"],
    ref: `WF-${item.id.slice(0, 3).toUpperCase()}-${SAMPLE_YEAR}-0312`,
    title: item.title,
    subtitle: item.tagline,
    note: "Every detail of this journey has been designed around your pace — handpicked stays, private transfers and days planned to the last detail.",
    quote: "Travel is not a destination — it is a mood that stays with you long after the journey ends.",
    destLabel: `${item.destination}, ${item.country}`,
    durationLabel: `${nights} Nights / ${days} Days`,
    dateRangeLabel: `${SAMPLE_START_DAY} – ${endDay} ${SAMPLE_MONTH_LONG} ${SAMPLE_YEAR}`,
    travellersLabel: `${pax} Adults`,
    monthLabel: `${SAMPLE_MONTH_SHORT} ${SAMPLE_YEAR}`,
    routeLabel: item.route,
    clientName: "Mr. & Mrs. Arjun Rao",
    clientEmail: "arjun.rao@email.com",
    clientPhone: "+91 99876 54321",
    coverImage: item.coverImage,
    days: item.days,
    inclusions: item.inclusions,
    exclusions: item.exclusions,
    price: total,
    advancePct: 30,
    priceRows: [
      { label: "Hotel accommodation", basis: `${nights} nights, twin sharing`, amount: hotel },
      { label: "Transfers and sightseeing", basis: `${days} days, private vehicle`, amount: transport },
      { label: "Experiences and guides", basis: "As per itinerary", amount: experiences },
      { label: "GST (5%)", basis: "—", amount: gst },
    ],
    statDuration: { value: `${pad2(nights)} Nights`, sub: `${pad2(days)} Days` },
    statRoute: {
      value: `${pad2(stops.length || 1)} ${stops.length === 1 ? "Stop" : "Stops"}`,
      sub: item.route,
    },
    statWindow: { value: `${pad2(SAMPLE_START_DAY)} – ${pad2(endDay)}`, sub: `${SAMPLE_MONTH_LONG} ${SAMPLE_YEAR}` },
    statParty: { value: `${pad2(pax)} Adults`, sub: "Twin Sharing" },
    photos: item.photos,
  };
}

/* Meals / transport must match the wizard DayEditor dropdown options,
 * otherwise the select shows an empty value. */
const MEALS_BREAKFAST_ONLY = "Breakfast only";
const MEALS_BREAKFAST_DINNER = "Breakfast & Dinner";
const MEALS_ALL = "All Meals Included";
const MEALS_ROOM_ONLY = "Room Only";
const TRANSPORT_PRIVATE = "Private Innova Crysta";
const TRANSPORT_SHARED = "Shared Transfer";

function normalizeMeals(tags: string[]): string {
  const joined = tags.join(" ").toLowerCase();
  if (/all meals|full board/.test(joined)) return MEALS_ALL;
  const hasBreakfast = /breakfast/.test(joined);
  const hasLunch = /lunch/.test(joined);
  const hasDinner = /dinner/.test(joined);
  if (hasBreakfast && hasLunch && hasDinner) return MEALS_ALL;
  if (hasBreakfast && hasDinner) return MEALS_BREAKFAST_DINNER;
  if (hasBreakfast) return MEALS_BREAKFAST_ONLY;
  if (hasLunch || hasDinner) return MEALS_BREAKFAST_DINNER;
  return MEALS_ROOM_ONLY;
}

function normalizeTransport(tags: string[]): string {
  const joined = tags.join(" ").toLowerCase();
  if (/private (car|cab|transfer)|innova|sedan/.test(joined)) return TRANSPORT_PRIVATE;
  if (/ferry|shikara|boat|cruise|tram|flight|shared/.test(joined)) return TRANSPORT_SHARED;
  return TRANSPORT_PRIVATE;
}

/* Ready itinerary → wizard DayPlan rows. */
export function readyItineraryToDayPlans(item: ReadyItinerary): ReadyDayPlan[] {
  const inclusions = item.inclusions;
  const exclusions = item.exclusions;
  return item.days.map((d, idx) => {
    const stay = d.tags.find((t) => /stay|resort|hotel|houseboat|camp/i.test(t)) ?? "";
    const meals = normalizeMeals(d.tags);
    const transport = normalizeTransport(d.tags);
    const activities = d.schedule
      .map((s) => `${s.time ? `${s.time} ` : ""}${s.text.replace(/\*\*/g, "")}`)
      .join(" · ");
    return {
      id: idx + 1,
      title: d.title,
      desc: d.subtitle || d.location,
      hotel: stay,
      meals,
      transport,
      activities,
      supplier: "",
      rooming: "",
      dayCost: 0,
      inclusions,
      exclusions,
    };
  });
}

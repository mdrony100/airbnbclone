/**
 * StayNest shared mock data (Phase 1)
 * ==================================
 * Single source of truth for the static template. Every page imports from here,
 * so swapping in a real API later means replacing the functions at the bottom of
 * this file (and `store.js`) with fetches. Nothing else in the app knows the data
 * is fake.
 *
 * Conventions
 * -----------
 * - All money is in whole US dollars (integers) and formatted by `money()`.
 * - All dates are local `YYYY-MM-DD` strings (no time, no timezone).
 * - `id` is a stable slug and is also the photo prefix: assets/img/<id>-1..4.webp
 * - Listing photo arrays always have the same length and order, so the search
 *   card, saved drawer and listing gallery show one consistent image set.
 *
 * Phase 2 reuse: see template/README.md ("Data contract") for the listing IDs,
 * booking object shape and localStorage keys.
 */

export const BRAND = {
  name: 'StayNest',
  tagline: 'Stays worth the trip.',
  blurb:
    'StayNest is a demo vacation-rental marketplace for the United States. Every listing, host and review here is fictional.',
  supportEmail: 'hello@staynest.example',
  currency: 'USD',
}

/** Nightly-rate maths shared by the listing page, checkout and confirmation. */
export const PRICING = {
  /** Platform service fee, charged to the guest, as a fraction of the nightly subtotal. */
  serviceFeeRate: 0.11,
  /** Combined state and local lodging tax, as a fraction of subtotal + cleaning. */
  taxRate: 0.085,
  /** Minimum nights for a stay. */
  minNights: 2,
  /** Demo cancellation window in days. */
  freeCancellationDays: 5,
}

export const PROPERTY_TYPES = [
  { id: 'cabin', label: 'Cabin' },
  { id: 'beachhouse', label: 'Beach house' },
  { id: 'villa', label: 'Villa' },
  { id: 'house', label: 'House' },
  { id: 'apartment', label: 'Apartment' },
]

export const AMENITIES = [
  { id: 'wifi', label: 'Fast wifi', note: '300 Mbps fibre', group: 'Essentials' },
  { id: 'kitchen', label: 'Full kitchen', note: 'Range, oven, full-size fridge', group: 'Essentials' },
  { id: 'washer', label: 'Washer and dryer', note: 'In the unit', group: 'Essentials' },
  { id: 'heating', label: 'Heating', note: 'Central or wood stove', group: 'Essentials' },
  { id: 'ac', label: 'Air conditioning', note: 'Whole home', group: 'Essentials' },
  { id: 'parking', label: 'Free parking', note: 'On the property', group: 'Essentials' },
  { id: 'workspace', label: 'Dedicated workspace', note: 'Desk and chair', group: 'Essentials' },
  { id: 'hot_tub', label: 'Hot tub', note: 'Private, on the deck', group: 'Outdoors' },
  { id: 'pool', label: 'Pool', note: 'Private plunge pool', group: 'Outdoors' },
  { id: 'fireplace', label: 'Fireplace', note: 'Indoor, wood burning', group: 'Outdoors' },
  { id: 'firepit', label: 'Fire pit', note: 'Outdoor, wood provided', group: 'Outdoors' },
  { id: 'bbq', label: 'Outdoor grill', note: 'Propane', group: 'Outdoors' },
  { id: 'deck', label: 'Deck or porch', note: 'Outdoor seating', group: 'Outdoors' },
  { id: 'beach', label: 'Beach access', note: 'Walk to the sand', group: 'Outdoors' },
  { id: 'sauna', label: 'Sauna', note: 'Wood fired', group: 'Wellness' },
  { id: 'outdoor_shower', label: 'Outdoor shower', note: 'Hot water', group: 'Wellness' },
  { id: 'tv', label: 'TV', note: 'Smart TV with streaming', group: 'Comfort' },
  { id: 'crib', label: 'Crib and high chair', note: 'On request', group: 'Comfort' },
  { id: 'pets', label: 'Pets allowed', note: 'Up to two, fee applies', group: 'Comfort' },
  { id: 'ev', label: 'EV charger', note: 'Level 2, 40 amp', group: 'Comfort' },
]

export const DESTINATIONS = [
  { slug: 'big-sur', name: 'Big Sur', state: 'California', blurb: 'Cliff roads, redwoods, and fog that burns off by noon.' },
  { slug: 'lake-tahoe', name: 'Lake Tahoe', state: 'California', blurb: 'Alpine water, granite shorelines, ski runs in winter.' },
  { slug: 'joshua-tree', name: 'Joshua Tree', state: 'California', blurb: 'Boulders, dark skies, and houses built for dusk.' },
  { slug: 'aspen', name: 'Aspen', state: 'Colorado', blurb: 'Timber lodges, powder days, long fireside evenings.' },
  { slug: 'sedona', name: 'Sedona', state: 'Arizona', blurb: 'Red rock trails straight from the veranda.' },
  { slug: 'miami-beach', name: 'Miami Beach', state: 'Florida', blurb: 'Art Deco blocks, warm water, late dinners.' },
  { slug: 'cannon-beach', name: 'Cannon Beach', state: 'Oregon', blurb: 'Sea stacks, driftwood, and a very good chowder.' },
  { slug: 'asheville', name: 'Asheville', state: 'North Carolina', blurb: 'Blue Ridge views with a city worth leaving the cabin for.' },
  { slug: 'hudson-valley', name: 'Hudson Valley', state: 'New York', blurb: 'Farmhouses, orchards, two hours from the city.' },
  { slug: 'taos', name: 'Taos', state: 'New Mexico', blurb: 'Adobe walls, high desert light, very few crowds.' },
  { slug: 'key-west', name: 'Key West', state: 'Florida', blurb: 'Conch cottages, banyan shade, sunsets on schedule.' },
  { slug: 'savannah', name: 'Savannah', state: 'Georgia', blurb: 'Squares, live oaks, and twelve foot ceilings.' },
  { slug: 'bar-harbor', name: 'Bar Harbor', state: 'Maine', blurb: 'Cold water, warm porches, Acadia at the doorstep.' },
  { slug: 'sleeping-bear', name: 'Sleeping Bear Dunes', state: 'Michigan', blurb: 'Freshwater dunes, birch woods, quiet fire pits.' },
]

const HOSTS = {
  marisol: {
    id: 'marisol',
    name: 'Marisol Vega',
    initials: 'MV',
    since: 2017,
    superhost: true,
    responseRate: 99,
    responseTime: 'within an hour',
    bio: 'Coastal architect. I restore old beach cottages and keep the good parts: the porch, the windows, the way the light lands at four in the afternoon.',
    livesIn: 'Carmel, California',
    languages: 'English, Spanish',
  },
  jonah: {
    id: 'jonah',
    name: 'Jonah Whitaker',
    initials: 'JW',
    since: 2018,
    superhost: true,
    responseRate: 98,
    responseTime: 'within a few hours',
    bio: 'Ski patroller in winter, trail builder in summer. Ask me where the quiet runs are and I will draw you a map.',
    livesIn: 'Boulder, Colorado',
    languages: 'English',
  },
  priya: {
    id: 'priya',
    name: 'Priya Raman',
    initials: 'PR',
    since: 2019,
    superhost: true,
    responseRate: 97,
    responseTime: 'within an hour',
    bio: 'I run a small design studio and host two places I built with my brother. We are slow renovators and fast repliers.',
    livesIn: 'Flagstaff, Arizona',
    languages: 'English, Tamil, French',
  },
  dell: {
    id: 'dell',
    name: 'Dell Harker',
    initials: 'DH',
    since: 2016,
    superhost: false,
    responseRate: 96,
    responseTime: 'same day',
    bio: 'Third-generation rancher. The desert is better in person than in photos, and I have never been wrong about that.',
    livesIn: 'Joshua Tree, California',
    languages: 'English',
  },
  tessa: {
    id: 'tessa',
    name: 'Tessa Boone',
    initials: 'TB',
    since: 2017,
    superhost: true,
    responseRate: 99,
    responseTime: 'within an hour',
    bio: 'Former hotelier who thinks a good rental should feel like a friend lent you their place, not like a lobby with a keypad.',
    livesIn: 'Portland, Oregon',
    languages: 'English',
  },
  marcus: {
    id: 'marcus',
    name: 'Marcus Ellery',
    initials: 'ME',
    since: 2020,
    superhost: false,
    responseRate: 95,
    responseTime: 'within a few hours',
    bio: 'Chef turned host. There is always something simmering when you arrive, and the good knife is the one on the left.',
    livesIn: 'Miami, Florida',
    languages: 'English, Portuguese',
  },
  aiko: {
    id: 'aiko',
    name: 'Aiko Nakamura',
    initials: 'AN',
    since: 2018,
    superhost: true,
    responseRate: 98,
    responseTime: 'within an hour',
    bio: 'Grew up on the island. I stock the kitchen with things I actually cook and the shed with things you will actually use.',
    livesIn: 'Key West, Florida',
    languages: 'English, Japanese',
  },
  ben: {
    id: 'ben',
    name: 'Ben Alder',
    initials: 'BA',
    since: 2019,
    superhost: true,
    responseRate: 97,
    responseTime: 'same day',
    bio: 'Carpenter, sailor, part-time tour guide on weekends. If something is broken I would rather fix it than apologise for it.',
    livesIn: 'Rockland, Maine',
    languages: 'English',
  },
}

/**
 * 14 listings across 10 destinations. Prices are USD per night; `cleaningFee` is
 * a one-off charge. Coordinates drive the mock map markers.
 */
export const LISTINGS = [
  {
    id: 'cypress-point-cabin',
    title: 'Cypress Point Cabin',
    type: 'cabin',
    destination: 'big-sur',
    city: 'Big Sur',
    state: 'California',
    stateCode: 'CA',
    region: 'West',
    lat: 36.2704,
    lng: -121.8081,
    price: 420,
    cleaningFee: 180,
    rating: 4.94,
    reviewCount: 128,
    guests: 4,
    bedrooms: 2,
    beds: 2,
    baths: 2,
    host: HOSTS.marisol,
    featured: true,
    collections: ['Coastal', 'Design'],
    summary: 'Cedar cabin on the ridge above the Pacific, with a deck built for watching fog roll in.',
    description: [
      'A quiet two-bedroom cabin ten minutes up a private road from the highway. The living room is one long window facing west, so the whole house fills with light in the afternoon.',
      'The kitchen is small but serious: gas range, sharp knives, a pantry stocked with coffee from a roaster in Carmel. Bring groceries, the nearest market is a 25 minute drive.',
      'Cell service is patchy by design. There is fibre wifi for anyone who needs it, and a landline for the rest of us.',
    ],
    amenities: ['wifi', 'kitchen', 'washer', 'heating', 'fireplace', 'deck', 'parking', 'workspace', 'bbq', 'ev'],
    sleeping: [
      { label: 'Bedroom 1', detail: 'King bed, ocean view' },
      { label: 'Bedroom 2', detail: 'Queen bed, garden side' },
      { label: 'Living room', detail: 'Sofa converts to a double' },
    ],
    rules: ['No parties or events', 'Quiet hours after 10pm', 'No smoking anywhere on the property', 'Not suitable for children under 5 (open deck, unfenced drop)'],
    checkIn: '4:00 PM',
    checkOut: '11:00 AM',
    minNights: 2,
    blocked: [[4, 9], [22, 26], [41, 44]],
  },
  {
    id: 'sands-end-beach-house',
    title: "Sand's End Beach House",
    type: 'beachhouse',
    destination: 'cannon-beach',
    city: 'Cannon Beach',
    state: 'Oregon',
    stateCode: 'OR',
    region: 'Pacific',
    lat: 45.8918,
    lng: -123.9615,
    price: 365,
    cleaningFee: 160,
    rating: 4.88,
    reviewCount: 214,
    guests: 8,
    bedrooms: 4,
    beds: 5,
    baths: 3,
    host: HOSTS.tessa,
    featured: true,
    collections: ['Coastal', 'Family'],
    summary: 'Shingled beach house one dune back from the sand, with a wood stove and a deep porch.',
    description: [
      'Four bedrooms spread across two floors, which makes it work for two families or a group of friends who still want their own space.',
      'The porch is where everyone ends up. Two rockers, a long table, and a path straight over the dune to the beach.',
      'Wetsuits, beach chairs and a crab pot live in the shed. Help yourself, and rinse the sand off before you come back in.',
    ],
    amenities: ['wifi', 'kitchen', 'washer', 'heating', 'fireplace', 'beach', 'deck', 'parking', 'tv', 'crib', 'pets'],
    sleeping: [
      { label: 'Bedroom 1', detail: 'King bed, ground floor' },
      { label: 'Bedroom 2', detail: 'Queen bed' },
      { label: 'Bedroom 3', detail: 'Two twin beds' },
      { label: 'Bedroom 4', detail: 'Queen bed, upstairs' },
      { label: 'Living room', detail: 'Single daybed' },
    ],
    rules: ['Pets welcome, two maximum', 'No parties or events', 'Please rinse wetsuits at the outdoor tap', 'Quiet hours after 10pm'],
    checkIn: '4:00 PM',
    checkOut: '10:00 AM',
    minNights: 2,
    blocked: [[2, 6], [17, 21], [33, 39]],
  },
  {
    id: 'tahoe-ridge-cabin',
    title: 'Tahoe Ridge Cabin',
    type: 'cabin',
    destination: 'lake-tahoe',
    city: 'South Lake Tahoe',
    state: 'California',
    stateCode: 'CA',
    region: 'West',
    lat: 38.9399,
    lng: -119.9772,
    price: 290,
    cleaningFee: 140,
    rating: 4.91,
    reviewCount: 176,
    guests: 6,
    bedrooms: 3,
    beds: 4,
    baths: 2,
    host: HOSTS.jonah,
    featured: false,
    collections: ['Mountain', 'Weekend'],
    summary: 'Timber A-frame with a hot tub under the pines, fifteen minutes from the lifts.',
    description: [
      'Built in 1974 and renovated in 2021, so it has the bones of an old ski cabin and none of the draft.',
      'Upstairs is one open room with a wood stove and a wall of windows. The bunk room sleeps four and is genuinely popular with kids.',
      'Hot tub on the lower deck, cleared after every snowfall. Bring slippers, the deck gets cold.',
    ],
    amenities: ['wifi', 'kitchen', 'washer', 'heating', 'hot_tub', 'fireplace', 'deck', 'parking', 'tv', 'ev'],
    sleeping: [
      { label: 'Bedroom 1', detail: 'Queen bed, loft level' },
      { label: 'Bedroom 2', detail: 'Queen bed, main level' },
      { label: 'Bunk room', detail: 'Two twin bunks (sleeps 4)' },
    ],
    rules: ['No parties or events', 'Hot tub closes at 10pm', 'Snow chains required November to April', 'No smoking'],
    checkIn: '4:00 PM',
    checkOut: '11:00 AM',
    minNights: 2,
    blocked: [[3, 5], [12, 18], [29, 32]],
  },
  {
    id: 'joshua-tree-desert-villa',
    title: 'Joshua Tree Desert Villa',
    type: 'villa',
    destination: 'joshua-tree',
    city: 'Joshua Tree',
    state: 'California',
    stateCode: 'CA',
    region: 'Southwest',
    lat: 34.1347,
    lng: -116.3131,
    price: 480,
    cleaningFee: 200,
    rating: 4.97,
    reviewCount: 96,
    guests: 6,
    bedrooms: 3,
    beds: 3,
    baths: 3,
    host: HOSTS.dell,
    featured: true,
    collections: ['Desert', 'Design'],
    summary: 'Low-slung desert villa with an outdoor bath, a plunge pool and nothing but boulders behind it.',
    description: [
      'The house sits on five acres at the end of a dirt road, angled so no neighbour is visible from the pool.',
      'Concrete floors, plaster walls, and a kitchen that opens entirely to the courtyard. It was designed for warm evenings.',
      'The outdoor tub fills in about ten minutes. Best at dusk, when the sky goes pink behind the rocks.',
    ],
    amenities: ['wifi', 'kitchen', 'ac', 'heating', 'pool', 'firepit', 'deck', 'parking', 'outdoor_shower', 'workspace', 'ev'],
    sleeping: [
      { label: 'Bedroom 1', detail: 'King bed, courtyard doors' },
      { label: 'Bedroom 2', detail: 'Queen bed' },
      { label: 'Bedroom 3', detail: 'Queen bed, separate entrance' },
    ],
    rules: ['No parties or events', 'No fires during county fire restrictions', 'Please do not walk into the boulders after dark', 'No smoking'],
    checkIn: '3:00 PM',
    checkOut: '11:00 AM',
    minNights: 2,
    blocked: [[6, 10], [19, 23], [36, 42]],
  },
  {
    id: 'red-rock-villa',
    title: 'Red Rock Villa',
    type: 'villa',
    destination: 'sedona',
    city: 'Sedona',
    state: 'Arizona',
    stateCode: 'AZ',
    region: 'Southwest',
    lat: 34.8697,
    lng: -111.761,
    price: 395,
    cleaningFee: 175,
    rating: 4.86,
    reviewCount: 142,
    guests: 8,
    bedrooms: 4,
    beds: 4,
    baths: 3,
    host: HOSTS.priya,
    featured: false,
    collections: ['Desert', 'Family'],
    summary: 'Terracotta villa facing Cathedral Rock, with a long veranda and a courtyard fire pit.',
    description: [
      'Four bedrooms around a central courtyard, which keeps the house cool in the afternoon and loud in a good way at dinner.',
      'Trailheads for Cathedral Rock and Bell Rock are within a ten minute drive. The host keeps printed maps and a headlamp in the hall cupboard.',
      'The fire pit is wood-burning. Please check county fire restrictions before lighting it in summer.',
    ],
    amenities: ['wifi', 'kitchen', 'ac', 'heating', 'firepit', 'deck', 'parking', 'bbq', 'washer', 'tv', 'crib'],
    sleeping: [
      { label: 'Bedroom 1', detail: 'King bed, veranda access' },
      { label: 'Bedroom 2', detail: 'Queen bed' },
      { label: 'Bedroom 3', detail: 'Queen bed' },
      { label: 'Bedroom 4', detail: 'Two twin beds' },
    ],
    rules: ['No parties or events', 'Quiet hours after 10pm', 'Fire pit subject to county restrictions', 'No smoking'],
    checkIn: '4:00 PM',
    checkOut: '10:00 AM',
    minNights: 2,
    blocked: [[8, 13], [25, 28], [44, 48]],
  },
  {
    id: 'aspen-hollow-lodge',
    title: 'Aspen Hollow Lodge',
    type: 'house',
    destination: 'aspen',
    city: 'Aspen',
    state: 'Colorado',
    stateCode: 'CO',
    region: 'West',
    lat: 39.1911,
    lng: -106.8175,
    price: 780,
    cleaningFee: 320,
    rating: 4.95,
    reviewCount: 74,
    guests: 10,
    bedrooms: 5,
    beds: 6,
    baths: 4,
    host: HOSTS.jonah,
    featured: true,
    collections: ['Mountain', 'Family', 'Design'],
    summary: 'Stone and timber lodge with a boot room, a sauna and space for ten.',
    description: [
      'A proper ski house: heated boot room at the entrance, drying racks for gloves, and a shuttle stop at the end of the drive.',
      'The main room has a twenty foot stone fireplace and enough seating for everyone to be in it at once.',
      'The sauna is wood-fired and takes about forty minutes to come up to temperature. Instructions are on the wall.',
    ],
    amenities: ['wifi', 'kitchen', 'washer', 'heating', 'fireplace', 'sauna', 'parking', 'tv', 'workspace', 'ev', 'crib'],
    sleeping: [
      { label: 'Bedroom 1', detail: 'King bed, fireplace' },
      { label: 'Bedroom 2', detail: 'King bed' },
      { label: 'Bedroom 3', detail: 'Queen bed' },
      { label: 'Bedroom 4', detail: 'Two twin beds' },
      { label: 'Bedroom 5', detail: 'Two twin beds' },
      { label: 'Great room', detail: 'Sofa bed' },
    ],
    rules: ['No parties or events', 'No smoking', 'Sauna must be attended while lit', 'Four wheel drive recommended in winter'],
    checkIn: '4:00 PM',
    checkOut: '11:00 AM',
    minNights: 3,
    blocked: [[5, 12], [21, 27], [40, 46]],
  },
  {
    id: 'ocean-drive-apartment',
    title: 'Ocean Drive Apartment',
    type: 'apartment',
    destination: 'miami-beach',
    city: 'Miami Beach',
    state: 'Florida',
    stateCode: 'FL',
    region: 'South',
    lat: 25.7825,
    lng: -80.13,
    price: 340,
    cleaningFee: 130,
    rating: 4.79,
    reviewCount: 288,
    guests: 4,
    bedrooms: 2,
    beds: 2,
    baths: 2,
    host: HOSTS.marcus,
    featured: false,
    collections: ['City', 'Coastal'],
    summary: 'Art Deco two-bedroom one block from the sand, with a balcony over the boulevard.',
    description: [
      'Second floor of a 1939 building, restored in 2022 with the original terrazzo floors kept and the bathrooms replaced.',
      'The balcony faces the boulevard. It is lively at night, which is either the point or the reason to bring earplugs.',
      'Beach towels, chairs and an umbrella are in the hall closet. The beach is one block east.',
    ],
    amenities: ['wifi', 'kitchen', 'ac', 'washer', 'beach', 'parking', 'tv', 'workspace'],
    sleeping: [
      { label: 'Bedroom 1', detail: 'Queen bed, balcony' },
      { label: 'Bedroom 2', detail: 'Double bed' },
    ],
    rules: ['No parties or events', 'Building quiet hours after 10pm', 'No smoking on the balcony', 'One parking space included'],
    checkIn: '3:00 PM',
    checkOut: '11:00 AM',
    minNights: 2,
    blocked: [[1, 4], [15, 20], [31, 35]],
  },
  {
    id: 'conch-cottage',
    title: 'Conch Cottage',
    type: 'beachhouse',
    destination: 'key-west',
    city: 'Key West',
    state: 'Florida',
    stateCode: 'FL',
    region: 'South',
    lat: 24.5551,
    lng: -81.78,
    price: 410,
    cleaningFee: 165,
    rating: 4.9,
    reviewCount: 191,
    guests: 5,
    bedrooms: 3,
    beds: 3,
    baths: 2,
    host: HOSTS.aiko,
    featured: true,
    collections: ['Coastal', 'Weekend'],
    summary: 'Classic conch cottage with a shaded garden, outdoor shower and two cruiser bikes.',
    description: [
      'One of the small wooden houses the island is known for, with a wraparound porch and a garden that stays cool all day.',
      'Two cruiser bikes come with the cottage. The old town is flat and everything is ten minutes away.',
      'Outdoor shower off the back porch, which is the correct way to end a beach day.',
    ],
    amenities: ['wifi', 'kitchen', 'ac', 'washer', 'outdoor_shower', 'deck', 'beach', 'parking', 'pets', 'tv'],
    sleeping: [
      { label: 'Bedroom 1', detail: 'Queen bed, garden doors' },
      { label: 'Bedroom 2', detail: 'Queen bed' },
      { label: 'Bedroom 3', detail: 'Single bed' },
    ],
    rules: ['Pets welcome, one maximum', 'No parties or events', 'Bikes must be locked to the rack', 'No smoking indoors'],
    checkIn: '4:00 PM',
    checkOut: '11:00 AM',
    minNights: 2,
    blocked: [[7, 11], [24, 30], [45, 49]],
  },
  {
    id: 'forsyth-flat',
    title: 'Forsyth Flat',
    type: 'apartment',
    destination: 'savannah',
    city: 'Savannah',
    state: 'Georgia',
    stateCode: 'GA',
    region: 'South',
    lat: 32.0717,
    lng: -81.0957,
    price: 235,
    cleaningFee: 105,
    rating: 4.84,
    reviewCount: 207,
    guests: 4,
    bedrooms: 2,
    beds: 2,
    baths: 1,
    host: HOSTS.tessa,
    featured: false,
    collections: ['City', 'Design'],
    summary: 'Second-floor flat on a quiet square, with twelve foot ceilings and live oaks outside.',
    description: [
      'Tall windows, heart pine floors, and a sitting room that gets the morning sun through the oaks.',
      'Forsyth Park is two blocks one way, coffee and a bakery two blocks the other.',
      'Street parking is by permit. The host leaves a visitor pass in the kitchen drawer.',
    ],
    amenities: ['wifi', 'kitchen', 'ac', 'heating', 'washer', 'workspace', 'tv'],
    sleeping: [
      { label: 'Bedroom 1', detail: 'Queen bed' },
      { label: 'Bedroom 2', detail: 'Double bed' },
    ],
    rules: ['No parties or events', 'Second floor, no lift', 'Quiet hours after 10pm', 'No smoking'],
    checkIn: '3:00 PM',
    checkOut: '11:00 AM',
    minNights: 2,
    blocked: [[3, 7], [18, 22], [34, 38]],
  },
  {
    id: 'harborside-house',
    title: 'Harborside House',
    type: 'house',
    destination: 'bar-harbor',
    city: 'Bar Harbor',
    state: 'Maine',
    stateCode: 'ME',
    region: 'Northeast',
    lat: 44.3876,
    lng: -68.2039,
    price: 320,
    cleaningFee: 155,
    rating: 4.87,
    reviewCount: 119,
    guests: 7,
    bedrooms: 4,
    beds: 4,
    baths: 2,
    host: HOSTS.ben,
    featured: false,
    collections: ['Coastal', 'Family'],
    summary: 'White clapboard house above the harbour, with a screened porch and a wood stove.',
    description: [
      'The screened porch faces the water and is where breakfast happens, even in September with a blanket.',
      'Acadia entrance is a five minute drive. The host leaves a park pass on the hook by the door.',
      'The kitchen is stocked for lobster nights: two big pots, crackers, and a roll of paper towels you will need.',
    ],
    amenities: ['wifi', 'kitchen', 'washer', 'heating', 'fireplace', 'deck', 'parking', 'tv', 'crib', 'pets'],
    sleeping: [
      { label: 'Bedroom 1', detail: 'Queen bed, harbour view' },
      { label: 'Bedroom 2', detail: 'Queen bed' },
      { label: 'Bedroom 3', detail: 'Two twin beds' },
      { label: 'Bedroom 4', detail: 'Single bed' },
    ],
    rules: ['Pets welcome, two maximum', 'No parties or events', 'Shoes off at the door, please', 'No smoking'],
    checkIn: '4:00 PM',
    checkOut: '10:00 AM',
    minNights: 2,
    blocked: [[9, 14], [26, 31], [43, 47]],
  },
  {
    id: 'hudson-valley-farmhouse',
    title: 'Hudson Valley Farmhouse',
    type: 'house',
    destination: 'hudson-valley',
    city: 'Rhinebeck',
    state: 'New York',
    stateCode: 'NY',
    region: 'Northeast',
    lat: 41.9268,
    lng: -73.9126,
    price: 275,
    cleaningFee: 135,
    rating: 4.86,
    reviewCount: 172,
    guests: 8,
    bedrooms: 4,
    beds: 5,
    baths: 3,
    host: HOSTS.tessa,
    featured: true,
    collections: ['Family', 'Design'],
    summary: '1880s farmhouse on four acres, with a pond, an orchard and a very good porch.',
    description: [
      'Four bedrooms upstairs, all with window seats, and a kitchen that was extended in 2019 with a long table for eight.',
      'Apple trees in the orchard, a rowboat on the pond, and a fire pit with a stack of seasoned wood.',
      'Ten minutes to Rhinebeck for dinner, twenty to the train if you are coming up from the city.',
    ],
    amenities: ['wifi', 'kitchen', 'washer', 'heating', 'fireplace', 'firepit', 'deck', 'parking', 'tv', 'crib', 'workspace', 'ev'],
    sleeping: [
      { label: 'Bedroom 1', detail: 'King bed' },
      { label: 'Bedroom 2', detail: 'Queen bed' },
      { label: 'Bedroom 3', detail: 'Queen bed' },
      { label: 'Bedroom 4', detail: 'Two twin beds' },
      { label: 'Study', detail: 'Daybed' },
    ],
    rules: ['No parties or events', 'Pond is unsupervised, children must be accompanied', 'No smoking', 'Quiet hours after 10pm'],
    checkIn: '4:00 PM',
    checkOut: '11:00 AM',
    minNights: 2,
    blocked: [[2, 5], [16, 20], [30, 36]],
  },
  {
    id: 'blue-ridge-frame',
    title: 'Blue Ridge Frame',
    type: 'cabin',
    destination: 'asheville',
    city: 'Asheville',
    state: 'North Carolina',
    stateCode: 'NC',
    region: 'South',
    lat: 35.5951,
    lng: -82.5515,
    price: 260,
    cleaningFee: 125,
    rating: 4.92,
    reviewCount: 236,
    guests: 6,
    bedrooms: 3,
    beds: 3,
    baths: 2,
    host: HOSTS.jonah,
    featured: true,
    collections: ['Mountain', 'Design', 'Weekend'],
    summary: 'Glass-fronted cabin on a ridge with a wood-fired tub and long mountain views.',
    description: [
      'Built in 2020, mostly of glass and blackened timber, facing the ridge line.',
      'The wood-fired tub on the deck takes about an hour to heat. Start it when you arrive and eat late.',
      'The Blue Ridge Parkway is six minutes away, and there is a trailhead at the bottom of the access road.',
    ],
    amenities: ['wifi', 'kitchen', 'heating', 'hot_tub', 'fireplace', 'deck', 'parking', 'workspace', 'tv', 'ev'],
    sleeping: [
      { label: 'Bedroom 1', detail: 'King bed, ridge view' },
      { label: 'Bedroom 2', detail: 'Queen bed' },
      { label: 'Bedroom 3', detail: 'Queen bed' },
    ],
    rules: ['No parties or events', 'Wood-fired tub must be attended', 'Steep gravel drive, all-wheel drive recommended', 'No smoking'],
    checkIn: '4:00 PM',
    checkOut: '11:00 AM',
    minNights: 2,
    blocked: [[4, 8], [20, 25], [38, 43]],
  },
  {
    id: 'sleeping-bear-cabin',
    title: 'Sleeping Bear Dunes Cabin',
    type: 'cabin',
    destination: 'sleeping-bear',
    city: 'Empire',
    state: 'Michigan',
    stateCode: 'MI',
    region: 'Midwest',
    lat: 44.8117,
    lng: -86.0533,
    price: 245,
    cleaningFee: 120,
    rating: 4.81,
    reviewCount: 133,
    guests: 5,
    bedrooms: 3,
    beds: 4,
    baths: 2,
    host: HOSTS.priya,
    featured: false,
    collections: ['Family', 'Weekend'],
    summary: 'Timber cabin minutes from the dune climb, with a fire pit and a screened sleeping porch.',
    description: [
      'The lake is a short drive, the dunes are closer. The cabin is set back in the trees so the fire pit is genuinely private.',
      'The sleeping porch has two single beds and screens on three sides. Popular from June to September only.',
      'Firewood is provided. Please do not bring your own, to keep local pests out of the woods.',
    ],
    amenities: ['wifi', 'kitchen', 'heating', 'firepit', 'deck', 'parking', 'bbq', 'washer', 'pets'],
    sleeping: [
      { label: 'Bedroom 1', detail: 'Queen bed' },
      { label: 'Bedroom 2', detail: 'Two twin beds' },
      { label: 'Sleeping porch', detail: 'Two single beds, screened' },
    ],
    rules: ['Pets welcome, two maximum', 'No parties or events', 'Firewood provided, do not bring your own', 'No smoking'],
    checkIn: '4:00 PM',
    checkOut: '11:00 AM',
    minNights: 2,
    blocked: [[6, 12], [23, 27], [39, 44]],
  },
  {
    id: 'taos-adobe-villa',
    title: 'Adobe Courtyard Villa',
    type: 'villa',
    destination: 'taos',
    city: 'Taos',
    state: 'New Mexico',
    stateCode: 'NM',
    region: 'Southwest',
    lat: 36.4072,
    lng: -105.5734,
    price: 340,
    cleaningFee: 150,
    rating: 4.89,
    reviewCount: 88,
    guests: 6,
    bedrooms: 3,
    beds: 3,
    baths: 2,
    host: HOSTS.dell,
    featured: false,
    collections: ['Desert', 'Design'],
    summary: 'Earth-walled adobe villa around a courtyard, with a kiva fireplace and mountain views.',
    description: [
      'Thick adobe walls keep the house cool without air conditioning, which is the entire trick.',
      'The kiva fireplace in the sitting room is wood burning; firewood and matches are by the hearth. The chimney is cleaned each October.',
      'The courtyard has a table for six and a view of the Sangre de Cristo range.',
    ],
    amenities: ['wifi', 'kitchen', 'heating', 'fireplace', 'deck', 'parking', 'workspace', 'pets', 'outdoor_shower'],
    sleeping: [
      { label: 'Bedroom 1', detail: 'King bed, courtyard door' },
      { label: 'Bedroom 2', detail: 'Queen bed' },
      { label: 'Bedroom 3', detail: 'Two twin beds' },
    ],
    rules: ['Pets welcome, one maximum', 'No parties or events', 'Kiva fireplace: burn only the wood provided', 'No smoking'],
    checkIn: '4:00 PM',
    checkOut: '11:00 AM',
    minNights: 2,
    blocked: [[10, 15], [28, 33], [46, 50]],
  },
]

/* ------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* ------------------------------------------------------------------------- */

/** Deterministic PRNG so demo reviews and ratings never shuffle between loads. */
function seeded(seed) {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return function () {
    h = Math.imul(h ^ (h >>> 16), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

const GUEST_NAMES = [
  ['Hannah Cole', 'HC'], ['Diego Marín', 'DM'], ['Sarah Whitfield', 'SW'], ['Ade Okafor', 'AO'],
  ['Lena Fischer', 'LF'], ['Chris Patel', 'CP'], ['Maya Chen', 'MC'], ['Owen Brady', 'OB'],
  ['Isabel Ruiz', 'IR'], ['Noah Grant', 'NG'], ['Priya Raman', 'PR'], ['Elliot Jones', 'EJ'],
]

const REVIEW_TEXT = [
  { rating: 5, text: 'Exactly as described, and the photos undersell the light. We cooked every night and never once wished we were out.' },
  { rating: 5, text: 'Check-in took ninety seconds. The place was spotless and the host answered every question before we finished typing it.' },
  { rating: 5, text: 'We came for three nights and stayed for five. The bed is genuinely comfortable, which is not always true in rentals.' },
  { rating: 5, text: 'The kind of place that makes you cancel your dinner reservation. Quiet, well stocked, and beautifully put together.' },
  { rating: 4, text: 'Beautiful space and a very easy stay. Only note is that the road in is unlit at night, so arrive before dark.' },
  { rating: 5, text: 'Second time here. Same host, same care, and they remembered we like the coffee from the place down the road.' },
  { rating: 4, text: 'Great base for the trails. Kitchen had everything we needed. Cell service is patchy, which we ended up liking.' },
  { rating: 5, text: 'Woke up to the view and did not open my laptop once. The outdoor space is the whole reason to book this one.' },
  { rating: 5, text: 'Spotless, thoughtful, and quiet at night. The little details (good knives, real towels) make a difference.' },
  { rating: 4, text: 'Lovely stay for our group of six. Water pressure upstairs is modest but everything else was excellent.' },
]

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November']

/** Deterministic demo reviews for a listing. */
export function reviewsFor(listing) {
  const rand = seeded('reviews-' + listing.id)
  const count = Math.min(6, listing.reviewCount)
  return Array.from({ length: count }, (_, i) => {
    const guest = GUEST_NAMES[Math.floor(rand() * GUEST_NAMES.length)]
    const base = REVIEW_TEXT[Math.floor(rand() * REVIEW_TEXT.length)]
    return {
      id: `${listing.id}-r${i}`,
      guest: guest[0],
      initials: guest[1],
      date: `${MONTHS[Math.floor(rand() * MONTHS.length)]} ${2025 + Math.floor(rand() * 2)}`,
      rating: base.rating,
      text: base.text,
    }
  })
}

/** Rating breakdown shown beside the reviews. */
export function ratingBreakdown(listing) {
  const rand = seeded('breakdown-' + listing.id)
  const labels = ['Cleanliness', 'Accuracy', 'Check-in', 'Communication', 'Location', 'Value']
  return labels.map((label) => ({ label, value: Math.round((4.6 + rand() * 0.38) * 10) / 10 }))
}

/** Four photos per listing, in a fixed order: exterior, living, bedroom, detail. */
export function photosFor(listing) {
  return [1, 2, 3, 4].map((n) => `assets/img/${listing.id}-${n}.webp`)
}

export const PHOTO_ORDER = ['Exterior', 'Living space', 'Bedroom', 'Details']

/* ------------------------------------------------------------------------- */
/* Query helpers - the seam a real API would replace                          */
/* ------------------------------------------------------------------------- */

export function getListing(id) {
  return LISTINGS.find((l) => l.id === id) || null
}

export function destinationName(slug) {
  const d = DESTINATIONS.find((x) => x.slug === slug)
  return d ? `${d.name}, ${d.state}` : ''
}

/** Unique hosts, in listing order. */
export function allHosts() {
  const seen = new Map()
  LISTINGS.forEach((l) => {
    if (!seen.has(l.host.id)) seen.set(l.host.id, l.host)
  })
  return [...seen.values()]
}

export function getHost(id) {
  return allHosts().find((h) => h.id === id) || null
}

export function listingsForHost(hostId) {
  return LISTINGS.filter((l) => l.host.id === hostId)
}

export function listingsForDestination(slug) {
  return LISTINGS.filter((l) => l.destination === slug)
}

/** Destination tiles, each borrowing a photo from a real listing in that place. */
export function destinationsWithPhotos() {
  return DESTINATIONS.map((d) => {
    const first = LISTINGS.find((l) => l.destination === d.slug)
    return {
      ...d,
      photo: first ? photosFor(first)[0] : 'assets/img/hero-coast-road.webp',
      count: listingsForDestination(d.slug).length,
    }
  })
}

export function amenity(id) {
  return AMENITIES.find((a) => a.id === id) || { id, label: id, note: '', group: 'Other' }
}

export function typeLabel(type) {
  const t = PROPERTY_TYPES.find((x) => x.id === type)
  return t ? t.label : type
}

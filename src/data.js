export const CAMPUSES = [
  { id: "all", name: "All University Campuses" },
  { id: "north", name: "North Main Campus" },
  { id: "science", name: "Engineering & Science Quad" },
  { id: "medical", name: "Downtown Medical Campus" },
  { id: "west", name: "West Athletics & Commons" }
];

export const BUILDINGS = [
  { id: "Main Library", campus: "north", label: "Main Library (2nd Floor & Atrium)", lat: 37.4275, lng: -122.1697, x: 42, y: 38 },
  { id: "Student Union", campus: "north", label: "Student Union Commons", lat: 37.4266, lng: -122.1708, x: 30, y: 52 },
  { id: "Arts & Humanities Hall", campus: "north", label: "Arts & Humanities Hall", lat: 37.4282, lng: -122.1715, x: 24, y: 28 },
  { id: "Science & Engineering Hall", campus: "science", label: "Science & Engineering Hall", lat: 37.4291, lng: -122.1674, x: 66, y: 32 },
  { id: "Robotics Innovation Lab", campus: "science", label: "Robotics Innovation Lab", lat: 37.4298, lng: -122.1662, x: 78, y: 24 },
  { id: "Health Sciences Pavilion", campus: "medical", label: "Health Sciences Pavilion", lat: 37.4314, lng: -122.1742, x: 18, y: 70 },
  { id: "Athletic & Rec Center", campus: "west", label: "Athletic & Rec Center", lat: 37.4248, lng: -122.1668, x: 72, y: 74 },
  { id: "Dining Commons", campus: "west", label: "West Dining Commons", lat: 37.4254, lng: -122.1726, x: 36, y: 78 }
];

export const ITEM_PHOTO_URLS = {
  backpack: "./assets/items/backpack.jpg",
  earbuds: "./assets/items/earbuds.jpg",
  bottle: "./assets/items/bottle.jpg",
  keys: "./assets/items/keys.jpg",
  glasses: "./assets/items/glasses.jpg"
};

export function getDistanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function findNearestBuilding(lat, lng) {
  let best = BUILDINGS[0];
  let bestDist = Infinity;
  for (const b of BUILDINGS) {
    const d = getDistanceMeters(lat, lng, b.lat, b.lng);
    if (d < bestDist) {
      bestDist = d;
      best = b;
    }
  }
  return { building: best, distanceMeters: bestDist };
}

export const CATEGORIES = [
  "Electronics",
  "Bags & Backpacks",
  "Keys & IDs",
  "Bottles & Drinkware",
  "Clothing & Accessories",
  "Books & Study Gear",
  "Wallets & Cards"
];

export const PICKUP_LOCATIONS = [
  {
    id: "lib-desk",
    name: "Main Library — Front Security Desk",
    hours: "Mon–Sun, 8:00 AM – 9:00 PM",
    campus: "north",
    lat: 37.4275,
    lng: -122.1697
  },
  {
    id: "union-info",
    name: "Student Union — Campus Lost & Found Counter",
    hours: "Mon–Fri, 9:00 AM – 6:00 PM",
    campus: "north",
    lat: 37.4266,
    lng: -122.1708
  },
  {
    id: "sci-kiosk",
    name: "Science & Engineering Hall — Ground Safety Kiosk",
    hours: "Mon–Fri, 8:30 AM – 7:00 PM",
    campus: "science",
    lat: 37.4291,
    lng: -122.1674
  },
  {
    id: "safety-hq",
    name: "Campus Safety Office — Public Lobby",
    hours: "24/7 Staffed Public Reception",
    campus: "west",
    lat: 37.4248,
    lng: -122.1668
  }
];

export const PICKUP_WINDOWS = [
  "Today, 2:00 PM – 4:00 PM",
  "Today, 4:30 PM – 6:30 PM",
  "Tomorrow, 10:00 AM – 12:00 PM",
  "Tomorrow, 1:30 PM – 3:30 PM"
];

export const SAMPLE_PHOTO_OPTIONS = [
  { key: "backpack", label: "Navy Backpack" },
  { key: "earbuds", label: "Wireless Earbuds" },
  { key: "bottle", label: "Sky Insulated Bottle" },
  { key: "laptop", label: "Silver Laptop" },
  { key: "keys", label: "Campus Keychain" },
  { key: "glasses", label: "Tortoiseshell Glasses" }
];

export function getItemSvg(artKey = "backpack") {
  const artMap = {
    backpack: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Navy canvas backpack illustration">
        <defs>
          <linearGradient id="bg-bp" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#bae6fd"/>
            <stop offset="100%" stop-color="#7dd3fc"/>
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#bg-bp)"/>
        <path d="M128 52 C128 32 192 32 192 52" fill="none" stroke="#0f172a" stroke-width="8" stroke-linecap="round"/>
        <rect x="102" y="50" width="116" height="122" rx="28" fill="#1e3a8a" stroke="#0f172a" stroke-width="4"/>
        <rect x="118" y="102" width="84" height="54" rx="14" fill="#1d4ed8" stroke="#0f172a" stroke-width="3"/>
        <line x1="126" y1="116" x2="194" y2="116" stroke="#bae6fd" stroke-width="4" stroke-linecap="round"/>
        <circle cx="182" cy="80" r="10" fill="#f59e0b" stroke="#ffffff" stroke-width="2.5"/>
        <path d="M142 74 L178 74" stroke="#93c5fd" stroke-width="4" stroke-linecap="round"/>
      </svg>`,
    earbuds: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Wireless earbuds charging case illustration">
        <defs>
          <linearGradient id="bg-eb" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#e0f2fe"/>
            <stop offset="100%" stop-color="#93c5fd"/>
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#bg-eb)"/>
        <rect x="108" y="48" width="104" height="104" rx="28" fill="#ffffff" stroke="#0369a1" stroke-width="5"/>
        <line x1="108" y1="88" x2="212" y2="88" stroke="#94a3b8" stroke-width="3"/>
        <circle cx="160" cy="108" r="5" fill="#22c55e"/>
        <rect x="128" y="124" width="64" height="14" rx="7" fill="#0ea5e9"/>
        <circle cx="212" cy="60" r="11" fill="#0284c7" stroke="#ffffff" stroke-width="2.5"/>
      </svg>`,
    bottle: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Insulated water bottle illustration">
        <defs>
          <linearGradient id="bg-bt" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#cffafe"/>
            <stop offset="100%" stop-color="#7dd3fc"/>
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#bg-bt)"/>
        <rect x="142" y="28" width="36" height="18" rx="5" fill="#0f172a"/>
        <path d="M138 46 L182 46 L190 68 L190 166 C190 174 182 180 174 180 L146 180 C138 180 130 174 130 166 L130 68 Z" fill="#0284c7" stroke="#082f49" stroke-width="4"/>
        <rect x="130" y="96" width="60" height="28" fill="#ffffff" opacity="0.9"/>
        <circle cx="160" cy="110" r="8" fill="#0369a1"/>
        <path d="M142 146 L176 146" stroke="#bae6fd" stroke-width="4" stroke-linecap="round"/>
      </svg>`,
    laptop: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Silver 14-inch aluminum laptop on cafe table">
        <defs>
          <linearGradient id="oak-table" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#c49a6c"/>
            <stop offset="50%" stop-color="#b5895a"/>
            <stop offset="100%" stop-color="#9e7246"/>
          </linearGradient>
          <linearGradient id="alu-lid" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#eef2f6"/>
            <stop offset="48%" stop-color="#cfd6df"/>
            <stop offset="100%" stop-color="#aeb7c4"/>
          </linearGradient>
          <linearGradient id="alu-edge" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#94a3b8"/>
            <stop offset="50%" stop-color="#cbd5e1"/>
            <stop offset="100%" stop-color="#64748b"/>
          </linearGradient>
          <radialGradient id="cafe-light" cx="0.3" cy="0.2" r="0.8">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.35"/>
            <stop offset="100%" stop-color="#000000" stop-opacity="0.18"/>
          </radialGradient>
          <filter id="soft-shadow" x="-15%" y="-15%" width="130%" height="140%">
            <feDropShadow dx="0" dy="8" stdDeviation="7" flood-color="#1e1208" flood-opacity="0.38"/>
          </filter>
        </defs>
        <rect width="320" height="200" fill="url(#oak-table)"/>
        <rect width="320" height="200" fill="url(#cafe-light)"/>
        <g opacity="0.14" stroke="#5c3d22" stroke-width="1.2">
          <line x1="0" y1="32" x2="320" y2="34"/>
          <line x1="0" y1="74" x2="320" y2="71"/>
          <line x1="0" y1="126" x2="320" y2="128"/>
          <line x1="0" y1="168" x2="320" y2="166"/>
        </g>
        <g filter="url(#soft-shadow)">
          <rect x="64" y="44" width="192" height="114" rx="12" fill="url(#alu-lid)" stroke="#94a3b8" stroke-width="1.5"/>
          <rect x="64" y="152" width="192" height="7" rx="3" fill="url(#alu-edge)"/>
          <rect x="136" y="152" width="48" height="3.5" rx="1.5" fill="#475569" opacity="0.55"/>
        </g>
        <circle cx="160" cy="100" r="10" fill="#94a3b8" opacity="0.45"/>
        <g transform="translate(226, 68)">
          <circle cx="0" cy="0" r="11" fill="#fbbf24" stroke="#f59e0b" stroke-width="1.5"/>
          <circle cx="0" cy="0" r="7" fill="#fde68a"/>
        </g>
      </svg>`,
    keys: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Campus lanyard and keys illustration">
        <defs>
          <linearGradient id="bg-ky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#e0f2fe"/>
            <stop offset="100%" stop-color="#bae6fd"/>
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#bg-ky)"/>
        <path d="M126 24 L156 96 L188 24" fill="none" stroke="#0369a1" stroke-width="14" stroke-linecap="round"/>
        <circle cx="158" cy="108" r="22" fill="none" stroke="#334155" stroke-width="6"/>
        <rect x="148" y="126" width="14" height="44" rx="4" fill="#d97706" stroke="#78350f" stroke-width="2.5"/>
        <rect x="166" y="122" width="38" height="26" rx="5" fill="#ffffff" stroke="#0284c7" stroke-width="3"/>
        <line x1="172" y1="134" x2="196" y2="134" stroke="#0369a1" stroke-width="3"/>
      </svg>`,
    glasses: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Prescription eyeglasses and case illustration">
        <defs>
          <linearGradient id="bg-gl" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f0f9ff"/>
            <stop offset="100%" stop-color="#bae6fd"/>
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="url(#bg-gl)"/>
        <rect x="64" y="122" width="192" height="44" rx="18" fill="#0f172a" stroke="#38bdf8" stroke-width="3"/>
        <circle cx="116" cy="86" r="28" fill="#ffffff" fill-opacity="0.7" stroke="#78350f" stroke-width="7"/>
        <circle cx="204" cy="86" r="28" fill="#ffffff" fill-opacity="0.7" stroke="#78350f" stroke-width="7"/>
        <path d="M144 84 Q160 76 176 84" fill="none" stroke="#78350f" stroke-width="6"/>
      </svg>`,
    wallet: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Leather card wallet illustration">
        <rect width="320" height="200" fill="#bae6fd"/>
        <rect x="86" y="54" width="148" height="94" rx="16" fill="#7c2d12" stroke="#431407" stroke-width="4"/>
        <rect x="168" y="84" width="72" height="34" rx="10" fill="#9a3412" stroke="#fed7aa" stroke-width="2.5"/>
        <circle cx="186" cy="101" r="5" fill="#fde68a"/>
      </svg>`,
    book: `
      <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Textbook and calculator illustration">
        <rect width="320" height="200" fill="#cffafe"/>
        <rect x="90" y="42" width="140" height="118" rx="10" fill="#0369a1" stroke="#082f49" stroke-width="4"/>
        <rect x="108" y="62" width="104" height="30" rx="4" fill="#ffffff"/>
        <line x1="90" y1="54" x2="90" y2="150" stroke="#38bdf8" stroke-width="8"/>
      </svg>`
  };
  return artMap[artKey] || artMap.backpack;
}

export function createInitialData() {
  const reports = [
    {
      id: "RPT-1041",
      type: "lost",
      title: "Navy Canvas Laptop Backpack",
      category: "Bags & Backpacks",
      description: "Medium navy canvas backpack with padded laptop sleeve and side bottle pocket. Left near study booths.",
      distinguishingPublic: "Has a small yellow round enamel pin near the top handle.",
      privateVerificationTruth: "Inside front zipper pocket: green TI-84 calculator + Robotics Club sticker on inner flap.",
      campus: "north",
      building: "Main Library",
      date: "2026-12-08",
      timeWindow: "Afternoon (12 PM – 5 PM)",
      status: "Under Review",
      artKey: "backpack",
      imageDataUrl: "",
      contactPreference: "In-app campus messaging only",
      privateContact: "alex.rivera@campus.edu (hidden)",
      reporterId: "demo-user",
      reporterName: "Alex Rivera",
      createdAt: "2026-12-08T15:20:00"
    },
    {
      id: "RPT-1042",
      type: "found",
      title: "Dark Blue Backpack with Yellow Pin",
      category: "Bags & Backpacks",
      description: "Found tucked under a corner booth on the 2nd floor quiet reading area of Main Library.",
      distinguishingPublic: "Yellow circular pin on upper strap; dark blue fabric.",
      privateVerificationTruth: "Contains a green graphing calculator and Robotics Club decal inside the front pocket.",
      campus: "north",
      building: "Main Library",
      date: "2026-12-08",
      timeWindow: "Evening (5 PM – 9 PM)",
      status: "Under Review",
      artKey: "backpack",
      imageDataUrl: "",
      contactPreference: "Campus Security Desk handoff",
      privateContact: "library.desk@campus.edu (hidden)",
      reporterId: "staff-1",
      reporterName: "Library Desk Staff",
      createdAt: "2026-12-08T18:10:00"
    },
    {
      id: "RPT-1043",
      type: "lost",
      title: "White Wireless Earbuds in Sky Case",
      category: "Electronics",
      description: "Compact white wireless earbuds charging case inside a sky-blue silicone sleeve.",
      distinguishingPublic: "Tiny silver carabiner ring clipped to the side of the silicone sleeve.",
      privateVerificationTruth: "Case lid interior has initials 'M.P.' written in fine marker; Bluetooth name 'MayaPods'.",
      campus: "science",
      building: "Science & Engineering Hall",
      date: "2026-12-09",
      timeWindow: "Morning (8 AM – 12 PM)",
      status: "Open",
      artKey: "earbuds",
      imageDataUrl: "",
      contactPreference: "Masked campus email relay",
      privateContact: "maya.p@campus.edu (hidden)",
      reporterId: "student-2",
      reporterName: "Maya P.",
      createdAt: "2026-12-09T09:15:00"
    },
    {
      id: "RPT-1044",
      type: "found",
      title: "Wireless Earbuds Case (Blue Silicone Cover)",
      category: "Electronics",
      description: "Picked up from lecture hall Row D seat desk after morning Physics seminar.",
      distinguishingPublic: "Blue protective sleeve with small metal clip.",
      privateVerificationTruth: "Initials M.P. inside hinge; pairs as MayaPods.",
      campus: "science",
      building: "Science & Engineering Hall",
      date: "2026-12-09",
      timeWindow: "Morning (8 AM – 12 PM)",
      status: "Open",
      artKey: "earbuds",
      imageDataUrl: "",
      contactPreference: "In-app campus messaging only",
      privateContact: "finder.sci@campus.edu (hidden)",
      reporterId: "student-5",
      reporterName: "Jordan K.",
      createdAt: "2026-12-09T11:05:00"
    },
    {
      id: "RPT-1045",
      type: "lost",
      title: "Sky-Blue Insulated 32oz Bottle",
      category: "Bottles & Drinkware",
      description: "Matte sky-blue stainless water bottle left near the basketball courts bench.",
      distinguishingPublic: "White campus crest band around the center.",
      privateVerificationTruth: "Small dent on the bottom rim and a silver star sticker underneath.",
      campus: "west",
      building: "Athletic & Rec Center",
      date: "2026-12-07",
      timeWindow: "Evening (5 PM – 9 PM)",
      status: "Verified",
      artKey: "bottle",
      imageDataUrl: "",
      contactPreference: "In-app campus messaging only",
      privateContact: "demo-user@campus.edu (hidden)",
      reporterId: "demo-user",
      reporterName: "Alex Rivera",
      createdAt: "2026-12-07T19:00:00"
    },
    {
      id: "RPT-1046",
      type: "found",
      title: "Blue Stainless Water Bottle",
      category: "Bottles & Drinkware",
      description: "Turned in at Athletic & Rec Center front counter after intramural games.",
      distinguishingPublic: "White center band, black screw cap.",
      privateVerificationTruth: "Silver star sticker on base and minor bottom dent.",
      campus: "west",
      building: "Athletic & Rec Center",
      date: "2026-12-07",
      timeWindow: "Evening (5 PM – 9 PM)",
      status: "Verified",
      artKey: "bottle",
      imageDataUrl: "",
      contactPreference: "Campus Security Desk handoff",
      privateContact: "rec.desk@campus.edu (hidden)",
      reporterId: "staff-2",
      reporterName: "Rec Center Desk",
      createdAt: "2026-12-07T20:15:00"
    },
    {
      id: "RPT-1047",
      type: "lost",
      title: "Silver 14-inch Ultrabook Laptop",
      category: "Electronics",
      description: "Silver aluminum laptop left in Student Union cafe seating area.",
      distinguishingPublic: "Single gold sun sticker on top right corner of lid.",
      privateVerificationTruth: "Wallpaper is an alpine lake photo; asset tag ending in 7741 on bottom.",
      campus: "north",
      building: "Student Union",
      date: "2026-12-08",
      timeWindow: "Morning (8 AM – 12 PM)",
      status: "Open",
      artKey: "laptop",
      imageDataUrl: "",
      contactPreference: "Campus Security Desk handoff",
      privateContact: "elena.g@campus.edu (hidden)",
      reporterId: "student-8",
      reporterName: "Elena G.",
      createdAt: "2026-12-08T10:40:00"
    },
    {
      id: "RPT-1048",
      type: "found",
      title: "Tortoiseshell Glasses in Black Hard Case",
      category: "Clothing & Accessories",
      description: "Found on a table in West Dining Commons near the espresso bar.",
      distinguishingPublic: "Round tortoiseshell frames inside a black zip hard case.",
      privateVerificationTruth: "Microfiber cleaning cloth inside has 'Optica Lab' print and prescription card.",
      campus: "west",
      building: "Dining Commons",
      date: "2026-12-06",
      timeWindow: "Afternoon (12 PM – 5 PM)",
      status: "Returned",
      artKey: "glasses",
      imageDataUrl: "",
      contactPreference: "Campus Security Desk handoff",
      privateContact: "dining.lost@campus.edu (hidden)",
      reporterId: "staff-3",
      reporterName: "Dining Commons Lead",
      createdAt: "2026-12-06T14:20:00"
    },
    {
      id: "RPT-1049",
      type: "lost",
      title: "Round Tortoiseshell Prescription Glasses",
      category: "Clothing & Accessories",
      description: "Left my eyeglasses case on a dining booth after lunch.",
      distinguishingPublic: "Black hard-shell case with light blue piping.",
      privateVerificationTruth: "Contains Optica Lab cloth inside.",
      campus: "west",
      building: "Dining Commons",
      date: "2026-12-06",
      timeWindow: "Afternoon (12 PM – 5 PM)",
      status: "Returned",
      artKey: "glasses",
      imageDataUrl: "",
      contactPreference: "In-app campus messaging only",
      privateContact: "sam.t@campus.edu (hidden)",
      reporterId: "demo-user",
      reporterName: "Alex Rivera",
      createdAt: "2026-12-06T15:00:00"
    }
  ];

  const matches = [
    {
      id: "MTC-201",
      lostReportId: "RPT-1043",
      foundReportId: "RPT-1044",
      confidence: 94,
      reasons: [
        "Visual similarity",
        "Description overlap",
        "Same morning time window",
        "Same building (Science & Engineering Hall)"
      ],
      signals: {
        visual: 92,
        description: 95,
        time: 96,
        location: 94
      },
      verificationStatus: "Awaiting response",
      questions: [
        {
          id: "q1",
          prompt: "What initials or marking can be found inside the charging case lid?"
        },
        {
          id: "q2",
          prompt: "What Bluetooth device name appears when the case is opened?"
        }
      ],
      submittedAnswers: null,
      reviewerNotes: "",
      handoff: null,
      timeline: [
        {
          role: "Intake agent",
          status: "Completed",
          summary: "Checked both reports for required category, building, time window, and private verification clue.",
          timestamp: "Dec 9, 11:06 AM"
        },
        {
          role: "Matching agent",
          status: "Completed",
          summary: "Demo matcher ranked RPT-1043 ↔ RPT-1044 at 94% based on earbuds sleeve visual traits, lecture hall location, and same-morning timing.",
          timestamp: "Dec 9, 11:07 AM"
        },
        {
          role: "Verification agent",
          status: "Active",
          summary: "Prepared 2 item-specific ownership questions without exposing private lid markings. Awaiting claimant response.",
          timestamp: "Dec 9, 11:07 AM"
        },
        {
          role: "Coordination agent",
          status: "Waiting",
          summary: "Standing by to suggest public campus pickup spots once a person verifies ownership.",
          timestamp: "Pending verification"
        }
      ]
    },
    {
      id: "MTC-202",
      lostReportId: "RPT-1041",
      foundReportId: "RPT-1042",
      confidence: 91,
      reasons: [
        "Visual similarity",
        "Yellow pin match",
        "Adjacent time window",
        "Same building (Main Library)"
      ],
      signals: {
        visual: 89,
        description: 93,
        time: 86,
        location: 97
      },
      verificationStatus: "Under review",
      questions: [
        {
          id: "q1",
          prompt: "What electronic study item is stored inside the front zipper pocket?"
        },
        {
          id: "q2",
          prompt: "Which campus club sticker appears on the inner flap?"
        }
      ],
      submittedAnswers: {
        q1: "A green TI-84 graphing calculator",
        q2: "Robotics Club sticker",
        submittedAt: "Dec 8, 7:15 PM",
        claimantAlias: "Alex R. (Masked ID)"
      },
      reviewerNotes: "Claimant answers submitted and queued for private comparison by Library Desk Staff.",
      handoff: null,
      timeline: [
        {
          role: "Intake agent",
          status: "Completed",
          summary: "Verified completeness of both Main Library backpack reports and masked private email addresses.",
          timestamp: "Dec 8, 6:12 PM"
        },
        {
          role: "Matching agent",
          status: "Completed",
          summary: "Demo matcher scored pair at 91% using color/pin cues and Main Library 2nd-floor proximity.",
          timestamp: "Dec 8, 6:13 PM"
        },
        {
          role: "Verification agent",
          status: "Active",
          summary: "Collected claimant responses privately and routed them to Finder / Campus Staff for human review.",
          timestamp: "Dec 8, 7:15 PM"
        },
        {
          role: "Coordination agent",
          status: "Waiting",
          summary: "Will unlock Main Library Security Desk handoff options once staff confirms ownership.",
          timestamp: "Pending staff approval"
        }
      ]
    },
    {
      id: "MTC-203",
      lostReportId: "RPT-1045",
      foundReportId: "RPT-1046",
      confidence: 96,
      reasons: [
        "Visual similarity",
        "Description overlap",
        "Exact evening window",
        "Same location (Athletic & Rec Center)"
      ],
      signals: {
        visual: 95,
        description: 94,
        time: 98,
        location: 98
      },
      verificationStatus: "Verified",
      questions: [
        {
          id: "q1",
          prompt: "What mark or sticker is on the bottom of the bottle?"
        },
        {
          id: "q2",
          prompt: "Describe any minor wear or dent on the bottle."
        }
      ],
      submittedAnswers: {
        q1: "A silver star sticker on the base",
        q2: "Small dent along the bottom rim",
        submittedAt: "Dec 7, 9:05 PM",
        claimantAlias: "Alex R. (Masked ID)"
      },
      reviewerNotes: "Verified by Rec Center Desk Staff against physical item.",
      handoff: {
        locationId: "safety-hq",
        locationName: "Campus Safety Office — Public Lobby",
        window: "Today, 2:00 PM – 4:00 PM",
        confirmed: false
      },
      timeline: [
        {
          role: "Intake agent",
          status: "Completed",
          summary: "Validated bottle category, Athletic & Rec Center zone, and concealed base mark.",
          timestamp: "Dec 7, 8:16 PM"
        },
        {
          role: "Matching agent",
          status: "Completed",
          summary: "Demo matcher ranked pair at 96% confidence across visual, description, time, and location signals.",
          timestamp: "Dec 7, 8:17 PM"
        },
        {
          role: "Verification agent",
          status: "Completed",
          summary: "Ownership confirmed by Rec Center Staff after reviewing private answers.",
          timestamp: "Dec 7, 9:22 PM"
        },
        {
          role: "Coordination agent",
          status: "Active",
          summary: "Suggested public pickup locations and time windows for safe handoff.",
          timestamp: "Dec 7, 9:23 PM"
        }
      ]
    },
    {
      id: "MTC-204",
      lostReportId: "RPT-1049",
      foundReportId: "RPT-1048",
      confidence: 93,
      reasons: [
        "Visual similarity",
        "Case & frame match",
        "Same afternoon window",
        "Same location (Dining Commons)"
      ],
      signals: {
        visual: 91,
        description: 92,
        time: 95,
        location: 95
      },
      verificationStatus: "Verified",
      returned: true,
      returnedAt: "Dec 6, 4:40 PM",
      questions: [
        {
          id: "q1",
          prompt: "What brand or print appears on the cleaning cloth inside the case?"
        }
      ],
      submittedAnswers: {
        q1: "Optica Lab microfiber cloth",
        submittedAt: "Dec 6, 3:45 PM",
        claimantAlias: "Alex R. (Masked ID)"
      },
      reviewerNotes: "Verified and returned at Student Union Lost & Found Counter.",
      handoff: {
        locationId: "union-info",
        locationName: "Student Union — Campus Lost & Found Counter",
        window: "Dec 6, 4:00 PM – 5:00 PM",
        confirmed: true
      },
      timeline: [
        {
          role: "Intake agent",
          status: "Completed",
          summary: "Both Dining Commons glasses reports passed completeness check.",
          timestamp: "Dec 6, 3:02 PM"
        },
        {
          role: "Matching agent",
          status: "Completed",
          summary: "Demo matcher scored 93% match on frame style and Dining Commons location.",
          timestamp: "Dec 6, 3:03 PM"
        },
        {
          role: "Verification agent",
          status: "Completed",
          summary: "Dining Commons Lead verified the Optica Lab cloth answer.",
          timestamp: "Dec 6, 4:05 PM"
        },
        {
          role: "Coordination agent",
          status: "Completed",
          summary: "Handoff completed and marked as Returned at Student Union Counter.",
          timestamp: "Dec 6, 4:40 PM"
        }
      ]
    }
  ];

  const notifications = [
    {
      id: "NTF-1",
      category: "Possible Matches",
      title: "New 94% demo match for White Wireless Earbuds",
      body: "Matching agent found a matching found-item report in Science & Engineering Hall.",
      matchId: "MTC-201",
      time: "12m ago",
      unread: true
    },
    {
      id: "NTF-2",
      category: "Verification Requests",
      title: "Answers under review: Navy Canvas Laptop Backpack",
      body: "Library Desk Staff has received your private verification responses.",
      matchId: "MTC-202",
      time: "1h ago",
      unread: true
    },
    {
      id: "NTF-3",
      category: "Pickup Updates",
      title: "Verified! Choose pickup window for Sky-Blue Bottle",
      body: "Ownership was verified by Rec Center Staff. Select a safe campus handoff slot.",
      matchId: "MTC-203",
      time: "3h ago",
      unread: true
    }
  ];

  return { reports, matches, notifications };
}

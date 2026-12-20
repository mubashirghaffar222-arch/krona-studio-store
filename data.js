export const PRODUCTS = [
  {
    id: 'aura-01',
    sku: 'KRN-AU01',
    name: 'AURA-01 Reference',
    subtitle: 'Planar-Beryllium Over-Ear Headphones',
    category: 'headphones',
    categoryLabel: 'Headphones',
    price: 790,
    compareAt: 890,
    rating: 4.9,
    reviews: 214,
    badge: 'FLAGSHIP',
    featuredRank: 1,
    inStock: true,
    imageBase: 'assets/prod-headphones',
    description:
      'Milled from a single billet of 6061-T6 aerospace aluminum with custom 50mm beryllium-coated dynamic drivers and lambskin memory cushions. Tuned in Stockholm for surgical spatial imaging.',
    finishes: [
      { id: 'obsidian-copper', name: 'Obsidian / Copper', hex: '#1c1d22', ring: '#d97742' },
      { id: 'raw-titanium', name: 'Brushed Titanium', hex: '#7c818a', ring: '#d4d7de' },
      { id: 'stealth-noir', name: 'Stealth Noir', hex: '#101114', ring: '#3b3e47' }
    ],
    specs: [
      { label: 'Driver', value: '50mm Beryllium' },
      { label: 'Response', value: '5 Hz – 48 kHz' },
      { label: 'Battery', value: '54 hrs ANC On' },
      { label: 'Weight', value: '312g CNC Alloy' }
    ],
    acousticProfile: [78, 84, 86, 82, 85, 90, 88, 84, 80, 76],
    thd: '0.03%',
    impedance: '38 Ω'
  },
  {
    id: 'monolith-s1',
    sku: 'KRN-MS01',
    name: 'MONOLITH-S1',
    subtitle: 'Active Wireless Reference Monitor',
    category: 'speakers',
    categoryLabel: 'Speakers',
    price: 1280,
    compareAt: null,
    rating: 4.9,
    reviews: 128,
    badge: 'STUDIO PICK',
    featuredRank: 2,
    inStock: true,
    imageBase: 'assets/prod-speaker',
    description:
      'An architectural acoustic column housing dual Class-D GaN amplifiers (240W RMS), micro-perforated titanium wave-guide grille, and adaptive room calibration via AirPlay 2 & lossless Wi-Fi.',
    finishes: [
      { id: 'obsidian-matte', name: 'Obsidian Matte', hex: '#18191e', ring: '#ff783c' },
      { id: 'graphite-slate', name: 'Graphite Slate', hex: '#343740', ring: '#989ba6' }
    ],
    specs: [
      { label: 'Output', value: '240W Dual GaN' },
      { label: 'Response', value: '28 Hz – 40 kHz' },
      { label: 'Streaming', value: '24-bit / 192 kHz' },
      { label: 'Chassis', value: 'Bead-Blasted Alloy' }
    ],
    acousticProfile: [92, 90, 85, 84, 83, 86, 88, 86, 82, 78],
    thd: '0.02%',
    impedance: 'Active DSP'
  },
  {
    id: 'tact-75',
    sku: 'KRN-TK75',
    name: 'TACT-75 CNC',
    subtitle: 'Gasket-Mount 75% Mechanical Keyboard',
    category: 'keyboards',
    categoryLabel: 'Keyboards',
    price: 340,
    compareAt: 380,
    rating: 4.8,
    reviews: 342,
    badge: 'BESTSELLER',
    featuredRank: 3,
    inStock: true,
    imageBase: 'assets/prod-keyboard',
    description:
      '2.1kg solid anodized aluminum chassis with silicone leaf-spring gasket mount, knurled solid copper rotary encoder, factory-lubed Obsidian Linear switches, and warm ambient underglow.',
    finishes: [
      { id: 'obsidian-ember', name: 'Obsidian / Ember Knob', hex: '#1b1c21', ring: '#e86830' },
      { id: 'titanium-brass', name: 'Titanium / Brass', hex: '#6f747d', ring: '#d8a657' }
    ],
    specs: [
      { label: 'Layout', value: '75% + Copper Knob' },
      { label: 'Mount', value: 'Leaf-Spring Gasket' },
      { label: 'Switches', value: 'Hot-Swap 5-Pin' },
      { label: 'Connectivity', value: 'USB-C / 2.4G / BT' }
    ],
    acousticProfile: [65, 74, 80, 78, 72, 68, 62, 58, 54, 50],
    thd: '1000 Hz',
    impedance: '4000 mAh'
  },
  {
    id: 'orbit-d1',
    sku: 'KRN-OD01',
    name: 'ORBIT-D1 Deck',
    subtitle: 'Coreless Direct-Drive Vinyl Turntable',
    category: 'speakers',
    categoryLabel: 'Audio Decks',
    price: 1650,
    compareAt: null,
    rating: 5.0,
    reviews: 87,
    badge: 'LIMITED RUN',
    featuredRank: 4,
    inStock: true,
    imageBase: 'assets/prod-turntable',
    description:
      'Precision-machined aluminum plinth paired with a smoked 2.4kg damped acrylic platter, titanium S-balance tonearm, solid copper counterweight, and integrated discrete Class-A phono stage.',
    finishes: [
      { id: 'obsidian-copper', name: 'Obsidian / Copper', hex: '#191a1f', ring: '#d97742' },
      { id: 'monolith-black', name: 'Monolith Black', hex: '#0d0e11', ring: '#595d69' }
    ],
    specs: [
      { label: 'Drive', value: 'Coreless Direct' },
      { label: 'Platter', value: '2.4kg Smoked Acrylic' },
      { label: 'Wow & Flutter', value: '< 0.04% WRMS' },
      { label: 'Phono Stage', value: 'Discrete Class-A' }
    ],
    acousticProfile: [86, 88, 86, 84, 82, 80, 79, 77, 75, 72],
    thd: '0.015%',
    impedance: '47 kΩ MM/MC'
  },
  {
    id: 'lux-04',
    sku: 'KRN-LX04',
    name: 'LUX-04 Cantilever',
    subtitle: 'Architectural CRI-98 Studio Desk Lamp',
    category: 'lighting',
    categoryLabel: 'Lighting',
    price: 295,
    compareAt: null,
    rating: 4.9,
    reviews: 164,
    badge: 'NEW RELEASE',
    featuredRank: 5,
    inStock: true,
    imageBase: 'assets/prod-lamp',
    description:
      'Sculpted matte-black extruded aluminum arm anchored by a machined solid-copper friction hinge. Stepless rotary dimming from 2200K candlelight amber to 5000K daylight precision.',
    finishes: [
      { id: 'obsidian-copper', name: 'Obsidian / Copper', hex: '#1c1d22', ring: '#d97742' },
      { id: 'anodized-smoke', name: 'Anodized Smoke', hex: '#383b44', ring: '#a0a4b0' }
    ],
    specs: [
      { label: 'CRI Rating', value: '98+ Full Spectrum' },
      { label: 'Color Temp', value: '2200K – 5000K' },
      { label: 'Hinge', value: 'Knurled Solid Copper' },
      { label: 'Power', value: 'USB-C PD 24W' }
    ],
    acousticProfile: [60, 66, 72, 78, 82, 86, 88, 84, 78, 70],
    thd: 'Zero Flicker',
    impedance: '980 lm'
  },
  {
    id: 'pulse-m2',
    sku: 'KRN-PM02',
    name: 'PULSE-M2 DAC',
    subtitle: 'Balanced Pocket Headphone Amplifier',
    category: 'accessories',
    categoryLabel: 'Accessories',
    price: 420,
    compareAt: 460,
    rating: 4.9,
    reviews: 193,
    badge: 'AUDIOPHILE',
    featuredRank: 6,
    inStock: true,
    imageBase: 'assets/prod-dac',
    description:
      'Dual-mono flagship R-2R ladder architecture inside a pocketable CNC block. Features an amber OLED live waveform scope, 128-step knurled copper attenuator, and 4.4mm balanced output.',
    finishes: [
      { id: 'obsidian-copper', name: 'Obsidian / Copper', hex: '#1b1c21', ring: '#d97742' },
      { id: 'midnight-titanium', name: 'Midnight Titanium', hex: '#464a54', ring: '#c8cbd4' }
    ],
    specs: [
      { label: 'Architecture', value: 'Dual-Mono R-2R' },
      { label: 'Output Power', value: '1200mW @ 32Ω' },
      { label: 'Display', value: 'Amber OLED Scope' },
      { label: 'Ports', value: '4.4mm Bal + 3.5mm' }
    ],
    acousticProfile: [84, 86, 88, 88, 89, 90, 91, 90, 88, 86],
    thd: '0.0004%',
    impedance: '0.2 Ω Out'
  },
  {
    id: 'echo-t1',
    sku: 'KRN-ET01',
    name: 'ECHO-T1 Pods',
    subtitle: 'Machined Alloy True Wireless Earbuds',
    category: 'headphones',
    categoryLabel: 'Headphones',
    price: 265,
    compareAt: null,
    rating: 4.7,
    reviews: 279,
    badge: 'NEW RELEASE',
    featuredRank: 7,
    inStock: true,
    imageBase: 'assets/prod-earbuds',
    description:
      'Dual-driver hybrid balanced armature + 10mm carbon dynamic earbuds inside a CNC-milled aluminum vault case with copper seal trim, -48dB hybrid ANC, and AptX Lossless audio.',
    finishes: [
      { id: 'obsidian-copper', name: 'Obsidian / Copper', hex: '#1c1d22', ring: '#d97742' },
      { id: 'carbon-silver', name: 'Carbon Silver', hex: '#636773', ring: '#d5d8e0' }
    ],
    specs: [
      { label: 'Drivers', value: '10mm Carbon + BA' },
      { label: 'ANC Depth', value: '-48 dB Adaptive' },
      { label: 'Playback', value: '10h + 32h Vault' },
      { label: 'Rating', value: 'IP55 Sealed' }
    ],
    acousticProfile: [82, 85, 83, 80, 82, 86, 87, 83, 79, 74],
    thd: '0.06%',
    impedance: 'Lossless BT 5.4'
  },
  {
    id: 'axis-01',
    sku: 'KRN-AX01',
    name: 'AXIS-01 Stand',
    subtitle: 'Weighted CNC Aluminum Headphone Pillar',
    category: 'accessories',
    categoryLabel: 'Accessories',
    price: 145,
    compareAt: null,
    rating: 4.9,
    reviews: 152,
    badge: 'ESSENTIAL',
    featuredRank: 8,
    inStock: true,
    imageBase: 'assets/prod-stand',
    description:
      'Architectural monolithic display pillar milled from solid bead-blasted aluminum with a 950g obsidian steel base and contoured brushed copper cradle engineered to preserve headband leather.',
    finishes: [
      { id: 'obsidian-copper', name: 'Obsidian / Copper', hex: '#1c1d22', ring: '#d97742' },
      { id: 'stealth-noir', name: 'Stealth Noir', hex: '#111216', ring: '#42454f' }
    ],
    specs: [
      { label: 'Mass', value: '1.25 kg Weighted' },
      { label: 'Cradle', value: 'Brushed Copper' },
      { label: 'Base Pad', value: 'Micro-Suction Cork' },
      { label: 'Height', value: '278 mm Studio Fit' }
    ],
    acousticProfile: [70, 72, 74, 76, 78, 78, 76, 74, 72, 70],
    thd: 'CNC ±0.02mm',
    impedance: '6061-T6'
  }
];

export const ACOUSTIC_PRESETS = {
  neutral: {
    label: 'Studio Reference',
    tagline: 'Flat mastering response with microscopic transient retrieval.',
    bars: [76, 78, 80, 80, 81, 82, 83, 82, 80, 78, 76, 74],
    metrics: { stage: 'Wide 180°', thd: '0.018%', dynamics: '124 dB', sampling: '384 kHz / 32-bit' }
  },
  warm: {
    label: 'Warm Analog',
    tagline: 'Rich sub-harmonic bloom inspired by vintage Class-A tube stages.',
    bars: [92, 95, 90, 86, 82, 78, 74, 70, 68, 66, 64, 62],
    metrics: { stage: 'Intimate', thd: '0.032%', dynamics: '118 dB', sampling: 'DSD256 Native' }
  },
  cinema: {
    label: 'Spatial Obsidian',
    tagline: 'Deep visceral impact with holographic vertical height cues.',
    bars: [96, 88, 78, 74, 76, 82, 88, 92, 90, 86, 82, 78],
    metrics: { stage: '360° Spatial', thd: '0.024%', dynamics: '122 dB', sampling: 'Dolby Atmos Ready' }
  }
};

export const PROMO_CODES = {
  KRONA15: { type: 'percent', value: 15, label: '15% Studio Welcome Discount' },
  STUDIO50: { type: 'fixed', value: 50, label: '$50 Flagship Hardware Credit' }
};

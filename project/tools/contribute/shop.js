// What accepted contributions earn, and what the coins buy. Shared by the service and the contributor page.
// Coins: 1 for every 10,000 tokens, 50 for a photo, 20 for a note or bug report, 100 for each US dollar.
export const EARNED = 'tokens/10000 + photos*50 + notes*20 + cents'
export const API_TOKENS_PER_CONTRIBUTOR_TOKEN = 20000
export const INTERACTIVE_ANSWER_CREDITS = 10
export const ENTRY_AVATAR_PRICE = 500
export const AVATAR_WELCOME_TOKENS = ENTRY_AVATAR_PRICE
export const FABLE_TOKEN_MULTIPLIER = 3
export const ASTRA_TOKEN_MULTIPLIER = 2.5
// Keep existing avatar purchase records in their stored units. The shop quotes whole Kowloon Credits.
export const AVATAR_PRICE_UNIT = 1000
export const AVATAR_TOKENS = `cast(coalesce(sum(tokens * case
  when lower(model) = 'fable' or lower(model) glob 'claude-fable-*' then ${2 * FABLE_TOKEN_MULTIPLIER}
  when lower(model) = 'astra' or lower(model) glob 'gpt-*-astra' or lower(model) glob 'gpt-*-astra-[0-9]*' then ${2 * ASTRA_TOKEN_MULTIPLIER}
  else 2 end),0) / ${2 * API_TOKENS_PER_CONTRIBUTOR_TOKEN}.0 as integer)`

// Free speech colours are available for preview before sign-in.
export const COLOURS = ['#f28b82', '#ffb347', '#ffd95a', '#8fd36b', '#63c7d9', '#7fb2ff', '#b38cf0', '#f27d9d', '#e8d3b0', '#f4f1ea']

export const backgrounds = {
  courtyard: { name: 'Courtyard', fill: 'linear-gradient(140deg,#486155,#182322)' },
  lamplight: { name: 'Lamplight', fill: 'radial-gradient(ellipse at 25% 25%,#836230,#24232a 74%)' },
  'rainy-alley': { name: 'Rainy alley', image: '/profile-backgrounds/rainy-alley.webp', price: 650 },
  'rooftop-laundry': { name: 'Rooftop laundry', image: '/profile-backgrounds/rooftop-laundry.webp', price: 750 },
  'lantern-loop': { name: 'Rainy alley in motion', image: '/profile-backgrounds/rainy-alley.webp',
    video: '/profile-backgrounds/lantern-loop.mp4', price: 1000 },
  'rooftop-loop': { name: 'Rooftop laundry in motion', image: '/profile-backgrounds/rooftop-laundry.webp',
    video: '/profile-backgrounds/rooftop-loop.mp4', price: 1300 },
}

// Portraits captured from the character rigs. Use stable IDs for profile and purchase records.
export const characterAvatars = {
  candywrap: { name: 'Candy wrapper', price: ENTRY_AVATAR_PRICE },
  freezergirl: { name: 'Freezer-side resident', price: ENTRY_AVATAR_PRICE },
  streetboy: { name: 'Street boy', price: ENTRY_AVATAR_PRICE },
  streetfriend: { name: 'Street companion', price: ENTRY_AVATAR_PRICE },
  candyworker: { name: 'Candy maker', price: ENTRY_AVATAR_PRICE },
  streetb11: { name: 'Lane resident 1', price: 0 },
  streetb13: { name: 'Lane resident 2', price: 0 },
  streetc4: { name: 'Lane resident 3', price: 0 },
  streetc7: { name: 'Lane resident 4', price: 0 },
  streetd5: { name: 'Lane resident 5', price: 0 },
}

export const avatarItems = {
  ...Object.fromEntries(Object.entries(characterAvatars)
    .filter(([, item]) => item.price)
    .map(([key, item]) => ['face:' + key, item])),
  'face:f201': { name: 'Lantern maker', price: ENTRY_AVATAR_PRICE },
  'face:f202': { name: 'Night watch', price: ENTRY_AVATAR_PRICE },
  'face:f203': { name: 'Roof gardener', price: 650 },
  'face:f204': { name: 'Tea runner', price: 650 },
  'face:f205': { name: 'Radio tinkerer', price: 800 },
  'face:f206': { name: 'Goldfish keeper', price: 800 },
  'face:f207': { name: 'Street photographer', price: 1000 },
  'face:f208': { name: 'Kite maker', price: 1000 },
  'colour:#55c7ae': { name: 'Jade Glass', price: 200 },
  'colour:#ffa193': { name: 'Lantern Coral', price: 200 },
  'colour:#b7afea': { name: 'Twilight Violet', price: 300 },
  'colour:#6eadbd': { name: 'Harbour Mist', price: 300 },
  'colour:#edba72': { name: 'Brass Glow', price: 400 },
  'colour:#f3adc9': { name: 'Neon Rose', price: 400 },
  ...Object.fromEntries(Object.entries(backgrounds).filter(([, item]) => item.price).map(([key, item]) => ['background:' + key, item])),
}

export const SLOTS = ['emblem', 'hat', 'top', 'held']
// An emblem sits beside the name. A hat, a top and something held dress the avatar. Prices are in coins.
export const items = {
  'emblem-lantern': { slot: 'emblem', name: 'Red lantern', price: 50 },
  'emblem-teapot': { slot: 'emblem', name: 'Teapot', price: 100 },
  'emblem-mahjong': { slot: 'emblem', name: 'Mahjong tile', price: 150 },
  'emblem-goldfish': { slot: 'emblem', name: 'Goldfish', price: 250 },
  'emblem-kite': { slot: 'emblem', name: 'Rooftop kite', price: 400 },
  'emblem-dragon': { slot: 'emblem', name: 'Neon dragon', price: 1000 },
  'hat-rattan': { slot: 'hat', name: 'Rattan hat', price: 80 },
  'hat-cap': { slot: 'hat', name: 'Flat cap', price: 120 },
  'top-floral': { slot: 'top', name: 'Floral shirt', price: 100 },
  'top-jacket': { slot: 'top', name: 'Red jacket', price: 200 },
  'top-postman': { slot: 'top', name: 'Postman green', price: 300 },
  'held-thermos': { slot: 'held', name: 'Thermos flask', price: 60 },
  'held-fan': { slot: 'held', name: 'Paper fan', price: 100 },
  'held-cage': { slot: 'held', name: 'Bird cage', price: 150 },
}

// What accepted contributions earn, and what the coins buy. Shared by the service and the contributor page.
// Coins: 1 for every 10,000 tokens, 50 for a photo, 20 for a note or bug report, 100 for each US dollar.
export const EARNED = 'tokens/10000 + photos*50 + notes*20 + cents'
// Preserve coupons earned before the new rate, including balances people have already redeemed.
export const AVATAR_RATE_START = '2026-12-28T00:00:00.000Z'
export const AVATAR_WELCOME_START = '2026-12-27T00:00:00.000Z'
export const AVATAR_WELCOME_TOKENS = 50000
export const AVATAR_TOKENS = `coalesce(sum(tokens * (case when at < '${AVATAR_RATE_START}' then 10 else 1 end) * case
  when lower(model) in ('fable','astra','gpt-6.3-astra') or lower(model) glob 'claude-fable-*' then 3
  else 2 end),0) / 20.0`

export const backgrounds = {
  courtyard: { name: 'Courtyard', fill: 'linear-gradient(140deg,#486155,#182322)' },
  lamplight: { name: 'Lamplight', fill: 'radial-gradient(ellipse at 25% 25%,#836230,#24232a 74%)' },
  'rainy-alley': { name: 'Rainy alley', image: '/profile-backgrounds/rainy-alley.webp', price: 100000 },
  'rooftop-laundry': { name: 'Rooftop laundry', image: '/profile-backgrounds/rooftop-laundry.webp', price: 100000 },
  'lantern-loop': { name: 'Rainy alley in motion', image: '/profile-backgrounds/rainy-alley.webp',
    video: '/profile-backgrounds/lantern-loop.mp4', price: 250000 },
  'rooftop-loop': { name: 'Rooftop laundry in motion', image: '/profile-backgrounds/rooftop-laundry.webp',
    video: '/profile-backgrounds/rooftop-loop.mp4', price: 300000 },
}

export const avatarItems = {
  'face:f201': { name: 'Lantern maker', price: 50000 },
  'face:f202': { name: 'Night watch', price: 50000 },
  'face:f203': { name: 'Roof gardener', price: 65000 },
  'face:f204': { name: 'Tea runner', price: 65000 },
  'face:f205': { name: 'Radio tinkerer', price: 85000 },
  'face:f206': { name: 'Goldfish keeper', price: 85000 },
  'face:f207': { name: 'Street photographer', price: 100000 },
  'face:f208': { name: 'Kite maker', price: 100000 },
  'colour:#55c7ae': { name: 'Jade Glass', price: 25000 },
  'colour:#ffa193': { name: 'Lantern Coral', price: 25000 },
  'colour:#b7afea': { name: 'Twilight Violet', price: 35000 },
  'colour:#6eadbd': { name: 'Harbour Mist', price: 35000 },
  'colour:#edba72': { name: 'Brass Glow', price: 45000 },
  'colour:#f3adc9': { name: 'Neon Rose', price: 45000 },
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

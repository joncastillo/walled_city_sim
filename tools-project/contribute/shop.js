// What accepted contributions earn, and what the coins buy. Shared by the service and the contributor page.
// Coins: 1 for every 10,000 tokens, 50 for a photo, 20 for a note or bug report, 100 for each US dollar.
export const EARNED = 'tokens/10000 + photos*50 + notes*20 + cents'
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

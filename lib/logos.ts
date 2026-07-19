export interface LogoItem {
  name: string
  src: string
}

// Brands/organizers behind the Selected Work events (tournament & league partners).
// All transparent PNGs — render natively on the dark page, no invert/blend needed.
export const WORK_BRANDS: LogoItem[] = [
  { name: 'Riot Games', src: '/logos/riot-games.png' },
  { name: 'ONE Esports', src: '/logos/one-esports.png' },
  { name: 'Moonton', src: '/logos/moonton.png' },
  { name: 'Garena', src: '/logos/garena.png' },
  { name: 'PUBG Mobile', src: '/logos/pubg-mobile.png' },
  { name: 'Predator League', src: '/logos/predator-league.png' },
  { name: 'Tachartas', src: '/logos/tachartas.png' },
  { name: 'Thrayer Trophy', src: '/logos/thrayer-trophy.webp' },
  { name: 'Bermuda Race', src: '/logos/bermuda-race.png' },
]

export interface LogoItem {
  name: string
  src: string
  // 'light' = logo is dark-on-white JPG; CSS inverts it to read on dark bg.
  invert?: boolean
}

// Brands/organizers behind the Selected Work events (tournament & league partners).
export const WORK_BRANDS: LogoItem[] = [
  { name: 'Riot Games', src: '/logos/riot-games.jpg', invert: true },
  { name: 'ONE Esports', src: '/logos/one-esports.png' },
  { name: 'Moonton', src: '/logos/moonton.png' },
  { name: 'Garena', src: '/logos/garena.png' },
  { name: 'PUBG Mobile', src: '/logos/pubg-mobile.png' },
  { name: 'Predator League', src: '/logos/predator-league.jpg', invert: true },
]

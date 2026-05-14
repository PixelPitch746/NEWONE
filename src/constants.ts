import { Era } from './types';

export const ERAS: Era[] = [
  {
    id: 'ancient-egypt',
    name: 'Ancient Egypt',
    description: 'Rule as a Pharaoh at the height of the Nile civilization.',
    prompt: 'as an Ancient Egyptian Pharaoh or noble, pyramids in the background, gold jewelry, hieroglyphics, photorealistic, cinematic lighting',
    year: '1350 BC',
    color: '#FFD700'
  },
  {
    id: 'samurai-japan',
    name: 'Samurai Japan',
    description: 'Master the way of the sword in the Edo period.',
    prompt: 'as a high-ranking Edo period Samurai, wearing intricate traditional armor, cherry blossoms falling in a Zen garden, photorealistic, high contrast',
    year: '1650 AD',
    color: '#E63946'
  },
  {
    id: 'viking-age',
    name: 'Viking Age',
    description: 'Explore the fjords as a legendary Norse warrior.',
    prompt: 'as a rugged Viking warrior, wearing authentic furs and leather, standing before a dragon-headed longship on a misty fjord, northern lights in the sky, epic lighting',
    year: '900 AD',
    color: '#457B9D'
  },
  {
    id: 'renaissance',
    name: 'Renaissance',
    description: 'Inspire masterpieces in the heart of Florence.',
    prompt: 'in the style of a Renaissance masterpiece oil painting, wearing velvet doublet or elegant gown, background of classical Italian architecture, warm sfumato lighting',
    year: '1500 AD',
    color: '#8D6E63'
  },
  {
    id: 'victorian',
    name: 'Victorian Era',
    description: 'Walk the foggy streets of 19th-century London.',
    prompt: 'as a 19th-century Victorian aristocrat, elegant evening attire, cobblestone streets of London at night, gas lamps, fog, moody cinematic lighting',
    year: '1888 AD',
    color: '#555555'
  },
  {
    id: 'roaring-20s',
    name: 'Roaring 20s',
    description: 'Dance through the age of Jazz and Art Deco.',
    prompt: 'as a 1920s Gatsby character, sequins flapper dress or crisp tuxedo, gold art deco jazz club background, champagne, warm vintage lighting',
    year: '1925 AD',
    color: '#FFB703'
  },
  {
    id: 'disco-70s',
    name: 'Disco 70s',
    description: 'Groove under the mirror ball of the disco revolution.',
    prompt: 'as a 1970s disco icon, vibrant polyester suit or glittery dress, feathered hair, neon dance floor background, mirror balls, multi-colored lighting',
    year: '1977 AD',
    color: '#FB8500'
  }
];

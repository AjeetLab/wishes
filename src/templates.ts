import type { WishTemplate } from './types'

export const templates: WishTemplate[] = [
  { id: 'royal', name: 'Royal Gold', category: 'Most loved', color: '#f4d28a', background: 'linear-gradient(145deg,#17120c,#362617 56%,#100e0b)', accent: '#e8b95f', preview: '✦' },
  { id: 'luxury', name: 'Luxury Black', category: 'Classic', color: '#f6e8c3', background: 'linear-gradient(145deg,#090909,#191919 58%,#070707)', accent: '#d8b15e', preview: '✧' },
  { id: 'fireworks', name: 'Golden Fireworks', category: 'Celebration', color: '#ffe9b0', background: 'radial-gradient(circle at 50% 20%,#563b19,#15100c 62%,#090909)', accent: '#ffd36e', preview: '✺' },
  { id: 'romantic', name: 'Romantic', category: 'With love', color: '#ffe1e8', background: 'linear-gradient(145deg,#301522,#501b32 56%,#170d16)', accent: '#f29ab5', preview: '♡' },
  { id: 'friendship', name: 'Friendship', category: 'For your bestie', color: '#d8f6df', background: 'linear-gradient(145deg,#0e2820,#174435 56%,#0b1713)', accent: '#9be3b0', preview: '✿' },
  { id: 'family', name: 'Family', category: 'Made with love', color: '#ffe9c9', background: 'linear-gradient(145deg,#301e12,#4a2d16 56%,#17100b)', accent: '#eac086', preview: '⌂' },
  { id: 'colorful', name: 'Colorful Celebration', category: 'Bright & bold', color: '#fff3d4', background: 'linear-gradient(135deg,#421d56,#183653 52%,#792443)', accent: '#ffd36e', preview: '✷' },
  { id: 'starry', name: 'Starry Night', category: 'Dreamy', color: '#e4e6ff', background: 'radial-gradient(circle at 50% 0%,#282456,#111329 57%,#090a13)', accent: '#c4b8ff', preview: '☾' },
  { id: 'neon', name: 'Neon 3D', category: 'Stand out', color: '#e8fbff', background: 'linear-gradient(145deg,#071d25,#08242a 58%,#0b1017)', accent: '#64e8dc', preview: '◈' },
  { id: 'white-gold', name: 'Elegant White & Gold', category: 'Timeless', color: '#fff8e9', background: 'linear-gradient(145deg,#776347,#b19563 55%,#5a4833)', accent: '#f6d990', preview: '❋' },
]

export const defaultWish = {
  sender: '',
  receiver: '',
  heading: 'Happy New Year',
  description: 'Here’s to a year of beautiful beginnings.',
  message: 'May 2027 bring you endless reasons to smile, big dreams to chase, and little moments that make life wonderful. So grateful to have you in my life.',
  template: 'royal',
  textColor: '#f4d28a',
  backgroundColor: '',
  font: 'Cormorant Garamond',
  textSize: 'large',
  animation: 'float',
  music: false,
  musicTrack: 'chimes',
  soundEffects: false,
}

export const demoWish = {
  ...defaultWish,
  sender: 'Aarav',
  receiver: 'My Favourite Human',
  heading: 'To my amazing friend',
  description: 'The best is yet to come.',
  message: 'Thanks for making every ordinary day a little more extraordinary. Here’s to more laughs, late-night talks, and unforgettable memories in 2027. Happy New Year, bestie!',
  template: 'friendship',
}

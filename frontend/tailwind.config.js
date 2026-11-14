import forms from '@tailwindcss/forms'
import containerQueries from '@tailwindcss/container-queries'

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#081F3A',
          sidebar: '#081F3A',
          blue: '#0F58B6',
          blueHover: '#0B4790',
          softBlue: '#E6EFFA',
          activeBar: '#7DBDFF',
          activeNav: '#102F54',
          line: '#E2E7ED',
          line2: '#C9D2DC',
          bg: '#F4F6F9',
          ink: '#0F1E2E',
          ink2: '#3A4A5C',
          ink3: '#5E6E81',
          ok: '#2E7D68',
          alertRed: '#CB472F',
          alertMid: '#E3A63E',
          alertLow: '#CDDEE4',
        },
        score: {
          c1: '#E6EEF7',
          c2: '#B7CCE4',
          c3: '#7EA2CB',
          c4: '#3E71AC',
          c5: '#17457E',
        },
        risk: {
          faible: '#4A6B82',
          faibleBg: '#F1F5F9',
          faibleBorder: '#CBD5E1',
          modere: '#D97706',
          modereBg: '#FEF3C7',
          modereBorder: '#FCD34D',
          eleve: '#B91C1C',
          eleveBg: '#FEE2E2',
          eleveBorder: '#FCA5A5',
        },
        ssp: { 245: '#0F58B6', 585: '#C8472F' },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        barlow: ['"Barlow Semi Condensed"', 'sans-serif'],
        condensed: ['"Barlow Semi Condensed"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [forms, containerQueries],
}

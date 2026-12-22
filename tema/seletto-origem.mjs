// Tema da Seletto para as peças do Astryx (design system da Meta). Depois de mudar aqui, rode: npm run tema
import { defineTheme } from '@astryxdesign/core/theme';
import { themePalette } from '@astryxdesign/core/palette';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

export const colorModes = ['light'];
export const selettoTheme = defineTheme({
  name: 'seletto',
  extends: neutralTheme,
  palette: themePalette({ accent: '#1b22a7', neutral: '#55607f' }),
  typography: {
    scale: { base: 15, ratio: 1.2 },
    body: { family: 'var(--f-corpo)', fallbacks: 'system-ui, sans-serif' },
    heading: { family: 'var(--f-corpo)', fallbacks: 'system-ui, sans-serif' },
  },
  tokens: { '--color-text-primary': '#12173a', '--color-text-secondary': '#58617f', '--color-background-body': '#f4f6fb' },
  radius: { base: 4, multiplier: 1.25 },
});

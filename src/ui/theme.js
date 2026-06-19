import { COLORS } from '../utils/constants';

export const THEME = {
  colors: {
    ...COLORS,
    headerBg: COLORS.primary,
    headerFg: COLORS.white,
    chipBg: '#F1F5F9',
  },
  radius: {
    sm: 10,
    md: 14,
    lg: 20,
    xl: 28,
  },
  shadow: {
    card: {
      elevation: 2,
      shadowColor: '#000',
      shadowOpacity: 0.06,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
    },
  },
  text: {
    h1: { fontSize: 20, fontWeight: '800', color: COLORS.text },
    h2: { fontSize: 16, fontWeight: '800', color: COLORS.text },
    body: { fontSize: 13, color: COLORS.text },
    muted: { fontSize: 12, color: COLORS.textMuted },
  },
};


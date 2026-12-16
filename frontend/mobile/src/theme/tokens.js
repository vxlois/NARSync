/**
 * NARSync design tokens shared by the mobile screens in light and dark mode.
 */
export const lightTokens = {
  violet900: '#30205C',
  violet700: '#4C358F',
  violet600: '#6D4AFF',
  violet200: '#D8CDFC',
  violet050: '#F3EFFF',
  violetInk: '#30205C',
  white: '#FFFFFF',
  ink: '#111111',
  inkSoft: '#3C3748',
  muted: '#6F697E',
  mutedSoft: '#746E82',
  bg: '#F7F6FA',
  surface: '#FFFFFF',
  surfaceMuted: '#FBFAFD',
  border: '#E8E5EF',
  borderStrong: '#DCD7E6',
  success: '#157347',
  successBg: '#E8F6EE',
  successBorder: '#CCEBDD',
  warning: '#975A00',
  warningBg: '#FFF3DF',
  warningBorder: '#F1DAB6',
  danger: '#B42318',
  dangerBg: '#FDECEB',
  badgeNeutralBg: '#F0EEF5',
  skeleton: '#ECE9F2',
  switchOff: '#DDD8E7',
  placeholder: '#A7A1B1',
  navBg: 'rgba(255, 255, 255, 0.97)',
  loginDarkBg: '#050506',
  loginDarkSheet: '#0E0E11',
  loginDarkInput: '#17171B',
  loginDarkInputBorder: '#3A3A43',
  loginDarkText: '#F7F7F8',
  loginDarkMuted: '#B3B3BD',
  loginDarkPrimary: '#6D4AFF',
  toastDefault: '#241747',
  toastSuccess: '#145438',
  toastWarning: '#7A4B00',
  toastDanger: '#8E1E15',
}

export const darkTokens = {
  ...lightTokens,
  violet700: '#B7A4FF',
  violet200: '#3B3159',
  violet050: '#1E1830',
  violetInk: '#E4DCFF',
  ink: '#F2EFF9',
  inkSoft: '#D6CFE6',
  muted: '#A9A2BD',
  mutedSoft: '#958EAB',
  bg: '#120E1D',
  surface: '#1B1629',
  surfaceMuted: '#221C33',
  border: '#2E2742',
  borderStrong: '#3D3457',
  success: '#7FE3B0',
  successBg: '#12291F',
  successBorder: '#1F4A36',
  warning: '#F5C579',
  warningBg: '#2B2112',
  warningBorder: '#4A381C',
  danger: '#FF9E96',
  dangerBg: '#2D1718',
  badgeNeutralBg: '#2A2440',
  skeleton: '#272038',
  switchOff: '#3A3352',
  placeholder: '#7D7594',
  navBg: 'rgba(18, 14, 29, 0.97)',
  loginDarkBg: '#050506',
  loginDarkSheet: '#0E0E11',
  loginDarkInput: '#17171B',
  loginDarkInputBorder: '#3A3A43',
  loginDarkText: '#F7F7F8',
  loginDarkMuted: '#B3B3BD',
  loginDarkPrimary: '#6D4AFF',
}

const FONTS = {
  400: 'PlusJakartaSans_400Regular',
  600: 'PlusJakartaSans_600SemiBold',
  700: 'PlusJakartaSans_700Bold',
  800: 'PlusJakartaSans_800ExtraBold',
}

export function fontForWeight(weight) {
  const numeric = Number(weight) || 400
  if (numeric >= 800) return FONTS[800]
  if (numeric >= 700) return FONTS[700]
  if (numeric >= 600) return FONTS[600]
  return FONTS[400]
}

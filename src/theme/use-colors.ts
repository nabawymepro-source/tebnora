import { useColorScheme } from 'react-native';

import { Palette, type Colors } from './tokens';

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? Palette.dark : Palette.light;
}

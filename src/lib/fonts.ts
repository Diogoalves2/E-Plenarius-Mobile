// expo-font já vem no APK (dependência do pacote expo, linkada no build nativo).
// Importado pelo caminho interno para não entrar no package.json: dependência nova
// "expo-*" mudaria a impressão digital nativa e bloquearia a atualização OTA.
import { useFonts } from 'expo/node_modules/expo-font';

/**
 * Inter (SIL Open Font License, ver assets/fonts/OFL-Inter.txt) para títulos com
 * peso forte de verdade — no Android, fontWeight acima de bold costuma ser ignorado.
 */
export const BRAND_FONTS = {
  black: 'Inter_900Black',
  extraBold: 'Inter_800ExtraBold',
  semiBold: 'Inter_600SemiBold',
} as const;

/** Carrega as fontes da marca; devolve true quando prontas (antes disso, usa a fonte do sistema). */
export function useBrandFonts(): boolean {
  const [loaded] = useFonts({
    [BRAND_FONTS.black]: require('../../assets/fonts/Inter_900Black.ttf'),
    [BRAND_FONTS.extraBold]: require('../../assets/fonts/Inter_800ExtraBold.ttf'),
    [BRAND_FONTS.semiBold]: require('../../assets/fonts/Inter_600SemiBold.ttf'),
  });
  return loaded;
}

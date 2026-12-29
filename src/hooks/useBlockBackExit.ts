import { useEffect } from 'react';
import { BackHandler } from 'react-native';
import { useNavigation } from 'expo-router';

/**
 * Na tela inicial (vereador/presidente), o botão "voltar" do Android não fecha o app:
 * evita sair sem querer no meio da sessão. Nas outras telas o voltar funciona normal.
 */
export function useBlockBackExit() {
  const navigation = useNavigation();
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => !navigation.canGoBack());
    return () => sub.remove();
  }, [navigation]);
}

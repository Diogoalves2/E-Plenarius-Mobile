import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Image, StyleSheet, Animated, Easing, useWindowDimensions } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { API_URL } from '@/lib/api';
import { BRAND_FONTS, useBrandFonts } from '@/lib/fonts';

const API_BASE = API_URL.replace(/\/api$/, '');
const CHAMBER_SLUG_KEY = 'chamber_slug';

/**
 * A tela nativa de abertura (dentro do APK) é fundo branco com o selo "EP" escuro de 288dp
 * no centro. A abertura começa exatamente igual a ela — sem salto — e o selo se expande até
 * virar o fundo; então entram o brasão e o nome da Câmara.
 */
const NATIVE_LOGO = 288;
const NAVY = '#001430'; // fundo do splash-icon.png
const GOLD = '#D4A72C';
const MIN_TOTAL_MS = 2400;

interface ChamberInfo {
  name: string;
  subtitle?: string | null;
  city: string;
  state: string;
  logoUrl: string | null;
}

interface Props { onFinish: () => void; }

export function SplashIntro({ onFinish }: Props) {
  const { width, height } = useWindowDimensions();
  const isPhone = Math.min(width, height) < 600;
  const fontsOk = useBrandFonts();
  const [chamber, setChamber] = useState<ChamberInfo | null>(null);
  const [chamberReady, setChamberReady] = useState(false);

  // Selo nativo → fundo
  const coverScale = Math.hypot(width, height) / NATIVE_LOGO + 0.5;
  const sealScale = useRef(new Animated.Value(1)).current;
  const markOpacity = useRef(new Animated.Value(1)).current;
  const markScale = useRef(new Animated.Value(1)).current;
  // Conteúdo
  const crestOpacity = useRef(new Animated.Value(0)).current;
  const crestScale = useRef(new Animated.Value(0.86)).current;
  const nameOpacity = useRef(new Animated.Value(0)).current;
  const nameY = useRef(new Animated.Value(16)).current;
  const subOpacity = useRef(new Animated.Value(0)).current;
  const lineScale = useRef(new Animated.Value(0)).current;
  const tagOpacity = useRef(new Animated.Value(0)).current;
  const outOpacity = useRef(new Animated.Value(1)).current;

  // Dados da câmara (salvos no aparelho após a configuração)
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const slug = await SecureStore.getItemAsync(CHAMBER_SLUG_KEY);
        if (slug) {
          const res = await fetch(`${API_URL}/chambers/by-slug/${slug}`);
          if (res.ok) {
            const d = await res.json();
            if (alive) setChamber({ name: d.name, subtitle: d.subtitle ?? null, city: d.city, state: d.state, logoUrl: d.logoUrl ?? null });
          }
        }
      } catch { /* sem rede: abre com a marca E-Plenarius */ }
      if (alive) setChamberReady(true);
    })();
    const t = setTimeout(() => alive && setChamberReady(true), 900); // não segura a abertura por rede lenta
    return () => { alive = false; clearTimeout(t); };
  }, []);

  // 1) selo se expande até cobrir a tela
  useEffect(() => {
    const ease = Easing.bezier(0.65, 0, 0.35, 1);
    Animated.sequence([
      Animated.delay(220),
      Animated.parallel([
        Animated.timing(sealScale, { toValue: coverScale, duration: 720, easing: ease, useNativeDriver: true }),
        Animated.timing(markOpacity, { toValue: 0, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(markScale, { toValue: 0.9, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  // 2) conteúdo entra quando os dados da câmara chegam (ou desistimos de esperar)
  useEffect(() => {
    if (!chamberReady) return;
    const out = Easing.out(Easing.cubic);
    const start = Date.now();
    Animated.sequence([
      Animated.delay(700),
      Animated.parallel([
        Animated.timing(crestOpacity, { toValue: 1, duration: 480, easing: out, useNativeDriver: true }),
        Animated.timing(crestScale, { toValue: 1, duration: 620, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }),
        Animated.sequence([
          Animated.delay(180),
          Animated.parallel([
            Animated.timing(nameOpacity, { toValue: 1, duration: 460, easing: out, useNativeDriver: true }),
            Animated.timing(nameY, { toValue: 0, duration: 460, easing: out, useNativeDriver: true }),
          ]),
        ]),
        Animated.sequence([
          Animated.delay(320),
          Animated.timing(subOpacity, { toValue: 1, duration: 420, easing: out, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.delay(460),
          Animated.timing(lineScale, { toValue: 1, duration: 520, easing: out, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.delay(620),
          Animated.timing(tagOpacity, { toValue: 1, duration: 420, easing: out, useNativeDriver: true }),
        ]),
      ]),
    ]).start();

    const wait = Math.max(0, MIN_TOTAL_MS - (Date.now() - start));
    const timer = setTimeout(() => {
      Animated.timing(outOpacity, { toValue: 0, duration: 380, easing: Easing.in(Easing.quad), useNativeDriver: true })
        .start(() => onFinish());
    }, wait);
    return () => clearTimeout(timer);
  }, [chamberReady]);

  const crest = isPhone ? 132 : 176;
  const f = (family: string) => (fontsOk ? { fontFamily: family, fontWeight: 'normal' as const } : null);

  return (
    <Animated.View style={[s.root, { opacity: outOpacity }]}>
      {/* Réplica exata da tela nativa: selo EP escuro de 288dp sobre branco */}
      <Animated.View style={[s.seal, { transform: [{ scale: sealScale }] }]} />
      <Animated.Image
        source={require('../../assets/splash-icon.png')}
        style={[s.mark, { opacity: markOpacity, transform: [{ scale: markScale }] }]}
        resizeMode="contain"
      />

      <View style={s.content} pointerEvents="none">
        <Animated.View style={[s.crest, { width: crest, height: crest, borderRadius: crest / 2, opacity: crestOpacity, transform: [{ scale: crestScale }] }, !chamber?.logoUrl && { backgroundColor: NAVY }]}>
          {chamber?.logoUrl ? (
            <Image source={{ uri: `${API_BASE}${chamber.logoUrl}` }} style={{ width: crest * 0.78, height: crest * 0.78 }} resizeMode="contain" />
          ) : (
            <Image source={require('../../assets/splash-icon.png')} style={{ width: crest * 1.5, height: crest * 1.5 }} resizeMode="contain" />
          )}
        </Animated.View>

        <Animated.Text
          style={[s.name, { fontSize: isPhone ? 26 : 38, lineHeight: isPhone ? 31 : 45 }, f(BRAND_FONTS.black), { opacity: nameOpacity, transform: [{ translateY: nameY }] }]}
          numberOfLines={2}
        >
          {chamber?.name ?? 'E-Plenarius'}
        </Animated.Text>

        <Animated.View style={{ opacity: subOpacity, alignItems: 'center' }}>
          {!!chamber?.subtitle && (
            <Text style={[s.sub, { fontSize: isPhone ? 16 : 22 }, f(BRAND_FONTS.semiBold)]} numberOfLines={1}>{chamber.subtitle}</Text>
          )}
          {!!chamber && (
            <Text style={[s.place, f(BRAND_FONTS.semiBold)]}>{chamber.city} · {chamber.state}</Text>
          )}
        </Animated.View>

        <Animated.View style={[s.line, { transform: [{ scaleX: lineScale }] }]} />

        <Animated.Text style={[s.tag, f(BRAND_FONTS.extraBold), { opacity: tagOpacity }]}>
          SISTEMA DE PLENÁRIO ELETRÔNICO
        </Animated.Text>
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  root: { ...StyleSheet.absoluteFillObject, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  seal: { position: 'absolute', width: NATIVE_LOGO, height: NATIVE_LOGO, backgroundColor: NAVY },
  mark: { position: 'absolute', width: NATIVE_LOGO, height: NATIVE_LOGO },
  content: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  crest: {
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginBottom: 30,
    borderWidth: 3, borderColor: GOLD,
  },
  name: { color: '#FFFFFF', fontWeight: '800', textAlign: 'center', letterSpacing: -0.6 },
  sub: { color: '#C9D4E5', fontWeight: '600', textAlign: 'center', marginTop: 8, letterSpacing: -0.2 },
  place: { color: '#8193AD', fontSize: 14, fontWeight: '600', textAlign: 'center', marginTop: 6, letterSpacing: 0.4 },
  line: { width: 120, height: 3, borderRadius: 2, backgroundColor: GOLD, marginTop: 28 },
  tag: { color: GOLD, fontSize: 12, fontWeight: '700', letterSpacing: 3, marginTop: 16 },
});

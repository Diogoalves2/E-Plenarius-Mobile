import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, Platform, TouchableOpacity,
  useWindowDimensions, ScrollView, Alert, Image, Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useActiveSession } from '@/hooks/useActiveSession';
import { useVotingSocket } from '@/hooks/useVotingSocket';
import { useServerOnline } from '@/hooks/useServerOnline';
import { useTheme } from '@/contexts/ThemeContext';
import { LIGHT_CARD } from '@/lib/cardColors';
import { BRAND_FONTS, useBrandFonts } from '@/lib/fonts';
import { apiFetch, API_URL } from '@/lib/api';
import { Avatar } from '@/components/Avatar';
import { useBlockBackExit } from '@/hooks/useBlockBackExit';

const TYPE_LABEL: Record<string, string> = {
  ordinaria: 'Ordinária',
  extraordinaria: 'Extraordinária',
  solene: 'Solene',
  especial: 'Especial',
};

interface Chamber {
  id: string; name: string; subtitle?: string | null; city: string; logoUrl: string | null;
  bienioInicio: number | null; bienioFim: number | null; anoBienio: number | null;
}

const API_BASE = API_URL.replace(/\/api\/?$/, '');

/** Pesos fortes de verdade: no Android usa as famílias do sistema (Roboto Black/Medium). */
const HEAVY = Platform.OS === 'android' ? { fontFamily: 'sans-serif-black', fontWeight: 'normal' as const } : { fontWeight: '900' as const };
const MEDIUM = Platform.OS === 'android' ? { fontFamily: 'sans-serif-medium', fontWeight: 'normal' as const } : { fontWeight: '600' as const };

function sessionTitle(number: number, type: string, ch: Chamber | null): string {
  const tipo = TYPE_LABEL[type] ?? type;
  const base = `${number}ª Sessão ${tipo}`;
  if (!ch?.bienioInicio || !ch?.bienioFim || !ch?.anoBienio) return base;
  const ord = ch.anoBienio === 1 ? '1º' : '2º';
  return `${base} do ${ord} Ano do Biênio ${ch.bienioInicio}–${ch.bienioFim}`;
}

const ROLE_LABEL: Record<string, string> = {
  vice_presidente: 'Vice-presidente',
  presidente: 'Presidente', vereador: 'Vereador(a)',
  secretaria: 'Secretaria', superadmin: 'Super Admin',
};

interface NavCard {
  route: string; emoji: string; title: string; desc: string;
  color: string; liveKey?: 'voting';
}


export default function HomeScreen() {
  useBlockBackExit();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { colors: C, isDark } = useTheme();
  const { session } = useActiveSession();
  const { votingOpen, connected } = useVotingSocket(session?.id ?? null);
  // Sem sessão aberta não há conexão ao vivo: o selo mostra se o tablet alcança o servidor
  const serverOnline = useServerOnline();
  const online = connected || serverOnline === true;
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const isPhone = Math.min(width, height) < 600;
  const fontsOk = useBrandFonts();
  const COLS = isPhone ? 2 : 3;
  const [chamber, setChamber] = useState<Chamber | null>(null);

  const CARDS = useMemo<NavCard[]>(() => [
    { route: 'votacao',    emoji: '🗳️', title: 'Votação',               desc: 'Acompanhe e vote nas matérias',  color: C.primary,  liveKey: 'voting' as const },
    { route: 'expediente', emoji: '🎤', title: 'Expediente',            desc: 'Inscrição e uso da tribuna',     color: '#8B5CF6' },
    { route: 'pauta',      emoji: '📋', title: 'Ordem do Dia',          desc: 'Matérias da sessão',             color: '#F59E0B' },
    { route: 'presenca',   emoji: '✅', title: 'Presença',              desc: 'Confirme sua presença',          color: C.success },
    { route: 'regimento',  emoji: '📜', title: 'Regimento Interno',     desc: 'Consulte o regimento da câmara', color: '#EC4899' },
    { route: 'perfil',     emoji: '👤', title: 'Perfil do Parlamentar', desc: 'Seus dados e senha',             color: '#6366F1' },
  ].map(c => (isDark ? c : { ...c, color: LIGHT_CARD.navy })), [C, isDark]);

  /* Divide CARDS em linhas de COLS */
  const ROWS = useMemo(() => {
    const r: NavCard[][] = [];
    for (let i = 0; i < CARDS.length; i += COLS) r.push(CARDS.slice(i, i + COLS));
    return r;
  }, [CARDS, COLS]);

  // Tema claro institucional: partido/cargo em azul-marinho (no escuro, o âmbar de sempre)
  const ACC = isDark ? C.warning : '#24457A';
  const s = useMemo(() => StyleSheet.create({
    root: { flex: 1, backgroundColor: C.bg },
    landscapeContainer: { flex: 1, flexDirection: 'row' },
    headerBar: {
      flexDirection: 'row', alignItems: 'center', gap: 24,
      paddingHorizontal: 24, paddingVertical: 16,
      backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.border,
    },
    hdrLogo: { width: 150, height: 150, borderRadius: 10, flexShrink: 0 },
    hdrLogoFallback: {
      width: 150, height: 150, borderRadius: 16, flexShrink: 0, alignItems: 'center', justifyContent: 'center',
      backgroundColor: C.primary + '18', borderWidth: 1, borderColor: C.primary + '40',
    },
    // Android: 'sans-serif-black' (Roboto Black do sistema) — fontWeight acima de bold é ignorado em vários aparelhos
    hdrChamber: { color: C.text, fontSize: 40, lineHeight: 46, letterSpacing: -0.6, ...HEAVY },
    hdrSub: { color: C.textMuted, fontSize: 28, lineHeight: 33, letterSpacing: -0.3, ...MEDIUM },
    hdrSessionRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    hdrSession: { fontSize: 30, lineHeight: 36, letterSpacing: -0.4, flexShrink: 1, ...HEAVY },
    hdrLeaveBtn: { alignSelf: 'flex-end', alignItems: 'center', minWidth: 190, borderRadius: 10, paddingVertical: 14, paddingHorizontal: 28, backgroundColor: '#DC2626' },
    hdrLeaveText: { color: '#fff', fontSize: 18, fontWeight: '800' },
    headerMeta: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
    landscapeLeft: {
      width: 320, borderRightWidth: 1, borderRightColor: C.border,
      padding: 28, justifyContent: 'center', backgroundColor: C.surface,
    },
    userCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
    userCardLandscape: { alignItems: 'stretch', gap: 14 },
    userInfo: { flex: 1, gap: 6 },
    userName: { color: C.text, fontSize: 24, fontWeight: '800', letterSpacing: -0.5, lineHeight: 30 },
    userParty: { color: C.primary, fontSize: 17, fontWeight: '600' },
    roleBadge: {
      backgroundColor: C.primary + '20', alignSelf: 'flex-start',
      borderRadius: 6, paddingHorizontal: 12, paddingVertical: 6,
      borderWidth: 1, borderColor: C.primary + '40',
    },
    roleText: { color: C.primary, fontSize: 15, fontWeight: '700' },
    sessionBlock: {
      backgroundColor: C.card, borderRadius: 8,
      borderWidth: 1, borderColor: C.success + '30', padding: 12, gap: 8,
    },
    chamberRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    chamberLogo: {
      width: 40, height: 40, borderRadius: 8,
      backgroundColor: C.success + '18', borderWidth: 1, borderColor: C.success + '50',
      alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    },
    chamberLogoImg: { width: 40, height: 40, borderRadius: 8, flexShrink: 0 },
    chamberLogoStar: { fontSize: 20, color: C.success },
    chamberName: { color: C.text, fontSize: 15, fontWeight: '700', lineHeight: 20, textTransform: 'uppercase' },
    chamberSubtitle: { color: C.textMuted, fontSize: 13, fontWeight: '600', lineHeight: 17, marginTop: 1 },
    sessionFullTitle: { color: C.success, fontSize: isPhone ? 12 : 15, fontWeight: '600', lineHeight: isPhone ? 17 : 21, textTransform: 'uppercase' },
    sessionStatus: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      borderWidth: 1, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 7,
    },
    sessionDot: { width: 9, height: 9, borderRadius: 5 },
    sessionStatusText: { fontSize: 16, fontWeight: '600' },
    connBadge: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      borderWidth: 1, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 7,
    },
    connDot: { width: 9, height: 9, borderRadius: 5 },
    connText: { fontSize: 16, fontWeight: '600' },
    divider: { height: 1, backgroundColor: C.border },
    leaveSessionBtn: {
      borderRadius: 8, paddingVertical: 16,
      backgroundColor: '#DC2626',
      alignItems: 'center',
    },
    leaveSessionBtnPressed: { backgroundColor: '#B91C1C' },
    leaveSessionText: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.2 },
    /* Cards */
    card: {
      flex: 1, backgroundColor: C.card, borderRadius: 8,
      borderWidth: 1, overflow: 'hidden', position: 'relative', flexDirection: 'column',
    },
    cardIconWrap: { flex: 1.4, alignItems: 'center', justifyContent: 'center', minHeight: isPhone ? 60 : 80 },
    cardEmoji: { fontSize: isPhone ? 40 : 56 },
    cardIconCircle: {
      width: isPhone ? 64 : 92, height: isPhone ? 64 : 92, borderRadius: 999,
      backgroundColor: LIGHT_CARD.navy, alignItems: 'center', justifyContent: 'center',
    },
    cardEmojiLight: { fontSize: isPhone ? 30 : 44 },
    cardBody: {
      flex: 1, paddingHorizontal: 8, paddingVertical: isPhone ? 10 : 16,
      alignItems: 'center', justifyContent: 'center',
    },
    cardTitle: {
      fontSize: isPhone ? 18 : 30, fontFamily: BRAND_FONTS.black, fontWeight: 'normal',
      letterSpacing: -0.5, textAlign: 'center',
    },
    liveBadge: {
      position: 'absolute', top: 8, right: 8,
      paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, zIndex: 1,
    },
    liveText: { color: '#fff', fontSize: 9, fontWeight: '800', letterSpacing: 0.8 },
    phoneHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    phoneName: { color: C.text, fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
    phoneMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
    phoneParty: { color: ACC, fontSize: 13, fontWeight: '700' },
    phoneRoleBadge: {
      backgroundColor: ACC + '20', borderRadius: 4, paddingHorizontal: 7, paddingVertical: 2,
      borderWidth: 1, borderColor: ACC + '40',
    },
    phoneRoleText: { color: ACC, fontSize: 11, fontWeight: '700' },
    phoneStatusRow: { flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' },
    phoneStatusPill: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5,
      flexShrink: 1, flexGrow: 1, minWidth: 0,
    },
    phoneStatusText: { fontSize: 12, fontWeight: '600', flexShrink: 1 },
    phoneOnlineDot: { width: 7, height: 7, borderRadius: 4, marginLeft: 4 },
    phoneOnlineText: { fontSize: 11, fontWeight: '700' },
    phoneSessionPill: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      borderWidth: 1, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6,
      marginTop: 10,
    },
    phoneSessionText: { fontSize: 13, fontWeight: '700', flex: 1 },
    phoneTopBar: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.border,
    },
    phoneTopLogo: { width: 36, height: 36, borderRadius: 6 },
    phoneTopLogoFallback: {
      width: 36, height: 36, borderRadius: 6,
      alignItems: 'center', justifyContent: 'center',
      backgroundColor: C.primary + '20',
    },
    phoneTopChamberName: { color: C.text, fontSize: 18, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.3, lineHeight: 22 },
  }), [C, isDark]);

  useEffect(() => {
    if (!user?.chamberId) return;
    apiFetch<Chamber>(`/chambers/${user.chamberId}`).then(c => setChamber(c)).catch(() => {});
  }, [user?.chamberId]);

  useEffect(() => {
    if (votingOpen) router.push('/(tabs)/votacao' as any);
  }, [votingOpen]);

  // Auto-confirma presença na sessão ativa ao entrar no app
  useEffect(() => {
    if (!session?.id) return;
    apiFetch(`/sessions/${session.id}/presence`, { method: 'POST' }).catch(() => {});
  }, [session?.id]);

  function go(route: string) { router.push(`/(tabs)/${route}` as any); }

  function handleLeaveSession() {
    Alert.alert('Sair da Sessão', 'Deseja sair da sessão atual? Sua presença será removida e você será desconectado.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair da Sessão', style: 'destructive', onPress: logout },
    ]);
  }

  const PANEL_INNER = 264;

  const sessionBlock = session ? (
    <View style={s.sessionBlock}>
      <View style={s.chamberRow}>
        {chamber?.logoUrl ? (
          <Image source={{ uri: `${API_BASE}${chamber.logoUrl}` }} style={s.chamberLogoImg} resizeMode="contain" />
        ) : (
          <View style={s.chamberLogo}><Text style={s.chamberLogoStar}>⚖</Text></View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={s.chamberName} numberOfLines={2}>{chamber?.name ?? 'Câmara Municipal'}</Text>
          {!!chamber?.subtitle && <Text style={s.chamberSubtitle} numberOfLines={1}>{chamber.subtitle}</Text>}
        </View>
      </View>
      <Text style={s.sessionFullTitle}>{sessionTitle(session.number, session.type, chamber)}</Text>
    </View>
  ) : (
    <View style={[s.sessionStatus, { borderColor: C.border }]}>
      <View style={[s.sessionDot, { backgroundColor: C.textMuted }]} />
      <Text style={[s.sessionStatusText, { color: C.textMuted }]}>Sem sessão</Text>
    </View>
  );

  function handleLogout() {
    Alert.alert('Sair', 'Deseja sair do app? Você precisará digitar seu PIN novamente para entrar.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: logout },
    ]);
  }

  const leaveBtn = (
    <Pressable
      onPress={session ? handleLeaveSession : handleLogout}
      style={({ pressed }) => [s.leaveSessionBtn, pressed && s.leaveSessionBtnPressed]}
    >
      <Text style={s.leaveSessionText}>{session ? 'Sair da Sessão' : 'Sair'}</Text>
    </Pressable>
  );

  let userCard: React.ReactNode;
  if (isPhone) {
    userCard = (
      <View>
        <View style={s.phoneHeader}>
          <Avatar name={user?.name ?? ''} avatarUrl={user?.avatarUrl} width={64} height={64} borderRadius={32} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={s.phoneName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{user?.name}</Text>
            <View style={s.phoneMetaRow}>
              {user?.party ? <Text style={s.phoneParty}>{user.party}</Text> : null}
              <View style={s.phoneRoleBadge}>
                <Text style={s.phoneRoleText}>{ROLE_LABEL[user?.role ?? ''] ?? user?.role}</Text>
              </View>
              <View style={[s.phoneOnlineDot, { backgroundColor: online ? C.primary : C.textMuted }]} />
              <Text style={[s.phoneOnlineText, { color: online ? C.primary : C.textMuted }]}>
                {online ? 'Online' : 'Offline'}
              </Text>
            </View>
          </View>
        </View>
        <View style={[s.phoneSessionPill, { borderColor: session ? C.success + '40' : C.border, backgroundColor: (session ? C.success : C.textMuted) + '10' }]}>
          <View style={[s.sessionDot, { backgroundColor: session ? C.success : C.textMuted }]} />
          <Text style={[s.phoneSessionText, { color: session ? C.success : C.textMuted }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.6}>
            {session ? sessionTitle(session.number, session.type, chamber) : 'Sem sessão'}
          </Text>
        </View>
      </View>
    );
  } else if (isLandscape) {
    // Tablet deitado: câmara e sessão à esquerda; dados do parlamentar à direita
    userCard = (
      <View style={s.headerBar}>
        <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 20 }}>
          {chamber?.logoUrl ? (
            <Image source={{ uri: `${API_BASE}${chamber.logoUrl}` }} style={s.hdrLogo} resizeMode="contain" />
          ) : (
            <View style={s.hdrLogoFallback}><Text style={{ fontSize: 56 }}>⚖</Text></View>
          )}
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <Text style={[s.hdrChamber, fontsOk && { fontFamily: BRAND_FONTS.black, fontWeight: 'normal' }]} numberOfLines={2}>{chamber?.name ?? 'Câmara Municipal'}</Text>
            {!!chamber?.subtitle && <Text style={[s.hdrSub, fontsOk && { fontFamily: BRAND_FONTS.semiBold, fontWeight: 'normal' }]} numberOfLines={1}>{chamber.subtitle}</Text>}
            <View style={[s.hdrSessionRow, { marginTop: 4 }]}>
              <View style={[s.sessionDot, { backgroundColor: session ? C.success : C.textMuted }]} />
              <Text style={[s.hdrSession, fontsOk && { fontFamily: BRAND_FONTS.extraBold, fontWeight: 'normal' }, { color: session ? C.text : C.textMuted }]} numberOfLines={2}>
                {session ? sessionTitle(session.number, session.type, chamber) : 'Sem sessão'}
              </Text>
            </View>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 8, maxWidth: '36%' }}>
          <Text style={[s.userName, { textAlign: 'right' }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{user?.name}</Text>
          <View style={[s.headerMeta, { justifyContent: 'flex-end' }]}>
            {user?.party ? <Text style={s.userParty}>{user.party}</Text> : null}
            <View style={s.roleBadge}>
              <Text style={s.roleText}>{ROLE_LABEL[user?.role ?? ''] ?? user?.role}</Text>
            </View>
            <View style={[s.connBadge, { borderColor: online ? C.primary + '40' : C.border }]}>
              <View style={[s.connDot, { backgroundColor: online ? C.primary : C.textMuted }]} />
              <Text style={[s.connText, { color: online ? C.primary : C.textMuted }]}>
                {online ? 'Conectado' : 'Offline'}
              </Text>
            </View>
          </View>
          <Pressable onPress={session ? handleLeaveSession : handleLogout} style={({ pressed }) => [s.hdrLeaveBtn, pressed && s.leaveSessionBtnPressed]}>
            <Text style={s.hdrLeaveText}>{session ? 'Sair da Sessão' : 'Sair'}</Text>
          </Pressable>
        </View>
        <Avatar name={user?.name ?? ''} avatarUrl={user?.avatarUrl} width={112} height={128} borderRadius={14} />
      </View>
    );
  } else {
    userCard = (
      <View style={s.userCard}>
        <Avatar name={user?.name ?? ''} avatarUrl={user?.avatarUrl} width={96} height={110} borderRadius={14} />
        <View style={s.userInfo}>
          <Text style={s.userName} numberOfLines={2}>{user?.name}</Text>
          {user?.party ? <Text style={s.userParty}>{user.party}</Text> : null}
          <View style={s.roleBadge}>
            <Text style={s.roleText}>{ROLE_LABEL[user?.role ?? ''] ?? user?.role}</Text>
          </View>
          {sessionBlock}
          <View style={[s.connBadge, { borderColor: online ? C.primary + '40' : C.border }]}>
            <View style={[s.connDot, { backgroundColor: online ? C.primary : C.textMuted }]} />
            <Text style={[s.connText, { color: online ? C.primary : C.textMuted }]}>
              {online ? 'Conectado' : 'Offline'}
            </Text>
          </View>
          {leaveBtn}
        </View>
      </View>
    );
  }

  /* Grid de cards com flex — ocupa toda a altura disponível */
  const cardsGrid = (
    <View style={{ flex: isPhone ? undefined : 1, gap: 12 }}>
      {ROWS.map((row, ri) => (
        <View key={ri} style={{ flex: isPhone ? undefined : 1, height: isPhone ? 130 : undefined, flexDirection: 'row', gap: 12 }}>
          {row.map(card => {
            const isLive = card.liveKey === 'voting' && votingOpen;
            return (
              <TouchableOpacity
                key={card.route}
                style={[s.card, isDark
                  ? { borderColor: isLive ? card.color + '70' : C.border }
                  : { backgroundColor: LIGHT_CARD.bg, borderColor: isLive ? LIGHT_CARD.navy : LIGHT_CARD.border, borderWidth: isLive ? 3 : 1.5,
                      shadowColor: '#0F172A', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 }]}
                onPress={() => go(card.route)}
                activeOpacity={0.75}
              >
                {isLive && (
                  <View style={[s.liveBadge, { backgroundColor: isDark ? card.color : '#DC2626' }]}>
                    <Text style={s.liveText}>AO VIVO</Text>
                  </View>
                )}
                <View style={[s.cardIconWrap, { backgroundColor: isDark ? card.color + '18' : 'transparent' }]}>
                  {isDark ? <Text style={s.cardEmoji}>{card.emoji}</Text> : (
                    <View style={s.cardIconCircle}><Text style={s.cardEmojiLight}>{card.emoji}</Text></View>
                  )}
                </View>
                <View style={s.cardBody}>
                  <Text
                    style={[s.cardTitle, { color: !isDark ? LIGHT_CARD.navy : isLive ? card.color : C.text }]}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                    minimumFontScale={0.55}
                  >
                    {card.title}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
          {row.length < COLS && <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );

  /* ── Landscape ── */
  if (isLandscape && !isPhone) {
    return (
      <SafeAreaView style={s.root} edges={['top', 'bottom']}>
        {userCard}
        <View style={{ flex: 1, padding: 20 }}>
          {cardsGrid}
        </View>
      </SafeAreaView>
    );
  }

  /* ── Portrait ── */
  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      {isPhone ? (
        <ScrollView contentContainerStyle={{ padding: 14, gap: 14 }}>
          <View style={s.phoneTopBar}>
            {chamber?.logoUrl ? (
              <Image source={{ uri: `${API_BASE}${chamber.logoUrl}` }} style={s.phoneTopLogo} resizeMode="contain" />
            ) : (
              <View style={s.phoneTopLogoFallback}><Text style={{ fontSize: 20 }}>⚖</Text></View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={s.phoneTopChamberName} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.65}>{chamber?.name ?? 'Câmara Municipal'}</Text>
              {!!chamber?.subtitle && <Text style={s.chamberSubtitle} numberOfLines={1}>{chamber.subtitle}</Text>}
            </View>
          </View>
          {userCard}
          <View style={s.divider} />
          {cardsGrid}
          {leaveBtn}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, padding: 20, gap: 20 }}>
          {userCard}
          <View style={s.divider} />
          {cardsGrid}
        </View>
      )}
    </SafeAreaView>
  );
}

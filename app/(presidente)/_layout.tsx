import { Stack } from 'expo-router';
import { C } from '@/lib/colors';
import { useHeartbeat } from '@/hooks/useHeartbeat';

export default function PresidenteLayout() {
  useHeartbeat();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />
  );
}

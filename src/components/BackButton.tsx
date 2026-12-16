import React from 'react';
import { TouchableOpacity, Text, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';

interface Props {
  onPress: () => void;
  label?: string;
}

export function BackButton({ onPress, label = 'Início' }: Props) {
  const { colors: C } = useTheme();
  return (
    <TouchableOpacity
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10,
        backgroundColor: C.surface, borderRadius: 14, borderWidth: 1,
        borderColor: C.border, paddingHorizontal: 18, paddingVertical: 12 }}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={{ width: 40, height: 40, borderRadius: 12,
        backgroundColor: C.primary + '25', borderWidth: 1,
        borderColor: C.primary + '50', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: C.primary, fontSize: 30, fontWeight: '800', lineHeight: 34, marginTop: -3 }}>
          ‹
        </Text>
      </View>
      <Text style={{ color: C.text, fontSize: 21, fontWeight: '800' }}>{label}</Text>
    </TouchableOpacity>
  );
}

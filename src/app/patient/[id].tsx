import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { T } from '@/components/ui';
import { useClinic } from '@/data/store';

// Placeholder until the patient file screen is built.
export default function PatientFile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { patient } = useClinic();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <T type="title">{patient(id)?.name ?? 'مريض'}</T>
    </View>
  );
}

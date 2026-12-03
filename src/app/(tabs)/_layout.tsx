import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/tab-bar';
import { useColors } from '@/theme/use-colors';

export default function TabsLayout() {
  const c = useColors();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.ground } }}>
      <Tabs.Screen name="index" options={{ title: 'الرئيسية' }} />
      <Tabs.Screen name="appointments" options={{ title: 'المواعيد' }} />
      <Tabs.Screen name="patients" options={{ title: 'المرضى' }} />
      <Tabs.Screen name="money" options={{ title: 'الفلوس' }} />
    </Tabs>
  );
}

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';

import { Radius, Space, TabBarHeight } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { T } from './ui';

const ToastContext = createContext<(msg: string) => void>(() => {});

/** Short confirmation message shown above the tab bar for two seconds. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const c = useColors();
  const [msg, setMsg] = useState<{ text: string; key: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = useCallback((text: string) => {
    clearTimeout(timer.current);
    setMsg({ text, key: Date.now() });
    timer.current = setTimeout(() => setMsg(null), 2200);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      {msg ? (
        <View pointerEvents="none" style={styles.wrap}>
          <Animated.View
            key={msg.key}
            entering={FadeInDown.duration(180)}
            exiting={FadeOut.duration(160)}
            role="status"
            style={[styles.toast, { backgroundColor: c.ink }]}>
            <T type="smallStrong" color={c.ground} style={{ textAlign: 'center' }}>{msg.text}</T>
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: TabBarHeight + Space.xxl, alignItems: 'center', paddingHorizontal: Space.lg },
  toast: { paddingHorizontal: Space.lg, paddingVertical: 10, borderRadius: Radius.md, maxWidth: 420 },
});

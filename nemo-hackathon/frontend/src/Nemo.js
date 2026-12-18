import React, { useEffect, useRef } from 'react';
import { Animated, View, Easing } from 'react-native';
// Nemo: animated mascot. mood = 'happy' | 'think' | 'cheer'
export default function Nemo({ size = 80, mood = 'happy' }) {
  const bob = useRef(new Animated.Value(0)).current, blink = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const amp = mood === 'cheer' ? -14 : -5, dur = mood === 'cheer' ? 350 : 1600;
    const a = Animated.loop(Animated.sequence([Animated.timing(bob, { toValue: amp, duration: dur, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(bob, { toValue: 0, duration: dur, easing: Easing.inOut(Easing.quad), useNativeDriver: true })]));
    const b = Animated.loop(Animated.sequence([Animated.delay(3000), Animated.timing(blink, { toValue: 0.1, duration: 90, useNativeDriver: true }), Animated.timing(blink, { toValue: 1, duration: 90, useNativeDriver: true })]));
    a.start(); b.start(); return () => { a.stop(); b.stop(); };
  }, [mood]);
  const w = size, h = size * 0.86, eye = { position: 'absolute', top: h * (mood === 'think' ? 0.32 : mood === 'sad' ? 0.42 : 0.38), width: w * 0.11, height: w * 0.13, backgroundColor: '#1b1b1f', borderRadius: 20, transform: [{ scaleY: blink }] };
  const cheek = { position: 'absolute', top: h * 0.54, width: w * 0.15, height: h * 0.1, backgroundColor: '#FF9FA8', opacity: 0.7, borderRadius: 20 };
  const mouth = mood === 'think' ? { left: w * 0.46, top: h * 0.56, width: w * 0.07, height: w * 0.07, borderWidth: 2.5, borderColor: '#1b1b1f', borderRadius: 20 }
    : mood === 'cheer' ? { left: w * 0.39, top: h * 0.55, width: w * 0.22, height: h * 0.14, backgroundColor: '#1b1b1f', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 }
    : mood === 'sad' ? { left: w * 0.42, top: h * 0.6, width: w * 0.16, height: h * 0.08, borderTopWidth: 2.5, borderColor: '#1b1b1f', borderTopLeftRadius: 20, borderTopRightRadius: 20 }
    : { left: w * 0.42, top: h * 0.55, width: w * 0.16, height: h * 0.08, borderBottomWidth: 2.5, borderColor: '#1b1b1f', borderBottomLeftRadius: 20, borderBottomRightRadius: 20 };
  return <Animated.View accessibilityLabel="Nemo" style={{ width: w, height: h, backgroundColor: '#3FDCB9', borderTopLeftRadius: w / 2, borderTopRightRadius: w / 2, borderBottomLeftRadius: w * 0.46, borderBottomRightRadius: w * 0.46, transform: [{ translateY: bob }] }}>
    <View style={{ position: 'absolute', top: h * 0.1, left: w * 0.18, width: w * 0.22, height: h * 0.12, backgroundColor: '#fff', opacity: 0.55, borderRadius: 20 }} />
    <Animated.View style={[eye, { left: w * 0.27 }]} /><Animated.View style={[eye, { right: w * 0.27 }]} />
    <View style={[cheek, { left: w * 0.14 }]} /><View style={[cheek, { right: w * 0.14 }]} /><View style={{ position: 'absolute', ...mouth }} />
  </Animated.View>;
}

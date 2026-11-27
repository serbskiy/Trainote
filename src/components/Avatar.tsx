/**
 * Avatar Component
 * Circular user/client avatar with initials fallback
 */

import React from 'react';
import { View, Text, Image, ViewStyle, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface AvatarProps {
  source?: { uri: string } | number;
  name?: string;
  size?: AvatarSize;
  color?: string;
  style?: ViewStyle;
  testID?: string;
}

const Avatar: React.FC<AvatarProps> = ({
  source,
  name,
  size = 'md',
  color,
  style,
  testID,
}) => {
  const { colors, typography } = useTheme();

  const sizeMap: Record<AvatarSize, number> = {
    xs: 24,
    sm: 32,
    md: 40,
    lg: 56,
    xl: 72,
  };

  const fontSizeMap: Record<AvatarSize, number> = {
    xs: 10,
    sm: 12,
    md: 16,
    lg: 20,
    xl: 26,
  };

  const dimension = sizeMap[size];
  const fontSize = fontSizeMap[size];

  const getInitials = (fullName: string) => {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const getColorFromName = (fullName: string) => {
    const colorOptions = [
      '#5A8A8A', '#6A9C6A', '#C4A35A', '#B86A6A',
      '#7A6AAA', '#5A9AAA', '#AA7A5A', '#8A8A5A',
    ];
    let hash = 0;
    for (let i = 0; i < fullName.length; i++) {
      hash = fullName.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colorOptions[Math.abs(hash) % colorOptions.length];
  };

  const initials = name?.trim() ? getInitials(name) : '?';
  const bgColor = color || (name ? getColorFromName(name) : colors.border);
  const hex=/^#[0-9a-f]{6}$/i.test(bgColor)?bgColor.slice(1):null;
  const luminance=hex?[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(n=>n<=0.04045?n/12.92:((n+0.055)/1.055)**2.4).reduce((sum,n,i)=>sum+n*[0.2126,0.7152,0.0722][i],0):null;
  const foreground=luminance===null?colors.textPrimary:luminance>0.179?'#000000':'#FFFFFF';

  if (source) {
    return (
      <View style={[styles.container, { width: dimension, height: dimension }, style]} testID={testID}>
        <Image
          source={source}
          style={[styles.image, { width: dimension, height: dimension, borderRadius: dimension / 2 }]}
          resizeMode="cover"
        />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          width: dimension,
          height: dimension,
          borderRadius: dimension / 2,
          backgroundColor: bgColor,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
      testID={testID}
    >
      <Text
        style={[
          styles.initials,
          {
            color: foreground,
            fontSize,
            fontWeight: typography.fontWeights.semibold,
            fontFamily: typography.fonts.semibold,
          },
        ]}
      >
        {initials}
      </Text>
    </View>
  );
};

Avatar.displayName = 'Avatar';

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  image: {
    borderRadius: 9999,
  },
  initials: {
    textAlign: 'center',
  },
});

export { Avatar };
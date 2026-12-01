import React, { forwardRef } from 'react';
import { StyleSheet, Text as RNText, TextInput as RNTextInput, TextInputProps, TextProps } from 'react-native';
import { resolveFontFamily } from '../../theme/typography';

/**
 * Text do app: escolhe o arquivo da Inter (ou da Barlow com `font-num`) a partir das classes de peso.
 * O fontWeight é neutralizado porque o peso já está no arquivo: evita negrito sintético no Android e na web.
 */
export const Text = forwardRef<React.ComponentRef<typeof RNText>, TextProps>(({ className, style, ...rest }, ref) => {
  const fontFamily = resolveFontFamily(className, StyleSheet.flatten(style)?.fontWeight);
  return <RNText ref={ref} className={className} style={[style, { fontFamily, fontWeight: 'normal' }]} {...rest} />;
});
Text.displayName = 'Text';

export const TextInput = forwardRef<React.ComponentRef<typeof RNTextInput>, TextInputProps>(({ className, style, ...rest }, ref) => {
  const fontFamily = resolveFontFamily(className, StyleSheet.flatten(style)?.fontWeight);
  return <RNTextInput ref={ref} className={className} style={[style, { fontFamily, fontWeight: 'normal' }]} {...rest} />;
});
TextInput.displayName = 'TextInput';

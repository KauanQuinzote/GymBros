import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { Dumbbell } from 'lucide-react-native';

export function AuthScreenLayout({ children }: React.PropsWithChildren) {
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#0A0D14' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          padding: 28,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ alignItems: 'center', marginBottom: 42 }}>
          <View
            style={{
              backgroundColor: '#0A84FF20',
              padding: 20,
              borderRadius: 24,
              marginBottom: 20,
            }}
          >
            <Dumbbell color="#0A84FF" size={38} />
          </View>

          <Text style={{ color: '#FFFFFF', fontSize: 34, fontWeight: '900' }}>
            GymBros
          </Text>

          <Text
            style={{
              color: '#94A3B8',
              fontSize: 14,
              marginTop: 10,
              textAlign: 'center',
            }}
          >
            Sua evolução começa aqui.
          </Text>
        </View>

        <View
          style={{
            backgroundColor: '#161B26',
            borderRadius: 22,
            padding: 24,
            borderWidth: 1,
            borderColor: '#262F42',
          }}
        >
          {children}
        </View>

        <Text
          style={{
            color: '#475569',
            textAlign: 'center',
            marginTop: 28,
            fontSize: 12,
          }}
        >
          GYMBROS • TREINE JUNTO. EVOLUA JUNTO.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

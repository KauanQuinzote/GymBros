import React, { useState } from 'react';
import { View, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { Avatar } from '../../../shared/components/Avatar';
import { Text } from '../../../shared/components/ui';
import { useAuth } from '../context/AuthContext';
import { BroProfile } from '../../../shared/types';
import { PinLoginModal } from '../components/PinLoginModal';
import { CreateProfileModal } from '../components/CreateProfileModal';
import { ChevronRight, UserPlus, RefreshCw, Users, Plus } from 'lucide-react-native';
import { SectionHeader } from '../../../shared/components/SectionHeader';
import { formatNumber } from '../../../shared/utils/numberFormat';

export const ProfileSelectScreen: React.FC = () => {
  const { profiles, loginWithPin, registerProfile, isLoading, loadProfiles } = useAuth();
  const [selectedProfile, setSelectedProfile] = useState<BroProfile | null>(null);
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);

  const handleSelect = (profile: BroProfile) => {
    setSelectedProfile(profile);
    setPinModalVisible(true);
  };

  return (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        backgroundColor: '#020617',
        paddingHorizontal: 20,
        paddingTop: 88,
        paddingBottom: 40,
      }}
      className="bg-slate-950 px-5 pt-20 pb-10"
      style={{ backgroundColor: '#020617', flex: 1 }}
    >
      <View className="gap-2 mb-8">
        <Text className="text-slate-400 text-[11px] font-semibold uppercase tracking-widest">GymBros</Text>
        <Text accessibilityRole="header" className="text-slate-50 text-[34px] leading-10 font-bold tracking-tight">
          Quem vai treinar?
        </Text>
        <Text className="text-slate-400 text-[15px]">Escolha seu perfil e entre com o PIN.</Text>
      </View>

      {isLoading ? (
        <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 48, gap: 16 }}>
          <ActivityIndicator size="large" className="text-blue-500" />
          <Text style={{ color: '#94A3B8', fontSize: 15, fontWeight: '500' }}>
            Carregando perfis do banco...
          </Text>
        </View>
      ) : profiles.length === 0 ? (
        <View
          style={{
            backgroundColor: '#161B26',
            borderRadius: 20,
            padding: 24,
            borderWidth: 1,
            borderColor: '#262F42',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: '#0A84FF15',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Users className="text-blue-500" size={28} />
          </View>

          <View style={{ alignItems: 'center', gap: 6 }}>
            <Text style={{ color: '#F8FAFC', fontSize: 18, fontWeight: '700', textAlign: 'center' }}>
              Nenhum perfil encontrado
            </Text>
            <Text style={{ color: '#94A3B8', fontSize: 14, textAlign: 'center', lineHeight: 20 }}>
              Crie o primeiro perfil de bro ou tente recarregar do banco de dados.
            </Text>
          </View>

          <View style={{ width: '100%', gap: 12, marginTop: 8 }}>
            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#0A84FF',
                borderRadius: 14,
                padding: 16,
                gap: 8,
              }}
              onPress={() => setCreateModalVisible(true)}
              activeOpacity={0.8}
            >
              <UserPlus className="text-white" size={18} />
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 15 }}>
                Criar Novo Perfil
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#1E2536',
                borderRadius: 14,
                padding: 14,
                borderWidth: 1,
                borderColor: '#262F42',
                gap: 8,
              }}
              onPress={() => loadProfiles()}
              activeOpacity={0.8}
            >
              <RefreshCw className="text-slate-400" size={16} />
              <Text style={{ color: '#94A3B8', fontWeight: '600', fontSize: 14 }}>
                Tentar Novamente
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View className="gap-3 flex-1">
          <SectionHeader title="Perfis" actionLabel="Recarregar" onAction={() => loadProfiles()} />
          <View className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
            {profiles.map((profile, idx) => (
              <TouchableOpacity
                key={profile.id}
                accessibilityRole="button"
                accessibilityLabel={`Entrar como ${profile.name}`}
                className={`flex-row items-center gap-3.5 px-4 py-3.5 min-h-[44px] ${idx < profiles.length - 1 ? 'border-b border-slate-800' : ''}`}
                onPress={() => handleSelect(profile)}
                activeOpacity={0.8}
              >
                <Avatar initials={profile.initials} color={profile.avatar_color} size={44} />
                <View className="flex-1 min-w-0 gap-0.5">
                  <Text className="text-slate-50 text-[17px] font-semibold" numberOfLines={1}>{profile.name}</Text>
                  <Text className="text-slate-400 text-[13px]">
                    <Text className="text-amber-400 text-[15px] font-num">{formatNumber(profile.bro_points, 0)}</Text> pts
                    {profile.streak > 0 ? (
                      <Text className="text-slate-400 text-[13px]">
                        {' · '}<Text className="text-orange-400 text-[15px] font-num">{profile.streak}</Text> {profile.streak === 1 ? 'dia seguido' : 'dias seguidos'}
                      </Text>
                    ) : null}
                  </Text>
                </View>
                <ChevronRight className="text-slate-600" size={18} />
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            className="mt-auto flex-row items-center justify-center gap-2 min-h-[52px] rounded-2xl border border-slate-700"
            onPress={() => setCreateModalVisible(true)}
            activeOpacity={0.8}
          >
            <Plus className="text-slate-50" size={18} />
            <Text className="text-slate-50 text-[15px] font-semibold">Criar perfil de bro</Text>
          </TouchableOpacity>
        </View>
      )}

      <PinLoginModal
        visible={pinModalVisible}
        profile={selectedProfile}
        onClose={() => setPinModalVisible(false)}
        onSuccess={(profileId, pin) => {
          setPinModalVisible(false);
          loginWithPin(profileId, pin);
        }}
      />

      <CreateProfileModal
        visible={createModalVisible}
        onClose={() => setCreateModalVisible(false)}
        onSubmit={async (data) => {
          const created = await registerProfile(data);
          setSelectedProfile(created);
          setCreateModalVisible(false);
        }}
      />
    </ScrollView>
  );
};

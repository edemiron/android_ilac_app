/**
 * InteractionsScreen — Çapraz İlaç, Gıda ve AI Klinik Etkileşim Ekranı
 *
 * Design Pattern: Presenter Pattern / Declarative View
 * Tüm ilaç etkileşim algoritmaları, gıda kısıtlamaları ve Gemini 3.6 Flash
 * analizi `useInteractionsController` Presenter Hook'una aktarılmıştır.
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ScreenHeader } from '../components/common/ScreenHeader';
import { SegmentTabs } from '../components/common/SegmentTabs';

// Alt Bileşenler (Modular UI)
import { ActiveMedicinesCard } from './InteractionsScreen/components/ActiveMedicinesCard';
import { InteractionSummaryCard } from './InteractionsScreen/components/InteractionSummaryCard';
import { InteractionDetailCard } from './InteractionsScreen/components/InteractionDetailCard';
import { FoodInteractionsCard } from './InteractionsScreen/components/FoodInteractionsCard';
import { AIClinicalShieldCard } from './InteractionsScreen/components/AIClinicalShieldCard';

// Presenter Hook
import { useInteractionsController } from './InteractionsScreen/hooks/useInteractionsController';
import { MIN_FONT_SIZE } from '../theme/a11y';

export default function InteractionsScreen() {
  const navigation = useNavigation();
  const {
    colors,
    language,
    t,
    activeMedicines,
    isLoading,
    result,
    activeTab,
    setActiveTab,
    foodInteractions,
    aiReport,
    isAILoading,
    runAIAnalysis,
    getSeverityText,
  } = useInteractionsController();

  const isTr = language === 'tr';

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Başlık */}
        <ScreenHeader
          showBack
          onBack={() => navigation.goBack()}
          backLabel={isTr ? 'Geri' : 'Back'}
          title={t('interaction_title')}
          subtitle={
            isTr
              ? `${activeMedicines.length} aktif ilaç farmakolojik olarak denetleniyor`
              : `${activeMedicines.length} active medicines being analyzed`
          }
        />

        {/* 2. Aktif İlaçlar Listesi */}
        <ActiveMedicinesCard activeMedicines={activeMedicines} colors={colors} />

        {/* 3. Görünüm seçici: ilaç-ilaç / gıda ve alkol / AI kalkan */}
        <SegmentTabs<'drugs' | 'food' | 'ai'>
          style={styles.tabBar}
          items={[
            {
              key: 'drugs',
              label: isTr ? 'İlaç-ilaç' : 'Drug-drug',
              icon: 'medical',
              count: result?.interactions?.length || undefined,
            },
            {
              key: 'food',
              label: isTr ? 'Gıda ve alkol' : 'Food and drink',
              icon: 'restaurant',
              count: foodInteractions.length || undefined,
            },
            { key: 'ai', label: isTr ? 'AI kalkan' : 'AI shield', icon: 'sparkles' },
          ]}
          value={activeTab}
          onChange={setActiveTab}
        />

        {/* 4. Tab İçerikleri */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              {t('interaction_checking')}
            </Text>
          </View>
        ) : (
          <View style={styles.resultsContainer}>
            {/* TAB 1: İlaç - İlaç Etkileşimleri */}
            {activeTab === 'drugs' && result ? (
              <>
                <InteractionSummaryCard result={result} colors={colors} t={t} />

                {result.interactions?.map((interaction, index) => (
                  <InteractionDetailCard
                    key={index}
                    interaction={interaction}
                    getSeverityText={getSeverityText}
                    colors={colors}
                    language={language}
                  />
                ))}
              </>
            ) : null}

            {/* TAB 2: İlaç - Gıda & Alkol Etkileşimleri */}
            {activeTab === 'food' ? (
              <FoodInteractionsCard
                interactions={foodInteractions}
                colors={colors}
                language={language}
              />
            ) : null}

            {/* TAB 3: Gemini 3.6 Flash AI Klinik Kalkanı */}
            {activeTab === 'ai' ? (
              <AIClinicalShieldCard
                report={aiReport}
                isLoading={isAILoading}
                onRefresh={runAIAnalysis}
                colors={colors}
                language={language}
              />
            ) : null}

            {/* Sorumluluk Reddi */}
            <Text style={[styles.disclaimer, { color: colors.textMuted }]}>
              {isTr
                ? 'Bu bilgiler klinik karar destek ve bilgilendirme amaçlıdır. Tedavinizde veya dozajınızda herhangi bir değişiklik yapmadan önce daima doktorunuza veya eczacınıza danışınız.'
                : 'This information is for informational and clinical decision support purposes only. Always consult your physician or pharmacist before altering any treatments.'}
            </Text>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabBar: {
    marginHorizontal: 20,
    marginBottom: 16,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  resultsContainer: {
    paddingHorizontal: 20,
  },
  disclaimer: {
    fontSize: MIN_FONT_SIZE,
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 20,
    fontStyle: 'italic',
  },
});

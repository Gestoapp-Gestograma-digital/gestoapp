import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ScreenHeader } from '@/components/screen-header';
import { useContentGutter } from '@/hooks/use-content-gutter';
import { CALCULATION_SOURCES, SOURCE_IDS, SOURCES, type SourceLink } from '@/lib/sources';
import { useErrorDialog } from '@/providers/error-dialog-provider';
import { colors, fonts } from '@/theme';

/** Fuentes de los cálculos clínicos, con enlaces a los documentos originales. Se llega desde Configuración. */
export default function SourcesScreen() {
  const gutter = useContentGutter(16);
  const showError = useErrorDialog();

  const open = async (link: SourceLink) => {
    try {
      await Linking.openURL(link.url);
    } catch (error) {
      showError({ title: 'No pudimos abrir el enlace', error });
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Fuentes" backLabel="Configuración" />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingHorizontal: gutter }]}>
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            GestoApp es una herramienta de apoyo para profesionales de la salud. No diagnostica ni
            reemplaza el criterio clínico ni los protocolos de cada institución.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel} accessibilityRole="header">
            Cálculos
          </Text>
          <View style={styles.list}>
            {CALCULATION_SOURCES.map((calc, index) => (
              <View key={calc.name} style={[styles.item, index > 0 && styles.divider]}>
                <Text style={styles.itemName}>{calc.name}</Text>
                <Text style={styles.itemBody}>{calc.method}</Text>
                <Text style={styles.itemSource}>
                  Fuente: {calc.sources.map((id) => SOURCES[id].short).join('; ')}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel} accessibilityRole="header">
            Referencias
          </Text>
          <View style={styles.list}>
            {SOURCE_IDS.map((id, index) => {
              const source = SOURCES[id];
              return (
                <View key={id} style={[styles.item, index > 0 && styles.divider]}>
                  <Text style={styles.itemName}>{source.short}</Text>
                  <Text style={styles.itemBody} selectable>
                    {source.citation}
                  </Text>
                  <View style={styles.links}>
                    {source.links.map((link) => (
                      <Pressable
                        key={link.url}
                        accessibilityRole="link"
                        accessibilityLabel={`${link.label}. Abre el navegador`}
                        onPress={() => open(link)}
                        hitSlop={4}
                        style={({ pressed }) => [styles.link, pressed && styles.linkPressed]}>
                        <Text style={styles.linkText}>{link.label}</Text>
                        <Text style={styles.linkArrow}>↗</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              );
            })}
          </View>
          <Text style={styles.sectionNote}>Los enlaces se abren en el navegador.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 16,
  },
  notice: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.sunken,
  },
  noticeText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  section: {
    gap: 6,
  },
  sectionLabel: {
    paddingHorizontal: 4,
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.textMuted,
  },
  list: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    overflow: 'hidden',
  },
  item: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 4,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.sunken,
  },
  itemName: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.ink,
  },
  itemBody: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textBody,
  },
  itemSource: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  links: {
    marginTop: 4,
    gap: 2,
  },
  link: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 8,
  },
  linkPressed: {
    opacity: 0.6,
  },
  linkText: {
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.ink,
    textDecorationLine: 'underline',
  },
  linkArrow: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textMuted,
  },
  sectionNote: {
    paddingHorizontal: 4,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    color: colors.textMuted,
  },
});

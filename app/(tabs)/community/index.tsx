import { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, Download, X } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { FEATURED_COACHES, CommunityCoach } from '@/constants/community-coaches';
import { useApp } from '@/providers/AppProvider';
import { useTheme } from '@/providers/ThemeProvider';

type FilterTab = 'Featured' | 'Newest' | 'Popular';

export default function CommunityScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { addCustomCoach, selectCoach } = useApp();
  const { colors } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterTab>('Featured');
  const [selectedCoach, setSelectedCoach] = useState<CommunityCoach | null>(null);

  const filteredCoaches = useMemo(() => {
    let coaches = [...FEATURED_COACHES];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      coaches = coaches.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          c.role.toLowerCase().includes(query)
      );
    }

    switch (activeFilter) {
      case 'Featured':
        coaches = coaches.filter((c) => c.isFeatured);
        break;
      case 'Newest':
        coaches = [...coaches].reverse();
        break;
      case 'Popular':
        coaches = [...coaches].sort((a, b) => b.downloads - a.downloads);
        break;
    }

    return coaches;
  }, [searchQuery, activeFilter]);

  const handleImport = (coach: CommunityCoach) => {
    const newCoach = addCustomCoach({
      name: coach.name,
      role: coach.role,
      description: coach.description,
      tone: coach.tone as 'calm' | 'direct' | 'warm' | 'wise' | 'reflective',
      specialty: coach.specialty,
      systemPrompt: coach.systemPrompt,
      icon: coach.icon,
      color: coach.color,
    });
    setSelectedCoach(null);
    selectCoach(newCoach.id);
    router.push('/(tabs)/chat');
  };

  const filters: FilterTab[] = ['Featured', 'Newest', 'Popular'];

  const renderCoachCard = ({ item }: { item: CommunityCoach }) => (
    <Pressable style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={() => setSelectedCoach(item)}>
      <View style={[styles.cardIconContainer, { backgroundColor: item.color + '20' }]}>
        <Text style={styles.cardIcon}>{item.icon}</Text>
      </View>
      <Text style={[styles.cardName, { color: colors.text }]} numberOfLines={1}>{item.name}</Text>
      <Text style={[styles.cardRole, { color: colors.textSecondary }]} numberOfLines={1}>{item.role}</Text>
      <Text style={[styles.cardSpecialty, { color: colors.accent }]} numberOfLines={1}>{item.specialty}</Text>
      <View style={styles.cardFooter}>
        <Download size={12} color={colors.textSecondary} />
        <Text style={[styles.downloadCount, { color: colors.textSecondary }]}>{item.downloads}</Text>
      </View>
    </Pressable>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Community</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Discover coaches built by the community</Text>
      </View>

      <View style={[styles.searchContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Search size={18} color={colors.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Search coaches..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <View style={styles.filterContainer}>
        {filters.map((filter) => (
          <Pressable
            key={filter}
            style={[
              styles.filterPill,
              { backgroundColor: colors.surface, borderColor: colors.border },
              activeFilter === filter && { backgroundColor: colors.accent, borderColor: colors.accent },
            ]}
            onPress={() => setActiveFilter(filter)}
          >
            <Text
              style={[
                styles.filterText,
                { color: colors.textSecondary },
                activeFilter === filter && styles.filterTextActive,
              ]}
            >
              {filter}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={filteredCoaches}
        renderItem={renderCoachCard}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      <Modal
        visible={selectedCoach !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedCoach(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, 20), backgroundColor: colors.surface }]}>
            <Pressable style={styles.modalClose} onPress={() => setSelectedCoach(null)}>
              <X size={24} color={colors.text} />
            </Pressable>
            {selectedCoach && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalHeader}>
                  <View
                    style={[
                      styles.modalIconContainer,
                      { backgroundColor: selectedCoach.color + '20' },
                    ]}
                  >
                    <Text style={styles.modalIcon}>{selectedCoach.icon}</Text>
                  </View>
                  <Text style={[styles.modalName, { color: colors.text }]}>{selectedCoach.name}</Text>
                  <Text style={[styles.modalRole, { color: colors.textSecondary }]}>{selectedCoach.role}</Text>
                  <View style={styles.modalMeta}>
                    <Text style={[styles.modalSpecialty, { color: colors.accent }]}>{selectedCoach.specialty}</Text>
                    <Text style={[styles.modalAuthor, { color: colors.textSecondary }]}>by {selectedCoach.author}</Text>
                  </View>
                </View>
                <Text style={[styles.modalDescription, { color: colors.text }]}>{selectedCoach.description}</Text>
                <Pressable
                  style={[styles.importButton, { backgroundColor: selectedCoach.color }]}
                  onPress={() => handleImport(selectedCoach)}
                >
                  <Text style={styles.importButtonText}>Import Coach</Text>
                </Pressable>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'web' ? 10 : 0,
    borderWidth: 1,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 10,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 10,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '500',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  row: {
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  listContent: {
    paddingBottom: 20,
    gap: 14,
  },
  card: {
    borderRadius: 14,
    padding: 16,
    width: '48%',
    borderWidth: 1,
  },
  cardIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  cardIcon: {
    fontSize: 24,
  },
  cardName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  cardRole: {
    fontSize: 12,
    marginBottom: 6,
  },
  cardSpecialty: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  downloadCount: {
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '70%',
  },
  modalClose: {
    alignSelf: 'flex-end',
    padding: 4,
    marginBottom: 8,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  modalIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  modalIcon: {
    fontSize: 36,
  },
  modalName: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
  },
  modalRole: {
    fontSize: 14,
    marginBottom: 10,
  },
  modalMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalSpecialty: {
    fontSize: 13,
    fontWeight: '500',
  },
  modalAuthor: {
    fontSize: 13,
  },
  modalDescription: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 24,
  },
  importButton: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  importButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

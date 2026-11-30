import { Inbox, Package, UserCog } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useConversations, useVendorProducts } from '@/presentation/hooks';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';

import { VendorInboxScreen } from './VendorInboxScreen';
import { VendorProductsScreen } from './VendorProductsScreen';
import { VendorProfileScreen } from './VendorProfileScreen';

type VendorTab = 'inbox' | 'products' | 'profile';

export function VendorDashboardScreen() {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<VendorTab>('inbox');

  const conversationsState = useConversations();
  const vendorProductsState = useVendorProducts();

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        {activeTab === 'inbox' ? (
          <VendorInboxScreen conversationsState={conversationsState} />
        ) : activeTab === 'products' ? (
          <VendorProductsScreen vendorProducts={vendorProductsState} />
        ) : (
          <VendorProfileScreen
            productsCount={vendorProductsState.totalCount}
            conversationsCount={conversationsState.conversations.length}
          />
        )}
      </View>

      {/* Bottom Tab Navigation */}
      <View
        style={[
          styles.tabBar,
          shadows.md,
          { paddingBottom: Math.max(insets.bottom, spacing.xs) },
        ]}
      >
        <Pressable
          onPress={() => setActiveTab('inbox')}
          style={styles.tabItem}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'inbox' }}
        >
          <View
            style={[
              styles.tabIconWrap,
              activeTab === 'inbox' ? styles.tabIconActive : undefined,
            ]}
          >
            <Inbox
              size={20}
              color={
                activeTab === 'inbox' ? colors.vendorAccent : colors.inkMuted
              }
            />
            {conversationsState.totalUnread > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {conversationsState.totalUnread > 99
                    ? '99+'
                    : conversationsState.totalUnread}
                </Text>
              </View>
            ) : null}
          </View>
          <Text
            style={[
              styles.tabLabel,
              activeTab === 'inbox' ? styles.tabLabelActive : undefined,
            ]}
          >
            Consultas
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setActiveTab('products')}
          style={styles.tabItem}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'products' }}
        >
          <View
            style={[
              styles.tabIconWrap,
              activeTab === 'products' ? styles.tabIconActive : undefined,
            ]}
          >
            <Package
              size={20}
              color={
                activeTab === 'products' ? colors.vendorAccent : colors.inkMuted
              }
            />
          </View>
          <Text
            style={[
              styles.tabLabel,
              activeTab === 'products' ? styles.tabLabelActive : undefined,
            ]}
          >
            Productos
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setActiveTab('profile')}
          style={styles.tabItem}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'profile' }}
        >
          <View
            style={[
              styles.tabIconWrap,
              activeTab === 'profile' ? styles.tabIconActive : undefined,
            ]}
          >
            <UserCog
              size={20}
              color={
                activeTab === 'profile' ? colors.vendorAccent : colors.inkMuted
              }
            />
          </View>
          <Text
            style={[
              styles.tabLabel,
              activeTab === 'profile' ? styles.tabLabelActive : undefined,
            ]}
          >
            Perfil
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  tabIconWrap: {
    position: 'relative',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  tabIconActive: {
    backgroundColor: colors.vendorSoft,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.inkInverse,
  },
  tabLabel: {
    ...typography.micro,
    color: colors.inkMuted,
  },
  tabLabelActive: {
    color: colors.vendorAccent,
    fontWeight: '700',
  },
});

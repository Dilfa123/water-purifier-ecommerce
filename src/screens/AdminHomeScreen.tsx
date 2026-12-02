import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { PrimaryButton } from '../components/PrimaryButton';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatusBadge } from '../components/StatusBadge';
import { APPROVAL_STATUSES } from '../constants/roles';
import { COLORS } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import {
  fetchAllDealerApplications,
  reviewDealerApplicationDecision,
} from '../services/authService';
import { seedCatalogToFirestore } from '../services/catalogService';
import { DealerApplication } from '../types';

export function AdminHomeScreen() {
  const { profile, logout, isSubmitting } = useAuth();
  const [applications, setApplications] = useState<DealerApplication[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadApplications = useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const data = await fetchAllDealerApplications();
      setApplications(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load dealer applications.'
      );
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const handleDecision = async (
    userId: string,
    decision: 'APPROVED' | 'REJECTED'
  ) => {
    setUpdatingId(userId);
    setError(null);
    setFeedback(null);
    try {
      await reviewDealerApplicationDecision(userId, decision);
      setFeedback(`Dealer application marked as ${decision}.`);
      await loadApplications();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update application.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  if (!profile) {
    return null;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ScreenHeader
        eyebrow="ADMINISTRATION"
        title="Admin Console"
        subtitle={`Signed in as ${profile.name} (${profile.email})`}
      />

      <FeedbackBanner message={error} variant="error" />
      <FeedbackBanner message={feedback} variant="success" />

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Firestore Catalog Seed</Text>
        <PrimaryButton
          title="Seed 5 Categories & 56 Products to Firestore"
          variant="secondary"
          loading={seeding}
          onPress={() => {
            setSeeding(true);
            setError(null);
            setFeedback(null);
            void seedCatalogToFirestore()
              .then((res) =>
                setFeedback(
                  `Seeded ${res.categoriesSeeded} categories and ${res.productsSeeded} products.`
                )
              )
              .catch((e) =>
                setError(
                  e instanceof Error ? e.message : 'Unable to seed catalog.'
                )
              )
              .finally(() => setSeeding(false));
          }}
        />
      </View>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>Dealer Applications</Text>
          <StatusBadge label={`${applications.length} Total`} variant="success" />
        </View>

        <PrimaryButton
          title="Refresh Applications"
          variant="secondary"
          onPress={() => void loadApplications()}
          loading={loadingList}
        />

        {loadingList ? (
          <View style={styles.loader}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.muted}>Loading dealer applications...</Text>
          </View>
        ) : applications.length === 0 ? (
          <Text style={styles.muted}>No dealer applications submitted yet.</Text>
        ) : (
          applications.map((item) => {
            const isPending =
              item.approvalStatus === APPROVAL_STATUSES.PENDING;
            const variant =
              item.approvalStatus === APPROVAL_STATUSES.APPROVED
                ? 'success'
                : item.approvalStatus === APPROVAL_STATUSES.REJECTED
                  ? 'error'
                  : 'warning';

            return (
              <View key={item.userId} style={styles.appCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.appTitle}>{item.businessName}</Text>
                  <StatusBadge label={item.approvalStatus} variant={variant} />
                </View>
                <Text style={styles.muted}>{item.email}</Text>
                <Text style={styles.muted}>{item.phone}</Text>

                {isPending ? (
                  <View style={styles.actionRow}>
                    <View style={styles.flexButton}>
                      <PrimaryButton
                        title="Approve"
                        onPress={() =>
                          void handleDecision(
                            item.userId,
                            APPROVAL_STATUSES.APPROVED
                          )
                        }
                        loading={updatingId === item.userId}
                      />
                    </View>
                    <View style={styles.flexButton}>
                      <PrimaryButton
                        title="Reject"
                        variant="danger"
                        onPress={() =>
                          void handleDecision(
                            item.userId,
                            APPROVAL_STATUSES.REJECTED
                          )
                        }
                        loading={updatingId === item.userId}
                      />
                    </View>
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </View>

      <PrimaryButton
        title="Sign Out"
        variant="danger"
        onPress={() => void logout()}
        loading={isSubmitting}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 32,
    gap: 16,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  loader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  muted: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  appCard: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    gap: 6,
  },
  appTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  flexButton: {
    flex: 1,
  },
});

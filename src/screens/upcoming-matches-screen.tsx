import { router, useFocusEffect } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
  type ListRenderItemInfo,
} from "react-native";
import {
  ActivityIndicator,
  Button,
  Text,
  useTheme,
  type MD3Theme,
} from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { formatDate, formatTime } from "../lib/local-time";
import {
  describeMatchStatus,
  loadUpcomingMatches,
  nextOfferTickMs,
  type MatchStatusDisplay,
  type UpcomingMatch,
} from "../lib/matches";
import { signOut } from "../lib/sign-out";

type UpcomingMatchesScreenProps = {
  onSignOut?: () => void;
};

type LoadedState = {
  matches: UpcomingMatch[];
  serverTimeMs: number;
  receivedAtMs: number;
};

type ListRow =
  | { type: "header"; key: string; title: string }
  | { type: "match"; key: string; match: UpcomingMatch };

type LoadSource = "focus" | "refresh" | "retry" | "expiry";

const timerMarginMs = 20;

function localDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function buildRows(matches: UpcomingMatch[]): ListRow[] {
  const sorted = [...matches].sort(
    (a, b) => a.startsAt.getTime() - b.startsAt.getTime()
  );
  const rows: ListRow[] = [];
  let currentDayKey: string | null = null;
  for (const match of sorted) {
    const dayKey = localDayKey(match.startsAt);
    if (dayKey !== currentDayKey) {
      currentDayKey = dayKey;
      rows.push({
        type: "header",
        key: `day-${dayKey}`,
        title: formatDate(match.startsAt),
      });
    }
    rows.push({ type: "match", key: match.id, match });
  }
  return rows;
}

function rowKey(item: ListRow): string {
  return item.key;
}

function openMatchDetail(matchId: string): void {
  router.push(`/matches/${matchId}`);
}

function openPublishMatch(): void {
  router.navigate("/matches/new");
}

function statusColors(
  tone: MatchStatusDisplay["tone"],
  colors: MD3Theme["colors"]
): { cardBg: string; borderColor: string; textColor: string } {
  switch (tone) {
    case "offer":
      return {
        cardBg: colors.primaryContainer,
        borderColor: colors.primary,
        textColor: colors.onPrimaryContainer,
      };
    case "main":
      return {
        cardBg: colors.primaryContainer,
        borderColor: colors.primaryContainer,
        textColor: colors.onPrimaryContainer,
      };
    case "reserve":
      return {
        cardBg: colors.surfaceVariant,
        borderColor: colors.outline,
        textColor: colors.onSurface,
      };
    case "open":
      return {
        cardBg: colors.surface,
        borderColor: colors.surfaceVariant,
        textColor: colors.primary,
      };
    case "reserveOpen":
      return {
        cardBg: colors.surface,
        borderColor: colors.surfaceVariant,
        textColor: colors.onSurfaceVariant,
      };
    case "full":
      return {
        cardBg: colors.surface,
        borderColor: colors.surfaceVariant,
        textColor: colors.onSurfaceVariant,
      };
  }
}

type MatchCardProps = {
  match: UpcomingMatch;
  serverNowMs: number;
};

const MatchCard = memo(function MatchCard({
  match,
  serverNowMs,
}: MatchCardProps) {
  const theme = useTheme();
  const status = describeMatchStatus(match, serverNowMs);
  const { cardBg, borderColor, textColor } = statusColors(
    status.tone,
    theme.colors
  );
  const timeText = formatTime(match.startsAt);
  const accessibilityLabel = [
    match.venue,
    timeText,
    status.label,
    status.detail,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      onPress={() => openMatchDetail(match.id)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      android_ripple={{ color: theme.colors.surfaceVariant }}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: cardBg,
          borderColor,
          opacity: pressed ? 0.92 : 1,
        },
      ]}
    >
      <View style={styles.cardLeft}>
        <Text
          variant="titleMedium"
          style={[styles.venue, { color: theme.colors.onSurface }]}
        >
          {match.venue}
        </Text>
      </View>
      <View style={styles.cardRight}>
        <Text
          variant="titleMedium"
          style={[styles.time, { color: theme.colors.onSurface }]}
        >
          {timeText}
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.statusLabel, { color: textColor }]}
        >
          {status.label}
        </Text>
        {status.detail !== null ? (
          <Text
            variant="bodyMedium"
            style={[styles.countdown, { color: textColor }]}
          >
            {status.detail}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
});

export default function UpcomingMatchesScreen({
  onSignOut,
}: UpcomingMatchesScreenProps) {
  const theme = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const [data, setData] = useState<LoadedState | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const mountedRef = useRef(true);
  const requestSeqRef = useRef(0);
  const hasDataRef = useRef(false);
  const expiredReloadKeyRef = useRef<string | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadMatches = useCallback(async (source: LoadSource) => {
    const seq = requestSeqRef.current + 1;
    requestSeqRef.current = seq;

    if (source === "refresh") {
      setRefreshing(true);
    } else if (source === "retry" && !hasDataRef.current) {
      setLoading(true);
      setError(null);
    }

    const result = await loadUpcomingMatches();
    if (!mountedRef.current || seq !== requestSeqRef.current) {
      return;
    }

    if (result.status === "unauthorized") {
      return;
    }

    if (result.status === "failed") {
      setError(result.message);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    hasDataRef.current = true;
    expiredReloadKeyRef.current = null;
    setData({
      matches: result.matches,
      serverTimeMs: result.serverTime.getTime(),
      receivedAtMs: Date.now(),
    });
    setError(null);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadMatches("focus");
    }, [loadMatches])
  );

  const serverNowMs = data
    ? data.serverTimeMs + (Date.now() - data.receivedAtMs)
    : Date.now();

  useEffect(() => {
    if (!data) {
      return;
    }
    const nowMs = data.serverTimeMs + (Date.now() - data.receivedAtMs);
    const waitMs = nextOfferTickMs(data.matches, nowMs);
    if (waitMs === null) {
      return;
    }
    if (waitMs <= 0) {
      const key = `${data.serverTimeMs}`;
      if (expiredReloadKeyRef.current !== key) {
        expiredReloadKeyRef.current = key;
        void loadMatches("expiry");
      }
      return;
    }
    const timer = setTimeout(() => {
      setTick((value) => value + 1);
    }, waitMs + timerMarginMs);
    return () => clearTimeout(timer);
  }, [data, loadMatches, serverNowMs]);

  const rows = useMemo(() => (data ? buildRows(data.matches) : []), [data]);

  const handleRefresh = useCallback(() => {
    void loadMatches("refresh");
  }, [loadMatches]);

  const handleRetry = useCallback(() => {
    void loadMatches("retry");
  }, [loadMatches]);

  const handleSignOut = useCallback(() => {
    if (onSignOut) {
      onSignOut();
      return;
    }
    void signOut();
  }, [onSignOut]);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<ListRow>) => {
      if (item.type === "header") {
        return (
          <Text
            variant="titleSmall"
            accessibilityRole="header"
            style={[styles.dayHeader, { color: theme.colors.onSurfaceVariant }]}
          >
            {item.title}
          </Text>
        );
      }
      return <MatchCard match={item.match} serverNowMs={serverNowMs} />;
    },
    [serverNowMs, theme.colors.onSurfaceVariant]
  );

  const hasMatches = data !== null && data.matches.length > 0;
  const showInitialLoading = loading && data === null;
  const showFullError = error !== null && !hasMatches;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background, paddingTop: top },
      ]}
    >
      <View style={styles.header}>
        <Text
          variant="headlineSmall"
          accessibilityRole="header"
          style={[styles.title, { color: theme.colors.onBackground }]}
        >
          Yaklaşan maçlar
        </Text>
        <Button
          mode="outlined"
          onPress={handleSignOut}
          style={styles.touchTarget}
          contentStyle={styles.touchTarget}
        >
          Çıkış
        </Button>
      </View>

      {showInitialLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator />
          <Text variant="bodyLarge" style={{ color: theme.colors.onSurface }}>
            Yükleniyor
          </Text>
        </View>
      ) : null}

      {!showInitialLoading && showFullError ? (
        <View style={styles.centered}>
          <Text
            variant="bodyLarge"
            selectable
            accessibilityLiveRegion="polite"
            style={[styles.centeredText, { color: theme.colors.error }]}
          >
            {error}
          </Text>
          <Button
            mode="contained"
            onPress={handleRetry}
            style={styles.touchTarget}
            contentStyle={styles.touchTarget}
          >
            Yeniden dene
          </Button>
        </View>
      ) : null}

      {!showInitialLoading && !showFullError ? (
        <FlatList
          data={rows}
          keyExtractor={rowKey}
          renderItem={renderItem}
          initialNumToRender={30}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={[
            styles.listContent,
            rows.length === 0 ? styles.emptyListContent : null,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[theme.colors.primary]}
              tintColor={theme.colors.primary}
            />
          }
          ListHeaderComponent={
            error !== null && hasMatches ? (
              <View
                style={[
                  styles.refreshErrorBanner,
                  { backgroundColor: theme.colors.errorContainer },
                ]}
              >
                <Text
                  variant="bodyMedium"
                  selectable
                  accessibilityLiveRegion="polite"
                  style={{ color: theme.colors.onErrorContainer }}
                >
                  {error}
                </Text>
                <Button
                  mode="contained"
                  onPress={handleRetry}
                  style={styles.retryInline}
                  contentStyle={styles.touchTarget}
                >
                  Yeniden dene
                </Button>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text
                variant="bodyLarge"
                style={[
                  styles.centeredText,
                  { color: theme.colors.onSurfaceVariant },
                ]}
              >
                Yaklaşan maç yok
              </Text>
            </View>
          }
        />
      ) : null}

      <View
        style={[
          styles.footer,
          {
            backgroundColor: theme.colors.background,
            borderTopColor: theme.colors.surfaceVariant,
            paddingBottom: 12 + bottom,
          },
        ]}
      >
        <Button
          mode="contained"
          onPress={openPublishMatch}
          style={styles.touchTarget}
          contentStyle={styles.touchTarget}
        >
          Maç yayımla
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 12,
  },
  title: {
    flex: 1,
    fontWeight: "700",
  },
  touchTarget: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: "center",
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 16,
  },
  centeredText: {
    textAlign: "center",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 8,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  dayHeader: {
    fontWeight: "700",
    paddingTop: 12,
    paddingBottom: 2,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 68,
    minWidth: 48,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderCurve: "continuous",
    gap: 16,
  },
  cardLeft: {
    flex: 1,
    flexShrink: 1,
  },
  venue: {
    fontWeight: "600",
  },
  cardRight: {
    alignItems: "flex-end",
    gap: 2,
    flexShrink: 0,
  },
  time: {
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  statusLabel: {
    fontWeight: "600",
    textAlign: "right",
  },
  countdown: {
    fontVariant: ["tabular-nums"],
    textAlign: "right",
  },
  refreshErrorBanner: {
    padding: 12,
    borderRadius: 12,
    borderCurve: "continuous",
    gap: 8,
    marginBottom: 4,
  },
  retryInline: {
    alignSelf: "flex-start",
    minHeight: 48,
    minWidth: 48,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});

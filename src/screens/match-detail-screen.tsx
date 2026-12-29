import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Dialog,
  Modal,
  Portal,
  Text,
  useTheme,
} from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { formStyles } from "../components/form-layout";
import { InfoBlock } from "../components/info-block";
import { CONNECTION_ERROR } from "../lib/api";
import { formatDate, formatTime } from "../lib/local-time";
import {
  CAPACITY_TEXT,
  cancelMatch,
  loadMatch,
  loadParticipants,
  subscribeToMatchUpdates,
  type LoadMatchResult,
  type LoadParticipantsResult,
  type Match,
  type Participant,
  type Participants,
} from "../lib/matches";
import { useSignedIn } from "../lib/use-signed-in";

export default function MatchDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return useSignedIn() ? <MatchDetail id={id} /> : <Redirect href="/" />;
}

function MatchDetail({ id }: { id: string }) {
  const theme = useTheme();
  // Null while the match is loading.
  const [result, setResult] = useState<LoadMatchResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    void loadMatch(id).then((loaded) => {
      if (current) {
        setResult(loaded);
      }
    });
    return () => {
      current = false;
    };
  }, [id, attempt]);

  useEffect(
    () =>
      subscribeToMatchUpdates((match) => {
        setResult((current) =>
          current?.status === "found" && current.match.id === match.id
            ? { status: "found", match }
            : current
        );
      }),
    []
  );

  function retry() {
    setResult(null);
    setAttempt((count) => count + 1);
  }

  if (result?.status === "found") {
    return <MatchInfo match={result.match} />;
  }

  return (
    <View
      style={[styles.message, { backgroundColor: theme.colors.background }]}
    >
      {result === null ? (
        <>
          <ActivityIndicator />
          <Text variant="bodyLarge">Yükleniyor</Text>
        </>
      ) : null}
      {result?.status === "notFound" ? (
        <Text variant="titleLarge">Maç bulunamadı</Text>
      ) : null}
      {result?.status === "failed" ? (
        <>
          <Text variant="bodyLarge" style={{ color: theme.colors.error }}>
            {CONNECTION_ERROR}
          </Text>
          <Button
            mode="contained"
            onPress={retry}
            contentStyle={formStyles.buttonContent}
          >
            Yeniden dene
          </Button>
        </>
      ) : null}
    </View>
  );
}

function MatchInfo({ match }: { match: Match }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const { startsAt, leaveDeadline, venue } = match;
  const upcoming = startsAt.getTime() > Date.now();
  const canEdit = match.isOwner && match.canceledAt === null && upcoming;
  const canCancel = canEdit;
  const [confirming, setConfirming] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  // Blocks a second tap at once; `disabled` on the button takes effect later.
  const cancelInFlight = useRef(false);

  function openConfirm() {
    if (cancelInFlight.current) {
      return;
    }
    setCancelError(null);
    setConfirming(true);
  }

  function closeConfirm() {
    if (cancelInFlight.current) {
      return;
    }
    setConfirming(false);
  }

  async function confirmCancel() {
    if (cancelInFlight.current) {
      return;
    }
    cancelInFlight.current = true;
    setCanceling(true);
    setCancelError(null);
    const result = await cancelMatch(match.id);
    cancelInFlight.current = false;
    setCanceling(false);
    if (result.ok) {
      setConfirming(false);
      return;
    }
    setCancelError(result.message);
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[styles.content, { paddingBottom: 16 + bottom }]}
    >
      <View style={[styles.panel, { backgroundColor: theme.colors.surface }]}>
        {match.canceledAt !== null ? (
          <Text
            variant="titleLarge"
            accessibilityLiveRegion="polite"
            style={{ color: theme.colors.error }}
          >
            Maç iptal edildi
          </Text>
        ) : null}
        <InfoBlock label="Tarih" value={formatDate(startsAt)} />
        <InfoBlock label="Saat" value={formatTime(startsAt)} />
        <InfoBlock label="Salon" value={venue} />
        <InfoBlock
          label="Son ayrılma"
          value={`${formatDate(leaveDeadline)}, ${formatTime(leaveDeadline)}`}
        />
        <InfoBlock label="Kapasite" value={CAPACITY_TEXT} />
      </View>
      {canEdit ? (
        <Button
          mode="outlined"
          onPress={() => router.push(`/matches/${match.id}/edit`)}
          style={formStyles.buttonContent}
          contentStyle={formStyles.buttonContent}
        >
          Düzenle
        </Button>
      ) : null}
      {canCancel ? (
        <Button
          mode="outlined"
          textColor={theme.colors.error}
          onPress={openConfirm}
          disabled={canceling}
          style={formStyles.buttonContent}
          contentStyle={formStyles.buttonContent}
        >
          Maçı iptal et
        </Button>
      ) : null}
      {cancelError !== null && !confirming ? (
        <Text
          variant="bodyLarge"
          accessibilityLiveRegion="polite"
          style={{ color: theme.colors.error }}
        >
          {cancelError}
        </Text>
      ) : null}
      {match.isOwner ? (
        <MatchParticipants key={match.id} matchId={match.id} />
      ) : null}
      <Portal>
        <Modal
          visible={confirming}
          onDismiss={closeConfirm}
          dismissable={!canceling}
          overlayAccessibilityLabel="Pencereyi kapat"
          contentContainerStyle={[
            styles.dialog,
            { backgroundColor: theme.colors.surface },
          ]}
        >
          <Dialog.Title>Maç iptal edilsin mi?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyLarge">Bu işlem geri alınamaz.</Text>
            {cancelError !== null ? (
              <Text
                variant="bodyLarge"
                accessibilityLiveRegion="polite"
                style={[styles.cancelError, { color: theme.colors.error }]}
              >
                {cancelError}
              </Text>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              onPress={closeConfirm}
              disabled={canceling}
              contentStyle={formStyles.buttonContent}
            >
              Vazgeç
            </Button>
            <Button
              onPress={confirmCancel}
              disabled={canceling}
              loading={canceling}
              textColor={theme.colors.error}
              contentStyle={formStyles.buttonContent}
            >
              Evet, iptal et
            </Button>
          </Dialog.Actions>
        </Modal>
      </Portal>
    </ScrollView>
  );
}

const participantGroups: {
  key: keyof Participants;
  title: string;
  emptyText: string;
}[] = [
  { key: "main", title: "Asil", emptyText: "Asil oyuncu yok" },
  { key: "reserve", title: "Yedek", emptyText: "Yedek oyuncu yok" },
  {
    key: "offers",
    title: "Bekleyen teklif",
    emptyText: "Bekleyen teklif yok",
  },
];

function MatchParticipants({ matchId }: { matchId: string }) {
  const theme = useTheme();
  // Null while the participants are loading.
  const [result, setResult] = useState<LoadParticipantsResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    void loadParticipants(matchId).then((loaded) => {
      if (current) {
        setResult(loaded);
      }
    });
    return () => {
      current = false;
    };
  }, [matchId, attempt]);

  function retry() {
    setResult(null);
    setAttempt((count) => count + 1);
  }

  return (
    <View style={[styles.panel, { backgroundColor: theme.colors.surface }]}>
      <Text
        variant="titleLarge"
        accessibilityRole="header"
        style={{ color: theme.colors.onSurface }}
      >
        Katılımcılar
      </Text>
      {result === null ? (
        <View style={styles.group}>
          <ActivityIndicator />
          <Text variant="bodyLarge">Yükleniyor</Text>
        </View>
      ) : null}
      {result?.status === "failed" ? (
        <View style={styles.group}>
          <Text
            variant="bodyLarge"
            accessibilityLiveRegion="polite"
            style={{ color: theme.colors.error }}
          >
            {result.message}
          </Text>
          <Button
            mode="contained"
            onPress={retry}
            style={formStyles.buttonContent}
            contentStyle={formStyles.buttonContent}
          >
            Yeniden dene
          </Button>
        </View>
      ) : null}
      {result?.status === "loaded"
        ? participantGroups.map(({ key, title, emptyText }) => (
            <ParticipantGroup
              key={key}
              title={title}
              emptyText={emptyText}
              participants={result.participants[key]}
            />
          ))
        : null}
    </View>
  );
}

type ParticipantGroupProps = {
  title: string;
  emptyText: string;
  participants: Participant[];
};

function ParticipantGroup({
  title,
  emptyText,
  participants,
}: ParticipantGroupProps) {
  const theme = useTheme();

  return (
    <View style={styles.group}>
      <Text
        variant="titleMedium"
        accessibilityRole="header"
        style={[styles.groupTitle, { color: theme.colors.primary }]}
      >
        {`${title} (${participants.length})`}
      </Text>
      {participants.length === 0 ? (
        <Text
          variant="bodyLarge"
          style={{ color: theme.colors.onSurfaceVariant }}
        >
          {emptyText}
        </Text>
      ) : (
        participants.map((participant) => (
          <View
            key={participant.id}
            accessible
            style={[
              styles.participant,
              { borderTopColor: theme.colors.surfaceVariant },
            ]}
          >
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurface }}>
              {participant.displayName}
            </Text>
            <Text
              variant="bodyMedium"
              style={[
                styles.confirmationTime,
                { color: theme.colors.onSurfaceVariant },
              ]}
            >
              {`Kesinleşme: ${formatDate(participant.confirmedAt)}, ${formatTime(participant.confirmedAt)}`}
            </Text>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  message: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 16,
  },
  content: {
    padding: 16,
    gap: 16,
  },
  panel: {
    padding: 20,
    borderRadius: 12,
    gap: 20,
  },
  group: {
    gap: 8,
  },
  groupTitle: {
    fontWeight: "700",
  },
  participant: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    gap: 4,
  },
  confirmationTime: {
    fontVariant: ["tabular-nums"],
  },
  cancelError: {
    marginTop: 12,
  },
  dialog: {
    marginHorizontal: 26,
    borderRadius: 12,
  },
});

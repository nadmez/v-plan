import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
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
  describeMatchStatus,
  joinMatch,
  leaveMatch,
  loadMatch,
  loadMatchAvailability,
  loadParticipants,
  nextOfferTickMs,
  subscribeToMatchUpdates,
} from "../lib/matches";
import { useSignedIn } from "../lib/use-signed-in";
const timerMarginMs = 20;
export default function MatchDetailScreen() {
  const { id } = useLocalSearchParams();
  return useSignedIn() ? <MatchDetail id={id} /> : <Redirect href="/" />;
}
function MatchDetail({ id }) {
  const theme = useTheme();
  // Null while the match is loading.
  const [result, setResult] = useState(null);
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
function MatchInfo({ match }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const { startsAt, leaveDeadline, venue } = match;
  const [joinCanceled, setJoinCanceled] = useState(false);
  const [joinStarted, setJoinStarted] = useState(false);
  const canceled = match.canceledAt !== null || joinCanceled;
  const locallyStarted = joinStarted || startsAt.getTime() <= Date.now();
  const upcoming = !locallyStarted;
  const canEdit = match.isOwner && !canceled && upcoming;
  const canCancel = canEdit;
  const [confirming, setConfirming] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [cancelError, setCancelError] = useState(null);
  // Blocks a second tap at once; `disabled` on the button takes effect later.
  const cancelInFlight = useRef(false);
  const joinInFlight = useRef(false);
  const leaveInFlight = useRef(false);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState(null);
  const [confirmingLeave, setConfirmingLeave] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState(null);
  const [leaveDeadlineRejected, setLeaveDeadlineRejected] = useState(false);
  const [participantsReload, setParticipantsReload] = useState(0);
  const availability = useMatchAvailability(match, canceled, locallyStarted);
  const canJoin =
    !canceled &&
    !availability.started &&
    availability.state.status === "loaded" &&
    availability.state.availability.myStatus === null &&
    availability.state.availability.mainAvailable > 0;
  const canLeave =
    !canceled &&
    !availability.started &&
    availability.state.status === "loaded" &&
    availability.state.availability.myStatus === "main";
  // Use the last availability serverTime so equality at the deadline stays open
  // while the screen is settling after that snapshot.
  const leaveDeadlinePassed =
    leaveDeadlineRejected ||
    (availability.state.status === "loaded" &&
      availability.state.serverTimeMs > leaveDeadline.getTime());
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
  async function confirmJoin() {
    if (joinInFlight.current) {
      return;
    }
    joinInFlight.current = true;
    setJoining(true);
    setJoinError(null);
    const result = await joinMatch(match.id);
    joinInFlight.current = false;
    setJoining(false);
    if (result.status === "unauthorized") {
      return;
    }
    if (result.ok) {
      availability.applyLoaded(result.availability, result.serverTime);
      setParticipantsReload((count) => count + 1);
      return;
    }
    if (result.error === "match_canceled") {
      setJoinCanceled(true);
      return;
    }
    if (result.error === "match_started") {
      setJoinStarted(true);
      return;
    }
    setJoinError(result.message);
    if (result.error === "main_full") {
      void availability.fetchAvailability(false);
    }
  }
  function openLeaveConfirm() {
    if (leaveInFlight.current || leaveDeadlinePassed) {
      return;
    }
    setLeaveError(null);
    setConfirmingLeave(true);
  }
  function closeLeaveConfirm() {
    if (leaveInFlight.current) {
      return;
    }
    setConfirmingLeave(false);
  }
  async function confirmLeave() {
    if (leaveInFlight.current) {
      return;
    }
    leaveInFlight.current = true;
    setLeaving(true);
    setLeaveError(null);
    const result = await leaveMatch(match.id);
    leaveInFlight.current = false;
    setLeaving(false);
    if (result.status === "unauthorized") {
      return;
    }
    if (result.ok) {
      setConfirmingLeave(false);
      availability.applyLoaded(result.availability, result.serverTime);
      setParticipantsReload((count) => count + 1);
      return;
    }
    if (result.error === "match_canceled") {
      setConfirmingLeave(false);
      setJoinCanceled(true);
      return;
    }
    if (result.error === "match_started") {
      setConfirmingLeave(false);
      setJoinStarted(true);
      return;
    }
    if (result.error === "leave_deadline_passed") {
      setConfirmingLeave(false);
      setLeaveDeadlineRejected(true);
      return;
    }
    setLeaveError(result.message);
  }
  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[styles.content, { paddingBottom: 16 + bottom }]}
    >
      <MatchStatusBlock
        canceled={canceled}
        started={availability.started}
        state={availability.state}
        serverNowMs={availability.serverNowMs}
        onRetry={() => void availability.fetchAvailability(true)}
      />
      <View style={[styles.panel, { backgroundColor: theme.colors.surface }]}>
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
        <MatchParticipants
          key={`${match.id}-${participantsReload}`}
          matchId={match.id}
        />
      ) : null}
      {joinError !== null ? (
        <Text
          variant="bodyLarge"
          selectable
          accessibilityLiveRegion="polite"
          style={{ color: theme.colors.error }}
        >
          {joinError}
        </Text>
      ) : null}
      {canJoin ? (
        <Button
          mode="contained"
          onPress={() => void confirmJoin()}
          disabled={joining}
          style={styles.joinButton}
          contentStyle={styles.touchTarget}
        >
          Katıl
        </Button>
      ) : null}
      {canLeave && leaveDeadlinePassed ? (
        <Text
          variant="bodyLarge"
          selectable
          accessibilityLiveRegion="polite"
          style={{ color: theme.colors.onSurface }}
        >
          Son ayrılma saati geçti
        </Text>
      ) : null}
      {leaveError !== null && !confirmingLeave ? (
        <Text
          variant="bodyLarge"
          selectable
          accessibilityLiveRegion="polite"
          style={{ color: theme.colors.error }}
        >
          {leaveError}
        </Text>
      ) : null}
      {canLeave ? (
        <Button
          mode="outlined"
          textColor={theme.colors.error}
          onPress={openLeaveConfirm}
          disabled={leaving || leaveDeadlinePassed}
          style={styles.joinButton}
          contentStyle={styles.touchTarget}
        >
          Ayrıl
        </Button>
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
      <Portal>
        <Modal
          visible={confirmingLeave}
          onDismiss={closeLeaveConfirm}
          dismissable={!leaving}
          overlayAccessibilityLabel="Pencereyi kapat"
          contentContainerStyle={[
            styles.dialog,
            { backgroundColor: theme.colors.surface },
          ]}
        >
          <Dialog.Title>Maçtan ayrılınsın mı?</Dialog.Title>
          {leaveError !== null ? (
            <Dialog.Content>
              <Text
                variant="bodyLarge"
                accessibilityLiveRegion="polite"
                style={{ color: theme.colors.error }}
              >
                {leaveError}
              </Text>
            </Dialog.Content>
          ) : null}
          <Dialog.Actions>
            <Button
              onPress={closeLeaveConfirm}
              disabled={leaving}
              contentStyle={formStyles.buttonContent}
            >
              Vazgeç
            </Button>
            <Button
              onPress={confirmLeave}
              disabled={leaving}
              loading={leaving}
              textColor={theme.colors.error}
              contentStyle={formStyles.buttonContent}
            >
              Evet, ayrıl
            </Button>
          </Dialog.Actions>
        </Modal>
      </Portal>
    </ScrollView>
  );
}
function statusColors(tone, colors) {
  switch (tone) {
    case "offer":
      return {
        bg: colors.primaryContainer,
        border: colors.primary,
        text: colors.onPrimaryContainer,
      };
    case "main":
      return {
        bg: colors.primaryContainer,
        border: colors.primaryContainer,
        text: colors.onPrimaryContainer,
      };
    case "reserve":
      return {
        bg: colors.surfaceVariant,
        border: colors.outline,
        text: colors.onSurface,
      };
    case "open":
      return {
        bg: colors.surface,
        border: colors.surfaceVariant,
        text: colors.primary,
      };
    case "reserveOpen":
    case "full":
      return {
        bg: colors.surface,
        border: colors.surfaceVariant,
        text: colors.onSurfaceVariant,
      };
  }
}
function useMatchAvailability(match, canceled, locallyStarted) {
  const shouldFetch = !canceled && !locallyStarted;
  const [state, setState] = useState({ status: "loading" });
  const [, setTick] = useState(0);
  const mountedRef = useRef(true);
  const requestSeqRef = useRef(0);
  const expiredReloadKeyRef = useRef(null);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  const applyLoaded = useCallback((availability, serverTime) => {
    expiredReloadKeyRef.current = null;
    setState({
      status: "loaded",
      availability,
      serverTimeMs: serverTime.getTime(),
      receivedAtMs: Date.now(),
    });
  }, []);
  const fetchAvailability = useCallback(
    async (showLoading) => {
      const seq = requestSeqRef.current + 1;
      requestSeqRef.current = seq;
      if (showLoading) {
        setState({ status: "loading" });
      }
      const result = await loadMatchAvailability(match.id);
      if (!mountedRef.current || seq !== requestSeqRef.current) {
        return;
      }
      if (result.status === "unauthorized") {
        return;
      }
      if (result.status === "failed") {
        setState({ status: "failed", message: result.message });
        return;
      }
      applyLoaded(result.availability, result.serverTime);
    },
    [applyLoaded, match.id]
  );
  useEffect(() => {
    if (!shouldFetch) {
      return;
    }
    void fetchAvailability(true);
  }, [fetchAvailability, shouldFetch]);
  const serverNowMs =
    state.status === "loaded"
      ? state.serverTimeMs + (Date.now() - state.receivedAtMs)
      : Date.now();
  const started =
    locallyStarted ||
    (state.status === "loaded" && match.startsAt.getTime() <= serverNowMs);
  useEffect(() => {
    if (!shouldFetch || started || state.status !== "loaded") {
      return;
    }
    const nowMs = state.serverTimeMs + (Date.now() - state.receivedAtMs);
    const waitMs = nextOfferTickMs([state.availability], nowMs);
    if (waitMs === null) {
      return;
    }
    if (waitMs <= 0) {
      const key = `${state.serverTimeMs}-${state.receivedAtMs}`;
      if (expiredReloadKeyRef.current !== key) {
        expiredReloadKeyRef.current = key;
        void fetchAvailability(false);
      }
      return;
    }
    const timer = setTimeout(() => {
      setTick((value) => value + 1);
    }, waitMs + timerMarginMs);
    return () => clearTimeout(timer);
  }, [fetchAvailability, serverNowMs, shouldFetch, started, state]);
  return { state, started, serverNowMs, fetchAvailability, applyLoaded };
}
function MatchStatusBlock({ canceled, started, state, serverNowMs, onRetry }) {
  const theme = useTheme();
  if (canceled) {
    return (
      <View
        style={[
          styles.statusPanel,
          {
            backgroundColor: theme.colors.errorContainer,
            borderColor: theme.colors.error,
          },
        ]}
      >
        <Text
          variant="titleLarge"
          accessibilityLiveRegion="polite"
          style={{ color: theme.colors.onErrorContainer }}
        >
          Maç iptal edildi
        </Text>
      </View>
    );
  }
  if (started) {
    return (
      <View
        style={[
          styles.statusPanel,
          {
            backgroundColor: theme.colors.surfaceVariant,
            borderColor: theme.colors.outline,
          },
        ]}
      >
        <Text
          variant="titleMedium"
          accessibilityLiveRegion="polite"
          style={[styles.statusLabel, { color: theme.colors.onSurfaceVariant }]}
        >
          Maç başladı
        </Text>
      </View>
    );
  }
  if (state.status === "loading") {
    return (
      <View
        style={[
          styles.statusPanel,
          styles.statusLoading,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.surfaceVariant,
          },
        ]}
      >
        <ActivityIndicator accessibilityLabel="Yer durumu yükleniyor" />
      </View>
    );
  }
  if (state.status === "failed") {
    return (
      <View
        style={[
          styles.statusPanel,
          {
            backgroundColor: theme.colors.errorContainer,
            borderColor: theme.colors.error,
          },
        ]}
      >
        <Text
          variant="bodyLarge"
          selectable
          accessibilityLiveRegion="polite"
          style={{ color: theme.colors.onErrorContainer }}
        >
          {state.message}
        </Text>
        <Button
          mode="contained"
          onPress={onRetry}
          style={styles.retryButton}
          contentStyle={styles.touchTarget}
        >
          Yeniden dene
        </Button>
      </View>
    );
  }
  const display = describeMatchStatus(state.availability, serverNowMs);
  const colors = statusColors(display.tone, theme.colors);
  return (
    <View
      accessible
      style={[
        styles.statusPanel,
        {
          backgroundColor: colors.bg,
          borderColor: colors.border,
        },
      ]}
    >
      <Text
        variant="titleMedium"
        style={[styles.statusLabel, { color: colors.text }]}
      >
        {display.label}
      </Text>
      {display.detail !== null ? (
        <Text
          variant="bodyMedium"
          style={[styles.countdown, { color: colors.text }]}
        >
          {display.detail}
        </Text>
      ) : null}
    </View>
  );
}
const participantGroups = [
  { key: "main", title: "Asil", emptyText: "Asil oyuncu yok" },
  { key: "reserve", title: "Yedek", emptyText: "Yedek oyuncu yok" },
  {
    key: "offers",
    title: "Bekleyen teklif",
    emptyText: "Bekleyen teklif yok",
  },
];
function MatchParticipants({ matchId }) {
  const theme = useTheme();
  // Null while the participants are loading.
  const [result, setResult] = useState(null);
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
function ParticipantGroup({ title, emptyText, participants }) {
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
  statusPanel: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderCurve: "continuous",
    gap: 8,
  },
  statusLoading: {
    alignItems: "flex-start",
    justifyContent: "center",
    minHeight: 56,
  },
  statusLabel: {
    fontWeight: "700",
  },
  countdown: {
    fontVariant: ["tabular-nums"],
  },
  retryButton: {
    alignSelf: "flex-start",
    minHeight: 48,
    minWidth: 48,
  },
  joinButton: {
    minHeight: 48,
    minWidth: 48,
  },
  touchTarget: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: "center",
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

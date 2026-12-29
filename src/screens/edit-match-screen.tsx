import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Text, useTheme } from "react-native-paper";

import { FormLayout, formStyles } from "../components/form-layout";
import { MatchForm } from "../components/match-form";
import { CONNECTION_ERROR } from "../lib/api";
import { atTimeOfDay } from "../lib/local-time";
import {
  readMatchForm,
  type MatchFormErrors,
  type MatchFormValues,
} from "../lib/match-form";
import {
  loadMatch,
  updateMatch,
  type LoadMatchResult,
  type Match,
} from "../lib/matches";
import { useSignedIn } from "../lib/use-signed-in";

export default function EditMatchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return useSignedIn() ? <EditMatch key={id} id={id} /> : <Redirect href="/" />;
}

function EditMatch({ id }: { id: string }) {
  const theme = useTheme();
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

  function retry() {
    setResult(null);
    setAttempt((count) => count + 1);
  }

  if (result?.status === "found") {
    return <EditMatchForm match={result.match} />;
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

/** Moves the leave deadline by the same amount as the match start. */
function withShiftedDeadline(
  previous: MatchFormValues,
  next: MatchFormValues
): MatchFormValues {
  const { date, time, leaveDate, leaveTime } = previous;
  if (!date || !time || !next.date || !next.time || !leaveDate || !leaveTime) {
    return next;
  }
  const delta =
    atTimeOfDay(next.date, next.time).getTime() -
    atTimeOfDay(date, time).getTime();
  if (delta === 0) {
    return next;
  }
  const deadline = new Date(
    atTimeOfDay(leaveDate, leaveTime).getTime() + delta
  );
  return { ...next, leaveDate: deadline, leaveTime: deadline };
}

function EditMatchForm({ match }: { match: Match }) {
  const [values, setValues] = useState<MatchFormValues>(() => ({
    date: match.startsAt,
    time: match.startsAt,
    venue: match.venue,
    leaveDate: match.leaveDeadline,
    leaveTime: match.leaveDeadline,
  }));
  const [errors, setErrors] = useState<MatchFormErrors>({});
  const [saving, setSaving] = useState(false);
  // Blocks a second tap at once; `disabled` on the button takes effect later.
  const saveInFlight = useRef(false);

  function change(changes: Partial<MatchFormValues>) {
    const merged = { ...values, ...changes };
    const startChanged = "date" in changes || "time" in changes;
    const next = startChanged ? withShiftedDeadline(values, merged) : merged;
    setValues(next);
    if (Object.keys(errors).length > 0) {
      const form = readMatchForm(next);
      setErrors(form.ok ? {} : form.errors);
    }
  }

  async function save() {
    if (saveInFlight.current) {
      return;
    }

    const form = readMatchForm(values);
    if (!form.ok) {
      setErrors(form.errors);
      return;
    }

    saveInFlight.current = true;
    setSaving(true);
    setErrors({});
    const result = await updateMatch(match.id, form.details);

    if (result.ok) {
      router.dismissTo(`/matches/${match.id}`);
      return;
    }

    saveInFlight.current = false;
    setSaving(false);
    setErrors(result.errors);
  }

  return (
    <FormLayout
      title="Maçı düzenle"
      lead="Başlangıcı değiştirirsen son ayrılma zamanı da aynı miktarda kayar. Mevcut katılımcı kayıtları korunur."
    >
      <MatchForm
        values={values}
        errors={errors}
        submitting={saving}
        submitLabel="Değişiklikleri kaydet"
        onChange={change}
        onSubmit={save}
      />
    </FormLayout>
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
});

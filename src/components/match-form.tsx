import type { ReactNode } from "react";
import { View } from "react-native";
import { Button, HelperText, TextInput } from "react-native-paper";

import type { MatchFormErrors, MatchFormValues } from "../lib/match-form";
import { CAPACITY_TEXT } from "../lib/matches";
import DateTimeField from "./date-time-field";
import { formStyles } from "./form-layout";
import { InfoBlock } from "./info-block";

type MatchFormProps = {
  values: MatchFormValues;
  errors: MatchFormErrors;
  submitting: boolean;
  submitLabel?: string;
  onChange: (changes: Partial<MatchFormValues>) => void;
  onSubmit: () => void;
};

const FIX_FIELDS_ERROR = "Eksik veya hatalı alanları düzelt.";

/** The fields of a match, the fixed capacity, and the main action. */
export function MatchForm({
  values,
  errors,
  submitting,
  submitLabel = "Maçı yayımla",
  onChange,
  onSubmit,
}: MatchFormProps) {
  // The field with the error can be scrolled out of view above the action.
  const formError =
    errors.form ??
    (Object.keys(errors).length > 0 ? FIX_FIELDS_ERROR : undefined);

  return (
    <>
      <WithError error={errors.date}>
        <DateTimeField
          label="Tarih"
          mode="date"
          value={values.date}
          onChange={(date) => onChange({ date })}
        />
      </WithError>
      <WithError error={errors.time}>
        <DateTimeField
          label="Saat"
          mode="time"
          value={values.time}
          onChange={(time) => onChange({ time })}
        />
      </WithError>
      <WithError error={errors.venue}>
        <TextInput
          label="Salon"
          mode="outlined"
          autoCapitalize="words"
          returnKeyType="done"
          value={values.venue}
          onChangeText={(venue) => onChange({ venue })}
          error={errors.venue !== undefined}
          style={formStyles.field}
        />
      </WithError>
      <WithError error={errors.leaveDate}>
        <DateTimeField
          label="Son ayrılma tarihi"
          mode="date"
          value={values.leaveDate}
          onChange={(leaveDate) => onChange({ leaveDate })}
        />
      </WithError>
      <WithError error={errors.leaveTime}>
        <DateTimeField
          label="Son ayrılma saati"
          mode="time"
          value={values.leaveTime}
          onChange={(leaveTime) => onChange({ leaveTime })}
        />
      </WithError>

      <InfoBlock label="Kapasite" value={CAPACITY_TEXT} />

      <WithError error={formError}>
        <Button
          mode="contained"
          onPress={onSubmit}
          loading={submitting}
          disabled={submitting}
          contentStyle={formStyles.buttonContent}
          style={formStyles.submitButton}
        >
          {submitLabel}
        </Button>
      </WithError>
    </>
  );
}

type WithErrorProps = { error: string | undefined; children: ReactNode };

function WithError({ error, children }: WithErrorProps) {
  return (
    <View>
      {children}
      {error ? (
        <HelperText
          type="error"
          visible
          padding="none"
          accessibilityLiveRegion="polite"
        >
          {error}
        </HelperText>
      ) : null}
    </View>
  );
}

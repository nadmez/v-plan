import DateTimePicker from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type PressableStateCallbackType,
} from "react-native";
import { Button, TextInput, useTheme } from "react-native-paper";

import { formatDate, formatTime } from "../lib/local-time";
import { formStyles } from "./form-layout";

type DateTimeFieldProps = {
  label: string;
  value: Date | null;
  mode: "date" | "time";
  onChange: (value: Date) => void;
};

const CONFIRM_LABEL = "Tamam";
const CANCEL_LABEL = "Vazgeç";

const modes = {
  date: { prompt: "Tarih seç", format: formatDate, iosDisplay: "inline" },
  time: { prompt: "Saat seç", format: formatTime, iosDisplay: "spinner" },
} as const;

/** A form field that opens the platform's own date or time picker. */
export default function DateTimeField({
  label,
  value,
  mode,
  onChange,
}: DateTimeFieldProps) {
  const theme = useTheme();
  // Null while the picker is closed. Kept in state because the open picker
  // starts over whenever the date it was given changes.
  const [pickerDate, setPickerDate] = useState<Date | null>(null);
  const { prompt, format, iosDisplay } = modes[mode];
  const isIos = Platform.OS === "ios";

  function open() {
    Keyboard.dismiss();
    setPickerDate(value ?? new Date());
  }

  function close() {
    setPickerDate(null);
  }

  function confirm(date: Date) {
    close();
    onChange(date);
  }

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value ? format(value) : "seçilmedi"}`}
        onPress={open}
        style={fieldStyle}
      >
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <TextInput
            label={label}
            mode="outlined"
            editable={false}
            value={value ? format(value) : prompt}
            textColor={
              value ? theme.colors.onSurface : theme.colors.onSurfaceVariant
            }
            style={formStyles.field}
          />
        </View>
      </Pressable>

      {pickerDate ? (
        <DateTimePicker
          value={pickerDate}
          mode={mode}
          presentation="dialog"
          display={isIos ? iosDisplay : "default"}
          is24Hour
          locale="tr_TR"
          themeVariant="light"
          accentColor={theme.colors.primary}
          positiveButton={{ label: CONFIRM_LABEL }}
          negativeButton={{ label: CANCEL_LABEL }}
          // The iOS picker is inline and reports every turn of its wheels.
          onValueChange={(_event, date) =>
            isIos ? setPickerDate(date) : confirm(date)
          }
          onDismiss={close}
        />
      ) : null}
      {pickerDate && isIos ? (
        <View style={styles.iosActions}>
          <Button onPress={close} contentStyle={formStyles.buttonContent}>
            {CANCEL_LABEL}
          </Button>
          <Button
            onPress={() => confirm(pickerDate)}
            contentStyle={formStyles.buttonContent}
          >
            {CONFIRM_LABEL}
          </Button>
        </View>
      ) : null}
    </View>
  );
}

const fieldStyle = ({ pressed }: PressableStateCallbackType) =>
  pressed ? styles.pressed : null;

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.6,
  },
  iosActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
});

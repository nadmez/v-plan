import type { ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type FormLayoutProps = { title: string; lead: string; children: ReactNode };

/** Keyboard-safe page with a heading, a short explanation, and form fields. */
export function FormLayout({ title, lead, children }: FormLayoutProps) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.colors.background }]}
      behavior="padding"
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          // Android draws its navigation buttons over the end of the page.
          { paddingBottom: 32 + bottom },
        ]}
      >
        <Text
          variant="headlineMedium"
          style={[styles.title, { color: theme.colors.onBackground }]}
        >
          {title}
        </Text>
        <Text
          variant="bodyLarge"
          style={[styles.lead, { color: theme.colors.onSurfaceVariant }]}
        >
          {lead}
        </Text>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export const formStyles = StyleSheet.create({
  field: {
    backgroundColor: "transparent",
  },
  submitButton: {
    marginTop: 8,
  },
  buttonContent: {
    minHeight: 48,
    minWidth: 48,
  },
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 24,
    gap: 12,
  },
  title: {
    marginBottom: 4,
  },
  lead: {
    marginBottom: 8,
  },
});

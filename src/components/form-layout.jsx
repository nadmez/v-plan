import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
/** Keyboard-safe page with a heading, a short explanation, and form fields. */
export function FormLayout({ title, lead, footer, children }) {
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
          footer ? styles.contentWithFooter : null,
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
        {footer ? <View style={styles.footer}>{footer}</View> : null}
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
  contentWithFooter: {
    flexGrow: 1,
  },
  footer: {
    marginTop: "auto",
    paddingTop: 24,
    alignItems: "center",
  },
  title: {
    marginBottom: 4,
  },
  lead: {
    marginBottom: 8,
  },
});

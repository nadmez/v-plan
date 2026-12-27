import { Redirect } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  Button,
  HelperText,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";

import { authClient } from "@/lib/auth-client";
import { signInErrorMessage } from "@/lib/sign-in-error";

export default function SignInScreen() {
  const theme = useTheme();
  const { data: session, isPending } = authClient.useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function signIn() {
    setSubmitting(true);
    setError("");
    const result = await authClient.signIn.email({
      email: email.trim(),
      password,
    });
    setSubmitting(false);

    if (result.error) {
      setPassword("");
      setError(signInErrorMessage(result.error));
    }
  }

  if (isPending) {
    return (
      <View
        style={[styles.centered, { backgroundColor: theme.colors.background }]}
      >
        <Text variant="bodyLarge" style={{ color: theme.colors.onBackground }}>
          Yükleniyor…
        </Text>
      </View>
    );
  }

  if (session?.user) {
    return <Redirect href="/" />;
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.colors.background }]}
      behavior="padding"
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <Text
          variant="headlineMedium"
          style={[styles.title, { color: theme.colors.onBackground }]}
        >
          Maça katılmak için giriş yap
        </Text>
        <Text
          variant="bodyLarge"
          style={[styles.lead, { color: theme.colors.onSurfaceVariant }]}
        >
          Önceden verilen deneme hesabını kullan. Uygulamada yeni kayıt yok.
        </Text>

        <TextInput
          label="E-posta"
          mode="outlined"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          value={email}
          onChangeText={setEmail}
          style={styles.field}
        />
        <TextInput
          label="Parola"
          mode="outlined"
          secureTextEntry
          autoComplete="password"
          textContentType="password"
          value={password}
          onChangeText={setPassword}
          style={styles.field}
        />

        <HelperText type="error" visible={error.length > 0} padding="none">
          {error}
        </HelperText>

        <Button
          mode="contained"
          onPress={signIn}
          loading={submitting}
          disabled={submitting}
          contentStyle={styles.buttonContent}
          style={styles.button}
        >
          Giriş
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 12,
  },
  title: {
    marginBottom: 4,
  },
  lead: {
    marginBottom: 8,
  },
  field: {
    backgroundColor: "transparent",
  },
  button: {
    marginTop: 8,
  },
  buttonContent: {
    minHeight: 48,
  },
});

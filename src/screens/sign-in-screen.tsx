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

import { signInWithEmail } from "../lib/sign-in";
import { signOut } from "../lib/sign-out";

export default function SignInScreen() {
  const theme = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  async function submit() {
    setSubmitting(true);
    setError("");
    const result = await signInWithEmail(email, password);
    setSubmitting(false);

    if (result.ok) {
      setSignedIn(true);
      return;
    }

    setError(result.message);
  }

  async function handleSignOut() {
    try {
      await signOut();
    } finally {
      setSignedIn(false);
    }
  }

  if (signedIn) {
    return (
      <View
        style={[styles.centered, { backgroundColor: theme.colors.background }]}
      >
        <Text
          variant="headlineMedium"
          style={{ color: theme.colors.onBackground }}
        >
          Giriş yapıldı
        </Text>
        <Button
          mode="outlined"
          onPress={handleSignOut}
          contentStyle={styles.signOutContent}
          style={styles.signOutButton}
        >
          Çıkış
        </Button>
      </View>
    );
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

        {error.length > 0 ? (
          <HelperText type="error" visible padding="none">
            {error}
          </HelperText>
        ) : null}

        <Button
          mode="contained"
          onPress={submit}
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
    gap: 16,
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
  signOutButton: {
    alignSelf: "flex-start",
  },
  signOutContent: {
    minHeight: 48,
    minWidth: 48,
  },
});

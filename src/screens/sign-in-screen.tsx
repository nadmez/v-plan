import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  Button,
  HelperText,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";

import { FormLayout, formStyles } from "../components/form-layout";
import { loadProfile } from "../lib/profile";
import { signInWithEmail } from "../lib/sign-in";
import { signOut } from "../lib/sign-out";
import { useSignedIn } from "../lib/use-signed-in";
import { DisplayNameStep } from "./display-name-step";

type Step = "signIn" | "profileError" | "displayName" | "welcome";

export default function SignInScreen() {
  const theme = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [signedInStep, setStep] = useState<Step>("signIn");
  // Another screen can end the session while this one stays mounted below it.
  const step = useSignedIn() ? signedInStep : "signIn";

  async function openProfile() {
    setSubmitting(true);
    setError("");
    const profile = await loadProfile();
    setSubmitting(false);

    if (!profile.ok) {
      setError(profile.message);
      setStep("profileError");
      return;
    }

    setStep(profile.displayName === null ? "displayName" : "welcome");
  }

  async function submit() {
    setSubmitting(true);
    setError("");
    setStep("signIn");
    const result = await signInWithEmail(email, password);

    if (result.ok) {
      await openProfile();
      return;
    }

    setSubmitting(false);
    setError(result.message);
  }

  function handleSignOut() {
    setError("");
    void signOut();
  }

  if (step === "displayName") {
    return (
      <DisplayNameStep
        onSaved={() => setStep("welcome")}
        onSignOut={handleSignOut}
      />
    );
  }

  if (step === "welcome" || step === "profileError") {
    return (
      <View
        style={[styles.centered, { backgroundColor: theme.colors.background }]}
      >
        {step === "welcome" ? (
          <>
            <Text
              variant="headlineMedium"
              style={{ color: theme.colors.onBackground }}
            >
              Giriş yapıldı
            </Text>
            <Button
              mode="contained"
              onPress={() => router.navigate("/matches/new")}
              contentStyle={formStyles.buttonContent}
              style={styles.centeredButton}
            >
              Maç yayımla
            </Button>
          </>
        ) : (
          <>
            <Text variant="bodyLarge" style={{ color: theme.colors.error }}>
              {error}
            </Text>
            <Button
              mode="contained"
              onPress={openProfile}
              loading={submitting}
              disabled={submitting}
              contentStyle={formStyles.buttonContent}
              style={styles.centeredButton}
            >
              Yeniden dene
            </Button>
          </>
        )}
        <Button
          mode="outlined"
          onPress={handleSignOut}
          disabled={submitting}
          contentStyle={formStyles.buttonContent}
          style={styles.centeredButton}
        >
          Çıkış
        </Button>
      </View>
    );
  }

  return (
    <FormLayout
      title="Maça katılmak için giriş yap"
      lead="Önceden verilen deneme hesabını kullan. Uygulamada yeni kayıt yok."
    >
      <TextInput
        label="E-posta"
        mode="outlined"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        value={email}
        onChangeText={setEmail}
        style={formStyles.field}
      />
      <TextInput
        label="Parola"
        mode="outlined"
        secureTextEntry
        autoComplete="password"
        textContentType="password"
        value={password}
        onChangeText={setPassword}
        style={formStyles.field}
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
        contentStyle={formStyles.buttonContent}
        style={formStyles.submitButton}
      >
        Giriş
      </Button>
    </FormLayout>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    gap: 16,
  },
  centeredButton: {
    alignSelf: "flex-start",
  },
});

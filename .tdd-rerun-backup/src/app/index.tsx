import { Redirect } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";

import { authClient } from "@/lib/auth-client";

export default function HomeScreen() {
  const theme = useTheme();
  const { data: session, isPending } = authClient.useSession();

  async function signOut() {
    await authClient.signOut();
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

  if (!session?.user) {
    return <Redirect href="/sign-in" />;
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
    >
      <Text
        variant="headlineMedium"
        style={{ color: theme.colors.onBackground }}
      >
        Giriş yapıldı
      </Text>
      <Text
        variant="bodyLarge"
        selectable
        style={{ color: theme.colors.onBackground }}
      >
        {session.user.email}
      </Text>
      <Text
        variant="bodyLarge"
        style={{ color: theme.colors.onSurfaceVariant }}
      >
        Yaklaşan maç listesi sonraki adımda burada görünecek.
      </Text>
      <Button
        mode="outlined"
        onPress={signOut}
        contentStyle={styles.buttonContent}
        style={styles.button}
      >
        Çıkış
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 16,
  },
  button: {
    marginTop: 8,
    alignSelf: "flex-start",
  },
  buttonContent: {
    minHeight: 48,
    paddingHorizontal: 16,
  },
});

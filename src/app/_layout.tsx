import { Stack } from "expo-router";
import { PaperProvider } from "react-native-paper";

import { useSignedIn } from "../lib/use-signed-in";
import { lightTheme } from "../theme/paper-theme";

export default function RootLayout() {
  const theme = lightTheme;
  const signedIn = useSignedIn();

  return (
    <PaperProvider theme={theme}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.onSurface,
          headerBackTitle: "Geri",
          headerTitleStyle: { color: theme.colors.onSurface },
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ title: "Giriş" }} />
        <Stack.Screen name="sign-in" options={{ title: "Giriş" }} />
        {/* Ending the session also removes these screens from the history. */}
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="matches/new" options={{ title: "Maç yayımla" }} />
          <Stack.Screen name="matches/[id]" options={{ title: "Maç detayı" }} />
          <Stack.Screen
            name="matches/[id]/edit"
            options={{ title: "Maçı düzenle" }}
          />
        </Stack.Protected>
      </Stack>
    </PaperProvider>
  );
}

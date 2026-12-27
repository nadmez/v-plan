import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { PaperProvider } from "react-native-paper";

import { lightTheme } from "@/theme/paper-theme";

export default function RootLayout() {
  const theme = lightTheme;

  return (
    <PaperProvider theme={theme}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.onSurface,
          headerTitleStyle: { color: theme.colors.onSurface },
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ title: "v-plan" }} />
        <Stack.Screen name="sign-in" options={{ title: "Giriş" }} />
      </Stack>
    </PaperProvider>
  );
}

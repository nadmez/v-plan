import { MD3LightTheme, type MD3Theme } from "react-native-paper";

export const lightTheme: MD3Theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: "#1B5E3B",
    onPrimary: "#FFFFFF",
    primaryContainer: "#D7EBDD",
    onPrimaryContainer: "#0C2A1A",
    secondary: "#3D4F44",
    onSecondary: "#FFFFFF",
    background: "#F3F6F3",
    onBackground: "#122018",
    surface: "#FFFFFF",
    onSurface: "#122018",
    surfaceVariant: "#E4EBE5",
    onSurfaceVariant: "#3D4F44",
    outline: "#6B7C72",
    error: "#B42318",
    onError: "#FFFFFF",
    errorContainer: "#FDECEC",
    onErrorContainer: "#7A160F",
  },
};

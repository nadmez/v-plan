import { View } from "react-native";
import { Text, useTheme } from "react-native-paper";

type InfoBlockProps = { label: string; value: string };

/** A read-only value under its label, read by TalkBack in one step. */
export function InfoBlock({ label, value }: InfoBlockProps) {
  const theme = useTheme();

  return (
    <View accessible>
      <Text
        variant="labelLarge"
        style={{ color: theme.colors.onSurfaceVariant }}
      >
        {label}
      </Text>
      <Text variant="titleLarge" style={{ color: theme.colors.onSurface }}>
        {value}
      </Text>
    </View>
  );
}

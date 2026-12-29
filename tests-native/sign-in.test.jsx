import { expect, test } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { PaperProvider } from "react-native-paper";
import SignInScreen from "../src/screens/sign-in-screen";
import { lightTheme } from "../src/theme/paper-theme";
test("shows the sign-in form without a sign-out action", async () => {
  await render(
    <PaperProvider theme={lightTheme}>
      <SignInScreen />
    </PaperProvider>
  );
  expect(screen.getByText("Maça katılmak için giriş yap")).toBeVisible();
  // Paper renders each field label as animated text, not a native input label.
  expect(screen.getAllByText("E-posta")).not.toHaveLength(0);
  expect(screen.getAllByText("Parola")).not.toHaveLength(0);
  expect(screen.getByRole("button", { name: "Giriş" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Çıkış" })).toBeNull();
});

test("shows a bottom-centered JS icon to distinguish the JavaScript version", async () => {
  await render(
    <PaperProvider theme={lightTheme}>
      <SignInScreen />
    </PaperProvider>
  );

  expect(screen.getByLabelText("JavaScript sürümü")).toBeVisible();
  expect(screen.getByText("JS")).toBeVisible();
});

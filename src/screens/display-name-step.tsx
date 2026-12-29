import { useRef, useState } from "react";
import { Button, HelperText, TextInput } from "react-native-paper";

import { FormLayout, formStyles } from "../components/form-layout";
import { saveDisplayName } from "../lib/profile";

type DisplayNameStepProps = { onSaved: () => void; onSignOut: () => void };

export function DisplayNameStep({ onSaved, onSignOut }: DisplayNameStepProps) {
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  // Blocks a second save at once. `disabled` on the button takes effect later,
  // and could also ignore a retry pressed as soon as the error appears.
  const saveInFlight = useRef(false);

  async function save() {
    if (saveInFlight.current) {
      return;
    }

    saveInFlight.current = true;
    setSaving(true);
    setError("");
    const result = await saveDisplayName(displayName);
    saveInFlight.current = false;
    setSaving(false);

    if (result.ok) {
      onSaved();
      return;
    }

    setError(result.message);
  }

  return (
    <FormLayout
      title="Seni hangi adla görelim?"
      lead="Katılımcı listesinde bu ad görünür. Kaydettikten sonra değiştiremezsin."
    >
      <TextInput
        label="Görünen ad"
        mode="outlined"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        value={displayName}
        onChangeText={setDisplayName}
        error={error.length > 0}
        style={formStyles.field}
      />

      {error.length > 0 ? (
        <HelperText type="error" visible padding="none">
          {error}
        </HelperText>
      ) : null}

      <Button
        mode="contained"
        onPress={save}
        loading={saving}
        contentStyle={formStyles.buttonContent}
        style={formStyles.submitButton}
      >
        Kaydet
      </Button>
      <Button
        mode="outlined"
        onPress={onSignOut}
        disabled={saving}
        contentStyle={formStyles.buttonContent}
      >
        Çıkış
      </Button>
    </FormLayout>
  );
}

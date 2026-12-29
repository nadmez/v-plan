import { Redirect, router } from "expo-router";
import { useRef, useState } from "react";

import { FormLayout } from "../components/form-layout";
import { MatchForm } from "../components/match-form";
import {
  emptyMatchForm,
  readMatchForm,
  type MatchFormErrors,
  type MatchFormValues,
} from "../lib/match-form";
import { publishMatch } from "../lib/matches";
import { useSignedIn } from "../lib/use-signed-in";
import { newUuid } from "../lib/uuid";

export default function PublishMatchScreen() {
  return useSignedIn() ? <NewMatchForm /> : <Redirect href="/" />;
}

/** The leave date follows the match date until the user picks one. */
function withLeaveDate(picked: MatchFormValues): MatchFormValues {
  return { ...picked, leaveDate: picked.leaveDate ?? picked.date };
}

function NewMatchForm() {
  // One id for this opening of the form, so a retry cannot add a second match.
  const [requestId] = useState(newUuid);
  const [picked, setPicked] = useState(emptyMatchForm);
  const [errors, setErrors] = useState<MatchFormErrors>({});
  const [publishing, setPublishing] = useState(false);
  // Blocks a second tap at once; `disabled` on the button takes effect later.
  const publishInFlight = useRef(false);

  function change(changes: Partial<MatchFormValues>) {
    const next = { ...picked, ...changes };
    setPicked(next);
    // After a failed try, each message goes away as soon as it is fixed.
    if (Object.keys(errors).length > 0) {
      const form = readMatchForm(withLeaveDate(next));
      setErrors(form.ok ? {} : form.errors);
    }
  }

  async function publish() {
    if (publishInFlight.current) {
      return;
    }

    const form = readMatchForm(withLeaveDate(picked));
    if (!form.ok) {
      setErrors(form.errors);
      return;
    }

    publishInFlight.current = true;
    setPublishing(true);
    setErrors({});
    const result = await publishMatch(requestId, form.details);

    // Stays blocked after success, while the detail replaces this screen.
    if (result.ok) {
      router.replace(`/matches/${result.match.id}`);
      return;
    }

    publishInFlight.current = false;
    setPublishing(false);
    setErrors(result.errors);
  }

  return (
    <FormLayout title="Maç ne zaman, nerede?" lead="Bütün alanlar zorunlu.">
      <MatchForm
        values={withLeaveDate(picked)}
        errors={errors}
        submitting={publishing}
        onChange={change}
        onSubmit={publish}
      />
    </FormLayout>
  );
}

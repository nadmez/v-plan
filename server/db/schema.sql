-- Application tables. Runs on every migration, so each statement must be
-- repeatable. Better Auth creates its own tables, including "user", first.

CREATE TABLE IF NOT EXISTS player_profile (
  user_id text PRIMARY KEY REFERENCES "user" (id),
  display_name text
);

-- request_id is chosen by the client, so a repeated publish finds the match.
CREATE TABLE IF NOT EXISTS "match" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id text NOT NULL REFERENCES "user" (id),
  request_id uuid NOT NULL,
  venue text NOT NULL,
  starts_at timestamptz NOT NULL,
  leave_deadline timestamptz NOT NULL,
  canceled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, request_id)
);

CREATE TABLE IF NOT EXISTS match_registration (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES "match" (id),
  user_id text NOT NULL REFERENCES "user" (id),
  status text NOT NULL CHECK (status IN ('main', 'reserve', 'offer')),
  confirmed_at timestamptz NOT NULL,
  offer_expires_at timestamptz,
  UNIQUE (match_id, user_id)
);

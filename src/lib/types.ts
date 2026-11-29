// Rows returned by the database functions in supabase/migrations/0002_app.sql.

export type MatchRow = {
  match_id: string;
  kind: "match" | "request";
  requested_by_me: boolean;
  other_id: string;
  name: string;
  age: number | null;
  city: string | null;
  photo: string | null;
  verified: boolean;
  last_message: string | null;
  last_sender_me: boolean | null;
  last_at: string;
};

export type MatchDetail = {
  match_id: string;
  kind: "match" | "request";
  requested_by_me: boolean;
  other_id: string;
  name: string;
  age: number | null;
  city: string | null;
  bio: string | null;
  photos: string[] | null;
  verified: boolean;
  my_sent: number;
  unlocked: boolean;
  premium: boolean;
};

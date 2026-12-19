// The table rows these functions read, with only the columns the code uses.
// The Supabase client has no generated types, so these name what each row holds.

// A relationship both people have joined; only pending ones have no partner yet
export interface ActiveRelationship {
  id: string;
  user_id: string;
  partner_id: string;
  status: "active";
  anniversary_date: string | null;
  preferred_category_id: string | null;
}

export interface CycleLog {
  start_date: string;
  end_date: string | null;
}

export interface QaQuestion {
  id: string;
  category_id: string | null;
  question_text: string;
}

export interface QaAssignment {
  id: string;
  question_id: string;
  assigned_date: string;
  revealed_at: string | null;
  qa_questions?: QaQuestion | null;
}

export interface QaAnswer {
  user_id: string;
  question_id: string;
  answer_text: string;
  image_url: string | null;
  submitted_at: string;
}

// The other person in a relationship
export const partnerOf = (rel: Pick<ActiveRelationship, "user_id" | "partner_id">, userId: string): string =>
  rel.user_id === userId ? rel.partner_id : rel.user_id;

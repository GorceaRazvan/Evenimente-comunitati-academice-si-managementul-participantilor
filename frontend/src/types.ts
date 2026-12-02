export type Role = 'user' | 'organizer';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface Event {
  id: number;
  title: string;
  description: string;
  location: string;
  event_date: string;
  capacity: number | null;
  organizer_id: number;
  organizer_name: string;
  registered_count: number;
  is_registered: boolean;
}

export interface Registration {
  id: number;
  event_id: number;
  event_title: string;
  event_date: string;
  location: string;
  status: string;
  created_at: string;
  has_feedback: boolean;
}

export interface Feedback {
  id: number;
  event_id: number;
  user_id: number;
  user_name: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface MyActivity {
  registrations: Registration[];
  organized_events: Event[];
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

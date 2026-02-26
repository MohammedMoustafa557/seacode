export interface ChallengeData {
  title: string;
  description: string;
  starter_code: string;
  test_code: string;
}

export interface Tournament {
  id: string;
  instructor_id: string;
  title: string;
  description: string;
  start_time: string | null;
  timer_end: string | null;
  status: 'pending' | 'in_progress' | 'finished';
  challenge_data: ChallengeData | any; // Using any for flexibility if needed, but ChallengeData is preferred
  created_at: string;
}

export interface TournamentParticipant {
  id: string;
  tournament_id: string;
  user_id: string;
  status: 'registered' | 'eliminated' | 'winner';
  score: number;
  joined_at: string;
}

export interface TournamentMatch {
  id: string;
  tournament_id: string;
  round_number: number;
  player1_id: string | null;
  player2_id: string | null;
  winner_id: string | null;
  status: 'pending' | 'in_progress' | 'finished';
  start_time: string | null;
  end_time: string | null;
  created_at: string;
}

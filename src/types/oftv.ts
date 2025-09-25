export interface Video {
  id: string;
  title: string;
  description: string | null;
  cover_photo_url: string;
  video_url: string;
  featured_date: string;
  tagged_usernames: string[];
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  username: string;
  name: string;
  telegram_chat_id: string | null;
  phone_number: string | null;
  email: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Alert {
  id: string;
  video_id: string;
  client_id: string;
  alert_type: 'telegram' | 'sms' | 'email';
  status: 'pending' | 'sent' | 'failed';
  sent_at: string | null;
  error_message: string | null;
  created_at: string;
  videos?: Video;
  clients?: Client;
}

export interface Analytics {
  period: string;
  summary: {
    total_videos: number;
    unique_usernames: number;
    client_matches: number;
    success_rate: string;
  };
  trending_keywords: Array<{ word: string; count: number }>;
  top_featured_usernames: Array<{ username: string; count: number }>;
  daily_breakdown: Array<{ date: string; videos: number; matches: number }>;
  generated_at: string;
}

export interface ScrapingResult {
  success: boolean;
  message: string;
  timestamp: string;
}
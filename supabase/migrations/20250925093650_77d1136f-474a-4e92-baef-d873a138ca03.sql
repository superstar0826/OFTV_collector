-- Create videos table to store OF.TV featured videos
CREATE TABLE public.videos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  cover_photo_url TEXT NOT NULL,
  video_url TEXT NOT NULL,
  featured_date DATE NOT NULL DEFAULT CURRENT_DATE,
  tagged_usernames TEXT[] DEFAULT '{}',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create clients table for managing client accounts
CREATE TABLE public.clients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  telegram_chat_id TEXT,
  phone_number TEXT,
  email TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create alerts table to track sent notifications
CREATE TABLE public.alerts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  video_id UUID NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('telegram', 'sms', 'email')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  sent_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;

-- Create policies for admin access (update these based on your auth needs)
CREATE POLICY "Allow all operations for authenticated users" ON public.videos FOR ALL USING (true);
CREATE POLICY "Allow all operations for authenticated users" ON public.clients FOR ALL USING (true);
CREATE POLICY "Allow all operations for authenticated users" ON public.alerts FOR ALL USING (true);

-- Create indexes for better performance
CREATE INDEX idx_videos_featured_date ON public.videos(featured_date DESC);
CREATE INDEX idx_videos_tagged_usernames ON public.videos USING GIN(tagged_usernames);
CREATE INDEX idx_clients_username ON public.clients(username);
CREATE INDEX idx_alerts_video_id ON public.alerts(video_id);
CREATE INDEX idx_alerts_client_id ON public.alerts(client_id);
CREATE INDEX idx_alerts_created_at ON public.alerts(created_at DESC);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_videos_updated_at
  BEFORE UPDATE ON public.videos
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_clients_updated_at
  BEFORE UPDATE ON public.clients
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create function for analytics queries
CREATE OR REPLACE FUNCTION public.get_video_analytics(
  start_date DATE DEFAULT CURRENT_DATE - INTERVAL '30 days',
  end_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE(
  total_videos BIGINT,
  unique_usernames BIGINT,
  client_matches BIGINT,
  top_keywords TEXT[]
)
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::BIGINT as total_videos,
    COUNT(DISTINCT username)::BIGINT as unique_usernames,
    COUNT(DISTINCT c.id)::BIGINT as client_matches,
    ARRAY_AGG(DISTINCT word ORDER BY word) as top_keywords
  FROM public.videos v
  LEFT JOIN UNNEST(v.tagged_usernames) AS username ON true
  LEFT JOIN public.clients c ON c.username = ANY(v.tagged_usernames)
  LEFT JOIN UNNEST(string_to_array(v.description, ' ')) AS word ON length(word) > 3
  WHERE v.featured_date BETWEEN start_date AND end_date;
END;
$$;
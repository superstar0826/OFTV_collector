import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const period = url.searchParams.get('period') || 'monthly'; // weekly, monthly, all-time
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log(`Generating analytics for period: ${period}`);

    let startDate: string;
    const currentDate = new Date();
    
    switch (period) {
      case 'weekly':
        startDate = new Date(currentDate.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        break;
      case 'monthly':
        startDate = new Date(currentDate.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        break;
      default: // all-time
        startDate = '2020-01-01';
        break;
    }

    // Get basic video statistics
    const { data: videoStats } = await supabase
      .from('videos')
      .select('*')
      .gte('featured_date', startDate);

    // Get client matches
    const { data: clientMatches } = await supabase
      .from('alerts')
      .select(`
        id,
        created_at,
        videos!inner (tagged_usernames),
        clients!inner (username, name)
      `)
      .gte('created_at', startDate);

    // Get trending keywords from descriptions
    const descriptions = videoStats?.map(v => v.description).filter(Boolean) || [];
    const wordFreq = new Map<string, number>();
    
    descriptions.forEach((desc: string) => {
      const words = desc.toLowerCase()
        .split(/\s+/)
        .filter((word: string) => word.length > 3 && !word.startsWith('@') && !word.startsWith('#'));
      
      words.forEach((word: string) => {
        wordFreq.set(word, (wordFreq.get(word) || 0) + 1);
      });
    });

    const trendingKeywords = Array.from(wordFreq.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([word, count]) => ({ word, count }));

    // Calculate feature frequency by username
    const usernameFreq = new Map<string, number>();
    videoStats?.forEach(video => {
      video.tagged_usernames?.forEach((username: string) => {
        usernameFreq.set(username, (usernameFreq.get(username) || 0) + 1);
      });
    });

    const topUsernames = Array.from(usernameFreq.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([username, count]) => ({ username, count }));

    // Daily breakdown for charts
    const dailyStats = new Map<string, { videos: number; matches: number }>();
    
    videoStats?.forEach(video => {
      const date = video.featured_date;
      if (!dailyStats.has(date)) {
        dailyStats.set(date, { videos: 0, matches: 0 });
      }
      dailyStats.get(date)!.videos++;
    });

    clientMatches?.forEach(match => {
      const date = match.created_at.split('T')[0];
      if (dailyStats.has(date)) {
        dailyStats.get(date)!.matches++;
      }
    });

    const chartData = Array.from(dailyStats.entries())
      .map(([date, stats]) => ({ date, ...stats }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const analytics = {
      period,
      summary: {
        total_videos: videoStats?.length || 0,
        unique_usernames: usernameFreq.size,
        client_matches: clientMatches?.length || 0,
        success_rate: clientMatches?.length && videoStats?.length ? 
          (clientMatches.filter(m => m).length / videoStats.length * 100).toFixed(1) + '%' : '0%'
      },
      trending_keywords: trendingKeywords,
      top_featured_usernames: topUsernames,
      daily_breakdown: chartData,
      generated_at: new Date().toISOString()
    };

    return new Response(
      JSON.stringify(analytics),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error) {
    console.error('Error in get-analytics function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
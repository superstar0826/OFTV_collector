import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface VideoData {
  title: string;
  description: string;
  cover_photo_url: string;
  video_url: string;
  tagged_usernames: string[];
  featured_date: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Starting OF.TV scraper...');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Simulate scraping OF.TV (replace with actual scraping logic)
    const mockVideos: VideoData[] = [
      {
        title: "Featured Video 1",
        description: "Amazing content featuring @user1 and @user2 #trending",
        cover_photo_url: "https://via.placeholder.com/300x200/ff6b6b/white?text=Video+1",
        video_url: "https://example.com/video1",
        tagged_usernames: ["user1", "user2"],
        featured_date: new Date().toISOString().split('T')[0]
      },
      {
        title: "Featured Video 2", 
        description: "Exclusive content from @client1 #viral #exclusive",
        cover_photo_url: "https://via.placeholder.com/300x200/4ecdc4/white?text=Video+2",
        video_url: "https://example.com/video2",
        tagged_usernames: ["client1"],
        featured_date: new Date().toISOString().split('T')[0]
      }
    ];

    console.log(`Found ${mockVideos.length} videos to process`);

    for (const video of mockVideos) {
      // Check if video already exists
      const { data: existingVideo } = await supabase
        .from('videos')
        .select('id')
        .eq('video_url', video.video_url)
        .single();

      if (!existingVideo) {
        // Insert new video
        const { data: insertedVideo, error: insertError } = await supabase
          .from('videos')
          .insert([video])
          .select()
          .single();

        if (insertError) {
          console.error('Error inserting video:', insertError);
          continue;
        }

        console.log('Inserted new video:', insertedVideo.id);

        // Check for client matches and create alerts
        if (video.tagged_usernames.length > 0) {
          const { data: matchingClients } = await supabase
            .from('clients')
            .select('id, username, telegram_chat_id, phone_number')
            .in('username', video.tagged_usernames)
            .eq('is_active', true);

          if (matchingClients && matchingClients.length > 0) {
            console.log(`Found ${matchingClients.length} matching clients`);

            // Create alert records
            for (const client of matchingClients) {
              const alertsToInsert = [];
              
              if (client.telegram_chat_id) {
                alertsToInsert.push({
                  video_id: insertedVideo.id,
                  client_id: client.id,
                  alert_type: 'telegram'
                });
              }
              
              if (client.phone_number) {
                alertsToInsert.push({
                  video_id: insertedVideo.id,
                  client_id: client.id,
                  alert_type: 'sms'
                });
              }

              if (alertsToInsert.length > 0) {
                await supabase
                  .from('alerts')
                  .insert(alertsToInsert);
              }
            }

            // Trigger alert sending function
            await supabase.functions.invoke('send-alerts', {
              body: { video_id: insertedVideo.id }
            });
          }
        }
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Processed ${mockVideos.length} videos`,
        timestamp: new Date().toISOString()
      }), 
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error) {
    console.error('Error in scrape-oftv function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
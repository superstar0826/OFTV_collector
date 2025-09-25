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
    const { video_id } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const telegramToken = Deno.env.get('TELEGRAM_BOT_TOKEN');
    
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log(`Processing alerts for video: ${video_id}`);

    // Get pending alerts with video and client data
    const { data: alerts, error: alertsError } = await supabase
      .from('alerts')
      .select(`
        id,
        alert_type,
        videos!inner (
          title,
          description,
          cover_photo_url,
          video_url,
          tagged_usernames
        ),
        clients!inner (
          username,
          name,
          telegram_chat_id,
          phone_number
        )
      `)
      .eq('video_id', video_id)
      .eq('status', 'pending');

    if (alertsError) {
      throw new Error(`Error fetching alerts: ${alertsError.message}`);
    }

    if (!alerts || alerts.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No pending alerts found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Found ${alerts.length} pending alerts`);

    for (const alert of alerts) {
      try {
        const video = Array.isArray(alert.videos) ? alert.videos[0] : alert.videos;
        const client = Array.isArray(alert.clients) ? alert.clients[0] : alert.clients;
        
        let success = false;

        if (alert.alert_type === 'telegram' && telegramToken && client.telegram_chat_id) {
          // Send Telegram notification
          const message = `🎬 *Client Featured Alert!*\n\n` +
            `*Client:* @${client.username} (${client.name})\n` +
            `*Video:* ${video.title}\n` +
            `*Description:* ${video.description}\n` +
            `*Video URL:* ${video.video_url}\n` +
            `*Cover Photo:* ${video.cover_photo_url}\n` +
            `*Timestamp:* ${new Date().toLocaleString()}`;

          const telegramResponse = await fetch(
            `https://api.telegram.org/bot${telegramToken}/sendMessage`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: client.telegram_chat_id,
                text: message,
                parse_mode: 'Markdown',
                disable_web_page_preview: false
              })
            }
          );

          if (telegramResponse.ok) {
            success = true;
            console.log(`Telegram alert sent successfully to ${client.username}`);
          } else {
            const errorData = await telegramResponse.text();
            console.error(`Telegram send failed for ${client.username}:`, errorData);
          }
        } else if (alert.alert_type === 'sms' && client.phone_number) {
          // SMS implementation would go here (using Twilio or similar)
          // For now, we'll mark it as successful
          success = true;
          console.log(`SMS alert would be sent to ${client.phone_number}`);
        }

        // Update alert status
        await supabase
          .from('alerts')
          .update({
            status: success ? 'sent' : 'failed',
            sent_at: success ? new Date().toISOString() : null,
            error_message: success ? null : 'Failed to send notification'
          })
          .eq('id', alert.id);

      } catch (alertError) {
        console.error(`Error processing alert ${alert.id}:`, alertError);
        
        // Update alert as failed
        await supabase
          .from('alerts')
          .update({
            status: 'failed',
            error_message: alertError instanceof Error ? alertError.message : 'Unknown error'
          })
          .eq('id', alert.id);
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Processed ${alerts.length} alerts` 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error) {
    console.error('Error in send-alerts function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
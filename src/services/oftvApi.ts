import { supabase } from "@/integrations/supabase/client";
import type { Video, Client, Alert, Analytics, ScrapingResult } from "@/types/oftv";

export class OftvApiService {
  // Videos
  static async getVideos(limit = 50, offset = 0) {
    const { data, error } = await supabase
      .from('videos')
      .select('*')
      .order('featured_date', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw new Error(`Failed to fetch videos: ${error.message}`);
    return data as Video[];
  }

  static async searchVideos(query: string) {
    const { data, error } = await supabase
      .from('videos')
      .select('*')
      .or(`title.ilike.%${query}%,description.ilike.%${query}%,tagged_usernames.cs.{${query}}`)
      .order('featured_date', { ascending: false });

    if (error) throw new Error(`Failed to search videos: ${error.message}`);
    return data as Video[];
  }

  // Clients
  static async getClients() {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('name');

    if (error) throw new Error(`Failed to fetch clients: ${error.message}`);
    return data as Client[];
  }

  static async createClient(client: Omit<Client, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('clients')
      .insert([client])
      .select()
      .single();

    if (error) throw new Error(`Failed to create client: ${error.message}`);
    return data as Client;
  }

  static async updateClient(id: string, updates: Partial<Client>) {
    const { data, error } = await supabase
      .from('clients')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`Failed to update client: ${error.message}`);
    return data as Client;
  }

  static async deleteClient(id: string) {
    const { error } = await supabase
      .from('clients')
      .delete()
      .eq('id', id);

    if (error) throw new Error(`Failed to delete client: ${error.message}`);
  }

  // Alerts
  static async getAlerts(limit = 50, offset = 0) {
    const { data, error } = await supabase
      .from('alerts')
      .select(`
        *,
        videos!inner (title, cover_photo_url, video_url, tagged_usernames),
        clients!inner (username, name)
      `)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw new Error(`Failed to fetch alerts: ${error.message}`);
    return data as Alert[];
  }

  // Analytics
  static async getAnalytics(period: 'weekly' | 'monthly' | 'all-time' = 'monthly'): Promise<Analytics> {
    const { data, error } = await supabase.functions.invoke('get-analytics', {
      method: 'GET'
    });

    if (error) throw new Error(`Failed to fetch analytics: ${error.message}`);
    return data as Analytics;
  }

  // Scraping
  static async triggerScraping(): Promise<ScrapingResult> {
    const { data, error } = await supabase.functions.invoke('scrape-oftv');

    if (error) throw new Error(`Failed to trigger scraping: ${error.message}`);
    return data as ScrapingResult;
  }

  // Manual alert sending
  static async sendAlerts(videoId: string) {
    const { data, error } = await supabase.functions.invoke('send-alerts', {
      body: { video_id: videoId }
    });

    if (error) throw new Error(`Failed to send alerts: ${error.message}`);
    return data;
  }

  // Export data
  static async exportVideosCSV(startDate?: string, endDate?: string) {
    let query = supabase
      .from('videos')
      .select('*')
      .order('featured_date', { ascending: false });

    if (startDate) {
      query = query.gte('featured_date', startDate);
    }
    if (endDate) {
      query = query.lte('featured_date', endDate);
    }

    const { data, error } = await query;
    if (error) throw new Error(`Failed to export videos: ${error.message}`);

    // Convert to CSV
    if (!data || data.length === 0) return '';

    const headers = ['Date', 'Title', 'Description', 'Tagged Users', 'Video URL', 'Cover Photo'];
    const csvContent = [
      headers.join(','),
      ...data.map(video => [
        video.featured_date,
        `"${video.title.replace(/"/g, '""')}"`,
        `"${video.description?.replace(/"/g, '""') || ''}"`,
        `"${video.tagged_usernames.join(', ')}"`,
        video.video_url,
        video.cover_photo_url
      ].join(','))
    ].join('\n');

    return csvContent;
  }
}
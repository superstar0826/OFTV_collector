import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Users, Video, Bell, Calendar, Download } from "lucide-react";
import { OftvApiService } from "@/services/oftvApi";
import type { Analytics } from "@/types/oftv";

export function AnalyticsDashboard() {
  const [period, setPeriod] = useState<'weekly' | 'monthly' | 'all-time'>('monthly');

  const { data: analytics, isLoading, error } = useQuery({
    queryKey: ['analytics', period],
    queryFn: () => OftvApiService.getAnalytics(period)
  });

  const handleExport = async () => {
    try {
      const csvData = await OftvApiService.exportVideosCSV();
      const blob = new Blob([csvData], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.setAttribute('hidden', '');
      a.setAttribute('href', url);
      a.setAttribute('download', `oftv-videos-${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-center p-8">Loading analytics...</div>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-destructive">Failed to load analytics</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const pieColors = ['#0f172a', '#334155', '#64748b', '#94a3b8'];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Analytics Dashboard</h2>
        <div className="flex gap-2">
          <Select value={period} onValueChange={(value: 'weekly' | 'monthly' | 'all-time') => setPeriod(value)}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Select period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="weekly">Last 7 Days</SelectItem>
              <SelectItem value="monthly">Last 30 Days</SelectItem>
              <SelectItem value="all-time">All Time</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={handleExport} className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Videos</CardTitle>
            <Video className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.summary.total_videos}</div>
            <p className="text-xs text-muted-foreground">
              Featured videos tracked
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unique Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.summary.unique_usernames}</div>
            <p className="text-xs text-muted-foreground">
              Different creators featured
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Client Matches</CardTitle>
            <Bell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.summary.client_matches}</div>
            <p className="text-xs text-muted-foreground">
              Alerts triggered
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.summary.success_rate}</div>
            <p className="text-xs text-muted-foreground">
              Client match percentage
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Daily Breakdown Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Daily Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.daily_breakdown}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip 
                  labelFormatter={(value) => `Date: ${value}`}
                  formatter={(value, name) => [value, name === 'videos' ? 'Videos' : 'Client Matches']}
                />
                <Bar dataKey="videos" fill="#0f172a" name="videos" />
                <Bar dataKey="matches" fill="#64748b" name="matches" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Top Featured Usernames */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Top Featured Creators
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.top_featured_usernames.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={analytics.top_featured_usernames.slice(0, 4)}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ username, count }) => `@${username}: ${count}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {analytics.top_featured_usernames.slice(0, 4).map((_, index) => (
                      <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value, name, props) => [value, `@${props.payload.username}`]} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                No data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Trending Keywords */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Trending Keywords
          </CardTitle>
        </CardHeader>
        <CardContent>
          {analytics.trending_keywords.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {analytics.trending_keywords.map((keyword, index) => (
                <Badge 
                  key={keyword.word} 
                  variant={index < 3 ? "default" : "secondary"}
                  className="flex items-center gap-1"
                >
                  {keyword.word}
                  <span className="text-xs opacity-75">({keyword.count})</span>
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">No trending keywords found</p>
          )}
        </CardContent>
      </Card>

      {/* Generated Info */}
      <div className="text-sm text-muted-foreground text-center">
        Last updated: {new Date(analytics.generated_at).toLocaleString()}
      </div>
    </div>
  );
}
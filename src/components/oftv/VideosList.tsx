import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Search, RefreshCw } from "lucide-react";
import { VideoCard } from "./VideoCard";
import { OftvApiService } from "@/services/oftvApi";
import { useToast } from "@/hooks/use-toast";

export function VideosList() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const { data: videos = [], isLoading, refetch } = useQuery({
    queryKey: ['videos', debouncedQuery],
    queryFn: () => 
      debouncedQuery 
        ? OftvApiService.searchVideos(debouncedQuery)
        : OftvApiService.getVideos()
  });

  // Debounce search
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    const timer = setTimeout(() => {
      setDebouncedQuery(value);
    }, 500);
    return () => clearTimeout(timer);
  };

  const handleSendAlert = async (videoId: string) => {
    try {
      await OftvApiService.sendAlerts(videoId);
      toast({ title: "Alerts sent successfully" });
    } catch (error) {
      toast({ 
        title: "Error", 
        description: error instanceof Error ? error.message : "Failed to send alerts", 
        variant: "destructive" 
      });
    }
  };

  const handleRefresh = () => {
    refetch();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <h2 className="text-2xl font-bold">Featured Videos</h2>
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-80">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search videos, descriptions, or usernames..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={isLoading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="space-y-3">
                  <div className="h-40 bg-muted rounded-md"></div>
                  <div className="h-4 bg-muted rounded w-3/4"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : videos.length > 0 ? (
        <>
          {debouncedQuery && (
            <p className="text-muted-foreground">
              Found {videos.length} video{videos.length === 1 ? '' : 's'} matching "{debouncedQuery}"
            </p>
          )}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => (
              <VideoCard
                key={video.id}
                video={video}
                onSendAlert={handleSendAlert}
                showAlertButton={true}
              />
            ))}
          </div>
        </>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Search className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {debouncedQuery ? 'No videos found' : 'No videos yet'}
            </h3>
            <p className="text-muted-foreground text-center mb-4">
              {debouncedQuery 
                ? `No videos match "${debouncedQuery}". Try a different search term.`
                : 'Videos will appear here once the scraper collects data from OF.TV.'
              }
            </p>
            {!debouncedQuery && (
              <Button onClick={handleRefresh}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Check for Videos
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
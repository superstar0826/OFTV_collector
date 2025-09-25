import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ExternalLink, Users } from "lucide-react";
import type { Video } from "@/types/oftv";

interface VideoCardProps {
  video: Video;
  onSendAlert?: (videoId: string) => void;
  showAlertButton?: boolean;
}

export function VideoCard({ video, onSendAlert, showAlertButton = false }: VideoCardProps) {
  return (
    <Card className="group hover:shadow-lg transition-all duration-300">
      <CardHeader className="pb-3">
        <div className="aspect-video relative overflow-hidden rounded-md bg-muted">
          <img
            src={video.cover_photo_url}
            alt={video.title}
            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'https://via.placeholder.com/300x200/e2e8f0/64748b?text=Video+Thumbnail';
            }}
          />
        </div>
        <CardTitle className="text-lg line-clamp-2">{video.title}</CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-3">
        {video.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {video.description}
          </p>
        )}
        
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {new Date(video.featured_date).toLocaleDateString()}
          </span>
          {video.tagged_usernames.length > 0 && (
            <div className="flex items-center gap-1 text-muted-foreground">
              <Users className="h-4 w-4" />
              <span>{video.tagged_usernames.length}</span>
            </div>
          )}
        </div>

        {video.tagged_usernames.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {video.tagged_usernames.map((username) => (
              <Badge key={username} variant="secondary" className="text-xs">
                @{username}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
      
      <CardFooter className="flex justify-between pt-0">
        <Button
          variant="outline"
          size="sm"
          onClick={() => window.open(video.video_url, '_blank')}
          className="flex items-center gap-2"
        >
          <ExternalLink className="h-4 w-4" />
          View Video
        </Button>
        
        {showAlertButton && onSendAlert && (
          <Button
            variant="default"
            size="sm"
            onClick={() => onSendAlert(video.id)}
          >
            Send Alerts
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
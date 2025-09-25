import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExternalLink, MessageSquare, Phone, Mail, CheckCircle, XCircle, Clock } from "lucide-react";
import { OftvApiService } from "@/services/oftvApi";
import type { Alert } from "@/types/oftv";

export function AlertsLog() {
  const { data: alerts = [], isLoading, refetch } = useQuery({
    queryKey: ['alerts'],
    queryFn: () => OftvApiService.getAlerts()
  });

  const getStatusIcon = (status: Alert['status']) => {
    switch (status) {
      case 'sent':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-yellow-500" />;
    }
  };

  const getAlertTypeIcon = (type: Alert['alert_type']) => {
    switch (type) {
      case 'telegram':
        return <MessageSquare className="h-4 w-4" />;
      case 'sms':
        return <Phone className="h-4 w-4" />;
      case 'email':
        return <Mail className="h-4 w-4" />;
    }
  };

  if (isLoading) {
    return <div className="flex justify-center p-8">Loading alerts...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Alert History</h2>
        <Button variant="outline" onClick={() => refetch()}>
          Refresh
        </Button>
      </div>

      {(alerts as Alert[]).length > 0 ? (
        <div className="space-y-4">
          {(alerts as Alert[]).map((alert) => (
            <Card key={alert.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    {getStatusIcon(alert.status)}
                    Alert for @{alert.clients?.username}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge 
                      variant={alert.status === 'sent' ? 'default' : alert.status === 'failed' ? 'destructive' : 'secondary'}
                      className="flex items-center gap-1"
                    >
                      {getAlertTypeIcon(alert.alert_type)}
                      {alert.alert_type.toUpperCase()}
                    </Badge>
                    <Badge variant="outline">
                      {alert.status.toUpperCase()}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold mb-2">Client Details</h4>
                    <div className="space-y-1 text-sm">
                      <p><span className="font-medium">Username:</span> @{alert.clients?.username}</p>
                      <p><span className="font-medium">Name:</span> {alert.clients?.name}</p>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold mb-2">Video Details</h4>
                    <div className="space-y-1 text-sm">
                      <p className="font-medium">{alert.videos?.title}</p>
                      {alert.videos?.tagged_usernames && alert.videos.tagged_usernames.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {alert.videos.tagged_usernames.map((username) => (
                            <Badge key={username} variant="secondary" className="text-xs">
                              @{username}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="text-sm text-muted-foreground">
                    <p>Created: {new Date(alert.created_at).toLocaleString()}</p>
                    {alert.sent_at && (
                      <p>Sent: {new Date(alert.sent_at).toLocaleString()}</p>
                    )}
                    {alert.error_message && (
                      <p className="text-red-500">Error: {alert.error_message}</p>
                    )}
                  </div>
                  
                  {alert.videos?.video_url && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(alert.videos?.video_url, '_blank')}
                      className="flex items-center gap-2"
                    >
                      <ExternalLink className="h-4 w-4" />
                      View Video
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No alerts yet</h3>
            <p className="text-muted-foreground text-center">
              Alerts will appear here when clients are featured in OF.TV videos.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Video, 
  Users, 
  BarChart3, 
  Bell, 
  Play, 
  Settings,
  RefreshCw,
  Calendar,
  TrendingUp 
} from "lucide-react";
import { VideosList } from "./VideosList";
import { ClientManagement } from "./ClientManagement";
import { AnalyticsDashboard } from "./AnalyticsDashboard";
import { AlertsLog } from "./AlertsLog";
import { OftvApiService } from "@/services/oftvApi";

export function DashboardLayout() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");

  const scrapingMutation = useMutation({
    mutationFn: OftvApiService.triggerScraping,
    onSuccess: (data) => {
      toast({ 
        title: "Scraping completed", 
        description: data.message 
      });
    },
    onError: (error) => {
      toast({ 
        title: "Scraping failed", 
        description: error.message, 
        variant: "destructive" 
      });
    }
  });

  const handleTriggerScraping = () => {
    scrapingMutation.mutate();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary text-primary-foreground rounded-lg">
                <Video className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">OFTV Collector</h1>
                <p className="text-sm text-muted-foreground">
                  Monitor and analyze OnlyFans featured content
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Badge variant="secondary" className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                System Active
              </Badge>
              
              <Button
                onClick={handleTriggerScraping}
                disabled={scrapingMutation.isPending}
                className="flex items-center gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${scrapingMutation.isPending ? 'animate-spin' : ''}`} />
                {scrapingMutation.isPending ? 'Scraping...' : 'Run Scraper'}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="videos" className="flex items-center gap-2">
              <Video className="h-4 w-4" />
              Videos
            </TabsTrigger>
            <TabsTrigger value="clients" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Clients
            </TabsTrigger>
            <TabsTrigger value="alerts" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Alerts
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Analytics
            </TabsTrigger>
          </TabsList>

          <div className="mt-8">
            <TabsContent value="overview">
              <div className="space-y-6">
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                  <Card className="cursor-pointer hover:shadow-lg transition-all duration-200" 
                        onClick={() => setActiveTab("videos")}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Featured Videos</CardTitle>
                      <Video className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">-</div>
                      <p className="text-xs text-muted-foreground">
                        Collected from OF.TV
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="cursor-pointer hover:shadow-lg transition-all duration-200"
                        onClick={() => setActiveTab("clients")}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Active Clients</CardTitle>
                      <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">-</div>
                      <p className="text-xs text-muted-foreground">
                        Monitoring for features
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="cursor-pointer hover:shadow-lg transition-all duration-200"
                        onClick={() => setActiveTab("alerts")}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Alerts Sent</CardTitle>
                      <Bell className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">-</div>
                      <p className="text-xs text-muted-foreground">
                        This month
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="cursor-pointer hover:shadow-lg transition-all duration-200"
                        onClick={() => setActiveTab("analytics")}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">-</div>
                      <p className="text-xs text-muted-foreground">
                        Match percentage
                      </p>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Settings className="h-5 w-5" />
                      System Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div>
                        <h3 className="font-semibold mb-3">Data Collection</h3>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                          <li>• Monitors OF.TV homepage for featured videos (2-4 daily)</li>
                          <li>• Captures cover photos, descriptions, and tagged usernames</li>
                          <li>• Stores data in searchable database</li>
                          <li>• Runs automated collection on schedule</li>
                        </ul>
                      </div>
                      
                      <div>
                        <h3 className="font-semibold mb-3">Alert System</h3>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                          <li>• Matches featured usernames to client list</li>
                          <li>• Sends Telegram notifications instantly</li>
                          <li>• Includes video link and cover photo preview</li>
                          <li>• Tracks delivery status and success rates</li>
                        </ul>
                      </div>
                    </div>
                    
                    <div className="pt-4 border-t">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">
                          Last scraping run: Never
                        </span>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={handleTriggerScraping}
                          disabled={scrapingMutation.isPending}
                        >
                          <Play className="h-4 w-4 mr-2" />
                          Run Manual Scraping
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="videos">
              <VideosList />
            </TabsContent>

            <TabsContent value="clients">
              <ClientManagement />
            </TabsContent>

            <TabsContent value="alerts">
              <AlertsLog />
            </TabsContent>

            <TabsContent value="analytics">
              <AnalyticsDashboard />
            </TabsContent>
          </div>
        </Tabs>
      </main>
    </div>
  );
}
import { Sidebar } from "@/components/layout-sidebar";
import { useLockedUniversities } from "@/hooks/use-universities";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, Calendar, CheckCircle, Clock } from "lucide-react";
import { Loader2 } from "lucide-react";

export default function ApplicationsPage() {
  const { data: locked, isLoading } = useLockedUniversities();

  if (isLoading) return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className="flex-1 ml-64 p-8">
        <header className="mb-8">
          <h1 className="text-3xl font-display font-bold">Your Applications</h1>
          <p className="text-muted-foreground mt-2">Manage your active applications to locked universities.</p>
        </header>

        {locked && locked.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[50vh] text-center">
            <div className="p-6 bg-muted rounded-full mb-4">
              <Clock className="w-12 h-12 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold mb-2">No active applications</h3>
            <p className="text-muted-foreground max-w-md">
              You haven't locked any universities yet. Use the AI Counsellor to find universities and add them to your shortlist, then lock them to start applying.
            </p>
          </div>
        ) : (
          <div className="grid gap-6">
            {locked?.map((uni) => (
              <Card key={uni.id} className="overflow-hidden">
                <div className="border-b border-border p-6 flex items-center justify-between bg-muted/20">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white rounded-lg shadow-sm border border-border flex items-center justify-center font-bold text-xl font-display text-primary">
                      {uni.name[0]}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold font-display">{uni.name}</h3>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{uni.country}</span>
                        <span>•</span>
                        <Badge variant="outline" className="border-primary/20 text-primary bg-primary/5">
                          {uni.rankingTier}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <Button variant="outline" className="gap-2">
                    Official Portal <ExternalLink className="w-4 h-4" />
                  </Button>
                </div>
                
                <CardContent className="p-6">
                  <div className="grid md:grid-cols-4 gap-6">
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Deadline</p>
                      <div className="flex items-center gap-2 font-medium">
                        <Calendar className="w-4 h-4 text-orange-500" />
                        Dec 15, 2024
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</p>
                      <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200 border-none">
                        In Progress
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Tuition</p>
                      <p className="font-medium">{uni.avgTuition}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Chance</p>
                      <Badge variant={uni.acceptanceDifficulty === 'Safe' ? 'default' : 'secondary'}>
                        {uni.acceptanceDifficulty}
                      </Badge>
                    </div>
                  </div>

                  <div className="mt-6 pt-6 border-t border-border">
                    <h4 className="font-bold mb-4 flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      Application Checklist
                    </h4>
                    <div className="grid md:grid-cols-2 gap-3">
                      {['Statement of Purpose', 'Letter of Recommendation (2)', 'Transcripts', 'IELTS Score Report'].map((item, i) => (
                        <div key={i} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card hover:bg-muted/50 transition-colors cursor-pointer group">
                          <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30 group-hover:border-primary transition-colors" />
                          <span className="text-sm font-medium">{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

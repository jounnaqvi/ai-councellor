import { useQuery } from "@tanstack/react-query";
import { Sidebar } from "@/components/layout-sidebar";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { useTasks, useUpdateTask } from "@/hooks/use-tasks";
import { useShortlist } from "@/hooks/use-universities";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  Trophy,
  CheckCircle2,
  Circle,
  ArrowRight,
  BookOpen,
  Calendar,
  AlertCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { data: tasks } = useTasks();
  const { data: shortlist } = useShortlist();
  const updateTask = useUpdateTask();

  // Calculate profile strength
  let strength = 20; // Base
  if (profile?.educationLevel) strength += 20;
  if (profile?.ieltsStatus === 'Done') strength += 20;
  if (profile?.sopStatus === 'Ready') strength += 20;
  if (shortlist && shortlist.length > 0) strength += 20;

  const pendingTasks = tasks?.filter(t => t.status === 'pending') || [];

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className="flex-1 ml-64 p-8">
        <header className="mb-8">
          <h1 className="text-3xl font-display font-bold">Welcome back, {user?.username} 👋</h1>
          <p className="text-muted-foreground mt-2">Here's what's happening with your applications today.</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Profile Strength Card */}
          <Card className="border-none shadow-lg bg-gradient-to-br from-indigo-500 to-purple-600 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10" />
            <CardContent className="p-6 relative z-10">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-bold text-lg">Profile Strength</h3>
                  <p className="text-white/80 text-sm">You're doing great!</p>
                </div>
                <div className="p-2 bg-white/20 rounded-lg">
                  <Trophy className="w-6 h-6" />
                </div>
              </div>
              <div className="text-4xl font-bold font-display mb-2">{strength}%</div>
              <Progress value={strength} className="h-2 bg-white/20" indicatorClassName="bg-white" />
            </CardContent>
          </Card>

          {/* Shortlist Summary */}
          <Card>
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-bold text-lg">Shortlisted</h3>
                  <p className="text-muted-foreground text-sm">Universities</p>
                </div>
                <div className="p-2 bg-blue-100 text-blue-600 rounded-lg dark:bg-blue-900/30">
                  <BookOpen className="w-6 h-6" />
                </div>
              </div>
              <div className="text-4xl font-bold font-display">{shortlist?.length || 0}</div>
            </CardContent>
          </Card>

          {/* Deadlines Card */}
          <Card>
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-bold text-lg">Next Intake</h3>
                  <p className="text-muted-foreground text-sm">{profile?.targetIntake || "Not set"}</p>
                </div>
                <div className="p-2 bg-orange-100 text-orange-600 rounded-lg dark:bg-orange-900/30">
                  <Calendar className="w-6 h-6" />
                </div>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <AlertCircle className="w-4 h-4 text-orange-500" />
                <span className="text-sm font-medium">Applications open soon</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Tasks Column */}
          <div className="lg:col-span-2 space-y-6">
            <h2 className="text-xl font-bold font-display">Recommended Next Steps</h2>
            <div className="space-y-4">
              {pendingTasks.length === 0 ? (
                <Card className="p-8 text-center text-muted-foreground">
                  <p>No pending tasks! Enjoy your day 🎉</p>
                </Card>
              ) : (
                pendingTasks.map((task) => (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Card className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4 flex items-center gap-4">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="shrink-0 rounded-full h-8 w-8 border border-muted hover:bg-green-50 hover:text-green-600 hover:border-green-200"
                          onClick={() => updateTask.mutate({ id: task.id, status: 'completed' })}
                        >
                          <Circle className="w-5 h-5" />
                        </Button>
                        <div className="flex-1">
                          <h4 className="font-medium">{task.title}</h4>
                          {task.description && (
                            <p className="text-sm text-muted-foreground">{task.description}</p>
                          )}
                        </div>
                        {task.isAiGenerated && (
                          <span className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded-full font-medium">
                            AI Suggested
                          </span>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))
              )}
            </div>
          </div>

          {/* Quick Actions / Tips */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold font-display">Quick Actions</h2>
            <Card>
              <CardContent className="p-0">
                <Button variant="ghost" className="w-full justify-between p-4 h-auto rounded-none border-b border-border hover:bg-muted/50">
                  <span className="font-medium">Explore Universities</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Button variant="ghost" className="w-full justify-between p-4 h-auto rounded-none border-b border-border hover:bg-muted/50">
                  <span className="font-medium">Take Mock IELTS</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Button variant="ghost" className="w-full justify-between p-4 h-auto hover:bg-muted/50">
                  <span className="font-medium">Review SOP Draft</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-blue-50 dark:bg-blue-950 border-blue-100 dark:border-blue-900">
              <CardContent className="p-6">
                <h3 className="font-bold text-blue-900 dark:text-blue-100 mb-2">Did you know?</h3>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  Applying to universities in the Early Action round can increase your acceptance chances by up to 15%.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

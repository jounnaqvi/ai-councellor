import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProfileSchema } from "@shared/schema";
import { useUpdateProfile } from "@/hooks/use-profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Check, ChevronRight, ChevronLeft, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: "academic", title: "Academic Background", description: "Tell us about your education" },
  { id: "goals", title: "Study Goals", description: "What do you want to pursue?" },
  { id: "preferences", title: "Preferences", description: "Budget and location" },
  { id: "readiness", title: "Readiness", description: "Exam status" },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [, setLocation] = useLocation();
  const updateProfile = useUpdateProfile();
  
  const form = useForm({
    resolver: zodResolver(insertProfileSchema.partial()),
    defaultValues: {
      educationLevel: "",
      major: "",
      gpa: "",
      graduationYear: "",
      intendedDegree: "",
      fieldOfStudy: "",
      targetIntake: "",
      budgetRange: "",
      ieltsStatus: "Not Started",
      greStatus: "Not Started",
    }
  });

  const handleNext = async () => {
    if (step === STEPS.length - 1) {
      // Submit form
      const data = form.getValues();
      await updateProfile.mutateAsync(data);
      setLocation("/dashboard");
    } else {
      setStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    setStep(prev => Math.max(0, prev - 1));
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        {/* Progress Bar */}
        <div className="mb-12">
          <div className="flex justify-between mb-4">
            {STEPS.map((s, i) => (
              <div key={s.id} className="flex flex-col items-center gap-2 relative z-10 w-32">
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 border-2",
                  step >= i 
                    ? "bg-primary border-primary text-primary-foreground" 
                    : "bg-background border-muted text-muted-foreground"
                )}>
                  {step > i ? <Check className="w-5 h-5" /> : i + 1}
                </div>
                <span className={cn(
                  "text-xs font-medium text-center",
                  step >= i ? "text-primary" : "text-muted-foreground"
                )}>{s.title}</span>
              </div>
            ))}
            {/* Connecting Line */}
            <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[calc(100%-8rem)] max-w-[36rem] h-0.5 bg-muted -z-0">
              <div 
                className="h-full bg-primary transition-all duration-500 ease-in-out"
                style={{ width: `${(step / (STEPS.length - 1)) * 100}%` }}
              />
            </div>
          </div>
        </div>

        <Card className="p-8 shadow-xl border-border/50 backdrop-blur-sm bg-white/80 dark:bg-card/80">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -20, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              <div className="space-y-2">
                <h2 className="text-2xl font-display font-bold">{STEPS[step].title}</h2>
                <p className="text-muted-foreground">{STEPS[step].description}</p>
              </div>

              {step === 0 && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Education Level</label>
                    <Select onValueChange={(v) => form.setValue("educationLevel", v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="High School">High School</SelectItem>
                        <SelectItem value="Undergraduate">Undergraduate</SelectItem>
                        <SelectItem value="Postgraduate">Postgraduate</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">GPA / Grade</label>
                    <Input {...form.register("gpa")} placeholder="e.g. 3.8 or 85%" />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">Major / Stream</label>
                    <Input {...form.register("major")} placeholder="e.g. Computer Science" />
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Intended Degree</label>
                    <Select onValueChange={(v) => form.setValue("intendedDegree", v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select degree" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Bachelors">Bachelor's</SelectItem>
                        <SelectItem value="Masters">Master's</SelectItem>
                        <SelectItem value="PhD">PhD</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Field of Study</label>
                    <Input {...form.register("fieldOfStudy")} placeholder="e.g. Data Science" />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">Target Intake</label>
                    <Select onValueChange={(v) => form.setValue("targetIntake", v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select intake" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Fall 2024">Fall 2024</SelectItem>
                        <SelectItem value="Spring 2025">Spring 2025</SelectItem>
                        <SelectItem value="Fall 2025">Fall 2025</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="grid gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Budget Range (Per Year)</label>
                    <Select onValueChange={(v) => form.setValue("budgetRange", v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select budget" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="<20k">Less than $20k</SelectItem>
                        <SelectItem value="20k-40k">$20k - $40k</SelectItem>
                        <SelectItem value="40k-60k">$40k - $60k</SelectItem>
                        <SelectItem value="60k+">$60k+</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">IELTS / TOEFL Status</label>
                    <Select onValueChange={(v) => form.setValue("ieltsStatus", v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Not Started">Not Started</SelectItem>
                        <SelectItem value="Preparing">Preparing</SelectItem>
                        <SelectItem value="Booked">Exam Booked</SelectItem>
                        <SelectItem value="Done">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">GRE / GMAT Status</label>
                    <Select onValueChange={(v) => form.setValue("greStatus", v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Not Started">Not Started</SelectItem>
                        <SelectItem value="Preparing">Preparing</SelectItem>
                        <SelectItem value="Booked">Exam Booked</SelectItem>
                        <SelectItem value="Done">Completed</SelectItem>
                        <SelectItem value="Waived">Waived/Not Required</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="flex justify-between mt-8 pt-6 border-t border-border">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={step === 0}
              className="gap-2"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </Button>
            <Button
              onClick={handleNext}
              disabled={updateProfile.isPending}
              className="gap-2"
            >
              {updateProfile.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {step === STEPS.length - 1 ? "Complete Profile" : "Next Step"}
              {step !== STEPS.length - 1 && <ChevronRight className="w-4 h-4" />}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

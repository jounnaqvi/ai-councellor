import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertProfile, type Profile } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { api as apiRoutes } from "@shared/routes";

export function useProfile() {
  return useQuery<Profile>({
    queryKey: [apiRoutes.profile.get.path],
    queryFn: async () => {
      const res = await fetch(apiRoutes.profile.get.path);
      if (!res.ok) throw new Error("Failed to fetch profile");
      return res.json();
    },
    retry: false,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (updates: Partial<InsertProfile>) => {
      const res = await apiRequest(
        apiRoutes.profile.update.method,
        apiRoutes.profile.update.path,
        updates
      );
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [apiRoutes.profile.get.path] });
      toast({
        title: "Profile updated",
        description: "Your changes have been saved successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

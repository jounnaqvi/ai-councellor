import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { University, Shortlist, LockedUniversity } from "@shared/schema";

export function useUniversities(filters?: { country?: string; difficulty?: string }) {
  return useQuery<University[]>({
    queryKey: [api.universities.list.path, filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.country) params.append("country", filters.country);
      if (filters?.difficulty) params.append("difficulty", filters.difficulty);
      
      const res = await fetch(`${api.universities.list.path}?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch universities");
      return res.json();
    },
  });
}

export function useShortlist() {
  return useQuery<University[]>({
    queryKey: [api.shortlist.list.path],
    queryFn: async () => {
      const res = await fetch(api.shortlist.list.path);
      if (!res.ok) throw new Error("Failed to fetch shortlist");
      return res.json();
    },
  });
}

export function useAddToShortlist() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (universityId: number) => {
      const res = await apiRequest(
        api.shortlist.add.method,
        api.shortlist.add.path,
        { universityId }
      );
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.shortlist.list.path] });
      toast({
        title: "Added to shortlist",
        description: "University has been added to your shortlist.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to add",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useRemoveFromShortlist() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.shortlist.remove.path, { id });
      const res = await apiRequest(api.shortlist.remove.method, url);
      if (!res.ok) throw new Error("Failed to remove");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.shortlist.list.path] });
      toast({
        title: "Removed from shortlist",
        description: "University has been removed from your shortlist.",
      });
    },
  });
}

export function useLockedUniversities() {
  return useQuery<University[]>({
    queryKey: [api.locked.get.path],
    queryFn: async () => {
      const res = await fetch(api.locked.get.path);
      if (!res.ok) throw new Error("Failed to fetch locked universities");
      return res.json();
    },
  });
}

export function useLockUniversity() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (universityId: number) => {
      const res = await apiRequest(
        api.locked.add.method,
        api.locked.add.path,
        { universityId }
      );
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.locked.get.path] });
      toast({
        title: "University locked!",
        description: "You can now start your application process.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to lock",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

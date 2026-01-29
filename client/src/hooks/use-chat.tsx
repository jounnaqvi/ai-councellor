import { useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { apiRequest } from "@/lib/queryClient";

export function useChat() {
  return useMutation({
    mutationFn: async (message: string) => {
      const res = await apiRequest(
        api.chat.send.method,
        api.chat.send.path,
        { message }
      );
      return res.json();
    },
  });
}

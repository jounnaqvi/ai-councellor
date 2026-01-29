import { useState, useRef, useEffect } from "react";
import { Sidebar } from "@/components/layout-sidebar";
import { useChat } from "@/hooks/use-chat";
import { useAddToShortlist } from "@/hooks/use-universities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Send, Bot, User, Loader2, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actions?: any[];
};

export default function AICounsellor() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Hi! I'm your AI study abroad counsellor. I can help you find universities, review your profile, or answer questions about visas and scholarships. How can I help you today?"
    }
  ]);
  const [input, setInput] = useState("");
  const chatMutation = useChat();
  const addToShortlist = useAddToShortlist();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage: Message = { id: Date.now().toString(), role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput("");

    chatMutation.mutate(input, {
      onSuccess: (data) => {
        setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data.message,
          actions: data.actions
        }]);
      }
    });
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col h-full">
        <header className="px-8 py-6 border-b border-border bg-card">
          <h1 className="text-2xl font-display font-bold flex items-center gap-3">
            <Bot className="w-8 h-8 text-primary" />
            AI Counsellor
          </h1>
        </header>

        <div className="flex-1 overflow-y-auto p-8 space-y-6">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                "flex gap-4 max-w-3xl",
                msg.role === 'user' ? "ml-auto flex-row-reverse" : ""
              )}
            >
              <div className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                msg.role === 'assistant' ? "bg-primary/10 text-primary" : "bg-muted text-foreground"
              )}>
                {msg.role === 'assistant' ? <Bot className="w-6 h-6" /> : <User className="w-6 h-6" />}
              </div>
              
              <div className="space-y-3">
                <div className={cn(
                  "p-4 rounded-2xl text-sm leading-relaxed shadow-sm",
                  msg.role === 'user' 
                    ? "bg-primary text-primary-foreground rounded-tr-sm" 
                    : "bg-card border border-border rounded-tl-sm"
                )}>
                  {msg.content}
                </div>

                {/* Actions (e.g. University Cards) */}
                {msg.actions && msg.actions.map((action: any, i: number) => (
                  <Card key={i} className="p-4 border-primary/20 bg-primary/5 w-80">
                    <h4 className="font-bold text-foreground mb-1">{action.name}</h4>
                    <p className="text-xs text-muted-foreground mb-3">{action.location}</p>
                    <Button 
                      size="sm" 
                      className="w-full gap-2"
                      onClick={() => addToShortlist.mutate(action.id)}
                    >
                      <Plus className="w-4 h-4" /> Add to Shortlist
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          ))}
          
          {chatMutation.isPending && (
            <div className="flex gap-4 max-w-3xl">
              <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Bot className="w-6 h-6" />
              </div>
              <div className="bg-card border border-border p-4 rounded-2xl rounded-tl-sm flex items-center gap-2">
                <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-6 bg-card border-t border-border">
          <form onSubmit={handleSubmit} className="flex gap-4 max-w-4xl mx-auto">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about universities, courses, or application requirements..."
              className="h-12 rounded-xl shadow-sm border-2 focus-visible:ring-0 focus-visible:border-primary"
              disabled={chatMutation.isPending}
            />
            <Button 
              type="submit" 
              size="icon" 
              className="h-12 w-12 rounded-xl shrink-0"
              disabled={chatMutation.isPending || !input.trim()}
            >
              {chatMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

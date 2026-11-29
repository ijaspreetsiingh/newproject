import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bot, MessageCircle, Send, Sparkles, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type Role = "user" | "assistant";

type ChatMessage = {
  id: number;
  role: Role;
  content: string;
  time: string;
};

const SUGGESTIONS = [
  "How many leads are pending follow-up?",
  "Show today's meetings",
  "Create a quotation for Manali",
  "Which invoices are overdue?",
  "Summarize team performance",
];

function now() {
  return new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function aiReply(input: string): string {
  const q = input.toLowerCase();
  if (q.includes("lead") && (q.includes("follow") || q.includes("pending"))) {
    return "You have 4 overdue follow-ups and 6 leads in 'Call Back' status. Top priority: Tushar Mohan (Manali) and Rahul Sharma (Acme Corp). Want me to draft follow-up messages?";
  }
  if (q.includes("meeting")) {
    return "Today you have 3 meetings: 10:30 AM Manali package discussion (Office), 2:00 PM Goa itinerary review (Video), 4:30 PM payment collection (Client place). Shall I send reminders?";
  }
  if (q.includes("quotation") || q.includes("quote")) {
    return "I can pre-fill a quotation from the Manali Snow Escape 5N/6D package (₹32,000/pax, 25% margin). Open Quotations → New Quotation and select package PKG-1001. Need GST invoice too?";
  }
  if (q.includes("invoice") && q.includes("overdue")) {
    return "3 invoices are overdue: INV-0010 (₹1,85,000, Kashmir), INV-0012 (₹1,48,500, Manali) and 1 more. Total outstanding ₹4,40,000. Want me to send payment reminders on WhatsApp?";
  }
  if (q.includes("team") || q.includes("performance")) {
    return "Top performer this month: Pooja Mehta (7 leads, 6 bookings, ₹8.9L revenue). Team conversion rate is 34%. 2 reps need attention: Arjun Malhotra (inactive) and Rohit Yadav (prospect).";
  }
  if (q.includes("booking") || q.includes("trip")) {
    return "5 active bookings this week: 2 departures in next 7 days (Manali, Goa). Live Operations shows 1 on-trip tour. Need the manifest or voucher list?";
  }
  if (q.includes("contact") || q.includes("customer")) {
    return "You have 12 contacts across 9 companies. 2 birthdays this week (Pooja Mehta, Priya Verma). 2 contacts have no company linked. Want a birthday wish campaign?";
  }
  if (q.includes("package")) {
    return "5 tour packages active: Manali Snow Escape, Goa Honeymoon, Kashmir Group, Dubai Luxury (draft), Kerala Backwaters. Avg margin 25%. Publish Dubai Luxury to web?";
  }
  if (q.includes("hello") || q.includes("hi") || q.includes("hey")) {
    return "Namaste! 👋 I'm your travl.js AI assistant. Ask me about leads, bookings, invoices, quotations, contacts, packages or team performance.";
  }
  if (q.includes("help")) {
    return "I can help with: lead follow-ups, meeting reminders, quotation drafting, invoice reminders, contact birthdays, package suggestions, and team analytics. Just ask!";
  }
  return "I understand you're asking about \"" + input.slice(0, 60) + "\". I'm still learning — try asking about leads, bookings, invoices, quotations, contacts, packages or team performance, or open the relevant page from the sidebar.";
}

export function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 1, role: "assistant", content: "Namaste! 👋 I'm your travl.js AI assistant. How can I help you today?", time: now() },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing, open]);

  const send = (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg) return;
    const userMsg: ChatMessage = { id: Date.now(), role: "user", content: msg, time: now() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setTyping(true);
    setTimeout(() => {
      const reply: ChatMessage = { id: Date.now() + 1, role: "assistant", content: aiReply(msg), time: now() };
      setMessages((prev) => [...prev, reply]);
      setTyping(false);
    }, 900);
  };

  const clear = () => {
    setMessages([{ id: Date.now(), role: "assistant", content: "Chat cleared. How can I help you?", time: now() }]);
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition hover:scale-105",
          open && "rotate-90",
        )}
        aria-label="Open AI chat"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-24 right-5 z-50 flex w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b bg-primary px-4 py-3 text-primary-foreground">
            <div className="flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-primary-foreground/20">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold">travl.js AI Assistant</p>
                <p className="text-[11px] opacity-80">Always here to help</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={clear} className="rounded p-1 hover:bg-primary-foreground/20" aria-label="Clear chat">
                <Trash2 className="h-4 w-4" />
              </button>
              <button onClick={() => setOpen(false)} className="rounded p-1 hover:bg-primary-foreground/20" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="h-80 space-y-3 overflow-y-auto bg-muted/30 p-4">
            {messages.map((m) => (
              <div key={m.id} className={cn("flex gap-2", m.role === "user" ? "justify-end" : "justify-start")}>
                {m.role === "assistant" && (
                  <div className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[78%] rounded-2xl px-3 py-2 text-sm",
                    m.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-card text-foreground border",
                  )}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  <p className={cn("mt-1 text-[10px] opacity-60", m.role === "user" ? "text-right" : "text-left")}>{m.time}</p>
                </div>
              </div>
            ))}
            {typing && (
              <div className="flex items-center gap-2">
                <div className="grid h-7 w-7 place-items-center rounded-full bg-primary/10 text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                </div>
                <div className="rounded-2xl border bg-card px-3 py-2">
                  <div className="flex gap-1">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:0ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:150ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:300ms]" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Suggestions */}
          {messages.length <= 2 && (
            <div className="flex flex-wrap gap-1.5 border-t bg-card p-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-full border bg-muted/40 px-2.5 py-1 text-xs hover:bg-accent"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="flex items-center gap-2 border-t bg-card p-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Ask anything…"
              className="h-9 flex-1 rounded-lg border bg-muted/40 px-3 text-sm outline-none focus:ring-2 focus:ring-ring/30"
            />
            <Button size="sm" onClick={() => send()} disabled={!input.trim() || typing}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

export default Chatbot;

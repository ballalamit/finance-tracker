import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Loader2, Sparkles, Plus, Trash2, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/axios';
import { useSelector } from 'react-redux';
import type { RootState } from '@/store';

interface Message {
  role: 'user' | 'ai';
  text: string;
}

interface Session {
  _id: string;
  title: string;
  messages: Message[];
  updatedAt: string;
}

const SUGGESTIONS = [
  'How much did I spend this month?',
  'What are my top expenses?',
  'Do I have recurring payments?',
  'How can I save more?',
];

function formatMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code class="rounded bg-background/50 px-1 py-0.5 text-xs font-mono">$1</code>')
    .replace(/^[\s]*[-*•]\s+(.+)$/gm, '<div class="flex gap-2 ml-1"><span class="text-primary shrink-0">•</span><span>$1</span></div>')
    .replace(/^(\d+)\.\s+(.+)$/gm, '<div class="flex gap-2 ml-1"><span class="text-primary font-medium shrink-0">$1.</span><span>$2</span></div>');
}

export function AIChatWidget() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'sessions' | 'chat'>('sessions');
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSession, setActiveSession] = useState<Session | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const token = useSelector((state: RootState) => state.auth.token);

  const api = { get: (url: string) => apiClient.get(url, { headers: { Authorization: `Bearer ${token}` } }), post: (url: string, data?: any) => apiClient.post(url, data, { headers: { Authorization: `Bearer ${token}` } }), delete: (url: string) => apiClient.delete(url, { headers: { Authorization: `Bearer ${token}` } }) };

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [activeSession?.messages]);

  useEffect(() => {
    if (open && view === 'chat' && inputRef.current) inputRef.current.focus();
  }, [open, view]);

  const fetchSessions = async () => {
    setLoadingSessions(true);
    try {
      const res = await api.get('/chat/sessions');
      setSessions(res.data.data);
    } catch {}
    setLoadingSessions(false);
  };

  const handleOpen = () => {
    setOpen(true);
    fetchSessions();
    setView('sessions');
  };

  const createSession = async () => {
    try {
      const res = await api.post('/chat/sessions');
      const newSession = res.data.data;
      setSessions(prev => [newSession, ...prev].slice(0, 3));
      setActiveSession({ ...newSession, messages: [] });
      setView('chat');
    } catch {}
  };

  const openSession = (session: Session) => {
    setActiveSession(session);
    setView('chat');
  };

  const deleteSession = async (id: string) => {
    try {
      await api.delete(`/chat/sessions/${id}`);
      setSessions(prev => prev.filter(s => s._id !== id));
      if (activeSession?._id === id) { setActiveSession(null); setView('sessions'); }
    } catch {}
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading || !activeSession) return;
    const userMsg: Message = { role: 'user', text: text.trim() };

    // Update title locally on first message
    const isFirst = activeSession.messages.length === 0;
    const newTitle = isFirst ? (text.trim().length > 40 ? text.trim().substring(0, 40) + '...' : text.trim()) : activeSession.title;

    setActiveSession(prev => prev ? { ...prev, title: newTitle, messages: [...prev.messages, userMsg] } : prev);
    setSessions(prev => prev.map(s => s._id === activeSession._id ? { ...s, title: newTitle } : s));
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/chat', { question: text.trim(), sessionId: activeSession._id });
      const aiMsg: Message = { role: 'ai', text: res.data.data.answer };
      setActiveSession(prev => prev ? { ...prev, messages: [...prev.messages, aiMsg] } : prev);
    } catch {
      setActiveSession(prev => prev ? { ...prev, messages: [...prev.messages, { role: 'ai', text: 'Sorry, something went wrong. Try again.' }] } : prev);
    }
    setLoading(false);
  };

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); sendMessage(input); };

  return (
    <>
      {/* Floating Button - Highlighted */}
      <AnimatePresence>
        {!open && (
          <motion.div
            initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
            className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50"
          >
            {/* Pulse ring */}
            <span className="absolute inset-0 rounded-full bg-primary/30 animate-ping" />
            <button
              onClick={handleOpen}
              className="relative flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-violet-500 text-primary-foreground pl-4 pr-5 py-3 shadow-lg hover:shadow-xl hover:scale-105 transition-all"
            >
              <Sparkles className="h-4 w-4" />
              <span className="text-sm font-medium">Ask AI</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[380px] h-[500px] max-h-[70vh] flex flex-col rounded-2xl border bg-card shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b bg-primary/5">
              <div className="flex items-center gap-2">
                {view === 'chat' && (
                  <button onClick={() => { setView('sessions'); fetchSessions(); }} className="rounded-lg p-1 hover:bg-muted mr-1">
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                )}
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{view === 'chat' ? 'AI Chat' : 'Chat Sessions'}</p>
                  <p className="text-[10px] text-muted-foreground">{view === 'chat' ? 'Ask about your finances' : 'Max 3 sessions'}</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 hover:bg-muted">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Sessions List */}
            {view === 'sessions' && (
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                <Button onClick={createSession} size="sm" className="w-full gap-2 mb-2">
                  <Plus className="h-3.5 w-3.5" /> New Chat
                </Button>
                {loadingSessions ? (
                  <p className="text-xs text-muted-foreground text-center py-4">Loading...</p>
                ) : sessions.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-4">No chat sessions yet. Start a new one!</p>
                ) : (
                  sessions.map(s => (
                    <div key={s._id} className="flex items-center gap-2 rounded-lg border p-3 hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => openSession(s)}>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{s.title}</p>
                        <p className="text-[10px] text-muted-foreground">{s.messages?.length || 0} messages • {new Date(s.updatedAt).toLocaleDateString('en-IN')}</p>
                      </div>
                      <button onClick={e => { e.stopPropagation(); deleteSession(s._id); }} className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Chat View */}
            {view === 'chat' && activeSession && (
              <>
                <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
                  {activeSession.messages.length === 0 && (
                    <div className="space-y-3">
                      <p className="text-xs text-muted-foreground text-center">Ask me anything about your spending</p>
                      <div className="space-y-2">
                        {SUGGESTIONS.map(s => (
                          <button key={s} onClick={() => sendMessage(s)} className="w-full text-left rounded-lg border px-3 py-2 text-xs hover:bg-muted transition-colors">
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeSession.messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                        msg.role === 'user' ? 'bg-primary text-primary-foreground rounded-br-md' : 'bg-muted rounded-bl-md'
                      }`}>
                        <div className="whitespace-pre-wrap leading-relaxed [&_strong]:font-semibold" dangerouslySetInnerHTML={{ __html: formatMarkdown(msg.text) }} />
                      </div>
                    </div>
                  ))}

                  {loading && (
                    <div className="flex justify-start">
                      <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: '0ms' }} />
                          <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: '150ms' }} />
                          <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <form onSubmit={handleSubmit} className="border-t p-3 flex items-center gap-2">
                  <input
                    ref={inputRef}
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="Ask about your spending..."
                    className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    disabled={loading}
                  />
                  <Button type="submit" size="icon" disabled={!input.trim() || loading} className="shrink-0 h-9 w-9 rounded-lg">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </Button>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

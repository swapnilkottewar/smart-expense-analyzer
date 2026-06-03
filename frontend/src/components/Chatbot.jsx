import { useEffect, useRef, useState } from "react";
import { getStoredUserId } from "../services/api";

const CHAT_API_URL = `${process.env.REACT_APP_API_URL || "http://127.0.0.1:5000"}/api/chat`;

const suggestedPrompts = [
  "Where am I spending most?",
  "How can I save money?",
  "Show spending trend",
  "What is my total expense?",
];

function createId() {
  return crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
}

function Chatbot() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      text: "Hi. I can analyze your expenses, spot patterns, and suggest ways to save money.",
    },
  ]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(nextMessage) {
    const message = (nextMessage || input).trim();
    if (!message || loading) return;

    const userMessage = {
      id: createId(),
      role: "user",
      text: message,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const userId = getStoredUserId();
      const response = await fetch(CHAT_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(userId ? { "X-User-Id": userId } : {}),
        },
        body: JSON.stringify({
          message,
          user_id: userId,
        }),
      });

      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error("Invalid server response");
      }

      if (!response.ok) {
        throw new Error(data?.reply || "Chat request failed");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: createId(),
          role: "assistant",
          text: data.reply || "I couldn't understand that.",
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: createId(),
          role: "assistant",
          text: error.message || "Something went wrong.",
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendMessage();
  }

  return (
    <section className="flex h-[calc(100vh-8rem)] flex-col rounded-lg border bg-white shadow-sm dark:bg-gray-900">
      <header className="border-b px-5 py-4">
        <p className="text-xs font-semibold text-emerald-500">
          AI FINANCIAL ASSISTANT
        </p>
        <h1 className="text-2xl font-semibold">Expense Chat</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}
        {loading && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t px-4 py-3 bg-gray-50 dark:bg-gray-800">
        <div className="flex gap-2 overflow-x-auto">
          {suggestedPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendMessage(prompt)}
              disabled={loading}
              className="rounded-full border px-3 py-1 text-xs hover:bg-gray-200 dark:hover:bg-gray-700"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-3 border-t p-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your expenses..."
          className="flex-1 rounded-lg border px-4 py-2"
        />

        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-emerald-600 text-white px-5 py-2 rounded-lg"
        >
          {loading ? "Sending..." : "Send"}
        </button>
      </form>
    </section>
  );
}

function MessageBubble({ message }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[70%] px-4 py-2 rounded-lg ${
          isUser
            ? "bg-emerald-600 text-white"
            : message.error
            ? "bg-red-200 text-red-800"
            : "bg-gray-200 dark:bg-gray-700 dark:text-white"
        }`}
      >
        {message.text}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="bg-gray-200 px-4 py-2 rounded-lg dark:bg-gray-700">
        Typing...
      </div>
    </div>
  );
}

export default Chatbot;

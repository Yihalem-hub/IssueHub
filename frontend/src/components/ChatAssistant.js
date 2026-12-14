import React, { useEffect, useRef, useState } from "react";
import { FaCommentDots, FaTimes, FaPaperPlane } from "react-icons/fa";
import { streamChat } from "../api";
import { useMeta } from "../hooks/useMeta";
import Markdown from "./Markdown";

const GREETING = { role: "assistant", content: "Hi! I can help you figure out which department handles your problem, or how to describe it clearly. What's going on?" };

const ChatAssistant = () => {
  const { meta } = useMeta();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([GREETING]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const abortRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => endRef.current?.scrollIntoView({ block: "end" }), [messages, open]);
  useEffect(() => () => abortRef.current?.abort(), []);

  if (!meta?.aiEnabled) return null;

  const send = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    const history = [...messages, { role: "user", content: text }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;
    const append = (chunk) =>
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = { role: "assistant", content: copy[copy.length - 1].content + chunk };
        return copy;
      });
    try {
      // The greeting is UI-only; the API conversation must start with the user.
      await streamChat(history.filter((m) => m !== GREETING), append, controller.signal);
    } catch (err) {
      if (err.name !== "AbortError") append(`\n\n_${err.message}_`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`chat ${open ? "open" : ""}`}>
      {open && (
        <div className="chat-panel" role="dialog" aria-label="IssueHub assistant">
          <div className="chat-head">
            <strong>IssueHub assistant</strong>
            <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Close assistant"><FaTimes /></button>
          </div>
          <div className="chat-messages">
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role}`}>
                {m.content ? <Markdown text={m.content} /> : <span className="typing">…</span>}
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <form className="chat-input" onSubmit={send}>
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask a question…" maxLength={2000} aria-label="Message" />
            <button className="btn btn-primary" disabled={busy || !input.trim()} aria-label="Send"><FaPaperPlane /></button>
          </form>
          <p className="chat-note">AI answers can be wrong. For emergencies contact campus security.</p>
        </div>
      )}
      <button className="chat-fab" onClick={() => setOpen((o) => !o)} aria-label={open ? "Close assistant" : "Open assistant"}>
        {open ? <FaTimes /> : <FaCommentDots />}
      </button>
    </div>
  );
};

export default ChatAssistant;

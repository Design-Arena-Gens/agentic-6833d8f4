"use client";

import { useEffect, useMemo, useState } from "react";

type MessageKind = "email" | "sms";

type MessageRow = {
  id: number;
  kind: MessageKind;
  recipient: string;
  subject: string | null;
  body: string;
  send_status: "pending" | "sent" | "failed";
  error: string | null;
  created_at: string;
};

type ApiState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; detail: string }
  | { status: "error"; detail: string };

const initialHistory: MessageRow[] = [];

export default function Home() {
  const [kind, setKind] = useState<MessageKind>("email");
  const [recipient, setRecipient] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [apiState, setApiState] = useState<ApiState>({ status: "idle" });
  const [history, setHistory] = useState<MessageRow[]>(initialHistory);
  const [historySource, setHistorySource] = useState("loading");

  const primaryActionLabel = useMemo(
    () => (kind === "email" ? "Send Email" : "Send SMS"),
    [kind]
  );

  const loadHistory = async () => {
    try {
      const response = await fetch("/api/messages");
      const data = await response.json();
      if (response.ok) {
        setHistory(data.messages ?? []);
        setHistorySource(data.source ?? "unknown");
      } else {
        throw new Error(data?.error ?? "Failed to load history");
      }
    } catch (error) {
      console.error(error);
      setHistorySource("error");
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const resetForm = () => {
    setRecipient("");
    setSubject("");
    setBody("");
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setApiState({ status: "loading" });

    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          recipient,
          subject: kind === "email" ? subject : undefined,
          body,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.detail ?? data?.error ?? "Failed to send");
      }

      setApiState({ status: "success", detail: data?.detail ?? "Sent" });
      resetForm();
      await loadHistory();
    } catch (error) {
      const detail =
        error instanceof Error ? error.message : "Unexpected error occurred";
      setApiState({ status: "error", detail });
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-12 bg-white px-6 py-12 font-sans text-zinc-900 sm:px-12 lg:px-16">
      <header className="space-y-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">
          Messaging Bridge
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Send email or SMS directly from your MySQL-backed queue
        </h1>
        <p className="max-w-3xl text-lg text-zinc-600">
          Compose a message, choose the delivery channel, and this app will log
          the request in MySQL (or fall back to an in-memory queue) before
          dispatching through email or Twilio SMS. Perfect for prototyping
          transactional messaging flows.
        </p>
      </header>

      <section className="grid gap-10 lg:grid-cols-[1.4fr,1fr]">
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm"
        >
          <div>
            <h2 className="text-xl font-semibold text-zinc-900">
              Message composer
            </h2>
            <p className="text-sm text-zinc-500">
              Configure your message and submit to trigger delivery. Email
              subject is only required for email.
            </p>
          </div>

          <fieldset className="flex gap-3">
            {(["email", "sms"] as MessageKind[]).map((option) => (
              <label
                key={option}
                className={`flex flex-1 cursor-pointer items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium transition ${
                  kind === option
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                    : "border-zinc-200 hover:border-zinc-300"
                }`}
              >
                <span className="capitalize">{option}</span>
                <input
                  type="radio"
                  name="kind"
                  value={option}
                  checked={kind === option}
                  onChange={() => setKind(option)}
                  className="sr-only"
                />
              </label>
            ))}
          </fieldset>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-zinc-700">
              {kind === "email" ? "Recipient email" : "Recipient phone"}
            </label>
            <input
              value={recipient}
              onChange={(event) => setRecipient(event.target.value)}
              placeholder={
                kind === "email" ? "user@example.com" : "+15551234567"
              }
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              required
            />
            <p className="text-xs text-zinc-500">
              {kind === "email"
                ? "Must be a valid email address."
                : "International format starting with country code, e.g. +15551234567"}
            </p>
          </div>

          {kind === "email" && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-zinc-700">
                Subject
              </label>
              <input
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="Welcome to the platform"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                required={kind === "email"}
              />
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-sm font-medium text-zinc-700">
              Message body
            </label>
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Write a warm welcome message for the new user..."
              rows={6}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              required
            />
          </div>

          <button
            type="submit"
            disabled={apiState.status === "loading"}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-indigo-300"
          >
            {apiState.status === "loading" ? "Sending..." : primaryActionLabel}
          </button>

          {apiState.status === "success" && (
            <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
              {apiState.detail}
            </p>
          )}
          {apiState.status === "error" && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
              {apiState.detail}
            </p>
          )}
        </form>

        <aside className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-zinc-900">
                Recent requests
              </h2>
              <p className="text-sm text-zinc-500">
                Reviewing the latest dispatch attempts pulled directly from{" "}
                {historySource}.
              </p>
            </div>
            <button
              onClick={loadHistory}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
            >
              Refresh
            </button>
          </div>

          <div className="space-y-3">
            {history.length === 0 ? (
              <p className="rounded-lg bg-zinc-100 px-3 py-3 text-sm text-zinc-500">
                Submit your first message to populate the log.
              </p>
            ) : (
              history.map((entry) => (
                <article
                  key={entry.id}
                  className="space-y-2 rounded-lg border border-zinc-200 px-4 py-3 text-sm shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-600">
                      {entry.kind.toUpperCase()}
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        entry.send_status === "sent"
                          ? "text-green-600"
                          : entry.send_status === "failed"
                          ? "text-red-600"
                          : "text-amber-600"
                      }`}
                    >
                      {entry.send_status.toUpperCase()}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-zinc-800">
                      To: {entry.recipient}
                    </p>
                    {entry.subject && (
                      <p className="text-xs uppercase tracking-wide text-zinc-500">
                        Subject: {entry.subject}
                      </p>
                    )}
                    <p className="whitespace-pre-line text-zinc-600">
                      {entry.body}
                    </p>
                  </div>
                  <footer className="flex items-center justify-between text-xs text-zinc-400">
                    <span>
                      {new Date(entry.created_at).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                    {entry.error && (
                      <span className="text-red-500">{entry.error}</span>
                    )}
                  </footer>
                </article>
              ))
            )}
          </div>
        </aside>
      </section>
    </main>
  );
}

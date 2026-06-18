"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import ImageUpload from "@/components/ImageUpload";
import SearchResults from "@/components/SearchResults";
import type { IdentifyResult, MatchMode, Product } from "@shared/types";

type Stage = "idle" | "identifying" | "searching" | "ready" | "creating" | "error";
type InputMode = "photo" | "text";

const MATCH_MODES: { value: MatchMode; label: string; hint: string }[] = [
  { value: "exact", label: "Exact match", hint: "Same brand/model only" },
  { value: "similar_ok", label: "Similar OK", hint: "Functional equivalents welcome" },
  { value: "dupe_hunt", label: "Dupe hunt", hint: "Cheapest lookalikes (Temu-friendly)" },
];

export default function NewWatchPage() {
  const router = useRouter();
  const [inputMode, setInputMode] = useState<InputMode>("photo");
  const [textQuery, setTextQuery] = useState("");
  const [stage, setStage] = useState<Stage>("idle");
  const [identified, setIdentified] = useState<IdentifyResult | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [matchMode, setMatchMode] = useState<MatchMode>("similar_ok");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);

  const searchQuery = identified?.search_query ?? textQuery.trim();

  async function runSearch(query: string, mode: MatchMode) {
    const res = await fetch(
      `/api/search?q=${encodeURIComponent(query)}&matchMode=${mode}&userId=lance`
    );
    if (!res.ok) {
      const { error } = await res.json();
      throw new Error(error ?? "Search failed");
    }
    const data = await res.json();
    setProducts(data.products ?? []);
  }

  async function handleImage(base64: string, mimeType: string) {
    setError(null);
    setProducts([]);
    setIdentified(null);

    try {
      setStage("identifying");
      const identifyRes = await fetch("/api/identify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64, mimeType }),
      });
      if (!identifyRes.ok) {
        const { error } = await identifyRes.json();
        throw new Error(error ?? "Identify failed");
      }
      const result: IdentifyResult = await identifyRes.json();
      setIdentified(result);
      setTitle(result.description.slice(0, 80));
      setStage("searching");
      await runSearch(result.search_query, matchMode);
      setStage("ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStage("error");
    }
  }

  async function handleTextSearch() {
    if (!textQuery.trim()) return;
    setError(null);
    setIdentified(null);
    setProducts([]);
    setTitle(textQuery.trim().slice(0, 80));

    try {
      setStage("searching");
      await runSearch(textQuery.trim(), matchMode);
      setStage("ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
      setStage("error");
    }
  }

  async function handleMatchModeChange(mode: MatchMode) {
    setMatchMode(mode);
    if (!searchQuery || stage !== "ready") return;
    setStage("searching");
    try {
      await runSearch(searchQuery, mode);
      setStage("ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
      setStage("error");
    }
  }

  async function createWatch() {
    if (!searchQuery || !title.trim()) return;
    setStage("creating");
    setError(null);

    try {
      const res = await fetch("/api/watches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: "lance",
          title: title.trim(),
          search_query: searchQuery,
          identify: identified ?? undefined,
          anchor_type: identified ? "visual" : "text",
          match_mode: matchMode,
        }),
      });
      if (!res.ok) {
        const { error } = await res.json();
        throw new Error(error ?? "Create failed");
      }
      const { watch } = await res.json();
      router.push(`/watches/${watch.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
      setStage("error");
    }
  }

  const isLoading = stage === "identifying" || stage === "searching" || stage === "creating";

  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-900 mb-2">New watch</h1>
      <p className="text-slate-600 mb-8">Identify a product, pick your match strictness, then lock listings to track.</p>

      <div className="flex gap-2 mb-6">
        {(["photo", "text"] as InputMode[]).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => setInputMode(mode)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              inputMode === mode ? "bg-indigo-600 text-white" : "bg-white border border-slate-200 text-slate-600"
            }`}
          >
            {mode === "photo" ? "Photo" : "Text query"}
          </button>
        ))}
      </div>

      {inputMode === "photo" ? (
        <div className="max-w-md mb-8">
          <ImageUpload onImage={handleImage} disabled={isLoading} />
        </div>
      ) : (
        <div className="flex gap-2 mb-8 max-w-xl">
          <input
            type="text"
            value={textQuery}
            onChange={(e) => setTextQuery(e.target.value)}
            placeholder="e.g. Anker USB-C cable 6ft braided"
            className="flex-1 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
            disabled={isLoading}
          />
          <button
            type="button"
            onClick={handleTextSearch}
            disabled={isLoading || !textQuery.trim()}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium px-4 py-2.5 rounded-xl text-sm"
          >
            Search
          </button>
        </div>
      )}

      {isLoading && (
        <div className="flex items-center gap-3 text-slate-600 mb-6">
          <div className="w-5 h-5 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
          {stage === "identifying" && "Identifying product…"}
          {stage === "searching" && "Searching marketplaces…"}
          {stage === "creating" && "Creating watch…"}
        </div>
      )}

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-700 text-sm">{error}</div>
      )}

      {identified && stage === "ready" && (
        <div className="mb-6 bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm">
          <p className="font-medium text-slate-800">{identified.description}</p>
          <p className="text-slate-500 mt-1">Searching: &ldquo;{identified.search_query}&rdquo;</p>
        </div>
      )}

      {(stage === "ready" || products.length > 0) && (
        <>
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-700 mb-2">Watch title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full max-w-xl border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
            />
          </div>

          <div className="mb-6">
            <p className="text-sm font-medium text-slate-700 mb-2">Match mode</p>
            <div className="flex flex-wrap gap-2">
              {MATCH_MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => handleMatchModeChange(m.value)}
                  className={`px-3 py-2 rounded-xl text-sm border transition-colors ${
                    matchMode === m.value
                      ? "border-indigo-500 bg-indigo-50 text-indigo-800"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  <span className="font-medium">{m.label}</span>
                  <span className="block text-xs opacity-70">{m.hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-800">
              {products.length} result{products.length !== 1 ? "s" : ""}
            </h2>
            <button
              type="button"
              onClick={createWatch}
              disabled={!title.trim() || isLoading}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold px-5 py-2.5 rounded-xl text-sm"
            >
              Create watch →
            </button>
          </div>

          <SearchResults products={products} />
        </>
      )}
    </main>
  );
}

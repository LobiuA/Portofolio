// lib/split-words.ts
// Split text into words for per-word reveal. Whitespace split keeps punctuation
// attached to its word ("I'm", "Jidan,") — correct for reveal, unlike
// Intl.Segmenter word-granularity which peels punctuation into its own tokens.
export function splitWords(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean)
}

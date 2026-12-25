// Calls DeepSeek's Search and Fetch APIs.

import { setTimeout as wait } from "node:timers/promises";
import type { PageAnswer, SearchAnswer } from "./contract.ts";

const API = "https://api.deepseek.com/v1/tools";
const TIMEOUT_MS = 30_000;
const ATTEMPTS = 3;

/** DeepSeek refused or could not be reached; its message is safe to show. */
export class DeepSeekError extends Error {}

/** What DeepSeek's search answers, only the fields used here. */
type Found = { results: { title: string; url: string; summary: string; snippet: string; date: string | null }[] };

/** Searches the web for `query`. */
export async function searchWeb(
	key: string,
	query: string,
	signal: AbortSignal | undefined,
): Promise<SearchAnswer["results"]> {
	const { results } = (await post("search", key, { query }, signal)) as Found;
	return results.map(({ title, url, summary, snippet, date }) => ({
		title: title || url,
		url,
		summary: summary || snippet || "",
		...(date ? { date } : {}),
	}));
}

/** Reads the page at `url` as Markdown. */
export async function fetchPage(key: string, url: string, signal: AbortSignal | undefined): Promise<PageAnswer> {
	const { title, content } = (await post("fetch", key, { url }, signal)) as PageAnswer;
	return { title: title || "Untitled page", content };
}

/** Sends `body` to DeepSeek and answers its JSON, trying again when it is busy. */
async function post(
	path: "search" | "fetch",
	key: string,
	body: object,
	signal: AbortSignal | undefined,
): Promise<unknown> {
	for (let attempt = 1; ; attempt++) {
		const timeout = AbortSignal.timeout(TIMEOUT_MS);
		const response = await fetch(`${API}/${path}`, {
			method: "POST",
			headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
			body: JSON.stringify(body),
			signal: signal === undefined ? timeout : AbortSignal.any([signal, timeout]),
		}).catch((error: Error) => {
			signal?.throwIfAborted();
			throw new DeepSeekError(`DeepSeek ${path} failed: ${error.message}`);
		});
		if (response.ok) return response.json();
		const busy = response.status === 429 || response.status >= 500;
		if (!busy || attempt === ATTEMPTS) {
			throw new DeepSeekError(`DeepSeek ${path} answered ${response.status}: ${await reason(response)}`);
		}
		await wait(500 * 2 ** attempt, undefined, { signal });
	}
}

/** DeepSeek's own words for a failed request. */
async function reason(response: Response): Promise<string> {
	const text = await response.text();
	try {
		return (JSON.parse(text) as { error: { message: string } }).error.message;
	} catch {
		return text.slice(0, 300);
	}
}

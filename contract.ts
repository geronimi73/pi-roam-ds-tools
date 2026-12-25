// The web tools kind: a switch per tool, whether a DeepSeek key is saved, and the calls the tools make. The plugin puts
// one in Pi, so every session has the tools. The key itself is never in here: it stays in Pi's vault.

import { admin, arr, bool, editor, method, obj, opt, type Static, str, viewer } from "@earendil-works/pi-roam/v1";
import { AgentTools, switchSchemas } from "@earendil-works/pi-roam/v1/harness";
import { messages } from "./messages.ts";
import { webPlugin } from "./plugin.ts";

export { messages } from "./messages.ts";

/** The switches, in the order Settings shows them. */
export const WEB_SWITCHES = ["search", "fetch"] as const;

const { Tool, Disabled } = switchSchemas(WEB_SWITCHES);

/** The switches that are off. */
export type Disabled = Static<typeof Disabled>;

export const SearchAnswer = obj({
	results: arr(obj({ title: str(), url: str(), summary: str(), date: opt(str()) })),
});
export type SearchAnswer = Static<typeof SearchAnswer>;

export const PageAnswer = obj({ title: str(), content: str() });
export type PageAnswer = Static<typeof PageAnswer>;

/** The web tools: agents get those switched on; people with Admin save the key. */
export const WebToolsKind = webPlugin.thing("tools", {
	implements: AgentTools,
	version: 1,
	make: { atLeast: { people: editor, agents: admin } },
	override: true,
	state: { disabled: Disabled, hasKey: bool() },
	methods: {
		switchTool: method(obj({ tool: Tool, on: bool() }), Disabled),
		saveKey: method(obj({ key: str({ min: 1, max: 500 }) })),
		removeKey: method(obj({})),
		search: method(obj({ query: str({ min: 1, max: 128 }) }), SearchAnswer),
		fetch: method(obj({ url: str({ min: 1, max: 8192 }) }), PageAnswer),
	},
	ticks: {
		read: { label: messages.message("tickRead"), gives: ["disabled", "hasKey"], atLeast: viewer },
		use: { label: messages.message("tickUse"), for: "agents", gives: ["read", "search", "fetch"], atLeast: viewer },
		edit: {
			label: messages.message("tickEdit"),
			gives: ["read", "switchTool"],
			atLeast: { people: editor, agents: admin },
		},
		configure: {
			label: messages.message("tickConfigure"),
			for: "people",
			gives: ["read", "saveKey", "removeKey"],
			atLeast: admin,
		},
	},
	input: obj({ disabled: Disabled }),
	seed: { name: "DeepSeek Web", input: { disabled: [] } },
});

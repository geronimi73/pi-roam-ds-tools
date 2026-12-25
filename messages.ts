// The texts people see in Settings.

import { webPlugin } from "./plugin.ts";

export const messages = webPlugin.messages({
	en: {
		kindTitle: "DeepSeek Web",
		tickRead: "See web tools",
		tickUse: "Use web tools",
		tickEdit: "Switch web tools on and off",
		tickConfigure: "Change the DeepSeek key",
		toolsNote: "Agents can search the web and read web pages.",
		toolsHidden: "Disabled here: agents here and below get no web tools.",
		toolSearch: "Search the web",
		toolFetch: "Read web pages",
		keyTitle: "DeepSeek API key",
		keySaved: "A key is saved in Pi's vault.",
		keyMissing: "No key saved here. A key saved further up, such as in Global, is used if there is one. Get one at platform.deepseek.com.",
		keyPlaceholder: "Paste your key",
		keySave: "Save",
		keyRemove: "Remove",
		keyInvalid: "A key has no spaces. Copy it again.",
	},
});

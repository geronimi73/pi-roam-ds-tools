// The plugin on the server: keeps the switches and the DeepSeek key, and calls DeepSeek for the agents' tools. The key is
// in Pi's vault; the plugin stores only the vault's token for it and reads the key for one request at a time.

import { type Ctx, defineFacet, invalid, type PiRoamPrincipal, PluginError, str } from "@earendil-works/pi-roam/v1";
import { MANAGE, switchesValue } from "@earendil-works/pi-roam/v1/harness";
import { thingServer } from "@earendil-works/pi-roam/v1/server";
import { Secrets, valueUnavailable, withSecret } from "@earendil-works/pi-roam/v1/server/secrets";
import { type Disabled, messages, WEB_SWITCHES, WebToolsKind } from "./contract.ts";
import { DeepSeekError, fetchPage, searchWeb } from "./deepseek.ts";
import { webPlugin } from "./plugin.ts";

const Switches = webPlugin.thingValue(WebToolsKind, "switches", switchesValue(WEB_SWITCHES));

/** The vault's token for the saved key; empty: no key. */
const KeyToken = webPlugin.thingValue(WebToolsKind, "key-token", { version: 1, schema: str(), empty: "" });

/** The switches among `names` that the kind knows, in its order. */
const inOrder = (names: readonly string[]): Disabled =>
	([...WEB_SWITCHES, MANAGE] as const).filter((name) => names.includes(name));

export default defineFacet((host) => {
	thingServer(host, WebToolsKind, {
		values: [Switches, KeyToken],
		implement: ({ thing, self }) => {
			const secrets = self.get(Secrets, {});
			const switches = Switches.at(self, thing);
			const keyToken = KeyToken.at(self, thing);

			/** Runs `call` with the saved key. */
			const withKey = async <T>(call: (key: string) => Promise<T>, ctx: Ctx<PiRoamPrincipal>): Promise<T> => {
				const token = keyToken.value.value;
				if (token === "") throw failed("no-key", "no DeepSeek key: a person saves one in Settings, Agent tools, DeepSeek Web");
				try {
					return await withSecret(secrets, { thing, token }, (bytes) => call(new TextDecoder().decode(bytes)), ctx);
				} catch (error) {
					if (error instanceof DeepSeekError) throw failed("deepseek", error.message);
					if (valueUnavailable(error)) throw failed("no-key", "the saved DeepSeek key can't be read: save it again");
					throw error;
				}
			};

			return {
				disabled: () => self.derive([switches.value], ([off]) => inOrder(off)),
				hasKey: () => self.derive([keyToken.value], ([token]) => token !== ""),
				switchTool: async ({ tool, on }, ctx) => {
					let written: Disabled = [];
					await switches.update((off) => {
						written = inOrder(on ? off.filter((name) => name !== tool) : [...off, tool]);
						return written;
					}, ctx);
					return written;
				},
				saveKey: async ({ key }, ctx) => {
					const text = key.trim();
					if (!/^\S+$/.test(text)) {
						throw invalid("args", "web: a key has no spaces", { message: messages.message("keyInvalid") });
					}
					const token = await secrets.put({ thing, value: new TextEncoder().encode(text) }, ctx);
					await keyToken.update(() => token, ctx);
					await secrets.keepOnly({ thing, tokens: [token] }, ctx);
					return null;
				},
				removeKey: async (_args, ctx) => {
					await keyToken.update(() => "", ctx);
					await secrets.keepOnly({ thing }, ctx);
					return null;
				},
				search: async ({ query }, ctx) => ({
					results: await withKey((key) => searchWeb(key, query, ctx.abortSignal), ctx),
				}),
				fetch: ({ url }, ctx) => withKey((key) => fetchPage(key, url, ctx.abortSignal), ctx),
			};
		},
		making: async ({ thing, input }, ctx) => {
			await Switches.start(thing, inOrder(input.disabled), ctx);
		},
	});
});

/** An error whose text reaches the agent. */
function failed(code: string, text: string): PluginError {
	return new PluginError(webPlugin.id(code), `web: ${text}`);
}

// The plugin on the page: its switches and the key field in Settings.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { CheckRow, SearchIcon, type ThingSettingsProps } from "@earendil-works/pi-roam/v1/web";
import { switchesPage } from "@earendil-works/pi-roam/v1/web/harness";
import type { ComponentType } from "react";
import { WEB_SWITCHES, WebToolsKind } from "./contract.ts";
import { KeyField } from "./key-field.tsx";
import { messages } from "./messages.ts";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	switchesPage(self, WebToolsKind, {
		makeRow: CheckRow,
		title: messages.message("kindTitle"),
		icon: SearchIcon,
		switches: WEB_SWITCHES,
		note: messages.message("toolsNote"),
		hiddenLine: messages.message("toolsHidden"),
		labels: {
			search: { label: messages.message("toolSearch") },
			fetch: { label: messages.message("toolFetch") },
		},
		// `more` is typed for any kind; the field reads this one's.
		more: KeyField as unknown as ComponentType<ThingSettingsProps>,
	});
});

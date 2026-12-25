// The DeepSeek key in Settings: says whether one is saved, and lets an Admin save or remove it. A saved key is never shown.

import { Button, Input, Stack } from "@earendil-works/elanor-react";
import {
	ErrorLine,
	RowHeading,
	RowNote,
	type ThingSettingsProps,
	useAction,
	useMessages,
	useWatch,
} from "@earendil-works/pi-roam/v1/web";
import { useState } from "react";
import type { WebToolsKind } from "./contract.ts";
import { messages } from "./messages.ts";

export function KeyField({ held, readOnly }: ThingSettingsProps<typeof WebToolsKind>) {
	const { t } = useMessages(messages);
	const hasKey = useWatch(held.can.read?.hasKey) ?? false;
	const action = useAction(held);
	const [draft, setDraft] = useState("");
	const configure = readOnly ? undefined : held.can.configure;
	return (
		<Stack gap="small">
			<RowHeading>{t("keyTitle")}</RowHeading>
			<RowNote>{t(hasKey ? "keySaved" : "keyMissing")}</RowNote>
			{configure && (
				<form
					onSubmit={async (event) => {
						event.preventDefault();
						if (draft.trim() === "" || action.pending) return;
						const saved = await action.run((ctx) => configure.saveKey({ key: draft }, ctx));
						if (saved.kind === "done") setDraft("");
					}}
				>
					<Stack direction="row" gap="xSmall" align="center">
						<Input
							type="password"
							autoComplete="off"
							aria-label={t("keyTitle")}
							placeholder={t("keyPlaceholder")}
							value={draft}
							onChange={(event) => setDraft(event.currentTarget.value)}
						/>
						<Button type="submit" disabled={draft.trim() === "" || action.pending}>
							{t("keySave")}
						</Button>
						{hasKey && (
							<Button
								type="button"
								hierarchy="secondary"
								disabled={action.pending}
								onClick={() => void action.run((ctx) => configure.removeKey({}, ctx))}
							>
								{t("keyRemove")}
							</Button>
						)}
					</Stack>
				</form>
			)}
			<ErrorLine text={action.error} />
		</Stack>
	);
}

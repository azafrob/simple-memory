// A memory's Settings part: its text, edited as a draft with Save. The agents write the same text, so a draft keeps the
// text it started from, and the server refuses a save over anything newer: the person then picks which version stays.

import { Button, Field, Stack, Text, TextArea } from "@earendil-works/elanor-react";
import { ErrorLine, type ThingSettingsProps, useAction, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useState } from "react";
import { MEMORY_MAX, type MemoryKind } from "./contract.ts";
import styles from "./memory-settings.module.css";
import { messages } from "./messages.ts";

/** What the part reads. */
export const MEMORY_READ = ["text", "scope"] as const;

type Draft = { readonly text: string; readonly base: string };

export function MemorySettings({ held, readOnly }: ThingSettingsProps<typeof MemoryKind, typeof MEMORY_READ>) {
	const { text, scope } = held.data;
	const write = readOnly ? undefined : held.can.write;
	const { t } = useMessages(messages);
	const action = useAction(held);
	const [draft, setDraft] = useState<Draft>();
	// A draft back at the live text (saved, or undone by hand) is no draft: the field follows the memory again.
	if (draft !== undefined && draft.text === text) setDraft(undefined);
	const about = <Text>{t(scope === "general" ? "aboutGeneral" : "aboutProject")}</Text>;
	if (write === undefined)
		return (
			<Stack align="stretch" gap="small">
				{about}
				<Text className={styles.text}>{text === "" ? t("empty") : text}</Text>
			</Stack>
		);
	const value = draft?.text ?? text;
	const moved = draft !== undefined && draft.base !== text;
	return (
		<Stack align="stretch" gap="small">
			{about}
			<Field.Root className={styles.field}>
				<Field.Label>{t("text")}</Field.Label>
				<TextArea
					maxLength={MEMORY_MAX}
					onValueChange={(next: string) => setDraft({ text: next, base: draft?.base ?? text })}
					placeholder={t("empty")}
					rows={14}
					value={value}
				/>
				<Field.Description>{t("used", value.length, MEMORY_MAX)}</Field.Description>
			</Field.Root>
			{moved && !action.pending ? <Text role="status">{t("changedMeanwhile")}</Text> : null}
			<ErrorLine text={action.error} />
			{draft === undefined ? null : (
				<Stack direction="row" gap="small">
					{moved && !action.pending ? (
						<Button onClick={() => setDraft({ ...draft, base: text })}>{t("keepMine")}</Button>
					) : (
						<Button onClick={() => action.run((ctx) => write.set(draft, ctx))} pending={action.pending}>
							{t("save")}
						</Button>
					)}
					<Button disabled={action.pending} onClick={() => setDraft(undefined)}>
						{t("discard")}
					</Button>
				</Stack>
			)}
		</Stack>
	);
}

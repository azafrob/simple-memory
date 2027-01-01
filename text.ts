// A memory's text changes, pure: each answers the new text or refuses, so the store applies it in one transaction.

import { invalid } from "@earendil-works/pi-roam/v1";
import { type Edit, MEMORY_MAX } from "./contract.ts";
import { messages } from "./messages.ts";

/** `text` with `note` as one more list item; unchanged when that item is there already. */
export function appended(text: string, note: string): string {
	const said = note.trim().replace(/^[-*]\s+/, "");
	if (said === "") throw invalid("args", "simple-memory: the note is empty");
	const item = `- ${said.replaceAll(/\r?\n/g, "\n  ")}`;
	if (`\n${text.trimEnd()}\n`.includes(`\n${item}\n`)) return text;
	return bounded(text.trim() === "" ? item : `${text.trimEnd()}\n${item}`);
}

/** `text` with `edits` applied in order, each `old` occurring exactly once in the text it applies to. */
export function edited(text: string, edits: readonly Edit[]): string {
	let next = text;
	for (const edit of edits) {
		const at = next.indexOf(edit.old);
		if (at === -1)
			throw invalid("args", `simple-memory: not in the memory, nothing changed: ${JSON.stringify(edit.old)}`);
		if (next.indexOf(edit.old, at + 1) !== -1)
			throw invalid(
				"args",
				`simple-memory: more than once in the memory, nothing changed: ${JSON.stringify(edit.old)}`,
			);
		next = next.slice(0, at) + edit.new + next.slice(at + edit.old.length);
	}
	// A deleted item leaves its line break behind.
	return bounded(next.replaceAll(/\n{3,}/g, "\n\n").trim(), text.length);
}

/** `text`, refused past `MEMORY_MAX` unless it is shorter than it was (`before`). */
function bounded(text: string, before = 0): string {
	if (text.length <= MEMORY_MAX || text.length < before) return text;
	throw invalid(
		"args",
		`simple-memory: the memory would be ${text.length} characters, at most ${MEMORY_MAX}: read it, then condense or ` +
			"delete what matters least with edit, and try again",
		{ message: messages.message("tooLong", text.length, MEMORY_MAX) },
	);
}

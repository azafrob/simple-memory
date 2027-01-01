// A memory's Settings part in a real browser: a save, and an agent's note arriving while a person types.

import assert from "node:assert/strict";
import { it } from "node:test";
import { BACKGROUND_CONTEXT } from "@earendil-works/pi-roam/v1";
import { componentPage } from "@earendil-works/pi-roam/v1/testing/component";
import { waitFor } from "@testing-library/dom";
import { MemoryKind } from "../contract.ts";

it("saves a draft, and stops a save over a newer text until the person chooses", async () => {
	const page = await componentPage({ as: "editor" });
	const memory = await page.make(MemoryKind, { name: "Team memory" });
	page.show(memory);
	const field = (await page.screen.findByRole("textbox", { name: "Memory" })) as HTMLTextAreaElement;
	await page.user.type(field, "Mine");
	await page.user.click(await page.screen.findByRole("button", { name: "Save" }));
	await waitFor(() => assert.ok(page.screen.queryByRole("button", { name: "Save" }) === null));
	assert.equal(field.value, "Mine");

	await page.user.type(field, "!");
	await page.host.root(async (ctx) => {
		const ref = await ctx.get(MemoryKind.contract, { workspace: page.team, thing: memory });
		await ref.append!({ note: "Agent's" }, ctx);
	}, BACKGROUND_CONTEXT);
	await page.screen.findByText(/changed while you were editing/);
	assert.ok(page.screen.queryByRole("button", { name: "Save" }) === null);
	await page.user.click(await page.screen.findByRole("button", { name: "Discard changes" }));
	await waitFor(() => assert.equal(field.value, "Mine\n- Agent's"));
});

it("is read only for a Viewer", async () => {
	const page = await componentPage({ as: "viewer" });
	page.show(await page.make(MemoryKind));
	await page.screen.findByText("Nothing remembered yet.");
	assert.ok(page.screen.queryByRole("textbox") === null);
});

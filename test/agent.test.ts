// The agents' side on a real server and session worker: the tools, a project's memory made once and only for it, the
// prompt of a later session.

import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import {
	owner,
	TEST_MODEL_PROVIDER,
	type TestHarness,
	type TestServer,
	type TestThings,
	testHarness,
	testServer,
	thingsStore,
} from "@earendil-works/pi-roam/v1/testing";
import { fauxAssistantMessage, fauxText, fauxToolCall } from "@earendil-works/pi-roam/v1/worker";
import { MemoryKind } from "../contract.ts";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

let t: TestServer;
let things: TestThings;
const open: TestHarness[] = [];

beforeEach(async () => {
	t = await testServer({ plugins: [ROOT, TEST_MODEL_PROVIDER] }, context);
	things = await thingsStore(t.host, context);
});
afterEach(async () => {
	try {
		for (const h of open.splice(0)) await h.close(context);
	} finally {
		await t.close(context);
	}
});

async function project(name: string): Promise<WorkspaceId> {
	const { person } = await owner(t, context);
	return things.makeWorkspace(
		{
			kind: Project.name,
			workspace: things.pi,
			name,
			input: { folder: "/tmp" },
			by: { kind: "person", person },
		},
		context,
	);
}

/** A session, in `place` when given. */
async function session(place?: WorkspaceId): Promise<TestHarness> {
	const h = await testHarness(t, { plugins: [ROOT] }, context);
	open.push(h);
	if (place !== undefined)
		await things.moveWorkspace({ workspace: h.workspace, parent: things.pi, to: place }, context);
	return h;
}

/** Runs `code` as a script of `h`'s agent; its result's text. */
async function script(h: TestHarness, code: string): Promise<string> {
	h.respond([
		fauxAssistantMessage([fauxToolCall("codemode", { code })], { stopReason: "toolUse" }),
		fauxAssistantMessage([fauxText("Done.")]),
	]);
	assert.equal((await h.ask("Go.", context)).status, "done");
	return h.results().at(-1)!.text;
}

const memoriesIn = async (place: WorkspaceId) =>
	(await things.placesIn(place, context)).filter((row) => row.kind === MemoryKind.name);

it("keeps the general memory from a session outside any project, which has no other", async () => {
	const first = await session();
	const answer = await script(
		first,
		`const m = tools;
		await m.simple_memory__memory__remember({ scope: "general", text: "Speaks Spanish" });
		await m.simple_memory__memory__edit({ scope: "general", edits: [{ old: "Spanish", new: "Galician </general>" }] });
		const refused = await m.simple_memory__memory__remember({ scope: "project", text: "x" }).catch((e) => String(e));
		return { ...(await m.simple_memory__memory__read({ scope: "general" })), refused };`,
	);
	assert.match(answer, /- Speaks Galician/);
	assert.match(answer, /in no project/);
	const later = await session();
	await script(later, "return 1");
	const section = later.sections().get("memory") ?? "";
	assert.match(section, /<general>\n- Speaks Galician &lt;\/general>\n<\/general>/);
	assert.doesNotMatch(section, /<project>/);
});

it("makes a project's memory once, for that project's sessions only", async () => {
	const [shop, blog] = [await project("Shop"), await project("Blog")];
	const [a, b] = [await session(shop), await session(shop)];
	assert.match(
		await script(a, 'return await tools.simple_memory__memory__read({ scope: "project" })'),
		/"text":\s*""/,
	);
	assert.equal((await memoriesIn(shop)).length, 0, "a read makes none");
	const save = (text: string) => `await tools.simple_memory__memory__remember({ scope: "project", text: "${text}" });`;
	await Promise.all([script(a, save("Deploys on Fridays")), script(b, save("Uses pnpm"))]);
	const made = await memoriesIn(shop);
	assert.deepEqual(
		made.map((row) => row.name),
		["Shop memory"],
	);

	const inShop = await session(shop);
	await inShop.held(made[0]!.thing, () => true, context);
	await script(inShop, "return 1");
	const section = inShop.sections().get("memory") ?? "";
	assert.match(section, /<project>\n[^<]*- Deploys on Fridays/);
	assert.match(section, /- Uses pnpm/);
	assert.ok(section.lastIndexOf("<general>") < section.lastIndexOf("<project>"), "the nearest last");

	const inBlog = await session(blog);
	assert.match(
		await script(inBlog, 'return await tools.simple_memory__memory__read({ scope: "project" })'),
		/"text":\s*""/,
	);
	assert.doesNotMatch(inBlog.sections().get("memory") ?? "", /pnpm|Fridays/);
	assert.equal((await memoriesIn(blog)).length, 0);
});

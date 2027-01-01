// A memory's text changes, without a server.

import assert from "node:assert/strict";
import { it } from "node:test";
import { MEMORY_MAX } from "../contract.ts";
import { appended, edited } from "../text.ts";

it("adds notes as list items, and leaves one already there", () => {
	const one = appended("", "Uses pnpm");
	assert.equal(one, "- Uses pnpm");
	const two = appended(`${one}\n\n`, "- Two\nlines");
	assert.equal(two, "- Uses pnpm\n- Two\n  lines");
	assert.equal(appended(two, "Uses pnpm"), two);
	assert.equal(appended(two, "Uses"), `${two}\n- Uses`);
	assert.throws(() => appended("", "  "), /empty/);
});

it("edits exactly one place, all edits or none", () => {
	assert.equal(edited("- a\n- b\n- c", [{ old: "- b\n", new: "" }]), "- a\n- c");
	assert.equal(edited("cost", [{ old: "cost", new: "$& $1" }]), "$& $1", "taken as written");
	assert.throws(() => edited("aa", [{ old: "a", new: "b" }]), /more than once/);
	assert.throws(() => edited("a", [{ old: "x", new: "b" }]), /not in the memory/);
});

it("refuses a text past the limit, and lets one be shortened", () => {
	const full = "x".repeat(MEMORY_MAX);
	assert.throws(() => appended(full, "more"), /condense/);
	assert.throws(() => edited(`${full.slice(1)}y`, [{ old: "y", new: "yyy" }]), /condense/);
	assert.equal(edited(`${full}yz`, [{ old: "y", new: "" }]).length, MEMORY_MAX + 1);
});

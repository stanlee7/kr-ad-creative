import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { lint, build, findChrome, expand } from "../kr-ad.mjs";

const load = (f) => JSON.parse(readFileSync(new URL(`../examples/${f}`, import.meta.url), "utf8"));
const path = (f) => fileURLToPath(new URL(`../examples/${f}`, import.meta.url));

test("예시는 글자 검사를 통과하고 7장", () => {
  const s = load("sample.json");
  assert.deepEqual(lint(s), []);
  assert.equal(expand(s).length, 7);
});
test("나쁜 문구 5종을 모두 잡는다", () => {
  const ids = lint(load("bad-policy.json")).filter((i) => i.level === "error").map((i) => i.id);
  assert.deepEqual([...new Set(ids)], ["P1_전후", "P2_단정", "P3_약속", "P4_강조", "P5_4줄"]);
});
test("가격 표기와 마감일 같은 사실 문구는 걸리지 않는다", () => {
  const s = { price: { now: "9,900원", note: "12/31까지" }, singles: [{ id: "a", title: ["가격 9,900원"], sub: "12/31까지", price: true }] };
  assert.deepEqual(lint(s), []);
});
test("글자 검사 오류가 있으면 그리지 않는다", () => {
  const r = build(path("bad-policy.json"), mkdtempSync(join(tmpdir(), "kr-")));
  assert.ok(r.stopped);
});
test("크롬: 예시는 넘침 0, 긴 제목은 넘침으로 잡는다", { skip: !findChrome() && "크롬 없음" }, () => {
  const ok = build(path("sample.json"), mkdtempSync(join(tmpdir(), "kr-")));
  assert.equal(ok.overflow.length, 0, JSON.stringify(ok.overflow));
  assert.equal(ok.files.length, 7);
  const bad = build(path("too-long.json"), mkdtempSync(join(tmpdir(), "kr-")));
  assert.ok(bad.overflow.some((o) => /줄로 꺾임/.test(o.msg)), JSON.stringify(bad.overflow));
});

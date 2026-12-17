import assert from "node:assert/strict";
import test from "node:test";
import { checkDesignFile } from "./check-design.mjs";

const story = "packages/prototypes/design/shop/Test.stories.tsx";
const cta = '<Button variant="emphasis">Buy Now</Button>';
const variant = (name, body) => `export const ${name} = {render: () => <main>${body}</main>};`;

test("independent prototype variants have separate emphasis limits and original line numbers", () => {
  const first = variant("One", cta);
  assert.deepEqual(checkDesignFile(story, first + "\n" + variant("Two", cta)), []);
  const typed = first.replace("};", "} as const;") + "\n" + variant("Two", cta).replace("};", "} satisfies Story;");
  assert.deepEqual(checkDesignFile(story, typed), []);
  const issues = checkDesignFile(story, first + "\n" + variant("Two", cta + cta));
  assert.deepEqual(issues.map(i => [i.ruleId, i.locations[0].line]), [["emphasis-limit", 2]]);
});

test("checks shared prototype code, button semantics and CSS tokens", () => {
  const badLink = 'import { Button } from "@yami/design-system";\n<Button href="/shop"/>';
  assert.ok(checkDesignFile(story, badLink).some(i => i.ruleId === "button-usage"));
  assert.ok(checkDesignFile(story, `function Form(){return <>${cta}${cta}</>}\n` + variant("One", "<Form/>")).some(i => i.ruleId === "emphasis-limit"));
  assert.ok(checkDesignFile("packages/prototypes/design/demo.module.css", ".x{color:var(--nonexistent-yami)}").some(i => i.ruleId === "token-exists"));
});

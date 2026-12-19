import assert from "node:assert/strict";
import { readFileSync, realpathSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "../../../packages/topic-generator/product.manifest.json";
import { AGENT_ROUTES, type AgentRoute } from "../src/registry.ts";

const root = resolve(import.meta.dirname, "../../..");
const source = "packages/topic-generator";

// Pin the intended handoffs independently of the registry. Several stages share a Skill.
const expected: Record<string, [string, string]> = {
  "topic-page:topic-intent": ["topic-strategy", "topic-intent"],
  "topic-page:background-evidence": ["topic-background-evidence", "background-evidence"],
  "topic-page:workflow-planning": ["topic-page-orchestrator", "page-orchestration"],
  "topic-page:module-merchandising": ["topic-strategy", "page-merchandising"],
  "topic-page:content-writing": ["topic-content", "content-writing"],
  "topic-page:content-review": ["topic-content-review", "content-review"],
  "topic-page:visual-generation": ["topic-visual", "visual-generation"],
  "topic-page:experience-review": ["topic-review", "page-review"],
  "product-selection:product-semantic-proposal": ["topic-strategy", "product-selection"],
  "product-selection:category-role-proposal": ["topic-strategy", "product-selection"],
  "product-selection:scene-proposal": ["topic-strategy", "product-selection"],
};

function checkBindings(routes: readonly AgentRoute[], integrations = manifest.integrations) {
  const seen = new Set<string>();
  const skills = new Set<string>();
  const resources = new Map<string, Set<string>>();
  for (const route of routes) {
    const { protocol, stage, agentId, skill } = route;
    const key = `${protocol}:${stage}`;
    assert(!seen.has(key), `Duplicate stage ${key}`);
    seen.add(key);
    assert.deepEqual([agentId, skill], expected[key], `Wrong binding for ${key}`);
    assert.equal(route.kiroAgent, agentId, key);
    const response = protocol === "topic-page"
      ? manifest.contracts.topicPageAgentResponse
      : "product-selection-agent-response/v1";
    assert.equal(route.responseSchemaVersion, response, `Wrong response contract for ${key}`);
    const folder = `integrations/codex/${skill}`;
    assert.equal(route.skillPath, `${source}/${folder}/SKILL.md`, key);
    assert.equal(route.agentConfigPath, `${source}/${folder}/agents/openai.yaml`, key);
    skills.add(`${folder}/SKILL.md`);
    const allowed = resources.get(agentId) ?? new Set<string>();
    allowed.add(`skill://.kiro/skills/${skill}/SKILL.md`);
    resources.set(agentId, allowed);
  }
  assert.deepEqual([...seen], Object.keys(expected), "Missing stage or unexpected stage order");
  const agents = [...resources.keys()].map(id => `integrations/kiro/${id}.json`);
  assert.equal(integrations.kiroAgent, "integrations/kiro/topic-page-orchestrator.json");
  assert.equal(integrations.codexSkill, "integrations/codex/topic-intent/SKILL.md");
  assert.deepEqual([...integrations.kiroAgents].sort(), agents.sort(), "Agent manifest mismatch");
  assert.deepEqual([...integrations.codexSkills].sort(), [...skills].sort(), "Skill manifest mismatch");

  for (const [id, allowed] of resources) {
    const file = resolve(root, source, "integrations/kiro", id + ".json");
    assert.equal(realpathSync(resolve(root, ".kiro/agents", id + ".json")), realpathSync(file));
    const config: { name: string; resources: string[] } = JSON.parse(readFileSync(file, "utf8"));
    assert.equal(config.name, id);
    const actual = config.resources.filter(resource => resource.startsWith("skill://"));
    assert.deepEqual(actual.sort(), [...allowed].sort(), `Incorrect Skill resources for ${id}`);
  }
}

describe("topic stage bindings", () => {
  it("matches each route to its Agent, Skill, response contract and manifest entries", () => {
    checkBindings(AGENT_ROUTES);
  });

  it("rejects swapping writer and reviewer even if every Agent and Skill still exists", () => {
    const writer = AGENT_ROUTES.find(route => route.stage === "content-writing")!;
    const reviewer = AGENT_ROUTES.find(route => route.stage === "content-review")!;
    const swapped = AGENT_ROUTES.map(route => {
      if (route === writer) return { ...reviewer, stage: writer.stage };
      if (route === reviewer) return { ...writer, stage: reviewer.stage };
      return route;
    });
    expect(() => checkBindings(swapped)).toThrow(/Wrong binding/);
  });

  it("rejects missing or duplicated stages even when the same Skill covers other stages", () => {
    const scene = AGENT_ROUTES.find(route => route.stage === "scene-proposal")!;
    expect(() => checkBindings(AGENT_ROUTES.filter(route => route !== scene))).toThrow(/Missing stage/);
    expect(() => checkBindings([...AGENT_ROUTES, scene])).toThrow(/Duplicate stage/);
  });

  it("rejects a duplicate manifest entry replacing a different binding", () => {
    for (const key of ["kiroAgents", "codexSkills"] as const) {
      const entries = [...manifest.integrations[key]];
      entries[1] = entries[0];
      expect(() => checkBindings(AGENT_ROUTES, { ...manifest.integrations, [key]: entries }))
        .toThrow(/manifest mismatch/);
    }
  });
});

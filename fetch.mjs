#!/usr/bin/env node
// 从 models.dev 抓取 OpenAI/DeepSeek 的 chat 模型，生成 model-catalog.json 与 MODELLIST.md。
import { writeFileSync } from "node:fs";
import {
	fetchModelsDevCatalog,
	MODELS_DEV_PROVIDER_IDS,
	modelsFromModelsDevProvider,
} from "@rook1echan/aer-llm";

const catalog = await fetchModelsDevCatalog({ signal: AbortSignal.timeout(120_000) });

const byProvider = {};
for (const providerId of MODELS_DEV_PROVIDER_IDS) {
	const models = modelsFromModelsDevProvider(catalog, providerId);
	if (models.length === 0) throw new Error(`models.dev returned no usable models for ${providerId}`);
	byProvider[providerId] = models;
}

writeFileSync("model-catalog.json", `${JSON.stringify(byProvider, null, 2)}\n`);

const lines = [
	"# Model List",
	"",
	`> Refreshed at ${new Date().toISOString()} from [models.dev](https://models.dev).`,
	"",
];
for (const providerId of MODELS_DEV_PROVIDER_IDS) {
	lines.push(`## ${providerId}`, "");
	for (const model of byProvider[providerId]) {
		const flags = [
			`context ${model.contextWindow}`,
			`max ${model.maxTokens}`,
			model.reasoning ? "reasoning" : undefined,
			model.input.includes("image") ? "image" : undefined,
		]
			.filter(Boolean)
			.join(", ");
		lines.push(`- **${model.name}** (\`${model.id}\`) — ${flags}`);
	}
	lines.push("");
}
writeFileSync("MODELLIST.md", `${lines.join("\n")}\n`);

const total = Object.values(byProvider).reduce((sum, models) => sum + models.length, 0);
console.log(`Wrote model-catalog.json and MODELLIST.md (${total} models)`);

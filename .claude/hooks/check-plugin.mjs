#!/usr/bin/env node
// PostToolUse hook (Edit|Write): after a change to a plugin file, check that
//   1. agents and skills don't name MCP tools without the plugin scope
//      (mcp__mantisbt__… instead of mcp__plugin_mantisbt_mantisbt__…), see #9061
//   2. `claude plugin validate . --strict` still passes (the /release skill's gate)
// Exit 2 hands the findings to Claude as feedback; exit 0 stays silent.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { spawnSync } from 'node:child_process';

const RELEVANT = /^(\.claude-plugin\/|agents\/|skills\/|hooks\/|\.mcp\.json$|package(-lock)?\.json$)/;
const UNSCOPED = /mcp__mantisbt__\w+/g;

let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0); // no readable hook input: nothing to check
}

const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const filePath = input.tool_input?.file_path ?? '';
const rel = relative(root, filePath).split(sep).join('/');
if (!filePath || rel.startsWith('..') || !RELEVANT.test(rel)) process.exit(0);

const problems = [];

// 1. Unscoped MCP tool names in agents/*.md and skills/**/*.md
function markdownFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && e.name.endsWith('.md'))
    .map((e) => join(e.parentPath ?? e.path, e.name));
}
for (const file of [...markdownFiles(join(root, 'agents')), ...markdownFiles(join(root, 'skills'))]) {
  readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    const hits = line.match(UNSCOPED);
    if (hits) {
      const where = relative(root, file).split(sep).join('/');
      problems.push(`${where}:${i + 1}: ${[...new Set(hits)].join(', ')} – plugin tools are named mcp__plugin_mantisbt_mantisbt__<tool>; in prose name only the short tool name`);
    }
  });
}

// 2. Strict plugin validation
const result = spawnSync('claude plugin validate . --strict', {
  cwd: root,
  shell: true,
  encoding: 'utf8',
  timeout: 30000,
});
if (result.error || result.status !== 0) {
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  // Keep only the findings: each "Found N warning(s)/error(s)" block up to the next heading
  const lines = [];
  let inFindings = false;
  for (const line of output.split('\n')) {
    if (/Found \d+ .*(warning|error)/.test(line)) inFindings = true;
    else if (/^\S/.test(line)) inFindings = false;
    if (inFindings && line.trim()) lines.push(line);
    if (/^✘/.test(line)) lines.push(line);
  }
  problems.push(`claude plugin validate . --strict failed${result.error ? ` (${result.error.message})` : ''}:\n${lines.join('\n') || output.trim()}`);
}

if (problems.length) {
  process.stderr.write(`Plugin check after editing ${rel}:\n- ${problems.join('\n- ')}\n`);
  process.exit(2);
}
process.exit(0);

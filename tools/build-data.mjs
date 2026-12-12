// Copies the workflow files into assets/data.js so the page also works offline.  node tools/build-data.mjs
import fs from 'node:fs';
const root = new URL('..', import.meta.url);
const files = ['mozakra-1-teacher-side', 'mozakra-2-student-side', 'mozakra-3-weekly-report-errors'];
const data = files.map(file => {
  const w = JSON.parse(fs.readFileSync(new URL(`workflows/${file}.json`, root), 'utf8'));
  return {
    file, name: w.name,
    nodes: w.nodes.filter(n => !n.type.endsWith('.stickyNote')).map(n => ({ name: n.name, type: n.type.split('.').pop(), x: n.position[0], y: n.position[1], op: n.parameters.operation, tab: n.parameters.sheetName?.value, code: n.parameters.jsCode })),
    links: Object.entries(w.connections).flatMap(([from, c]) => c.main.flatMap((outs, i) => (outs ?? []).map(o => [from, o.node, i]))),
  };
});
fs.writeFileSync(new URL('assets/data.js', root), `// Made by tools/build-data.mjs from the files in workflows/\nglobalThis.MOZAKRA_FLOWS = ${JSON.stringify(data)};\n`);
console.log(data.map(d => `${d.name}: ${d.nodes.length} nodes`).join('\n'));

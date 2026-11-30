import { DEFAULT_COAST_SEED, generateCoast } from "../prototype/coast-gen.js";

const seed = process.argv[2] === undefined ? DEFAULT_COAST_SEED : Number(process.argv[2]);
const { version, attempts, rooms, chunks, start, passages, content, grid } = generateCoast({ seed });
const edges = new Map(passages.map(edge => [[edge.from, edge.to].sort().join(":"), edge]));
const gate = { key: "K", tool: "U", tide: "T", gas: "G" };
const label = id => String.fromCharCode(65 + id);
const link = (a, b, vertical) => {
  const edge = edges.get([a, b].sort().join(":"));
  if (!edge) return " ";
  return gate[edge.type] || (rooms[a].chunk === rooms[b].chunk ? (vertical ? "|" : "-") : "+");
};
console.log(`Seed ${seed} · version ${version} · attempts ${attempts}`);
for (let y = 0; y < grid.height; y++) {
  let row = "", below = "";
  for (let x = 0; x < grid.width; x++) {
    const id = `${x},${y}`, room = rooms[id];
    const marks = [id === start && "S", id === content.pass && "k", id === content.artifact && "a",
      content.gas.includes(id) && "g", content.creatures[id] && "*"].filter(Boolean).join("");
    row += (room ? `[${label(room.chunk)}${marks.padEnd(3)}]` : "      ") + link(id, `${x + 1},${y}`, false);
    below += "  " + link(id, `${x},${y + 1}`, true) + "    ";
  }
  console.log(row.trimEnd());
  if (below.trim()) console.log(below.trimEnd());
}
console.log(chunks.map(chunk => `${label(chunk.id)}=${chunk.kind}`).join(" · "));
console.log("S shore exit, k pass, a artifact, g gas, * creature");
console.log("-/| internal door, + chunk boundary door, K key, U tool, T tide, G gas route");

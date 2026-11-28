// Unpack the bag in its original grid: keys rust right, shells salt and kettles protect neighbours.
export function unpackBag(bag, cols, items) {
  const ruined = new Set(), salted = new Set(), protectedSlots = new Set();
  const neighbours = (i) => [i - cols, i + cols, (i % cols) ? i - 1 : -1, (i % cols) < cols - 1 ? i + 1 : -1].filter((j) => j >= 0 && j < bag.length && bag[j]);
  bag.forEach((k, i) => { if (k === "kettle") neighbours(i).forEach((j) => protectedSlots.add(j)); });
  bag.forEach((k, i) => { if (k === "key" && (i % cols) < cols - 1 && bag[i + 1] && !protectedSlots.has(i + 1)) ruined.add(i + 1); });
  bag.forEach((k, i) => { if (k === "shell") neighbours(i).forEach((j) => salted.add(j)); });
  const found = [], lost = [];
  bag.forEach((k, i) => { if (!k) return; if (ruined.has(i)) lost.push(items[k].name); else found.push({ key: k, salted: salted.has(i) && k !== "shell" }); });
  return { found, lost };
}

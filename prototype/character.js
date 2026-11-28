export function normalizeCharacter(value = {}) {
  if (!value || typeof value !== "object") value = {};
  return {
    name: typeof value.name === "string" ? value.name.trim().slice(0, 28) : "",
    appearance: value.appearance === "bareheaded" ? "bareheaded" : "hooded",
    background: ["local", "newcomer"].includes(value.background) ? value.background : "unspecified",
  };
}

export function characterModel(appearance) {
  return appearance === "bareheaded" ? "/models/adventurers/Rogue.glb" : "/models/adventurers/Rogue_Hooded.glb";
}

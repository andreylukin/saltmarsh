// The village of Saltmarsh Bay: buildings, people, and the news that moves the market.
(function () {
  const BUILDINGS = [
    { id: "exchange", name: "The Corn Exchange", x: 20, y: 18, w: 150, h: 78, door: [95, 96], wall: "#7a6a52", roof: "#4c3f2e", sign: "CORN EXCHANGE" },
    { id: "gazette", name: "The Saltmarsh Gazette", x: 190, y: 18, w: 100, h: 62, door: [240, 80], wall: "#5d6b7a", roof: "#36404b", sign: "GAZETTE" },
    { id: "rival", name: "Cormorant Salvage Ltd.", x: 310, y: 18, w: 150, h: 74, door: [385, 92], wall: "#2b2f38", roof: "#15171c", sign: "CORMORANT SALVAGE" },
    { id: "office", name: "Your office", x: 20, y: 130, w: 110, h: 70, door: [130, 165], wall: "#6b4a3a", roof: "#3d2a20", sign: "YOUR OFFICE" },
    { id: "pub", name: "The Drowned Gull", x: 350, y: 130, w: 110, h: 70, door: [350, 165], wall: "#4a5a3a", roof: "#2c3622", sign: "DROWNED GULL" },
    { id: "institute", name: "The Institute", x: 330, y: 222, w: 130, h: 50, door: [330, 247], wall: "#8a8a86", roof: "#55554f", sign: "INSTITUTE" },
    { id: "gate", name: "The pier gate", x: 214, y: 290, w: 52, h: 30, door: [240, 296], wall: "#c23b4f", roof: "#c23b4f", sign: "THE FAIR" },
  ];
  const PEOPLE = [
    { id: "tom", name: "Old Tom Pike", role: "Retired gleaner, propping up the Drowned Gull", x: 326, y: 186, skin: "#e3b08a", hair: "#bcb5aa", hat: "cap", coat: "#3b4a3a",
      manner: "Gruff, kind, seen it all. Calls the player 'nipper'. Short sentences. Drinks bitter.",
      facts: "He went into the Fair for nine years before his knees gave out. He knows the creatures: crabs lunge when they stop and shiver, gulls hover before they dive, the floss ghosts swell before they spit. He hears what the dockers and the Institute porters say about what will be wanted.", truth: 0.8 },
    { id: "marge", name: "Marge Doyle", role: "Runs a pitch on the floor of the Corn Exchange", x: 122, y: 114, skin: "#f0c9a6", hair: "#d24a3a", hat: "mop", coat: "#7a2f45",
      manner: "Brassy, quick, funny, always selling. Calls the player 'love'.",
      facts: "She watches every price on the Exchange board and knows which trippings went up or down yesterday. She thinks Cormorant Salvage is crooked.", truth: 1 },
    { id: "okafor", name: "Dr. Okafor", role: "Senior researcher at the Institute", x: 306, y: 252, skin: "#7a4a2c", hair: "#1a1410", hat: "specs", coat: "#e8e2d4",
      manner: "Precise, curious, dry humour. Calls the player by their company name.",
      facts: "The Institute buys trippings for study and sometimes pays over the odds for one kind. He only knows the Institute's own plans.", truth: 1 },
    { id: "vera", name: "Vera Cormorant", role: "Owner of Cormorant Salvage Ltd., your rival", x: 410, y: 110, skin: "#f3d2bf", hair: "#2a1d14", hat: "hat", coat: "#15171c",
      manner: "Charming, smiling, ruthless. Calls the player 'darling'. Never admits anything.",
      facts: "Her company digs the Fair too and sells into the same market. She would love the player to make a bad trade.", truth: 0.4 },
  ];
  // News that moves prices. mult changes what buyers will pay for days; shock hits the price on the day.
  const EVENTS = [
    { id: "cold", head: "Institute pays over the odds for anything cold", mult: { kettle: 1.7 }, days: 3, source: "institute" },
    { id: "collector", head: "London collector checks into the Grand", mult: { ribbon: 1.5, shell: 1.4 }, days: 2, source: "town" },
    { id: "mods", head: "Sea glass is the new thing on the scooter crowd", mult: { glass: 2.2 }, days: 2, source: "town" },
    { id: "coins", head: "Bank: Grin Coins are not legal tender", mult: { coin: 0.55 }, days: 3, source: "town" },
    { id: "jars", head: "Cormorant Salvage lands a crate of Floating Jars", shock: { jar: 0.7 }, mult: { jar: 0.85 }, days: 2, source: "rival" },
    { id: "rust", head: "Institute warns rust from the Fair may spread", mult: { key: 0.6 }, days: 3, source: "institute" },
    { id: "apples", head: "Glass Apples all the rage on Bournemouth mantelpieces", mult: { apple: 1.5 }, days: 2, source: "town" },
    { id: "quiet", head: "Quiet week on the promenade", mult: {}, days: 1, source: "town" },
  ];
  window.WORLD = { BUILDINGS, PEOPLE, EVENTS, NAMES: { rival: "Cormorant Salvage Ltd.", pub: "The Drowned Gull", paper: "The Saltmarsh Gazette" } };
})();

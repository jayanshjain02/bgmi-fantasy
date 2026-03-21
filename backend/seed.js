import "dotenv/config";
import mongoose from "mongoose";
import Team from "./models/Team.js";
import Player from "./models/Player.js";
import Settings from "./models/Settings.js";

const TEAMS = [
  { name: "Genesis Esports",            short: "GEN", color: "#FF6B00" },
  { name: "Godlike Esports",               short: "GODL", color: "#edea3a" },
  { name: "K9 Esports",          short: "K9E", color: "#1e0cea" },
  { name: "Learn From Past",      short: "LFP", color: "#ecbb9c" },
  { name: "Meta Ninza",      short: "MTZ", color: "#a3a316" },
  { name: "Myth Official",         short: "MYTH", color: "#d9b122" },
  { name: "Nebula Esports",      short: "NBE", color: "#7827e2" },
  { name: "Orangutan",             short: "OG", color: "#CA8A04" },
  { name: "Reckoning Esports",  short: "RGE", color: "#0891B2" },
  { name: "Revenant Xspark",   short: "RNTX", color: "#e9e9e9" },
  { name: "Team SouL",   short: "SOUL", color: "#059669" },
  { name: "Team Tamilas",        short: "TTE", color: "#130407" },
  { name: "Vasista Esports",     short: "VE", color: "#cde5f1" },
  { name: "Victores Sumus",            short: "VS",  color: "#ce1c1c" },
  { name: "Welt Esports",   short: "WLT", color: "#6D28D9" },
  { name: "Wyld Fangs",          short: "WF", color: "#BE123C" },
];

// Players per team: [name, price]
const PLAYERS_BY_TEAM = {
  GEN: [["HunterZ", 11], ["Fury", 10], ["GravityJOD", 9],      ["Viper",     8]],
  GODL: [["Spower", 10], ["ADMINO",   9], ["Jonathan", 9],  ["Manya", 8]],
  K9E: [["Knight", 9], ["Ninjaboi",  8], ["Omega",   8],  ["Slug",     7]],
  LFP: [["Termi",  9], ["RushBoy", 8], ["Max",     8],  ["Honey",      7]],
  MTZ: [["Shadow7", 8], ["Fierce",   8], ["Appolo",     7],  ["WhiteTiger",     7]],
  MYTH: [["Harshil", 9], ["Lucifer", 8], ["Daddy",  7],  ["Dettrox",      7]],
  NBE: [["Aadi", 11], ["KnowMe",  9], ["Kratos", 8],  ["Phoenix",   7]],
  OG: [["AKOP", 9], ["Aaru", 8], ["Aatanki",   7],  ["WizzGOD",      7]],
  RGE: [["GodX", 8], ["Levi",   8], ["Lovish",   7],  ["Roman",    7]],
  RNTX: [["NinjaJOD", 8], ["Pain", 7], ["Punkk",  7],  ["Tracegod",   6]],
  SOUL: [["NakuL", 9], ["Jokerr",  8], ["Goblin",    7],  ["LEGIT",   7]],
  TTE: [["AIMGOD", 8], ["FoxOP", 7], ["MrIGL",     7],  ["Reaper",      6]],
  VE:  [["Beast", 8], ["Hector",   7], ["Saumay",     7],  ["Shayaan",     6]],
  VS: [["Owais", 9], ["Venom",  8], ["ScaryJod",    7],  ["Mafia36",    7]],
  WLT: [["GokulWNL", 8], ["Proton",    7], ["Maxioso",     7],  ["Shyam",   6]],
  WF: [["SPRAYGOD", 8], ["Goten",   7], ["SENSEI",    7],  ["Kanha",     6]],
};

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✓ Connected to MongoDB");

    // Wipe existing data
    await Promise.all([
      Team.deleteMany({}),
      Player.deleteMany({}),
      Settings.deleteMany({}),
    ]);
    console.log("✓ Cleared existing teams, players, settings");

    // Insert teams
    const insertedTeams = await Team.insertMany(TEAMS);
    console.log(`✓ Inserted ${insertedTeams.length} teams`);

    // Build team short → ObjectId map
    const teamMap = {};
    insertedTeams.forEach(t => { teamMap[t.short] = t._id; });

    // Insert players
    const playerDocs = [];
    for (const [short, players] of Object.entries(PLAYERS_BY_TEAM)) {
      const teamId = teamMap[short];
      if (!teamId) { console.warn(`  ⚠ No team found for short: ${short}`); continue; }
      for (const [name, price] of players) {
        playerDocs.push({ name, teamId, price });
      }
    }
    const insertedPlayers = await Player.insertMany(playerDocs);
    console.log(`✓ Inserted ${insertedPlayers.length} players`);

    // Create default settings
    await Settings.create({ registrationOpen: true });
    console.log("✓ Created default settings (registration: open)");

    console.log("\n✓ Seed complete");
  } catch (err) {
    console.error("✗ Seed failed:", err.message);
  } finally {
    await mongoose.disconnect();
  }
}

seed();

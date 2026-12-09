import fs from "fs";

const url = (process.env.SUPABASE_URL || "").trim();
const anonKey = (process.env.SUPABASE_ANON_KEY || "").trim();

const content = `// Generated at build time from SUPABASE_URL and SUPABASE_ANON_KEY\nexport const SUPABASE_CONFIG = ${JSON.stringify(
  {
    SUPABASE_URL: url,
    SUPABASE_ANON_KEY: anonKey
  },
  null,
  2
)};\n`;

fs.writeFileSync("src/config.js", content, "utf8");
console.log(
  `Generated src/config.js (SUPABASE_URL: ${url ? "configured" : "not set"}, SUPABASE_ANON_KEY: ${anonKey ? "configured" : "not set"})`
);

import { defineConfig, loadEnv } from "vite";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_SUPABASE_");
  if (
    env.VITE_SUPABASE_KEY &&
    !/^sb_publishable_[a-zA-Z0-9_-]+$/.test(env.VITE_SUPABASE_KEY)
  )
    throw Error("Only a Supabase publishable key is allowed");
  if (
    env.VITE_SUPABASE_URL &&
    !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(env.VITE_SUPABASE_URL) &&
    env.VITE_SUPABASE_URL !== "https://calendar.invalid"
  )
    throw Error("Invalid project URL");
  if (!!env.VITE_SUPABASE_URL !== !!env.VITE_SUPABASE_KEY)
    throw Error("Set both URL and publishable key");
  return { server: { host: "127.0.0.1" } };
});

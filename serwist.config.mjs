import { serwist } from "@serwist/next/config";

export default serwist.withNextConfig(() => ({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  additionalPrecacheEntries: [
    { url: "/manifest.webmanifest", revision: null },
    { url: "/offline", revision: null },
  ],
}));

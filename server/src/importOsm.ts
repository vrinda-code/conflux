/**
 * Imports named places around the campus from OpenStreetMap (via the Overpass API).
 *
 *   npm run import:osm                 add / update places from OSM, keep everything else
 *   npm run import:osm -- --replace    first delete all existing locations (e.g. old placeholders)
 *   npm run import:osm -- --radius=800   search radius in metres (default 500)
 *
 * Re-running is safe: places are matched by their OSM id, and your availability
 * toggles and manual pin moves on existing places are kept.
 */
import connectDB from "./config/db";
import Location from "./models/Location";
import mongoose from "mongoose";

const CENTER = { lat: 13.12645, lon: 77.58906 }; // MAHE Bengaluru, Govindapura, Yelahanka

const MIRRORS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface OsmElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const args = process.argv.slice(2);
const replace = args.includes("--replace");
const radius = Number(args.find((a) => a.startsWith("--radius="))?.split("=")[1] ?? 500);

// One cheap statement: every named feature that has a building / amenity / leisure / shop / ... tag.
// Fine-grained filtering happens in code (see classify), which is lighter for the public servers.
const buildQuery = () =>
  `[out:json][timeout:60];\n` +
  `nwr(around:${radius},${CENTER.lat},${CENTER.lon})["name"]` +
  `[~"^(building|amenity|leisure|shop|office|tourism|barrier|entrance)$"~"."];\n` +
  `out center tags;`;

const ATTEMPTS_PER_MIRROR = 2;

const fetchOverpass = async (): Promise<OsmElement[]> => {
  const query = buildQuery();
  const failures: string[] = [];

  for (const url of MIRRORS) {
    for (let attempt = 1; attempt <= ATTEMPTS_PER_MIRROR; attempt++) {
      try {
        console.log(`Querying ${new URL(url).host} (attempt ${attempt}) ...`);
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": "conflux-campus-app/1.0 (student project)",
          },
          body: `data=${encodeURIComponent(query)}`,
          signal: AbortSignal.timeout(75_000),
        });

        const text = await res.text();
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        // Overloaded servers sometimes answer 200 with an XML/HTML error page.
        if (text.trimStart().startsWith("<")) {
          const reason = text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
          throw new Error(`server returned an error page: ${reason}`);
        }

        const json = JSON.parse(text) as { elements?: OsmElement[]; remark?: string };
        if (json.remark && !json.elements?.length) throw new Error(json.remark.slice(0, 140));
        return json.elements ?? [];
      } catch (error) {
        const message = (error as Error).message;
        console.warn(`  failed: ${message}`);
        failures.push(`${new URL(url).host}: ${message}`);
        if (attempt < ATTEMPTS_PER_MIRROR) await sleep(4000);
      }
    }
  }

  throw new Error(
    "All Overpass servers failed (they are free public servers and are often busy).\n" +
      "Wait a few minutes and run the command again.\n" +
      failures.map((f) => `  - ${f}`).join("\n")
  );
};

// Things with names that are not useful as destinations.
const SKIP_AMENITY = new Set([
  "parking", "parking_space", "parking_entrance", "bicycle_parking", "bench", "waste_basket",
  "shelter", "toilets", "drinking_water", "bicycle_repair_station", "recycling", "post_box",
]);

interface Mapped {
  type: string;
  category: string;
}

const classify = (name: string, t: Record<string, string>): Mapped | null => {
  if (t.amenity && SKIP_AMENITY.has(t.amenity)) return null;

  if (t.barrier === "gate" || t.barrier === "entrance" || t.entrance) return { type: "Gate", category: "Campus" };
  if (/\bgate\b/i.test(name)) return { type: "Gate", category: "Campus" };

  if (t.amenity === "library" || /library/i.test(name)) return { type: "Study", category: "Academic" };

  if (["restaurant", "cafe", "fast_food", "food_court", "canteen", "bar", "ice_cream"].includes(t.amenity))
    return { type: "Food", category: "Food" };
  if (/\b(mess|canteen|cafe|cafeteria|food|kitchen|dine|dining)\b/i.test(name)) return { type: "Food", category: "Food" };

  if (t.leisure || t.sport) return { type: "Sports", category: "Sports" };
  if (/\b(ground|court|stadium|gym|sports|field|pitch)\b/i.test(name)) return { type: "Sports", category: "Sports" };

  if (t.building === "dormitory" || /\b(hostel|hb\s?\d+|residence|dorm)\b/i.test(name))
    return { type: "Hostel", category: "Hostel" };

  if (t.shop || ["bank", "atm", "pharmacy", "post_office", "clinic", "hospital", "doctors"].includes(t.amenity))
    return { type: "Services", category: "Services" };

  if (
    ["university", "college", "school"].includes(t.building) ||
    ["university", "college", "school"].includes(t.amenity) ||
    /\b(block|lab|department|school|institute|academic|auditorium|lecture|centre|center|hall)\b/i.test(name)
  )
    return { type: "Academic", category: "Academic" };

  if (t.office || /admin/i.test(name)) return { type: "Administration", category: "Campus" };
  if (t.building && t.building !== "yes") return { type: "Building", category: "Campus" };
  if (t.building === "yes" || t.tourism || t.amenity) return { type: "Campus", category: "Campus" };
  return null;
};

const run = async () => {
  const elements = await fetchOverpass();
  console.log(`OpenStreetMap returned ${elements.length} named features.`);

  const seenNames = new Set<string>();
  const docs: Record<string, unknown>[] = [];

  for (const el of elements) {
    const tags = el.tags ?? {};
    const name = (tags.name ?? "").trim();
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (!name || lat === undefined || lon === undefined) continue;

    const mapped = classify(name, tags);
    if (!mapped) continue;

    // OSM sometimes has the same name on several parts of one building; keep the first.
    const key = name.toLowerCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);

    const aliases = [tags.short_name, tags.alt_name, tags["name:en"]]
      .flatMap((v) => (v ? v.split(";").map((s) => s.trim()) : []))
      .filter((v) => v && v.toLowerCase() !== key);

    docs.push({
      osmId: `${el.type}/${el.id}`,
      name,
      type: mapped.type,
      category: mapped.category,
      aliases: [...new Set(aliases)],
      description: tags.description ?? tags.operator ?? undefined,
      latitude: Math.round(lat * 1e6) / 1e6,
      longitude: Math.round(lon * 1e6) / 1e6,
    });
  }

  if (docs.length === 0) {
    console.log("Nothing usable found. Try a larger radius, e.g. --radius=800");
    return;
  }

  await connectDB();

  if (replace) {
    const { deletedCount } = await Location.deleteMany({});
    console.log(`Removed ${deletedCount} existing locations.`);
  }

  let added = 0;
  let updated = 0;
  for (const d of docs) {
    // Keep admin edits: only fill in OSM data on first import, refresh name/type on later ones.
    const existing = await Location.findOne({ osmId: d.osmId as string });
    if (existing) {
      existing.name = d.name as string;
      existing.type = d.type as string;
      existing.category = d.category as string;
      await existing.save();
      updated++;
    } else {
      await Location.create(d);
      added++;
    }
  }

  console.log(`Done. Added ${added}, updated ${updated}.`);
  console.log("Places imported:");
  for (const d of docs) console.log(`  - ${d.name} (${d.type})`);
};

run()
  .catch((error) => {
    console.error("Import failed ❌", error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

// index.ts
import { serve } from "bun";
import { createClient } from "redis";

interface Business {
  id: string;
  name: string;
  category: string;
  lat: number;
  lng: number;
  address?: string;
  phone?: string;
  hours?: string;
  rating?: number;
}

// Connect to Redis
const redis = createClient({
  host: "127.0.0.1",
  port: 6379,
});

// Connect to Redis
await redis.connect();

// Prefix keys
const BUSINESS_KEY = "business:";
const GEO_KEY = "business_geo";

// Helper: get business from Redis
async function getBusiness(id: string): Promise<Business | null> {
  const data = await redis.get(BUSINESS_KEY + id);
  return data ? JSON.parse(data) : null;
}

// Helper: save business to Redis
async function saveBusiness(b: Business) {
  await redis.set(BUSINESS_KEY + b.id, JSON.stringify(b));
  await redis.geoAdd(GEO_KEY, {
    longitude: b.lng,
    latitude: b.lat,
    member: b.id,
  });
}

// Helper: delete business from Redis
async function deleteBusiness(id: string) {
  await redis.del(BUSINESS_KEY + id);
  await redis.zRem(GEO_KEY, id);
}

// Handlers
async function handleRequest(req: Request) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  // Nearby search
  if (method === "GET" && path === "/v1/search/nearby") {
    const lat = parseFloat(url.searchParams.get("lat") || "0");
    const lng = parseFloat(url.searchParams.get("lng") || "0");
    const radius = Math.min(
      parseFloat(url.searchParams.get("radius") || "5"),
      20,
    );

    // Use Redis GEORADIUS
    const results = await redis.geoRadius(
      GEO_KEY,
      { longitude: lng, latitude: lat },
      radius,
      "km",
      {
        WITHDIST: true,
        SORT: "ASC",
      },
    );

    const businessResults = await Promise.all(
      results.map(async (result: any) => {
        const business = await getBusiness(result.member);
        return business
          ? {
              id: business.id,
              name: business.name,
              category: business.category,
              lat: business.lat,
              lng: business.lng,
              distance: `${parseFloat(result.distance).toFixed(2)} km`,
            }
          : null;
      }),
    );

    return new Response(
      JSON.stringify({ results: businessResults.filter(Boolean) }),
      {
        status: 200,
      },
    );
  }

  // Get business by ID
  if (method === "GET" && path.startsWith("/v1/business/")) {
    const id = path.split("/").pop()!;
    const business = await getBusiness(id);
    if (!business)
      return new Response(JSON.stringify({ error: "Not found" }), {
        status: 404,
      });
    return new Response(JSON.stringify(business), { status: 200 });
  }

  // Create business
  if (method === "POST" && path === "/v1/business") {
    const data: Business = await req.json();
    if (!data.id)
      return new Response(JSON.stringify({ error: "ID required" }), {
        status: 400,
      });
    await saveBusiness(data);
    return new Response(JSON.stringify({ id: data.id }), { status: 201 });
  }

  // Update business
  if (method === "PUT" && path.startsWith("/v1/business/")) {
    const id = path.split("/").pop()!;
    const existing = await getBusiness(id);
    if (!existing)
      return new Response(JSON.stringify({ error: "Not found" }), {
        status: 404,
      });
    const data: Partial<Business> = await req.json();
    const updated = { ...existing, ...data };
    await saveBusiness(updated);
    return new Response(JSON.stringify({ id }), { status: 200 });
  }

  // Delete business
  if (method === "DELETE" && path.startsWith("/v1/business/")) {
    const id = path.split("/").pop()!;
    await deleteBusiness(id);
    return new Response(JSON.stringify({ id }), { status: 200 });
  }

  return new Response("Not Found", { status: 404 });
}

// Start Bun server
console.log(
  "Proximity service with Redis Geo running on http://localhost:3000",
);
serve({
  fetch: handleRequest,
  port: 3000,
});

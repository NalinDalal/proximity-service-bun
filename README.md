# Proximity Service

A simple proximity service for discovering nearby places such as restaurants, hotels, theaters, museums, and more. Built with **Bun**, it provides REST APIs for CRUD operations on businesses and fast nearby searches.

## Features

- Search for businesses within a user-defined radius (max 20 km)
- CRUD operations for business owners:
  - Create, Update, Delete business listings

- Retrieve detailed business information
- Haversine-based distance calculation for nearby search
- In-memory storage (can be replaced with Redis/PostGIS for production)
- Fast, low-latency API using Bun

to start using it, first run an instance of redis in bg:

```sh
docker run -d --name redis-server -p 6379:6379 redis:latest
```

then run the server:

```sh
bun run index.ts
```

## API Endpoints

### 1. Search Nearby Businesses

**GET** `/v1/search/nearby`

Query Parameters:

- `lat` – user latitude
- `lng` – user longitude
- `radius` – search radius in km (≤ 20)

**Response:**

```json
{
  "results": [
    {
      "id": "123",
      "name": "Cafe Coffee Day",
      "category": "restaurant",
      "lat": 12.934,
      "lng": 77.609,
      "distance": "1.2 km"
    }
  ]
}
```

---

### 2. Get Business Details

**GET** `/v1/business/{id}`

**Response:**

```json
{
  "id": "123",
  "name": "Cafe Coffee Day",
  "category": "restaurant",
  "lat": 12.934,
  "lng": 77.609,
  "address": "MG Road, Bangalore",
  "phone": "+91-9876543210",
  "hours": "9am–11pm",
  "rating": 4.5
}
```

---

### 3. Create a Business

**POST** `/v1/business`

**Request Body:**

```json
{
  "id": "123",
  "name": "Cafe Coffee Day",
  "category": "restaurant",
  "lat": 12.934,
  "lng": 77.609,
  "address": "MG Road, Bangalore",
  "phone": "+91-9876543210",
  "hours": "9am–11pm",
  "rating": 4.5
}
```

**Response:**

```json
{ "id": "123" }
```

---

### 4. Update a Business

**PUT** `/v1/business/{id}`

**Request Body:** Partial fields to update:

```json
{
  "phone": "+91-1234567890",
  "hours": "10am–10pm"
}
```

**Response:**

```json
{ "id": "123" }
```

---

### 5. Delete a Business

**DELETE** `/v1/business/{id}`

**Response:**

```json
{ "id": "123" }
```

---

## Installation

```bash
# Clone the repo
git clone <repo-url>
cd proximity-service

# Run the server with Bun
bun run index.ts
```

Server will start on `http://localhost:3000`.

---

## Notes

- Currently uses in-memory storage; suitable for prototyping.
- Replace the in-memory store with **Redis Geo** or **PostGIS** for production-scale, low-latency queries.
- Haversine formula is used to calculate distances between coordinates.
- Max search radius is enforced at 20 km.

---

## License

MIT License

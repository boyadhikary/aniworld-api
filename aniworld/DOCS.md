# AniWorld Scraper API Documentation

This API allows you to scrape anime data from `toonstream.dad`, `animesalt.ac`, and `watchanimeworld.net`.

**Base URL:** `https://aniworld.adhikaryalif.workers.dev`

---

## 1. Homepage API
Fetches the latest anime episodes/series from the home page.

- **Endpoint:** `/api/home`
- **Method:** `GET`
- **Query Parameters:**
  - `site` (optional): `toonstream` (default), `animesalt`, or `aniworld` (for watchanimeworld.net)

- **Example Usage:**
  - `GET /api/home?site=toonstream`
  - `GET /api/home?site=aniworld`

- **Response Format:**
```json
{
  "site": "toonstream",
  "url": "https://toonstream.dad/home/",
  "data": [
    {
      "sectionTitle": "Fresh Drops",
      "posts": [
        {
          "title": "Anime Title",
          "link": "https://toonstream.dad/series/title/",
          "image": "https://image.tmdb.org/t/p/w185/...",
          "episode": "1x1"
        }
      ]
    }
  ]
}
```

---

## 2. Info Page API
Fetches detailed information and the list of episodes for a specific anime series.

- **Endpoint:** `/api/info`
- **Method:** `GET`
- **Query Parameters:**
  - `url` (required): The full URL of the series page.

- **Example Usage:**
  - `GET /api/info?url=https://toonstream.dad/series/solo-leveling/`

- **Response Format:**
```json
{
  "title": "Solo Leveling",
  "image": "https://image.tmdb.org/t/p/w185/...",
  "overview": "They say whatever doesn’t kill you makes you stronger...",
  "genres": ["Action", "Adventure"],
  "languages": ["English", "Hindi", "Japanese"],
  "duration": "24 min",
  "year": "2024",
  "seasons": "2",
  "episodes_count": "25",
  "cast": ["Actor Name", "Another Actor"],
  "seasonList": [
    {
      "name": "Season 1",
      "season": "1",
      "post": "3292"
    }
  ],
  "episodes": [
    {
      "title": "Episode Title",
      "link": "https://toonstream.dad/episode/title-1x1/",
      "episode": "1x1"
    }
  ]
}
```

---

## 3. Search API
Allows you to search for anime on the selected site.

- **Endpoint:** `/api/search`
- **Method:** `GET`
- **Query Parameters:**
  - `query` (required): The search term (e.g., `solo leveling`).
  - `site` (optional): `toonstream` (default), `animesalt`, or `aniworld`.

- **Example Usage:**
  - `GET /api/search?query=naruto&site=toonstream`

- **Response Format:**
```json
{
  "query": "naruto",
  "site": "toonstream",
  "searchURL": "https://toonstream.dad/home/?s=naruto",
  "data": [
    {
      "title": "Naruto Shippuden",
      "link": "https://toonstream.dad/series/naruto-shippuden/",
      "image": "https://image.tmdb.org/t/p/w185/...",
      "info": "24min"
    }
  ]
}
```

---

## 4. Stream Link API
Extracts the direct embed `iframe` link for a specific episode. For Toonstream, it automatically resolves intermediate players to the final video source.

- **Endpoint:** `/api/stream`
- **Method:** `GET`
- **Query Parameters:**
  - `url` (required): The full URL of the episode page.

- **Example Usage:**
  - `GET /api/stream?url=https://toonstream.dad/episode/solo-leveling-1x1/`

- **Response Format:**
```json
{
  "url": "https://toonstream.dad/episode/solo-leveling-1x1/",
  "stream_link": "https://as-cdn21.top/video/...",
  "all_streams": [
    "https://as-cdn21.top/video/...",
    "https://short.icu/..."
  ]
}
```

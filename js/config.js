/*
 * Google Maps browser key (ADR 0003).
 *
 * This key is meant to be public: it's sent to Google from every
 * visitor's browser anyway. It's protected by its restrictions in
 * Google Cloud, not by being secret:
 *   - Websites: https://jocichon.github.io/joes-decision-maker/* and
 *     http://localhost:8000/* only
 *   - APIs: Maps JavaScript API and Places API (New) only
 *   - A daily request cap on Places
 *
 * Never put any other key here.
 */

export const GOOGLE_MAPS_API_KEY = "AIzaSyD3PRG1QOgbvpoQugZ9cfOb4Ytfj58FvEk";

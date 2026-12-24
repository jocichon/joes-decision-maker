# ADR 0005: How Dinner Dice picks its six places

- **Status:** Accepted
- **Date:** 2026-12-19 (updated 2026-12-23)
- **Deciders:** jocichon

## Context

The die has six faces. Each face should be a restaurant that is nearby and open now. Users can narrow the search by price and rating. Lookups count against the free tier (ADR 0002), so the app should make as few as possible.

The app exists to reduce decision fatigue, so the filters are kept to a minimum. There is no cuisine filter.

## Options

### Option A: The six closest open places

Search for open restaurants ranked by distance, and take the first six.

- **Pros:** predictable; the places really are the closest; the list is easy to explain.
- **Cons:** the same six places come up every time from the same spot.

### Option B: Six random open places within a radius

Fetch up to 20 open places, and pick six at random.

- **Pros:** more variety between visits.
- **Cons:** can skip the place across the street for one 2 km away; harder to explain why a place is on the die.

## Decision

Use **Option A, the six closest open places**, found with Google's **Text Search** (query "restaurants") rather than Nearby Search. Only Text Search can filter by open-now, rating and price on Google's side.

### The search

| Setting | Value |
|---|---|
| Query | `restaurants`, with `includedType: restaurant` |
| Open now | `openNow: true`, always on and not shown as a control |
| Ranking | `rankPreference: DISTANCE` |
| Area | A circle around the user's rounded location (ADR 0004) |
| Results | `maxResultCount: 6` |
| Price | `priceLevels` from the Price control, if set |
| Rating | `minRating` from the Rating control, if set |
| Fields | `id`, `displayName`, `location`, `primaryTypeDisplayName`, `googleMapsURI`. No rating, price or hours fields, so lookups stay on the cheaper Pro tier (to be confirmed in the spike). |

### The controls

- **Price:** Any · $ · $$ · $$$ (default: Any)
- **Rating:** Any · 4+ · 4.5+ (default: Any)
- Changing a filter doesn't search right away. The new search runs on the next roll, so tapping through options doesn't use up the quota.
- The two choices are remembered on the device (ADR 0004).

### Picking the winner

- Pick with `crypto.getRandomValues`, choosing among the real places only, then animate the die to land on the winner.

### Fewer than six places

- Faces with no restaurant are left blank (plain wood). The die never lands on a blank face, so every listed place has an equal chance.
- **Zero places:** show "Nothing matches right now". If a filter is set, offer "Loosen filters"; otherwise, a button back to the wheel. Don't roll.

### Re-rolling

- **Roll again:** pick again from the same six, with no new lookup. The same place can come up twice.
- **Not this one:** remove the current place from the die for this visit, then roll again.
- **New lookup only when:** a filter has changed, the location has changed, or the list is more than 15 minutes old. Switching to another screen and back doesn't search again, so moving around the app doesn't use up the daily limit.
- The list lives in memory only and is gone when the page closes.

## Consequences

- Lookups are counted per visit or filter change, not per roll.
- Strict filters (for example, $ and 4.5+) will often return fewer than six places, so blank faces will be common with filters set.
- The result card can't show a rating, price or closing time without requesting those fields, which would move lookups to the Enterprise tier. It shows name, distance and type.
- Same location and same filters give the same six places. Option B can be revisited if that gets boring.

## To confirm in the build spike

- Filtering by `minRating` and `priceLevels` without requesting the rating and price fields keeps the request on the Pro tier.
- How places with no rating are treated when `minRating` is set.

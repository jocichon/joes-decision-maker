# Joe's Decision Maker

A small, mobile-first web app for when you can't make up your mind.

- **The wheel:** add your options, tap Spin, and the wheel picks one.
- **Dinner Dice:** roll a wooden die showing the six closest restaurants that are open now, filtered by price and rating.

Built for Joe and his family. Status: in development.

## Running locally

There's no build step (ADR 0001). Serve the folder and open it in a browser:

```sh
python3 -m http.server 8000
```

Then go to http://localhost:8000. Opening `index.html` directly from disk won't work, because the app uses JavaScript modules and location access.

## Running tests

Requires Node 22 or later. No install needed. From the project folder:

```sh
node --test
```

Node finds every `*.test.js` file on its own.

## How decisions are made

Architecture decisions are recorded in [`docs/adr/`](docs/adr/). Every change goes through a pull request and is reviewed against the checklist in [`.github/pull_request_template.md`](.github/pull_request_template.md).

## Privacy

The app stores nothing about you except your wheel options and Dinner Dice filters, and those stay on your device. Dinner Dice sends your approximate location to Google to find nearby restaurants. See [ADR 0004](docs/adr/0004-location-and-data-handling.md).

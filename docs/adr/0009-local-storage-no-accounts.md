# ADR 0009: Save settings in localStorage, with no accounts

- **Status:** Accepted
- **Date:** 2026-12-19
- **Deciders:** jocichon

## Context

The app should remember the wheel's options and the Dinner Dice filters between visits. It has no backend (ADR 0001).

## Options

### Option A: localStorage on the device

- **Pros:** no backend, no sign-in, no personal data leaves the phone; works offline; a few lines of code.
- **Cons:** settings don't sync between devices; clearing browser data, or private browsing, loses them; each browser keeps its own copy.

### Option B: Accounts with cloud sync

- **Pros:** settings follow the user across devices; lists could be shared with family.
- **Cons:** needs a backend and sign-in; stores personal data, which means security and privacy work; far beyond a family app's needs.

## Decision

Use **Option A, localStorage**, with no accounts.

### What's stored

| Key | Contents |
|---|---|
| `jdm-options` | The wheel's options: an array of up to 12 strings |
| `jdm-dinner-filters` | `{ price, rating }` |

Nothing else. In particular, no location and no restaurant results (ADR 0004).

### Rules

- Wrap every read and write in `try/catch`. Storage can be unavailable, full, or blocked in private browsing, and the app must still work without it.
- Validate what's read back. If it's missing or malformed, use the defaults.
- If the stored format ever changes, keep the old key readable or convert it, so people don't lose their lists.

## When to revisit

If the family wants shared lists, for example one wheel everyone can edit.

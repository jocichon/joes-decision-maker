# ADR 0011: Workflow: the assistant opens PRs, the developer approves

- **Status:** Accepted
- **Date:** 2026-12-23
- **Deciders:** jocichon

## Context

The app is built with help from an AI assistant (Claude). The developer wants to stay in control of every decision and every line that reaches `main`. Copying code from a chat and pasting it into files turned out to be a likelier source of mistakes than the code itself: lines get missed, and editors reformat on save.

## Options

### Option A: The assistant opens PRs, the developer reviews and merges

The assistant writes the change on a branch and opens a PR. The developer reads the diff, asks for changes, and approves and merges when satisfied.

- **Pros:** the files are exactly what was written, with no copying; the diff on GitHub is the single place to review; nothing reaches `main` without the developer's approval.
- **Cons:** the assistant needs write access to the repo, through the Claude GitHub App; the developer must actually read each diff, not just approve it.

### Option B: The assistant suggests, the developer pastes and commits

- **Pros:** the assistant needs no access to the repo.
- **Cons:** copying and pasting introduces errors; the developer reviews the code twice, once in chat and once in the diff.

## Decision

Use **Option A**.

### Rules

- The assistant works on a branch for each PR and never pushes to `main`.
- The assistant never merges. Only the developer approves and merges.
- One concern per PR, small enough to read in a few minutes.
- The assistant writes the PR description: what changed, how it was tested, and which ADR it relates to.
- Changes the developer asks for are made as new commits on the same branch, so each round of review is visible.
- Any decision worth recording gets an ADR, in or before the PR that implements it.
- `main` is the deployed branch (ADR 0001), so it only changes through merged PRs.

### Review checklist

- [ ] I've read and understand every line of the diff.
- [ ] Tested locally on a phone-sized screen.
- [ ] Accessibility checks from ADR 0010 done for any UI change.
- [ ] No API key other than the restricted browser key (ADR 0003).
- [ ] Related ADR added or updated, if needed.

## When to revisit

If PRs start being approved without a full read of the diff, go back to Option B or make PRs smaller.

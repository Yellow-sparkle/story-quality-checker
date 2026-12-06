# Privacy policy: Story Quality Checker

Last updated: 6 December 2026

Story Quality Checker is an Atlassian Forge app with a Rovo agent. It reviews a Jira story and flags what is missing. This page explains what the app reads, stores and writes.

## Where it runs
The app runs on Atlassian's Forge platform (Runs on Atlassian). It declares no external domains and calls no third-party service, so story text is not sent anywhere outside Atlassian.

## What it reads (`read:jira-work`)
- Only the Jira issue you ask it to check, read as you, so it sees only what you can already see.
- It uses the issue's title, description and acceptance criteria, plus the summary of the parent epic if there is one.
- The flags, with short quotes from the story, go back to Rovo, Atlassian's own AI, which writes the reply in your chat.

## What it stores (`storage:app`)
When you answer a flag ("I'll fix it", "I need input" or "Not an issue"), the app saves in Forge app storage only:
- the issue key, the flag number and the rule ID,
- your answer, the rules version and a timestamp.

It never stores story text, quotes, comment text or user IDs.

## What it writes to Jira (`write:jira-work`)
Only one thing: a clarifying comment on the story, and only after you have seen a preview of the exact text and replied "post it". The comment is posted as you.

## Logs
App logs hold event names, counts, rule IDs and issue keys, never story text or user IDs. A test log with story quotes exists only for our own test project and is off unless we switch it on in our development environment.

## When you uninstall
Atlassian soft-deletes the app's stored data and then removes it under its data retention rules for Forge-hosted storage ([Atlassian's data lifecycle page](https://developer.atlassian.com/platform/forge/storage-reference/hosted-storage-data-lifecycle/)).

## Contact
Questions or requests: open an issue at https://github.com/yellow-sparkle/story-quality-checker/issues

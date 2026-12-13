# PR titles

Same format as commit messages:

```
<type>: <description> [<ISSUE-ID>]
```

This matters most for squash merges: the PR title becomes the commit on the target branch, so a vague
title stays in the history for good.

Examples:

```
feat: rename a saved report inline [42]
fix: footer shows the wrong item count [57]
chore: move lint to the flat config
ci: run the quality gate on pull requests
```

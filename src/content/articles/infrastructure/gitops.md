---
title: "GitOps with Argo CD on a single node"
summary: "How one repository became the source of truth for a single Kubernetes node: Argo CD managing itself, an app of apps, and images pinned by digest by the merge itself."
project: lagom
group: infrastructure
order: 2
published: 2026-11-09
updated: 2026-12-17
adrs: ["0009", "0015", "0017", "0021"]
---

If a server can be changed by hand, nobody can say what it runs. Here the cluster corrects anything that drifts from Git, so every change is a reviewed commit.

## How it works

The loop has one moving part, Argo CD, a program in the cluster that works like a thermostat: the `main` branch sets the target, and Argo CD adjusts the cluster until it matches. A manual change is undone on the next pass (`selfHeal`), and an object removed from Git is deleted (`prune`).

[Source: architecture](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/architecture.md#L105-L109)

![Flow from a merged pull request to the cluster: main is polled by Argo CD, which applies the difference; a change made by hand is reverted by selfHeal](/diagrams/infrastructure-gitops.svg)

Argo CD polls Git every 120 seconds plus up to 60 seconds of jitter, so a merge lands within about three minutes.

[Source: deploy docs](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/architecture.md#L1086-L1093)

What to run is an app of apps: one `root` Application, the object that tells Argo CD which path to apply, watches `infra/apps/` and creates every Application there, Argo CD's own included. Adding a component means adding one file.

[Source: the Argo CD decision](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0009-argocd-bootstrap-and-self-management.md#L46-L57) · [Source: app of apps today](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/platform.md#L74-L82)

Code arrives as an image named by its digest, a fingerprint of the exact bytes, and the merge itself pins it: when a push to `main` publishes an image, a workflow writes its digest into prod's values file and pushes that one-line commit, and Argo CD rolls the code server onto it. Until staging was retired, a digest was pinned in staging first and promoted to prod by a second pull request; [One Dagster, and a merge that reaches production](/projects/lagom/orchestration/merge-to-production/) tells that change.

[Source: images pinned by the merge](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/platform.md#L259-L273) · [Source: the registry decision](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0015-images-on-ghcr.md#L54-L72)

## The trade-off

Argo CD manages itself, so a bad change to its own values can break the tool that would apply the fix. Pruning is therefore off on the `argocd` Application, and the runbook keeps a `helm upgrade` command as the break-glass path.

[Source: the Argo CD decision](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0009-argocd-bootstrap-and-self-management.md#L83-L90)

This holds only inside the cluster: the server, its firewall, the access rules, the login application and its DNS records, the storage buckets, the external alarm check and the Telegram bot are created by hand from the runbook.

[Source: outside the cluster](https://github.com/FilipeFantini/lagom/blob/736618f60d91727d53460ee20a970f96eab5ed5a/docs/platform.md#L39-L43)

In the first test, on 2026-10-13, a merged change was applied 66 seconds after the merge, and a manual `kubectl scale` was reverted after 2 seconds.

[Source: deploy docs](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/architecture.md#L1095-L1100)

## Details

Installing Argo CD, the image flow and registry alternatives, the race between Applications on an empty cluster, the removed repository credential, and the k3s components moved under Git:

[Source: the Argo CD decision](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0009-argocd-bootstrap-and-self-management.md#L29-L37) · [Source: the registry decision](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0015-images-on-ghcr.md#L35-L50) · [Source: its consequences](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0015-images-on-ghcr.md#L99-L107) · [Source: handing over to Argo CD](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/architecture.md#L1058-L1068) · [Source: the public repository decision](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0017-public-repository-from-a-snapshot.md#L1-L5) · [Source: the k3s components decision](https://github.com/FilipeFantini/lagom/blob/c98710575c9fb5bc76463aa01750df27e9158019/docs/adr/0021-k3s-packaged-components-under-git.md#L30-L36)

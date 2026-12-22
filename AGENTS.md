# Repository instructions

- To install, update, or migrate, follow
  [the setup skill](skills/setup/SKILL.md) and do the work. Leave the user only
  the interactive acceptance steps.
- Core holds reusable engineering behavior and has no startup hook. Keep
  personal preferences, machine paths, private URLs, and host defaults in a
  separate extras repository, and out of core's catalogs.
- Raise the plugin version in all three host manifests when packaged contents
  change, and a changed skill's `metadata.version`. See
  [CONTRIBUTING.md](CONTRIBUTING.md) for checks and version rules.
- Test plugins in temporary profiles, as described in
  [installation verification](docs/verify-install.md). Do not copy credentials,
  or change a live marketplace or deployment pin, as part of a test.

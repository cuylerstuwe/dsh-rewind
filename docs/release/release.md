# Distribution and DSH compatibility

Build and pack the fork locally using the [install instructions](../../README.md#install-this-fork). Run `npm run check` before packing. CI runs the same checks with read-only repository access.

`engines.dsh` declares the supported DSH range. The optional DSH peers mirror that range for older loaders. The development dependencies pin the host libraries used for compatibility tests. Update the [compatibility audit](../compat/audit.md) and verify both host and client entry points when adapting to a new DSH line.

The fork also admits the exact DSH version `0.2.2-alpha.3`. To validate that host, run the checks with its own DSH packages, Cordis, Schemastery and React, then install the packed build into a disposable web profile. Confirm the v1 health response and browser plugin mount before installing it in a working profile.

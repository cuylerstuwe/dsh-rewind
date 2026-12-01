# Browser diagnostics

All browser diagnostics are off by default. To investigate a rewind problem, enable logging for this DSH origin in DevTools and reload the page.

```js
localStorage.setItem('dsh-rewind.debug', 'dsh-rewind*')
```

To limit output to a single subsystem, use a value such as `dsh-rewind:preview`, `dsh-rewind:refill` or `dsh-rewind:boot`. The boot line shows the plugin version and client build hash. Comma-separated names select multiple subsystems.

Diagnostics go to the browser console and may contain session identifiers, file paths and error details. Review any excerpt before sharing it. Clear the switch after investigating.

```js
localStorage.removeItem('dsh-rewind.debug')
```

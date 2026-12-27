# Security policy

Security fixes target the latest desktop release. Check the [changelog](CHANGELOG.md) and the version shown in your browser before reporting a problem. Installation and updates are manual.

## Report a vulnerability privately

1. If available, open **Security → Report a vulnerability** in this GitHub repository. See [GitHub's reporting guide](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability).
2. If the button is unavailable, open an issue asking for a private reporting channel. Omit the vulnerability details until a private channel is available.
3. Include the extension version, browser, operating system, expected behaviour, impact and steps using invented data. A minimal change to a synthetic test fixture is ideal.

Do not send credentials, cookies, tokens, private links, request captures, student identifiers, grades, real feedback, portal HTML or signing keys, even in a private report. Avoid posting details publicly until maintainers have assessed the risk.

## Safe testing and recovery

Use the local [test suite](CONTRIBUTING.md). Never start, fill or submit a live survey to reproduce a bug. This project grants no permission to test university systems or use anyone else's account.

If the extension behaves unexpectedly, stop the batch and disable the extension. Check official survey status in Qalam before trying another action. A missing confirmation can mean the request already reached the portal. Disabling the extension does not reverse university records.

## What to check in a release

Review the [manifest](extension/manifest.json), especially any new site or API permissions. The download includes local scripts, styles, the settings page, the manifest and the MIT licence. Compare the archive with the published checksum and source using the [build instructions](CONTRIBUTING.md). A checksum published alongside a file helps detect accidental changes. It does not independently authenticate the publisher.

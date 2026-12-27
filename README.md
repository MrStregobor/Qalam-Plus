# Qalam+

**Attendance planning, grade comparisons and feedback review for NUST Qalam.** A desktop browser extension that adds information to the portal pages you already use.

[Download Qalam+ 0.6.1](downloads/Qalam-Plus-0.6.1.zip?raw=true) · [SHA-256](downloads/Qalam-Plus-0.6.1.zip.sha256) · [Privacy](PRIVACY.md) · [Changes](CHANGELOG.md) · [MIT licence](LICENSE)

Qalam+ is an independent project. NUST does not maintain this extension. Use it in accordance with your institution's rules. Check official records before making academic decisions.

![Dark Qalam+ dashboard with example courses, attendance allowances and comparisons](docs/dashboard.png)

*Preview from a local test page. All people, courses and records shown here are fictional.*

## Install in two steps

1. **Download and extract** the [extension ZIP](downloads/Qalam-Plus-0.6.1.zip?raw=true) into a permanent folder. On Windows, right-click and choose **Extract All**. If GitHub shows a file page, click **Download raw file**.
2. Open `brave://extensions` in Brave or `edge://extensions` in Edge. Enable **Developer mode**, click **Load unpacked** and select the extracted folder containing `manifest.json`. Keep that folder in place.

Sign in directly on [Qalam](https://qalam.nust.edu.pk/) and refresh the [Dashboard](https://qalam.nust.edu.pk/student/dashboard). Look for **Appearance** beside the breadcrumbs. If you downloaded the entire repository through **Code**, select its [extension](extension/) folder in step 2.

Tested in Brave on Linux with simulated portal pages. The Windows download uses the same files. Windows and Edge are preview targets awaiting native testing. The package has no automatic updater. [Edge installation guide](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading)

## Explore the portal

| Page | What Qalam+ adds |
| --- | --- |
| Dashboard | Absence or recovery estimates, latest class dates and the gap from the class average on each course card |
| Attendance | A combined attendance estimate, separate lecture and lab history, and a planner for future classes |
| Results | One comparison chart per course with matched marks and a credit-weighted semester summary when enough information is available |
| Grade Book | Differences beside individual marks, weighted category gaps and a local what-if slider |
| Appearance | Dark, light, system and original modes, glass effects, larger text, high contrast, reduced motion and per-page controls |

The planner uses a 75% target. Mixed four-credit courses assume a 3+1 lecture/lab split and mixed three-credit courses assume 2+1. Confirm those rules for your course. Missing or ambiguous data may leave a card blank. [How the estimates work](docs/calculations.md)

## Review feedback

Open **QA Feedback → Qalam+**. Select individual course or teacher forms and choose ratings. The assistant offers editable comments from a local phrase library. Read every suggested comment and adjust it to reflect your own experience.

- **Preview All → Open Selected** opens linked pages without pressing Start Survey. **Open & Start Selected** can create attempts. Keep the list and all linked tabs open.
- **View all answers** shows verified questions, ratings and overrides. Existing answers are preserved unless you explicitly replace them. Completed or incompatible forms are excluded.
- **Fill Only** requires acknowledging that Qalam might save edits immediately. **Fill & Submit All** requires a second confirmation. Submission may be irreversible.
- **Stop remaining** prevents later forms from running. A request already sent may finish. If a result is uncertain, check the official status before taking further action.

## Update, troubleshoot or remove

- **Update** after finishing any open work. Replace the files in the same folder, click **Reload** on the extension card and refresh Qalam. Keep only one copy enabled.
- **Missing cards** can indicate an expired session, disabled panel, unmatched course or changed portal layout. Check site access and **Appearance → More settings**. Open the original Qalam record to confirm the information.
- **Blocked survey** means the assistant could not verify the form. Check the linked tab and your sign-in. Use the native form if it remains unsupported.
- **Remove** Qalam+ through the browser's extensions page and reload Qalam. See [Privacy](PRIVACY.md) for stored settings and clearing options.

## Contribute

[Build and test locally](CONTRIBUTING.md) · [Report a security concern](SECURITY.md) · [Read the source](extension/)

Please use fictional examples in issues and pull requests. Never share account details, real survey links, student records or unredacted portal captures.

Released under the [MIT License](LICENSE). Copyright © 2026 [MrStregobor](https://github.com/MrStregobor).

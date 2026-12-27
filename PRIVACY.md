# Privacy in Qalam+

Qalam+ is an independent desktop browser extension. It runs locally. There is no Qalam+ account, analytics service, advertising network, crash reporter or remote AI service. Sign in only on the official [NUST Qalam site](https://qalam.nust.edu.pk/).

## What the extension can see

The [manifest](extension/manifest.json) lists the Qalam addresses where scripts run. The appearance script styles student pages, surveys and a short list of service pages. These pages may display sensitive profile, academic or financial information. The extension has access to page content where it runs. It does not run on the login page or request permission to read cookies.

| Feature | Data used | Where it goes |
| --- | --- | --- |
| Dashboard, Attendance and Results | Course links, terms, credits, class dates and counts, weights, marks and displayed averages | Computed in the open page. The browser fetches related pages from the same Qalam site using the current sign-in. |
| Appearance | Theme, display settings and enabled panels | Saved in this browser profile using local extension storage. |
| Feedback | Course and instructor labels, survey links, question wording, existing answers, draft ratings and comments | Used in memory in the list and survey tabs. Extension messages coordinate those tabs. Form actions go to Qalam. |
| Tab matching | Browser tab IDs and the ID of the list document that opened them | Held in browser session storage. Entries are removed when the linked tabs close. |

The only requested extension API permission is `storage`. Site access is also necessary for the listed content scripts. Qalam+ does not save credentials, survey URLs, marks, attendance records or feedback answers in its persistent settings. It does not send them to the project maintainers or GitHub. Browser history, browser session recovery and Qalam's own records are outside the extension's control.

## Feedback can change university records

Opening a link loads a page on Qalam. **Open & Start Selected** can record a survey attempt. **Fill Only** can save answers immediately if the portal autosaves. **Fill & Submit All** requires another confirmation and may be irreversible. Stopping a batch prevents future operations and cannot undo a request already sent. Comments come from a local phrase library or your own text. Check that each answer reflects your experience.

## Your controls

- Open **Appearance → More settings** to disable academic panels and their associated reads. **Original** restores the portal styling and leaves enabled panels active.
- Use **Reset appearance** to restore display defaults. In the feedback assistant, choose **Clear extension data → Clear data** to clear local preferences, drafts and saved phrases from the current list. This does not clear server records.
- Finish any pending work before closing survey tabs. Reloading the list discards its drafts and breaks its links to open surveys. To remove the extension, use your browser's extensions page and refresh Qalam.
- For help, share only invented examples. Keep screenshots, survey links, page exports, account details and real academic records out of issues and pull requests. See [Security](SECURITY.md) for private reports.

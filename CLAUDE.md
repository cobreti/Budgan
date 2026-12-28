# Project instructions

## UI text and formatting
Do not use special Unicode characters (non-breaking or narrow spaces, soft hyphens, zero-width characters and the like) to control layout or behaviour, whether literal or escaped (`\u00a0`), in code or in strings. Use a normal character and get the effect with proper HTML structure and CSS, for example a `<span>` with `white-space: nowrap` to keep a value on one line.

Exception: the `&nbsp;` entity is allowed in HTML content, such as component templates.

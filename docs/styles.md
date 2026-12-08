# Styles

Everything that the extension shows is built with [Ring UI](https://github.com/JetBrains/ring-ui), the components that YouTrack is built with, so that it does not look out of place.

- Use the component of Ring UI for the thing, as it looks by default, so that a thing looks the same in every place: a user is the rounded square of `Avatar`, also where a page of YouTrack draws a circle. Look at the page first for how YouTrack says such things there.
- A component says how something looks. Our CSS only says where it is: no colors, no fonts, no borders, no radius. Use `Text` for text.
- The table of contents is the one that YouTrack shows beside an article, which has rules of YouTrack on Ring UI's `List`: a line toward the text in `--ring-line-color`, and links of at most two lines in `--ring-line-height-lower`. They are the only rules of ours that say how something looks.
- The page owns the theme. Nothing of ours sets a `--ring-*` property, so the badges are light or dark with YouTrack. The popup has the `ThemeProvider` of Ring UI.
- The color of a state or a priority belongs to the project, and YouTrack returns it.

YouTrack's own content stays where it is, and nothing of ours is before it or inside a link of it. The table of contents is the exception: the issue and its table of contents are centered together, as YouTrack does with an article and its table of contents. A badge comes after what it is about, a `--ring-unit` apart, and badges are half of it apart. In a list of issues they are a column at the end of the rows. Where YouTrack has a gap of its own there, it is that one.

A row of issues shows a fact as a badge. The view of an issue says it as a sentence, in `Text` and `Link`, where YouTrack already says such things: after "Created by" and "Updated by", and after a count of links. Nothing is put where YouTrack has nothing of its kind.

A badge is a component of Ring UI in a `Badge`, which places it in its row. `TextBadge` is the one for a text. Ring UI calls its component `Tag`, but a tag in YouTrack is what a user adds to an issue, so no name of ours contains it. A badge is never positioned, because YouTrack covers linked issues with "Expand all", and adds nothing to the height of its row. A popup of Ring UI is the exception, in front of the page. It is in the shadow root of its badge, where the rules of Ring UI are. A badge sets the weight that it would inherit from the bold title of a swimlane, and a popup the cursor. The list of subtasks crosses out the resolved ones in the secondary color, as YouTrack's list does, because `List` has no look for them.

The styles are plain CSS files. A library that inserts styles at runtime, such as styled-components, would insert them into the shadow root of every issue.

- The facts of an issue are in a shadow root, where the rules of the page do not apply, so their classes need no CSS modules. They still inherit from the page, such as the font and the `--ring-*` properties.
- The button of a board is in a shadow root too, beside YouTrack's own buttons, with `toolbar_button.css`. `collapsed_swimlanes.css`, `linked_issues.css` and `issue_toolbar.css` are the only stylesheets of ours that apply to the page itself, and only while they are needed. `issue_toolbar.css` puts the gap between the buttons of the summary that YouTrack 2026.4 puts there and an older YouTrack does not. `linked_issues.css` lets only the summary of a linked issue make room for the badges, because YouTrack also shrinks the column of the stars in a row that is too full, and the ids move with it.
- Keys pressed in a shadow root stop there, because YouTrack would take them for its shortcuts. `PageHosts` hands them to the shortcuts of Ring UI, which listen on the document.
- `List` of Ring UI places its rows with react-virtualized, which measures the list when it opens and notices a resize with styles that it puts in the head of the document, where they do not reach a shadow root. A list opened again was measured before its popup had a width, so a list of ours turns `renderOptimization` off, and its rows take the width of the popup.
- A board can have hundreds of cards, so `PageHosts` has `onlyInView`, with which only the cards in and near the view have a host, and request their issues.
- `page_hosts.css` is imported with `?inline`, and each `PageHosts` shares it as one stylesheet among its shadow roots. Without `?inline`, WXT adds the file to the page, where it does not reach the facts.
- `@ring-ui tag, avatar;` in a CSS file stands for the rules of these components. `ring_ui_rules.ts` puts them there in the build, the tests and the page check. Name every component that the facts use. The keyframes that these rules animate come with them, and with `popup` the position tries that a popup names in its style. The whole style sheet of Ring UI would set the light theme on every shadow root, and is 189 kB instead of 48 kB.
- `@jetbrains/ring-ui-built` is compiled, so it needs no webpack. Its rules are in a cascade layer, in `page_hosts.css`, `toolbar_button.css` and `popup.css`, where a rule of ours wins over them in any order.
- In the popup, a component imports the CSS file beside it. Once its classes collide with another component's, rename the file to `.module.css`.

# The promo tiles

What the small promo tile and the marquee promo tile say, and why. Change this first, then the pictures. They share the frame of [the screenshots](screenshots.md).

## Where they are seen

- **The small promo tile, 440 by 280,** is shown on the home page of the store, on the pages of a category, and in the results of a search, among the tiles of other extensions, on a light gray page, often at half the size. An extension without one is listed after those that have one. It is the first thing of Trackside that most people see, before its name is known to them.
- **The marquee promo tile, 1400 by 560,** is shown only if the store chooses Trackside for the carousel at the top of its home page, and it cannot be chosen without one. It is seen by people who were not looking for Trackside.

## What the store asks

From [the images](https://developer.chrome.com/docs/webstore/images) and [the best listing](https://developer.chrome.com/docs/webstore/best-listing) of the Chrome Web Store:

- They say the brand first, and are not just a screenshot.
- They have little or no text, and work at half the size.
- Their colors are saturated, with little white or light gray, and they fill the whole tile, with edges that stand out on a light gray page.
- They are simple and uncluttered, and their branding matches the icon and the screenshots.
- They claim no rank or award, such as "Number one".

## What they must say

- **The small tile** says, in one glance and almost without words: this is Trackside, it is for YouTrack, and it puts colored facts on the board. Its name and "for YouTrack" are the only words. The badges say the rest.
- **The marquee** is the billboard of the first screenshot: the brand, and the one sentence that makes a stranger stop, "Stop clicking into issue after issue." Its picture proves it with a whole board that answers.

The first marquee failed this: its chips carried labels such as "Depends on an unresolved issue", which are the sentences the screenshots dropped, and its pink background put the pink of the icon behind a pink "Critical" badge. The first small tile was the icon and the name only, and said nothing of what Trackside does. The next attempt, a strip of badges and two scraps of a board, was too small to read at half the size, and its gray bars looked like a page still loading.

## The frame

The frame of the screenshots: the dark navy, `#121826`, with a soft glow of the pink of the icon, and Inter for the words, white, with the payoff in pink. Beside the light tiles of a store page, the navy has the sharpest edge, and it is the frame the screenshots that follow use. The pink of the icon was tried as the background: it is more saturated, but it looked like the tiles that failed, and the badges bring the saturation.

The picture is the swimlanes of a real board of YouTrack, collapsed to one row each, with their titles, their ids and the badges of Trackside. It is turned a little, as if picked up from the board, and fades into the navy, so that the navy frames every edge of the tile and the board seems to go on.

## The small promo tile

The icon and "Trackside" side by side in the upper left, with "for YouTrack" below the name. Below them, the right end of four swimlanes: the badges "Critical", "In Progress", "6d", "Blocked", the subtask progress and the assignees. The titles and ids fade into the navy on the left, and the fourth row fades out at the bottom. At half the size, the name reads, and the badges read as rows of color.

## The marquee promo tile

On the left, the icon with "Trackside" and "for YouTrack", and under them the headline of the first screenshot, "Stop clicking into / issue after issue.", whose second line is pink. On the right, eight swimlanes of the board with every badge, fading into the navy at the bottom. The navy stays the largest color, and the board never touches an edge.

## The social preview

[social_preview.png](social_preview.png), 1280 by 640, is the card that Slack, X, LinkedIn and others show for a link to the repository. It is the marquee at the size GitHub asks for, with the headline a little smaller so that the board keeps clear of it, and nothing important near an edge, which some of them crop. GitHub takes it only by hand: Settings of the repository, General, Social preview.

## Before a tile is done

- [ ] It says the brand first: the icon, the name and "for YouTrack", in white, read at half the size.
- [ ] It has no words of its own but the name, "for YouTrack" and, on the marquee, one headline.
- [ ] Its only color, but for the icon and the pink of the words, is the badges of Trackside.
- [ ] Most of it is navy, not white or light gray, it fills the whole tile, and the navy frames every edge.
- [ ] It looks like the screenshots: the same navy, the same glow, the same type, the same board.
- [ ] It claims no rank or award.
- [ ] It is a 24-bit PNG without alpha, of exactly its size.

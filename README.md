# A Christmas sweater with a loose thread

**https://slowbro213.github.io/xmas/**

Pull the thread and the sweater comes undone, to the sound of "Jingle Bells" on a
music box. Behind it are a letter and the Christmas market in Bratislava's Old Town,
with a big tree and Santa flying past. Nearly everything in the city does something
when you tap it, and so does the sky.

## Changing the words

Everything written on the page is in [`text.js`](text.js): the words knitted into the
sweater, the tag, the letter and the signature. Change it, then:

```sh
git commit -am "New words"
git push
```

The page updates itself about a minute later. If `text.js` has a typo in it, the
deploy stops with an error and the old version stays online.

To look at it first, open `index.html` in a browser.

The preview that chat apps show for the link can't be read from `text.js`. Its title and
description are near the top of `index.html`, and its picture is `preview.jpg`.

## What is where

| File | What it does |
| --- | --- |
| `text.js` | all the words, and the switch for the music |
| `js/patterns.js` | the knitting chart: letters, reindeer, trees, snowflakes |
| `js/wool.js` | draws stitches, loose yarn, the ball and the pom-poms |
| `js/music.js` | the music box and the sounds of the city |
| `js/bratislava.js` | the drawings of the city: the two people, the stalls, the buildings |
| `js/city.js` | puts the city together, lights it and lets Santa fly past |
| `js/surprises.js` | what happens when something in the city is tapped |
| `js/main.js` | knits the sweater, hangs the thread, unravels it |
| `style.css` | the letter, the tag and the night sky |

No build step and no dependencies. The fonts, [Borel](https://github.com/RosaWagner/Borel)
and [Besley](https://github.com/indestructible-type/Besley), are under the SIL Open Font
License.

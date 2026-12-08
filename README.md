# 🎈 Kids Play Land

A colorful, touch-friendly website for children aged **3–5** (kindergarten).
No reading needed: big buttons, pictures, sounds, and a friendly voice that talks to the child.

| Mode | What kids do |
|---|---|
| 🖍️ **Draw** | Free drawing with 10 colors + rainbow brush, 3 brush sizes, eraser, emoji stamps, undo, save picture |
| 🎨 **Coloring** | Tap to fill 26 pictures (house, fish, flower, car, cat, butterfly, rocket, ice cream, dog, tree, boat, turtle, rainbow, bird, castle, cupcake, snowman, dinosaur, balloons, hot air balloon, train, whale, owl, apple, octopus, sun and clouds). Says the color name |
| 🧠 **Quiz** | 6 topics: Colors, Shapes, Counting (1–6), Animals & sounds, ABC letters, Big & Small. 5 stars per round |
| 🧱 **Tower** | Tap to drop smiley blocks from a crane. Counts out loud. Sky turns to space as the tower grows. 💥 knock it down! |
| 🏰 **Build** | Snap-together toy blocks: plain, window, door and smiley cubes plus roofs, palace domes, castle tops and flags. Drag pieces up from the tray (tapping the tray never drops a piece onto your building). Blocks snap to a grid and connect sideways. Tap a block to pick it, then ↻ to turn it (or 🔄, mouse wheel / R while dragging); tap it again to change its face. ✨ shows an example house, palace or castle |
| 💥 **Smash** | A pretend old-school computer desktop (notes, calculator, paint app, pop-up message, taskbar) to wreck with silly tools: 🔨 hammer cracks, 🎨 paint splats, 🖍️ crayon, 🦖 chomp bites, ⭐ stickers, 💥 boom, and 💦 wash to scrub the mess away with water. 🧹 fixes it like new |
| 🔍 **Find It** | A busy picture (garden, sea, farm, space, toy room or kitchen) packed with things. Find the 3 to 5 shown at the bottom: they light up and get a ✅. Tap a picture at the bottom to hear its name and see a hint; a hint also comes by itself after a while. Find them all for confetti, then a new picture comes |
| 🐶 **Pet** | A cartoon puppy, kitty, bunny or panda whose eyes follow your finger. Stroke it for hearts and purrs, tap it to make it jump, boop its nose, feed it, throw a ball it watches, give it a bath full of bubbles to pop, or put it to sleep |
| 🚿 **Shower** | Dig through the dirt with a finger so water reaches the pipe to the princess's shower. Tap the red valve (or 🚰) to turn the water on and off. The tank only holds so much water (the gauge shows what's left), rocks can't be dug, caves trap water, and hidden green yucky water spoils any clean water it touches. Clean water fills her bathtub; when it's full there's confetti and a cheer. If the water runs out first, 🔄 makes a new level. The water is a light grid simulation, so it stays smooth on phones |
| 🎯 **Launch** | A random building on every visit: houses, wide halls, pyramids, tall columns, bridges and castle tops, made of wood, stone, glass, slippery ice and super-strong metal. On wide screens they can be up to 8 floors tall. Pull back the slingshot (a long pull flies really far) and fling a 🪨 rock, 💣 bomb (lands, waits 2 seconds, boom), 🎈 balloon (blows up big and pops), 🏀 bouncy ball, 🍉 melon (splat!), ✨ triple (splits into three; tap to split early) or 🎳 heavy bowling ball. ➕ / ➖ zoom in and out (or mouse wheel); drag the sky to look around. Real physics: blocks tumble, fall and break. No score: 🔄 makes a new building |
| 🃏 **Memory** | Flip cards to find pairs. Easy (6), Medium (8), Hard (12) and Super hard (36 cards) |
| 🎈 **Balloons** | Pop floating balloons. Learn colors, numbers, or letters (voice says each one) |
| 🎹 **Music** | 8 rainbow animal keys, 3 instruments, and "follow the star" songs (Twinkle Twinkle, Mary Had a Little Lamb, Row Your Boat) |
| 🔷 **Shapes** | Drag shapes into their matching outlines |

**Features**
- Works on tablets, phones, and computers (touch and mouse)
- No ads, no tracking, no accounts
- All sounds are generated in the browser; the voice uses the device's built-in speech
- Can be **installed like an app** ("Add to Home Screen") and works **offline** after the first visit
- 🔊 / 🔇 button to turn sound off
- Big buttons with space from the screen edges (easy with fingers or a tablet pen)
- Big, easy-to-see mouse/pen cursors; Draw shows a live brush preview and uses pen pressure

## Run it on your computer

Just double-click `index.html`, or for best results (offline mode etc.) run a tiny local server:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Put it online (free)

This is a plain static website (HTML + CSS + JavaScript), so any free static host works.

### Option A — GitHub Pages
1. Merge this code into the `main` branch.
2. On GitHub: **Settings → Pages → Build and deployment → Source: "Deploy from a branch"**, pick `main` and `/ (root)`, then **Save**.
3. After a minute your site is at `https://<your-username>.github.io/<repo-name>/`.

> ⚠️ GitHub Pages is free only for **public** repositories. For a **private** repo it needs a paid GitHub plan (Pro/Team).
> Either make the repo public (Settings → General → Danger Zone → Change visibility), or use Option B.

### Option B — Netlify or Cloudflare Pages (free, works with private repos)
- **Netlify**: [app.netlify.com](https://app.netlify.com) → *Add new site → Import from Git* → pick this repo → leave build command empty, publish directory `.` → Deploy.
  Or simply drag-and-drop the project folder onto [app.netlify.com/drop](https://app.netlify.com/drop).
- **Cloudflare Pages**: dashboard → *Workers & Pages → Create → Pages → Connect to Git* → pick this repo → no build command, output directory `/`.

## Install on a tablet like an app
Open the website, then:
- **iPad / iPhone (Safari)**: Share button → *Add to Home Screen*
- **Android (Chrome)**: ⋮ menu → *Install app* / *Add to Home screen*

It opens full-screen without the browser bar, which is great for little ones.

## Project layout
```
index.html          Home menu
draw.html  color.html  quiz.html  tower.html
memory.html  balloons.html  music.html  shapes.html
blocks.html  smash.html  launch.html
css/style.css       All styles
js/common.js        Shared sounds, voice, confetti, shapes
js/<mode>.js        One script per game
js/vendor/matter.min.js   Matter.js physics (MIT) for Launch
sw.js, manifest.webmanifest, icons/   Offline + install support
```

When you change files, bump `CACHE` in `sw.js` (e.g. `kids-play-v2`) and the `?v=` number on the CSS/JS links in the HTML pages so phones load the new files.

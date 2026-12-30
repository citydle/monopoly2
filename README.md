# Custom Monopoly

A fully customizable Monopoly-style board game that runs in the browser.  
Perfect for hosting on **GitHub Pages**.

## Features

- **11×11 classic board layout** (40 spaces)
- **Edit every space**: rename properties, stations, companies, change prices & rents
- **Custom Chance & Community Chest cards**: write your own text and money amounts
- **4–6 players**
- **Human + AI players** (simple AI that buys property and pays rent)
- Saves your custom board & cards in the browser (localStorage)
- Pure HTML / CSS / JavaScript – no build step, no server needed

## How to use on GitHub

1. Create a new repository on GitHub (e.g. `my-monopoly`)
2. Upload all files in this folder (keep the folder structure: `css/`, `js/`, `index.html`)
3. Go to **Settings → Pages**
4. Under “Source”, choose the branch (usually `main`) and folder `/ (root)`
5. Wait a minute, then open the URL GitHub gives you (e.g. `https://yourusername.github.io/my-monopoly/`)

That’s it – anyone with the link can play.

## How to play

### Setup screen
1. Set player names and choose Human or AI (4–6 players)
2. Click any space on the board preview to edit its name, type, price, rent, and color group
3. Add / edit / remove Chance and Community Chest cards
4. Click **Start Game**

### During the game
- Click **Roll Dice**
- Buy unowned properties when you land on them
- Pay rent, taxes, and follow card instructions
- AI players take their turns automatically
- Click **End Turn** when finished (or after doubles are done)

## Customization tips

- Rename every street, railroad, and utility to places from your city / school / company
- Change card texts to inside jokes or real consequences
- Adjust prices and rents to balance the game the way you like

## File structure

```
monopoly-game/
├── index.html
├── README.md
├── css/
│   └── style.css
└── js/
    ├── board-data.js   ← default board + cards
    └── game.js         ← all game logic
```

## Notes / limitations (v1)

- No houses/hotels yet
- No trading between players
- Jail “Get Out of Jail Free” is simplified
- AI is basic (buys most properties it can afford)
- Mobile layout works but is better on desktop/tablet

Feel free to fork and improve!

---

Made for easy sharing on GitHub.

const express = require("express");
const cors = require("cors");
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

let games = {};

// Start Game
app.post("/start-game", (req, res) => {
  const { mineCount } = req.body;
  const totalMines = parseInt(mineCount) || 5;

  const gameId = Date.now().toString();
  const mines = [];

  while (mines.length < totalMines) {
    const r = Math.floor(Math.random() * 25);
    if (!mines.includes(r)) mines.push(r);
  }

  games[gameId] = {
    balance: 1000,
    mines: mines,
    clicked: [],
    isOver: false
  };

  res.json({ gameId, balance: 1000 });
});

// Click Tile
app.post("/click-tile", (req, res) => {
  const { gameId, index, bet } = req.body;
  const game = games[gameId];
  if (!game || game.isOver) return res.status(400).json({ error: "Invalid or ended game" });
  if (game.clicked.includes(index)) return res.json({ error: "Tile already clicked" });

  game.clicked.push(index);
  const betAmount = parseInt(bet) || 100;
  let result;

  if (game.mines.includes(index)) {
    game.balance -= betAmount;
    game.isOver = true;
    result = "mine";
  } else {
    game.balance += Math.floor(betAmount / 2);
    result = "gold";
  }

  res.json({ result, balance: game.balance });
});

// Cashout
app.post("/cashout", (req, res) => {
  const { gameId } = req.body;
  const game = games[gameId];
  if (!game) return res.status(400).json({ error: "Invalid game" });

  const balance = game.balance;
  delete games[gameId];
  res.json({ balance });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

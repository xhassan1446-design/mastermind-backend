const express = require('express');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json());

let users = {}; 
let games = {};

app.post('/api/login', (req, res) => {
    const { username } = req.body;
    if (!users[username]) {
        users[username] = { coins: 1000, history: [] };
    }
    res.json({ success: true, coins: users[username].coins });
});

app.get('/api/balance/:username', (req, res) => {
    const user = users[req.params.username];
    if(user) res.json({ coins: user.coins });
    else res.status(404).json({ error: "User not found" });
});

app.post('/api/start', (req, res) => {
    const { username } = req.body;
    const user = users[username];
    if (user.coins < 10) return res.status(400).json({ error: "Not enough coins" });
    
    user.coins -= 10; 
    const secret = Array.from({ length: 4 }, () => Math.floor(Math.random() * 6));
    const gameId = Date.now().toString();
    
    games[gameId] = { secret, guessesLeft: 10, username };
    res.json({ gameId, guessesLeft: 10, coins: user.coins });
});

app.post('/api/guess', (req, res) => {
    const { gameId, guess } = req.body;
    const game = games[gameId];
    if (!game || game.guessesLeft === 0) return res.status(400).json({ error: "Invalid game" });

    let bulls = 0, cows = 0;
    let sUsed = [false, false, false, false], gUsed = [false, false, false, false];

    for (let i = 0; i < 4; i++) {
        if (guess[i] === game.secret[i]) { bulls++; sUsed[i] = gUsed[i] = true; }
    }
    for (let i = 0; i < 4; i++) {
        if (gUsed[i]) continue;
        for (let j = 0; j < 4; j++) {
            if (!sUsed[j] && game.secret[j] === guess[i]) { cows++; sUsed[j] = gUsed[i] = true; break; }
        }
    }

    game.guessesLeft--;
    let payout = 0;
    let status = "active";

    if (bulls === 4) {
        status = "won";
        const used = 10 - game.guessesLeft;
        const payouts = { 1: 100, 2: 50, 3: 30, 4: 20, 5: 15, 6: 12, 7: 10, 8: 0, 9: 0, 10: 0 };
        payout = payouts[used] || 0;
        users[game.username].coins += payout;
    } else if (game.guessesLeft === 0) {
        status = "lost";
    }

    res.json({ bulls, cows, guessesLeft: game.guessesLeft, status, payout, coins: users[game.username].coins, secret: status !== 'active' ? game.secret : null });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

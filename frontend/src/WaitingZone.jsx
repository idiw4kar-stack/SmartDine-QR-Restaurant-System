import React, { useMemo, useState } from "react";
import "./WaitingZone.css";

const QUIZ_QUESTIONS = [
  { q: "Which planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter", "Mercury"], answer: "Mars" },
  { q: "How many sides does a hexagon have?", options: ["Five", "Six", "Seven", "Eight"], answer: "Six" },
  { q: "Which animal is known as the Ship of the Desert?", options: ["Horse", "Elephant", "Camel", "Donkey"], answer: "Camel" },
  { q: "What is the capital of India?", options: ["Mumbai", "New Delhi", "Kolkata", "Chennai"], answer: "New Delhi" },
  { q: "Which is the largest ocean?", options: ["Atlantic", "Indian", "Arctic", "Pacific"], answer: "Pacific" },
  { q: "How many colours are there in a rainbow?", options: ["Five", "Six", "Seven", "Eight"], answer: "Seven" },
  { q: "Which sport uses a shuttlecock?", options: ["Tennis", "Badminton", "Squash", "Table tennis"], answer: "Badminton" },
  { q: "What do bees make?", options: ["Milk", "Silk", "Honey", "Wax only"], answer: "Honey" },
  { q: "Which gas do plants absorb from the atmosphere?", options: ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"], answer: "Carbon dioxide" },
  { q: "How many minutes are there in one hour?", options: ["30", "45", "60", "90"], answer: "60" }
];

const WINNING_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

export default function WaitingZone({ orderStatus, tableNumber }) {
  const [playerCount, setPlayerCount] = useState(2);
  const [playerNames, setPlayerNames] = useState(["Player 1", "Player 2", "Player 3", "Player 4"]);
  const [game, setGame] = useState("tictactoe");
  const [started, setStarted] = useState(false);
  const [board, setBoard] = useState(Array(9).fill(null));
  const [xTurn, setXTurn] = useState(true);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizTurn, setQuizTurn] = useState(0);
  const [scores, setScores] = useState([0, 0, 0, 0]);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [answerChecked, setAnswerChecked] = useState(false);

  const names = useMemo(
    () => playerNames.slice(0, playerCount).map((name, i) => name.trim() || `Player ${i + 1}`),
    [playerNames, playerCount]
  );
  const isReady = ["Ready", "Completed"].includes(orderStatus);
  const readyMessage = game === "tictactoe"
    ? "🍕 Pizza aur 🍔 Burger ki match ab yahin rukti hai! Ab game nahi, tasty food ka time hai. 😄"
    : "🧠 Quiz ka result baad mein bhi dekh lenge—ab asli treat enjoy kijiye! 🍽️😊";
  const winner = WINNING_LINES
    .map(line => line.every(index => board[index] && board[index] === board[line[0]]) ? board[line[0]] : null)
    .find(Boolean);
  const isDraw = !winner && board.every(Boolean);
  const currentQuestion = QUIZ_QUESTIONS[quizIndex];
  const quizFinished = quizIndex >= QUIZ_QUESTIONS.length;

  const resetGame = () => {
    setBoard(Array(9).fill(null));
    setXTurn(true);
    setQuizIndex(0);
    setQuizTurn(0);
    setScores([0, 0, 0, 0]);
    setSelectedAnswer("");
    setAnswerChecked(false);
  };

  const startGame = () => {
    resetGame();
    setStarted(true);
  };

  const playCell = (index) => {
    if (isReady || winner || isDraw || board[index]) return;
    const next = [...board];
    next[index] = xTurn ? "🍕" : "🍔";
    setBoard(next);
    setXTurn(value => !value);
  };

  const chooseAnswer = (answer) => {
    if (isReady || answerChecked || quizFinished) return;
    setSelectedAnswer(answer);
    setAnswerChecked(true);
    if (answer === currentQuestion.answer) {
      setScores(previous => previous.map((score, index) => index === quizTurn ? score + 1 : score));
    }
  };

  const nextQuestion = () => {
    setQuizIndex(index => index + 1);
    setQuizTurn(turn => (turn + 1) % playerCount);
    setSelectedAnswer("");
    setAnswerChecked(false);
  };

  return (
    <section className="waiting-zone">
      <div className="waiting-zone-heading">
        <span className="waiting-zone-kicker">SMARTDINE ENTERTAINMENT</span>
        <h2>🎮 Group Waiting Zone</h2>
        <p>Your order is being prepared. Play together while you wait!</p>
        {tableNumber && <span className="waiting-zone-table">Table {tableNumber}</span>}
      </div>

      {isReady && (
        <div className="waiting-zone-ready" role="status" aria-live="polite">
          <strong>🔔 Aapka order ready hai!</strong>
          <span>{readyMessage}</span>
          <span>Game paused. Please collect your order. ❤️</span>
        </div>
      )}

      {!started ? (
        <div className="waiting-zone-setup">
          <label className="waiting-zone-label">
            How many players?
            <select value={playerCount} onChange={event => setPlayerCount(Number(event.target.value))}>
              {[2, 3, 4].map(count => <option key={count} value={count}>{count} Players</option>)}
            </select>
          </label>

          <div className="waiting-zone-player-list">
            {playerNames.slice(0, playerCount).map((name, index) => (
              <label className="waiting-zone-label" key={index}>
                Player {index + 1} name
                <input
                  maxLength={18}
                  value={name}
                  onChange={event => setPlayerNames(previous => previous.map((value, i) => i === index ? event.target.value : value))}
                  placeholder={`Player ${index + 1}`}
                />
              </label>
            ))}
          </div>

          <label className="waiting-zone-label">
            Choose a game
            <select value={game} onChange={event => {
              const nextGame = event.target.value;
              setGame(nextGame);
              if (nextGame === "tictactoe") setPlayerCount(2);
            }}>
              <option value="tictactoe">Tic-Tac-Toe · 2 Players</option>
              <option value="quiz">Quick Quiz · 2–4 Players</option>
            </select>
          </label>
          <button className="waiting-zone-primary" onClick={startGame} disabled={isReady}>Start Playing</button>
        </div>
      ) : (
        <div className="waiting-zone-game">
          <div className="waiting-zone-gamebar">
            <div>
              <span className="waiting-zone-kicker">NOW PLAYING</span>
              <h3>{game === "tictactoe" ? "Tic-Tac-Toe" : "Quick Quiz"}</h3>
            </div>
            <button className="waiting-zone-secondary" onClick={() => { setStarted(false); resetGame(); }} disabled={isReady}>Change Game</button>
          </div>

          {game === "tictactoe" ? (
            <>
              <p className="waiting-zone-turn">
                {winner ? `${winner === "🍕" ? names[0] : names[1]} wins! 🎉` : isDraw ? "It's a draw! 🤝" : `Pass the phone to ${xTurn ? names[0] : names[1]} · ${xTurn ? "🍕 Pizza" : "🍔 Burger"}'s turn`}
              </p>
              <div className="waiting-zone-board" aria-label="Tic Tac Toe board">
                {board.map((cell, index) => (
                  <button className="waiting-zone-cell" key={index} onClick={() => playCell(index)} disabled={isReady || Boolean(cell) || Boolean(winner) || isDraw} aria-label={`Cell ${index + 1}`}>
                    {cell}
                  </button>
                ))}
              </div>
              {(winner || isDraw) && <button className="waiting-zone-primary" onClick={resetGame} disabled={isReady}>Play Again</button>}
            </>
          ) : (
            <>
              <div className="waiting-zone-scoreboard">
                {names.map((name, index) => <span key={index}>{name}: <b>{scores[index]}</b></span>)}
              </div>
              {quizFinished ? (
                <div className="waiting-zone-result">
                  <h3>Quiz complete! 🏆</h3>
                  <p>Winner: <strong>{names[scores.slice(0, playerCount).indexOf(Math.max(...scores.slice(0, playerCount)))]}</strong></p>
                  <button className="waiting-zone-primary" onClick={resetGame} disabled={isReady}>Play Quiz Again</button>
                </div>
              ) : (
                <>
                  <p className="waiting-zone-turn">Pass the phone to {names[quizTurn]}</p>
                  <p className="waiting-zone-question">{quizIndex + 1}. {currentQuestion.q}</p>
                  <div className="waiting-zone-options">
                    {currentQuestion.options.map(option => {
                      const isCorrect = option === currentQuestion.answer;
                      const isChosen = option === selectedAnswer;
                      return (
                        <button
                          key={option}
                          className={`waiting-zone-option${answerChecked && isCorrect ? " correct" : ""}${answerChecked && isChosen && !isCorrect ? " incorrect" : ""}`}
                          onClick={() => chooseAnswer(option)}
                          disabled={isReady || answerChecked}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                  {answerChecked && (
                    <div className="waiting-zone-feedback">
                      {selectedAnswer === currentQuestion.answer ? "Correct! +1 point 🎉" : `Not quite. Answer: ${currentQuestion.answer}`}
                      <button className="waiting-zone-primary" onClick={nextQuestion} disabled={isReady}>Next Player</button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      )}
      <p className="waiting-zone-footnote">The game pauses automatically when the kitchen marks your order Ready. Enjoy your meal! 🍽️</p>
    </section>
  );
}

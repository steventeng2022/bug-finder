# Bug Finder

Finds the rule behind a student's wrong answers, then shows where that rule breaks. Covers adding fractions, comparing decimals and column subtraction.

**[Open the live demo](https://steventeng2022.github.io/bug-finder/)**

**Run it yourself:** open `index.html` in a browser. There is nothing to install or build.

**Quick demo:** on the first screen, pick a simulated student and choose **Watch**.

| File | Purpose |
|---|---|
| `engine.js` | Question banks, faulty rules, diagnosis and question choice |
| `app.js`, `index.html`, `style.css` | The web app |
| `test.js` | Run with `node test.js` |
| `evaluate.js` | Simulated-student evaluation: `node evaluate.js` (about a minute) |
| `results.md`, `results.json` | Output of the last evaluation |
| `WRITEUP.md` | Problem, method, results and limits |

To add a skill, add a pack to `engine.js` with a question bank, a correct rule, faulty rules and a counterexample for each. `test.js` checks that every rule can be told apart from the others and that every counterexample really breaks its rule.

Tested on simulated students only. It has not been tried with real students.

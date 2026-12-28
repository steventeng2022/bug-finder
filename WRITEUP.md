# Bug Finder

*Tagline: Find the rule behind a wrong answer, then show where it breaks.*

## Why this project

ConstructEd asks for tools that build understanding, not just right answers. A wrong answer is a good place to start, because it often shows exactly how a student is thinking. Most quizzes throw that information away and keep only the score.

Bug Finder keeps it. It treats a wrong answer as evidence of a method, works out what that method is, and gives the student a reason to change it.

## The problem

Three students work out 52 − 38. One writes 26, one writes 24 and one writes 20. All three are marked wrong, but they made three different mistakes:

- **26:** took the smaller digit from the larger one in every column
- **24:** borrowed ten but forgot to reduce the next column
- **20:** wrote 0 because 2 is smaller than 8

Each student followed a rule. "Wrong, try again" gives them no reason to doubt it, so more practice can just mean repeating the same mistake.

A score can also hide the problem. On the 10-question subtraction quiz I used for comparison, a student who mishandles borrowing across a zero still scores 8 out of 10. That looks like carelessness, but the student will miss that kind of question every time.

These patterns are well documented. In a University of Melbourne study of 3,204 students, 46% of Year 5 students treated longer decimals as larger, and 5% still did in Year 10 [1].

## What it does

Bug Finder covers adding fractions, comparing decimals and column subtraction.

1. **It finds the rule.** The student answers a few questions. Each one is chosen to separate the explanations that are still possible.
2. **It shows the evidence.** The student sees their own answers beside what the faulty rule would give. No rule is named without at least two matching wrong answers.
3. **It shows where the rule breaks.** For example, if you add tops and bottoms, 1/2 + 1/2 comes to 1/2, so adding the second half did nothing.
4. **It checks again.** The student gets three new questions on which the old rule always fails.

If the answers do not clearly fit one rule, it does not guess, although it can miss a rule it does not know (see Evaluation). You can also watch it diagnose a simulated student with its reasoning on screen.

## How it works

Each faulty rule is a small function that produces the answer a student with that misconception would give. Bug Finder keeps a probability for each rule, for "uses a correct method" and for "something not on this list", and updates them after every answer. It allows for careless slips, so one odd answer does not decide the result.

To choose the next question, it estimates how much each question in its bank would reduce its uncertainty and picks one of the best.

It is plain JavaScript that runs in the browser. There is no AI model in the product, no account, and no student data leaves the device.

## What is new and what is not

Diagnosing faulty arithmetic rules is an established idea. Brown and Burton's BUGGY work did it for arithmetic in 1978 [2], and the decimal rules here draw on misconceptions described by Steinle and Stacey [1]. My contribution is combining adaptive question choice, evidence the student can inspect, a counterexample matched to their exact rule, and an immediate recheck in one small tool that runs in a browser.

## Evaluation

**No real students have tested this yet.** I tested it on simulated students, 200 for each student type in each condition. There were 15 faulty rules across the three skills. I compared three ways of choosing questions, and all three used the same diagnosis method:

- **Adaptive:** Bug Finder's own choice
- **Random:** questions drawn at random from the same bank
- **Fixed:** a 10-question quiz I wrote for each skill

| Simulated behaviour | Adaptive | Random | Fixed quiz |
|---|---|---|---|
| Always follows the faulty rule | **100.0%** in 2.7 questions | 83.9% in 5.0 | 86.7% in 10 |
| 10% careless slips | **99.1%** in 3.2 | 81.2% in 5.4 | 82.0% in 10 |
| 20% careless slips | **94.7%** in 3.9 | 76.5% in 5.9 | 75.5% in 10 |
| Uses the faulty rule 75% of the time, 5% slips | **95.1%** in 4.3 | 76.0% in 6.0 | 75.1% in 10 |

*Percentage of students whose exact faulty rule was found, and the mean number of questions asked.*

With adaptive questions, it named the wrong rule for at most 1.3% of these students. It wrongly accused at most 1.5% of students who had no faulty rule.

**Where it falls short:**

- **It can miss rules it does not know.** I gave some simulated students a rule that was not on the list. Bug Finder rarely gave them a wrong label (0.7% at most), but it called 31% to 50% of them correct. Random questions missed fewer (14% to 35%), because adaptive questions concentrate on the known rules.
- **Decimals are the hardest skill.** There are only three possible answers, so each one reveals less. The lowest result was 81% for one decimal rule.
- **The simulation is favourable.** The simulated students follow the same rules the tool looks for. Real students will be messier, so these figures show that the method works as designed, not that it helps people learn.

Testing also caught a mistake in my own evaluation. At first, no decimal question could expose the unlisted rule, so that check could not fail. I added suitable questions, an automated test for this, and the "missed" measure above.

## What comes next

1. **Test with students.** Compare Bug Finder's diagnosis with a teacher's after a short interview with the same student.
2. **Check that it lasts.** Repeat the questions a week later, against a group that only sees the correct answers.
3. **Mix in random questions** to catch rules that are not on the list.
4. **Let teachers add rules** and see which ones are common in their class.

## AI use

Claude Code was used to develop the concept, code, evaluation, demo video and a draft of this write-up. The product itself does not use AI.

## References

1. Steinle, V. and Stacey, K., University of Melbourne. [Prevalence and Persistence of Misconceptions: Years 4 to 10](https://extranet.education.unimelb.edu.au/SME/TNMY/Decimals/Decimals/tests/incidenc.htm) and [Summary of Misconceptions about Decimal Numbers](https://extranet.education.unimelb.edu.au/SME/TNMY/Decimals/Decimals/tests/miscon.htm).
2. Brown, J. S. and Burton, R. R. (1978). [Diagnostic Models for Procedural Bugs in Basic Mathematical Skills](https://doi.org/10.1207/s15516709cog0202_4). *Cognitive Science*, 2.

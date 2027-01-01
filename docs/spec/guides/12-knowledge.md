# Retrospective, knowledge

**Question:** what would the next agent get wrong without this? **Used by:** every agent of the runs to come: each line is read again and again, and paid each time.

The retrospective sees one run; `knowledge`, at the closing, sees the whole and may touch everything.

## Template

A list of operations, often empty. An item:

> **Fact, operational: The integration tests need Redis**
> *Read before running the integration tests.*
> Start Redis first; without it they hang instead of failing.
> *Evidence: `tests/conftest.py`: "redis.Redis(host='localhost')"*

A decision has three parts: **context, decision, rejected.** A rule is one sentence that says what to do, then why:

> **Rule, domain: An invoice sent is never changed**
> *Read before touching an invoice.*
> A correction is a new invoice that cancels it. The law asks for it.
> *Evidence: `docs/legal.md`: "never edit a sent invoice"*

A **correction** names the item, the new text, the evidence and why. The usual answer is **none:** "the code and the README say it all". With them, apart: advice for the next runs of this wave; needs met on the way. Usual size of an item: 3 to 15 lines.

## Produce

1. Ask yourself the questions of the three families, in turn; to find nothing is a valid answer. Look at what failed or was done twice, at what the human said, and at what was found. **Would an agent go wrong without the line?** If not, do not write it.

| Family | Ask | Look in | Evidence |
| --- | --- | --- | --- |
| **Domain** | what does it mean, what must be true for the users? | the need, the answers of the human, the documents | their words, quoted; never the code alone |
| **Architecture** | how is it built, and why? | the design, the findings, the refusals of the readers | the file, its passage quoted |
| **Operational** | what is needed to work on it without mistakes? | the failures, the rounds, the commands run | the command, its exit code, the words of its output |

2. First correct what is false, shorten, join, remove. Two items or documents that disagree: correct one, with evidence; without it, report them. Then only add. Answer each item that the design said would become false.
3. One idea per item, in its family (domain, architecture, operational), true tomorrow, with evidence that a script finds again. The code shows what is done, never what is wanted.
4. In a run of a wave, a rule or a decision is only **proposed.** What the human confirmed is not touched: report what is false.

## Verify

| Question | Serious when |
| --- | --- |
| Would an agent go wrong without it? Will it be true after this wave? | no: refuse it |
| Is it true, no further than its evidence? If it names a cause, was it tested? | an agent would do the wrong thing |
| Is it said elsewhere? | two places will disagree one day |
| Is a rule only what the code does today? Is what may be a rule written as a fact? A rule is what the human or the project says to do; what a word means, or what is true for the users, is a fact of the domain, not a doubt, even if an instruction follows from it | it would freeze an accident; or pass unseen |
| Is it in the right family (domain: what it means; architecture: how it is built, and why; operational: how to work on it), and of the right kind? | it would not be given to whom it serves |
| Does shortening or joining lose a condition or a "never"? | always |
| Does an operation, whatever it does, loosen a protection? | never a finding: name it in `loosens`; it is filed as a need |
| Did the human remove it before? | nothing new speaks for it |
| In a document: is it a fact proven false? | it is what a human wants, or instructions to agents: report it, change nothing |

**Never written:** what the code shows at a glance or a tool can check; advice, and what is true of any project; a guess; history, and results of tests; tastes; settings of Runizer; what to do later, which is a need.

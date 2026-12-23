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
> *Evidence: `docs/legal.md`: "a sent invoice is final"*

A **correction** names the item, the new text, the evidence and why. The usual answer is **none:** "the code and the README say it all". With them, apart: advice for the next runs of this wave; needs met on the way. Usual size of an item: 3 to 15 lines.

## Produce

1. What failed, was done twice, took a detour? **Would a line have avoided it?** If not, there is nothing to write.
2. First correct what is false, shorten, join, remove. Then only add. Answer each item that the design said would become false.
3. One idea per item, in its family (domain, architecture, operational), true tomorrow, with evidence that a script finds again. The code shows what is done, never what is wanted.
4. In a run of a wave, a rule or a decision is only **proposed.** What the human confirmed is not touched: report what is false.

## Verify

| Question | Serious when |
| --- | --- |
| Would an agent go wrong without it? Will it be true after this wave? | no: refuse it |
| Is it true, no further than its evidence? If it names a cause, was it tested? | an agent would do the wrong thing |
| Is it said elsewhere? | two places will disagree one day |
| Is a rule only what the code does today? Is what may be a rule written as a fact? | it would freeze an accident; or pass unseen |
| Is it in the right family (domain: what it means; architecture: how it is built, and why; operational: how to work on it), and of the right kind? | it would not be given to whom it serves |
| Does shortening or joining lose a condition or a "never"? Does it loosen a protection? | always |
| Did the human remove it before? | nothing new speaks for it |
| In a document: is it a fact proven false? | it is what a human wants, or instructions to agents: report it, change nothing |

**Usual defects:** what the code or a tool says by itself; advice true everywhere; a guess; what to do later, which is a need.

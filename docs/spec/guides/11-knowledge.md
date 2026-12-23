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

With them: advice for the next runs of this wave; needs met on the way. Usual size of an item: 3 to 15 lines.

## Produce

1. Begin with what the run showed: what failed, was done twice, took a detour. **Would a line have avoided it?** If not, there is nothing to write.
2. First tidy: correct what is false, shorten, join, remove. Then complete. Then only add.
3. Write what is true tomorrow, not the story of today.
4. One idea per item, a title that says it whole, a line that says when to read it.
5. Put it where it will be looked for: what it means (domain), how it is built and why (architecture), how to work on it (operational).
6. Give evidence that a script can find again. The code shows what is done, never what is wanted.

**Do not write:** what the code or a tool says by itself; advice true everywhere; a guess; a taste; what to do later: that is a need.

## Verify

| Question | Serious when |
| --- | --- |
| Would an agent go wrong without it? | no: refuse it |
| Is it true, given its evidence? Does it go further than the evidence? | an agent would do the wrong thing |
| Will it still be true after this wave? | no |
| Is it said elsewhere, in an item or a document? | two places will disagree one day |
| Is a rule only what the code does today? | it would freeze an accident |
| Does shortening or joining lose a condition or a "never"? | always |
| Does it loosen a protection? | always |

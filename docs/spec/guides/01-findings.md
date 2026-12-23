# Findings

**Question:** what is asked, and what are the facts? **Used by:** the search for the cause, then every step after it.

## Template

> **Demands**
> - N1 The invoices can be taken out of the application. For the users, to give them to their accountant. *"let users export their invoices, their accountant asks for them"*
> - N2 It stays quick when there are many. For the users; what for: not said. *"it must stay quick with many invoices"*
> - N3 A PDF would be welcome. For whom, what for: not said. *"we would also like PDF"*
>
> **Facts**
> - E1 No page exports anything today. *`grep -riE "export|download|csv" src` finds nothing, and no page of the menu offers it*
> - E2 The service returns all the invoices at once. *`src/api/list.js`: "return db.all(...)"*
> - E3 The customer with the most invoices has 12 000. *`make stats`: "max per customer: 12000"*
> - E4 The list is sorted by date. *test `list › stays sorted`*
>
> **Test command:** all `npm test`; one `npm test -- -t "{test}"`, as the automatic build does. *Or: none found, tried `make`, `npm test`*
> **Not observed:** the time of the page in production, no access
> **Other needs met:** the total is wrong when a line has no price

Usual size: 2 to 5 demands, 5 to 15 facts.

## Produce

1. Cut the need into demands: one wish each, with the words that say it, **for whom** it is and **what for**. Look in the need, then in the project; if neither says it, write "not said": never invent a user or a use. Every sentence of the need is in a demand, or it is context: say so.
2. For each demand, look at **today**: does it exist already, in part, under another name? See the behaviour, not only the code.
3. Look for what will weigh on the solution: sizes, who uses it, rules written in the project, what was tried before.
4. For a defect, make it happen again first. The fact is the output seen, not what the report says.
5. For the test command, read what the automatic build runs before what the documentation says. A command that ends well without naming a test proves nothing.
6. A fact that serves neither a demand nor the choice of the solution is left out.

## Verify

| Question | Serious when |
| --- | --- |
| Is each sentence of the need in a demand, with its meaning? | a wish is lost, or changed |
| Do the need or the project really say for whom, and what for? | invented; or said there, and left out |
| Does the evidence show this fact, and not another near it? | the next step would rest on something false |
| Is an opinion or a cause shown as a fact? | always |
| What fact would change everything, and was not looked for? | it can be seen from here |
| Does the test command run here, and name the tests? | no |
| Is "already done", or "contradicts the facts", really shown? | the wave would stop, or go on, wrongly |

**Usual defects:** a cause or a solution shown as a fact ("the cache is badly made"); the absence of a thing "proven" by one search with one word; a demand made larger than the words.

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

1. Every sentence of the need is in a demand, or is context: say so. **For whom** and **what for** come from the need or the project; otherwise "not said".
2. Look at today's **behaviour,** not only the code. A defect is made to happen again first: the fact is what is seen, not what the report says.
3. Look for what will weigh on the solution: sizes, callers, rules written far from the code, earlier tries.
4. If every demand is already true, or the facts contradict the need, hand back, with the evidence.
5. The test command: what the automatic build runs comes before what the documentation says. One that ends well without naming a test proves nothing. Name also the command that installs what a fresh copy of the project needs.

## Verify

| Question | Serious when |
| --- | --- |
| Is each sentence of the need in a demand, with its meaning? | a wish is lost, changed or invented |
| Does the evidence show this fact, and not another near it? | the next step would rest on something false |
| What fact would change everything, and was not looked for? | it can be seen from here |
| Does the test command run here, and name the tests? | no |
| Is "already done", or "contradicts the facts", really shown? | the wave would stop, or go on, wrongly |

**Usual defects:** a cause or a solution shown as a fact; the absence of a thing "proven" by one search with one word.

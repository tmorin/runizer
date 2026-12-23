# Objective

**Question:** what must be true at the end, and how will it be seen? **Used by:** everything after: these criteria decide whether the wave has succeeded. They do not change once the work has begun.

## Template

> **Criteria**
> - C1 A user gets a file with their invoices, one line each. *from N1. Seen by: test `export › one line per invoice`. Today: no such test*
> - C2 The file of 10 000 invoices is ready in less than 5 s. *from N2, E3. Seen by: `node bench/export.js 10000`, exit 0. Today: 9 s*
> - C3 The button can be reached with the keyboard. *from D1, not confirmed. Seen by: reading `src/pages/invoices.html`*
>
> **Left out:** X1 The PDF: another need, filed. *from N3*
> **Six subjects:** speed: C2. Security: covered, item `domain/invoice-access`. Reliability: not concerned, the export can be done again. Access for all: C3. Maintenance: not concerned, no new dependency. Compatibility: not concerned, nothing reads this file today

Usual size: 2 to 6 criteria.

## Produce

1. Write a **state**, not a work: "a user gets a file", not "add an export".
2. Say it as someone outside would see it. **If the code can be rewritten without changing what is seen, the criterion stays true:** if not, it is a choice of design, and has no place here.
3. For each, first look for the observation: a test, a command, and a reading only when nothing else can say it. Then ask: would it be **false today**? Would it still be true if the work were badly done?
4. A figure comes from the need, from a fact, or from a choice marked "not confirmed". Never from nowhere.
5. Think of the edges that the need implies: nothing, one, very many, not allowed, a failure in the middle.
6. Answer the six subjects honestly. "Not concerned" with a reason is the usual answer.
7. Everything a demand asked and that is not here is an exclusion, with its reason.

**Traps:** a criterion that says how; one that is already true; two states in one ("and"); a criterion for each idea met.

## Verify

| Question | Serious when |
| --- | --- |
| If all the criteria are true, does the human have what they asked? | no, or in part, without an exclusion |
| Is a criterion more than the need? | nobody asked, and no choice says so |
| Would the observation see a failure? | it passes with the work not done, or badly done |
| Does a figure have an origin? | invented |
| Is an exclusion a way to leave out what is hard? | the human would be surprised |
| Are the answers on the six subjects right for this project? | a risk that can be seen is "not concerned" |

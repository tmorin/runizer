# Objective

**Question:** what must be true at the end, and how will it be seen? **Used by:** everything after: these criteria decide whether the wave has succeeded. They do not change once the work has begun.

## Template

> **Criteria**
> - C1 A user gets a file with their invoices, one line each. *from N1. Seen by: test `export › one line per invoice`. Today: no such test*
> - C2 The file of 10 000 invoices is ready in less than 5 s. *from N2, E3, D2. Seen by: `node bench/export.js 10000`, exit 0. Today: no such command*
> - C3 The button can be reached with the keyboard. *from D1. Seen by: reading `src/pages/invoices.html`, as no test here opens a page. Today: no button*
> - C4 The list stays sorted by date. *from N1, E4. Seen by: test `list › stays sorted`. Today: true, to be kept*
>
> **Choices:** D1 the button follows the rules of access for all. *Principle 2, as the other pages do; not confirmed.* D2 5 s for 10 000. *Principle 4: 0.6 s was measured without the lines; not confirmed*
>
> **Left out:** X1 The PDF: another need, in the needs put aside. *from N3*
> **Six subjects:** speed: C2. Security: covered, item `domain/invoice-access`. Reliability: not concerned, the export can be done again. Access for all: C3. Maintenance: not concerned, no new dependency. Compatibility: not concerned, nothing reads this file today

Usual size: 2 to 6 criteria.

## Produce

1. Write a **state**, not a work: "a user gets a file", not "add an export".
2. Say it as someone outside would see it. **If the code can be rewritten without changing what is seen, the criterion stays true:** if not, it is a choice of design, and has no place here.
3. For each, first look for the observation: a test, a command, and a reading only when nothing else can say it. Then ask: would it be **false today**? Would it still be true if the work were badly done? A wish to **keep** something gives a criterion true today: say "to be kept".
4. A figure comes from the need, from a fact, or from a choice marked "not confirmed". Never from nowhere. It names its conditions: the size, the command. A gain to reach needs a measure showing that it can be; without one, ask for the figures before and after, without a threshold.
5. Think of the edges that the need implies: nothing, one, very many, not allowed, a failure in the middle.
6. Nothing that only the human or a later step makes true: a commit, a push, an approval, a deployment.
7. Answer the six subjects. "Not concerned" with a reason is the usual answer.
8. Everything a demand asked and that is not here is an exclusion, with its reason.

## Verify

| Question | Serious when |
| --- | --- |
| If all the criteria are true, can those for whom it is do what they wanted it for? | no, or in part, without an exclusion |
| Does a criterion say how, or hold two states? | it ties the design, or cannot be judged |
| Is a criterion more than the need? | nobody asked, and no choice says so |
| Would the observation see a failure? | it passes with the work not done, or badly done |
| Does a figure have an origin? | invented |
| Is an exclusion a way to leave out what is hard? | the human would be surprised |
| Are the answers on the six subjects right for this project? | a risk that can be seen is "not concerned" |

**Usual defects:** a criterion that says how; one already true and not said "to be kept"; two states in one ("and"); a criterion for each idea met.

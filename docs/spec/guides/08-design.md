# Design

**Question:** how will it be built, so that each check says yes? **Used by:** the planning, then the tasks, by agents that saw nothing of your search.

## Template

**The short form,** the usual one, 15 to 40 lines:

> **Form:** short, one component, nothing to migrate
> **Approach:** the page asks the service for the pages one by one, and writes the lines as they come. `src/export.js` (new) turns an invoice into a line; it uses `formatMoney` of `src/money.js`
> **How each check is answered:** K1 the titles come from `COLUMNS`, already used by the page. K2 the titles are written before the first page is asked. K3 never more than one page in memory. K4 `audit.log()`, as `src/api/delete.js` does. K5 a real `<button>`. K6 the button is freed in all cases
> **Views:** qualities: when a page does not come, the file stops, and the user sees the message of `showError`. The others: not concerned
> **Set aside:** a library for CSV: seven columns, one rule for the quotes
> **Knowledge that becomes false:** `architecture/no-export`. **Architecture document:** not concerned
> **Choices, contracts included:** D1 the separator is a comma. *Principle 5; not confirmed.* D2 new contract: `toLine(invoice)` returns a line without its end

**The long form, an RFC,** 1 to 3 pages, **when** several components change, a contract is shared, data must move, or it is hard to come back. The same parts, and: the state of today and why it is not enough; the ways compared, with what each costs; how to pass from today to the new state, and to come back; what follows from it, good and bad.

**The views,** each one only if the change touches it:

| View | Says |
| --- | --- |
| **Components** | the parts, what each one answers for, who talks to whom. A diagram from three parts on (C4: context, containers, components) |
| **Data** | what is kept, where, its form; what becomes of what exists |
| **Qualities** | load, security, failure: how the approach holds, with a figure |
| **Operation** | how it is installed, set, watched, brought back |
| **Technologies** | what is added, its version, why what exists is not enough |

## Produce

1. **First: can you choose without measuring?** If not, and the choice is hard to undo or commands the rest, ask for a **technical analysis:** one question, and why; nothing else. You will take up the design with its answer.
2. Follow the nearest thing already done in the project. If you do otherwise, say why.
3. Find the smallest change that answers all the checks. Changing a place that exists comes before adding one; what the project has comes before a new technology.
4. Go through the checks, then the views: by which part, at which moment, will the answer be yes?
5. Name what others rely on: function, format, table, address, setting. If it changes, who reads it, and what happens to what exists already?
6. Say what happens when it fails, and in the middle. Before what cannot be undone, look for a way that can.
7. If a part appears, goes or changes its role, name the architecture document of the project to change. If there is none, ask for one only if the next agents could not do without.
8. If a requirement or a check is wrong, hand back. Never correct it under the name of a choice. What the wave has chosen is not chosen again.

## Verify

| Question | Serious when |
| --- | --- |
| For each check: with this approach, does the answer become yes? | no, or nobody can tell |
| Do the places named exist? Does the project already have this, or a habit for it? | no; it would be written twice. A habit that causes a defect is not followed |
| Is a view missing? Is a contract changed without its readers? | something else would break, or fail once in use |
| Does a choice rest on a supposition that should be measured, or say otherwise than the analysis? | it is hard to undo |
| Does a choice contradict a requirement? Does its principle decide? | always; the choice would change |
| Is it the right form? Would half of it be enough? | an RFC for an ordinary change; a short form that hides a migration |
| What happens when a step fails? | data lost, or a wrong result without a word |

**Usual defects:** the state of things told again; a structure for a second use nobody asked for; a technology chosen because it is known; "we will have to see".

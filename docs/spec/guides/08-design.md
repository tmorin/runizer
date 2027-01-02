# Design

**Question:** how will it be built, so that each check says yes? **Used by:** the planning, then the tasks, by agents that saw nothing of your search.

## Template

> **Approach:** the page asks the service for the pages one by one, and writes the lines as they come. `src/export.js` (new) turns an invoice into a line; it uses `formatMoney` of `src/money.js`. When a page does not come, the file stops, and the user sees the message of `showError`
> **How each check is answered:** K1 the titles come from `COLUMNS`, already used by the page. K2 the titles are written before the first page is asked. K3 never more than one page in memory. K4 `audit.log()`, as `src/api/delete.js` does. K5 a real `<button>`. K6 the button is freed in all cases
> **Set aside:** a library for CSV: seven columns, one rule for the quotes
> **Knowledge that becomes false:** `architecture/no-export`. **Architecture document to change:** none
> **Choices, contracts included:** D1 the separator is a comma. *Principle 5; not confirmed.* D2 new contract: `toLine(invoice)` returns a line without its end

Usual size: 15 to 40 lines. **Only if the change touches them,** the approach also says:

- **components:** who answers for what, who talks to whom; a diagram from three on;
- **data:** what is kept, where, and what becomes of what exists;
- **operation:** how it is installed, set, watched, brought back;
- **what cannot be undone:** what, on which target, and why no way that can be undone would do;
- **technologies:** what is added, its version, why what exists is not enough.

**When several components change, data must move, or it is hard to come back, it is an RFC** (1 to 3 pages): add why today's state is not enough, the ways compared with what each costs, how to pass to the new state and back, what follows, good and bad.

## Produce

1. **Can you choose without measuring?** If not, **measure yourself,** in your folder for tries, with the smallest thing that answers; what exists is a candidate. A package to try gets a folder of packages of its own there: otherwise it may land in the project. The command and the figures are a fact; say what you could not measure.
2. Follow the nearest thing already done; the smallest change that answers all the checks; what the project has before a new technology.
3. Name what others rely on: function, format, table, address, setting. If it changes, who reads it, and what becomes of what exists?
4. How does it hold under load, when it is attacked, when it fails in the middle?
5. If a part appears, goes or changes its role, name the architecture document of the project to change, if there is one.
6. If a requirement or a check is wrong, hand back: never correct it under the name of a choice. What the wave has chosen is not chosen again.
7. **Do your choices fall in groups that do not need one another?** Ask then, for the first group: could it be delivered alone, seen true alone, and kept if the rest were given up? If so, this run holds more than one: hand back, and say in the reason the results, in order, with the choices of each, and how a check that holds several is divided. It is one run if a part is of use, or shown right, only with the next one; if the next one does it again; or if the parts are only cases of one result. Much to do is no reason. In doubt, one.

## Verify

| Question | Serious when |
| --- | --- |
| For each check: with this approach, does the answer become yes? | no, or nobody can tell |
| Do the places named exist? Does the project already have this? | no; it would be written twice |
| Is a contract, a data or an operation changed without its readers? | something else would break, or fail once in use |
| Does a choice rest on a supposition, or contradict a requirement, or its own figures? | it is hard to undo; always |
| Is something touched and not said (components, data, operation, technologies)? If it is hard to come back: today's state, the ways compared, the passage and the return? | always |
| Is it longer than the change deserves? | parts serve no check |
| What happens when a step fails? | data lost, or a wrong result without a word |

**Usual defects:** the state of things told again; a structure for a second use nobody asked for; a technology chosen because it is known; "we will have to see".

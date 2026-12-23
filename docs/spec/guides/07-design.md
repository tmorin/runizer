# Design

**Question:** how will the project be changed so that each check says yes? **Used by:** the planning, then the tasks, by agents that saw nothing of your search.

## Template

> **Approach:** the page asks the service for the pages one by one, and writes the lines as they come. `src/export.js` (new) turns an invoice into a line; it uses `formatMoney` of `src/money.js`
>
> **How each check is answered:** K1 the titles come from `COLUMNS`, already used by the page. K2 the titles are written before the first page is asked. K3 never more than one page in memory. K4 `audit.log()`, as `src/api/delete.js` does. K5 a real `<button>`. K6 the button is freed in all cases
>
> When a page does not come, the file stops, and the user sees the message of `showError`
> **Set aside:** a library for CSV: seven columns, one rule for the quotes
> **Knowledge that becomes false:** `architecture/no-export`
> **Choices, contracts included:** D1 the separator is a comma. *Principle 5; not confirmed.* D2 new contract: `toLine(invoice)` returns a line without its end

Usual size: 15 to 40 lines. A diagram only if at least three parts talk to each other.

## Produce

1. Follow the nearest thing already done in the project. If you do otherwise, say why.
2. Find the smallest change that answers all the checks. Changing a place that exists comes before adding one.
3. Go through the checks one by one: by which part, at which moment, will the answer be yes?
4. Name what others rely on: function shared, format, table, address, setting. If it changes, who reads it, and what happens to what exists already?
5. Say what happens when it fails, and in the middle.
6. Before anything that cannot be undone, look for a way that can.
7. If a requirement or a check is wrong, hand back and say so. Never correct it under the name of a choice.
8. Write what an agent could not guess from the code. The rest, it will read.

## Verify

| Question | Serious when |
| --- | --- |
| For each check: with this approach, does the answer become yes? | no, or nobody can tell |
| Do the places named exist, and do they do what is said? | no |
| Does the project already have this, or a habit for it? | it would be written twice. A habit that causes a defect is not followed |
| Is a contract changed without its readers? | something else would break |
| Does a choice contradict a requirement? Does its principle decide? | always; the choice would change |
| Would half of it be enough? | a part serves no check |
| What happens when a step fails? | data lost, or a wrong result without a word |

**Usual defects:** the state of things told again; a structure for a second use that nobody asked for; "we will have to see"; a change of contract said in passing.

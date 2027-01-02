# Review of a request

**Question:** is this request right? **Used by:** the script: with `pass`, a question goes to the human, or the plan changes. With `rework`, the author goes on.

## Template

> **Verdict:** rework
> - F1 serious. The question asks for the separator of the file. *on D1.* Principle 5 decides: a comma, the simplest. A wrong guess costs one line to change. Right when: chosen, and marked "not confirmed"

## Verify

Start from "no": the human is disturbed, and the plan changed, only when there is a reason. Then, by kind:

| Request | It is right when | Refused when |
| --- | --- | --- |
| **A question to the human** | it is one of the six kinds (CG-60): understand an intention, undo what cannot be, know what only the human knows, go on when a run cannot, loosen a protection, pass a limit; no principle decides; and a wrong guess would be costly: undoing the commit would not be enough | the project, its rules or its knowledge already answer; the agent wants to be reassured |
| **A stop:** already done | the facts show it for **every** demand | one demand is still open; it was read in the code and not seen |
| **A stop:** the facts say otherwise, no cause can be shown | another reading of the need was tried, and does not hold | another reading holds |
| **A run cut in parts** | with the later parts given up, the first is of use to somebody, and safe; each check is in the part at whose end it is true, and what cannot be undone is in the last one. What the next steps of a part must know is a finding `noted` | a later part shows that an earlier one is wrong, or does it again; a part is a layer, or one more case of the same result |
| **A stop:** nothing can observe it, or only what no agent may change would do | building a way to see it was thought of; the path is one that agents may not change | a test or a reading would do |
| **A change of scope** | the work needed it from the start, and the first scope was a mistake. Name the runs that depend on it and must be corrected | it makes the check easier; it takes in the work of another run. |
| **A run added** | the finished run is shown at fault, and a criterion, or a test that the wave broke, depends on it | the fault is in the run under way; the defect touches neither |

**Read a question as the human will:** one sentence that asks one thing; options that are really different, each with what follows; an advice, and its reason; no word of the inside of Runizer. A right question badly put is `serious`: the answer would be worth nothing.

# Diagnosis

**Question:** this does not pass: where do we go now? **Used by:** the script, which applies the direction. One direction only.

## Template

> **Direction:** `retry`, at the design
> **Shown by:** the two attempts at K3 stay above 20 s, for the same reason: the pages hold 50 lines, so 200 requests one after the other. The design asks for them so: no correction of the code of T2 can change it
> **What was learnt:** ask for pages of 1 000 lines, which the service allows. The writing of the file is right, and may be kept

Usual size: 10 lines.

## Produce

1. **What stayed the same from one round to the next?** See the failure yourself: is it the one reported? Say what shows it.
2. Go down this list, and stop at the first that holds:

| Ask | Direction |
| --- | --- |
| Is a right or an access missing? Is the aim itself against the facts? Would a wrong guess on what the human wants be costly? | `ask`: one question, one to three options, each with where the work goes on, your advice; to give up is always offered beside them |
| Is the check itself false, or impossible, given what was asked? | `replan`, `check`: what is wrong in it. Never made weaker |
| Was it broken by a finished run, and not by this work? Only when the finished runs are given to you | `replan`, `repair`: which run, what it broke, what is wrong in it. This work waits until it is repaired |
| Does the run hold several results, each of use if the others were given up, before any code? Not if you are told that it is not cut | `retry`, at the needs, which cut it: name these results, in order, and how a check that holds several is divided |
| Otherwise | `retry`: from which step or phase, and what will be **different** this time |

3. **A `retry` that changes nothing fails again.** It names another approach, back to the design; or upholds or closes each finding on which the author and the validator disagree; or makes a choice that was missing, by the principles, "not confirmed"; or, when only the difficulty is left, says so: the first `retry` of a run, or of the steps of a wave, brings the large model where the work goes on.
4. Say what was learnt, for someone who will not read the rounds: what must not be tried again, what can be kept.

## Verify

A check that you correct is written again in the needs, and another agent compares it with the one before. A finished run that you name is judged by another agent too, from the commits: say the one that shows it. What you close is given to the next reader, who may open it again.

**Usual defects:** `retry` with the same advice in other words; a check called wrong because it disturbs; `ask` to be reassured.

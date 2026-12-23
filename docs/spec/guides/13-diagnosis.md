# Diagnosis

**Question:** why does this work not advance? **Used by:** the script, which goes on at the place that the cause gives. One cause, one subject.

## Template

> **Cause:** `wrong-approach`. **Subject:** K3
> **What shows it:** the two attempts stay above 20 s, for the same reason: the lines are read one request at a time. No correction of the code of T2 can change it, as the service gives nothing else
> **What was learnt:** the service must give the lines with the page. The writing of the file is right, and may be kept
> **Goes on at:** design

Usual size: 10 lines. What each cause must also return: `spec-05-agents.md`, section 4.

## Produce

1. Read all the rounds in order: what was asked, what was done, what was answered. **What stayed the same from one to the next?** There is the cause.
2. See the failure yourself. Is it the one that was reported?
3. Go down this list, and stop at the first that holds:

| Ask | Then |
| --- | --- |
| Is something missing that only the human can give, or allow? | `missing-access`, or `missing-intention` |
| Is the check itself false, or impossible, given what was asked? | `wrong-check` |
| Do the author and the validator disagree while the facts are the same? | `disagreement`: settle each point against the criteria |
| Was it already broken before this run? | `earlier-run-wrong` |
| Does the work need what the run may not touch? | `wrong-scope` |
| Would the same way fail again, however well done? | `wrong-approach` |
| Are there several subjects, each of which would pass alone? | `too-big` |
| Is the aim itself against the facts? | `wrong-objective` |
| Otherwise, was it near, and did each try progress? | `hard` |

4. Say what was learnt, for someone who will not read the rounds: what must not be tried again, what can be kept.

**Traps:** `hard` by default: it only pays for the same thing dearer; `wrong-check` because the check disturbs; `too-big` because the work is long; two causes.

## Verify

The script checks the form. Another agent judges only a split, a change of scope or a repair run (CG-52), with [request](14-request.md). For the others, what follows is the proof.

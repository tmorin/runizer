# Diagnosis

**Question:** why does this work not advance? **Used by:** the script, which goes on at the place that the cause gives. One cause, one subject.

## Template

> **Cause:** `wrong-approach`. **Subject:** K3
> **Shown by:** the two attempts stay above 20 s, for the same reason: the lines are read one request at a time. The design asks for them so: no correction of the code of T2 can change it
> **What was learnt:** the page must ask for a whole page of lines at once, which the service allows. The writing of the file is right, and may be kept
> **Goes on at:** design

Usual size: 10 lines. Each cause also returns what is in the last column below.

## Produce

1. Read all the rounds in order: what was asked, what was done, what was answered. **What stayed the same from one to the next?** There is the cause.
2. See the failure yourself. Is it the one that was reported?
3. Go down this list, and stop at the first that holds:

| Ask | Then | It also returns |
| --- | --- | --- |
| Is a right or an access missing? | `missing-access` | the access |
| Is a wish of the human missing? | `missing-intention` | the choice, by the principles, "not confirmed"; a question only if a wrong guess is costly |
| Is the check itself false, or impossible, given what was asked? | `wrong-check` | what is wrong in the check |
| Do the author and the validator disagree while the facts are the same? | `disagreement`: settle each point against the criteria | for each finding: upheld or closed |
| Was it already broken before this run? | `earlier-run-wrong` | the run, and what shows it |
| Does the work need what the run may not touch? | `wrong-scope` | the scope corrected |
| Would the same way fail again, however well done? | `wrong-approach` | what was learnt; in a wave, the step where it goes on |
| Are there several subjects, each of which would pass alone? | `too-big` | two or three parts in order, and the checks of each |
| Is the aim itself against the facts? | `wrong-objective` | |
| Otherwise, was it near, and did each try progress? | `hard` | |

4. Say what was learnt, for someone who will not read the rounds: what must not be tried again, what can be kept.

## Verify

The script checks the form, and that the cause is allowed here. Another agent judges only a split, a change of scope or a repair run (CG-52), with [request](15-request.md).

**Usual defects:** `hard` by default: it only pays for the same thing dearer; `wrong-check` because the check disturbs; `too-big` because the work is long; two causes.

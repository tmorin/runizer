// What an assistant has to know to drive Runizer, with `--help` alone; a human too (CG-BA).
export const HELP = `
Which form:
  runizer start --run "<need>"   one small change: a fix, one behaviour, a few files
  runizer start "<need>"         more than that: it is analysed, cut into runs, then done
  In doubt, take the first one if one commit is enough.

For an assistant that runs this for somebody:
  1. Give the need in the words of the human, whole. Add no solution of your own.
  2. Type it in the folder of the project, on the branch to start from.
  3. Leave it in the background: it lasts from some minutes to some hours, and stops by itself:
     at its end, at a question, or paused. Do not start it twice: one work at a time in a folder.
  4. Read its first lines once, and tell the human what it will do. If it says there that the tests
     are not known, read it again some minutes later, for the line "tests found": the human has to
     know what is run. If it is refused, tell what is wrong, and what to type.
  5. Then wait for it to stop: do not ask it again and again. Meanwhile, leave the files and the
     branch of this folder alone.
  6. At the end, tell the human all that it says: the result, what is not proven, the page, and the
     lines to type or to paste. Do not run them: the choice is theirs.
     Nothing is pushed unless the settings say \`exit: push\`: the end says so.
  7. If it waits for an answer, give the human the question, its options and the advice, as they
     are. Never answer for them, nor raise a limit of cost on your own: there, the words are the
     new total in dollars that they give. Type their option, with their words:
       runizer answer q-1 a "<their words>"     in the background too: the work goes on
     Only they, in a terminal, can allow what cannot be undone, or loosen a protection. Runizer
     itself runs such an action once, on that yes or on \`actions.allow\`.
  8. If it is paused, or exits with 1, tell the human all that it says. Change nothing to get
     past it unless they ask. Type \`runizer start\`, without a need, only when they say so: it
     takes the files as they are then, rights and settings included.
  9. If it was cut (exit 4, or it went silent), \`runizer start\` goes on. Not if
     \`runizer status\` says "Stops at this same place: 3" or more: tell the human.

Exit codes: 0 the work has ended, is paused, or waits for an answer: the text says which;
1 a defect of Runizer; 2 refused, nothing was done; 4 stopped before its end.

Only if the human asks to stop:
To stop at once:  runizer pause     its agents and tests end; a commit under way ends first
To stop everything:  runizer close     what is not finished is kept aside in git
To go on, whatever stopped it:  runizer start     without a need
Where it is, and what to type:  runizer status    it changes nothing

Of what docs/knowledge/ holds, only the human, in a terminal, types:
  runizer confirm <item>    it is right      runizer remove <item>    a rule, for instance

To show it on a page:  runizer dashboard    writes one HTML file, and ends. Show it to the
human, or give its path; type it again to bring it up to date.

Lines to paste in the instruction file of your harness, if you want them (Runizer never does it):
  When I say "with runizer", read \`runizer --help\`, then start it with my own words, in the
  background. Tell me at once what it says it will do, and at the end what it says it did.
`;

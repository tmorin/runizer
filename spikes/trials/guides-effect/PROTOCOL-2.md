# Do the shortened guides help on a real project? Protocol, written before the first launch

The first measure was too easy (`RESULTS.md`). Same two briefs, same model (Sonnet, effort medium), same form, blind grading by two graders. What changes:

- **Project:** a copy of a real open-source one of the operator, about 840 source files, its JavaScript part. Source never written to.
- **Guides:** those shortened, as GD-01 gives them.
- **Cases,** made by an agent that does not know what is compared: two bugs whose cause is far from the symptom (B1, B2: `cause`); four works to review, 23 planted defects (V1 analysis, V2 roadmap, V3 design and plan, V4 change); one need for code with 12 hidden tests (A1); one technical question to measure (T1, 8 points).
- **Blank try first:** the short brief once on B1, B2, V1 to V4. If it finds more than 80 % of all, the material is made harder and this try does not count. Otherwise it is the first repetition.
- **Launches:** 8 cases x 2 briefs x 2 = 32; a third repetition for all if the difference is between 1 and 2 in 10.

**How it is read:** the same rule as before: a difference counts if it goes the same way in most cases and is of at least 2 in 10. Otherwise no effect is seen, and the guides are cut further, down to what the specifications need.

**After the blank try (written before the next launches).** The short brief found both causes and about 22 of the 23 defects, far above 80 %. The material was made to be hard, by a strong model, on a real project: making it harder again would test riddles, not work. So the reviews are not repeated. What is launched: A1 and T1, 2 x 2 each (8), where there is no ceiling known yet; and B1 to V4 once with the guides (6), only to see if they harm and what they cost. The reading of the blank try was not blind.

**After the first launches of T1 (written before the next).** The four, with and without the guide, were stopped at 20 minutes without a result: each ran the whole suite of tests again for every candidate, four at the same time. Neither brief gave a limit of time. Both now say the same: ten minutes in all, and not the whole suite. The four stopped launches are kept as a result: a technical analysis without a limit does not end.

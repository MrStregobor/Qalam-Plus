# Reading the estimates

The extension works with records it can match to a course, component and term. These calculations are estimates. Qalam remains the source for official grades and eligibility.

## Attendance

For each component, divide attended units by conducted units. In the planner, add hypothetical attendances to both counts and hypothetical absences only to the conducted count. The model assumes equal units within that component.

| Course structure | Lecture share | Lab share |
| --- | ---: | ---: |
| Single course or lecture | 100% | — |
| Three credits with lecture and lab | 2/3 | 1/3 |
| Four credits with lecture and lab | 3/4 | 1/4 |

The planner compares the weighted course rate to the target before display rounding. For example, perfect lecture attendance and zero lab attendance on a four-credit course give 75%. The two displayed absence allowances are alternatives. Each assumes the other component stays unchanged. Enter both changes in the planner to see their joint effect.

The default target is 75%. Missing totals or an unknown split can prevent an estimate. The planner cannot check whether enough classes remain, how exceptions are counted or how the university rounds the official cutoff. A session's age is measured in Pakistan calendar days from its class date. Qalam+ cannot tell when an instructor edited the register.

## Marks

The comparison pairs a student's marks and the displayed class average on the same assessment. Rows need a positive maximum. A zero score remains a valid comparison if the other score is positive. If both values are zero the row is skipped, since an ungraded placeholder can look identical.

At each level the two sides use the same represented work.

1. **Assessment** — Subtract the class average from the student's marks. Divide by the maximum and multiply by 100 for the percentage-point difference.
2. **Category** — Pool the matched marks and maxima. Multiply the category weight by the fraction of listed maximum marks represented by matched rows. This estimates how much of the weight is comparable.
3. **Component and course** — Multiply each matched percentage by its represented weight divided by 100. Sum those points and apply the lecture and lab shares above to both sides and their represented weights.
4. **Semester** — Weight points and represented work by course credits before dividing. The summary requires at least two comparable courses in one term.

For example, an 8/10 result against a class average of 6/10 is **+2 marks** or **+20 percentage points**. If that is the only listed quiz in a 10% category, the weighted advantage is **2 points** in the component. If the lecture carries 75% of the course, its contribution to the course gap is **1.5 points**. These numbers describe the same example at different levels.

The graph divides earned points by represented weight to show percentages on matched work. The weighted gap measures course points earned above or below the benchmark. Unmatched work contributes to neither side. The what-if slider replaces a single matched category percentage while keeping its weight and benchmark fixed.

These estimates can differ from official totals because of item weights, dropped assessments, rounding, bonuses, unpublished grades or different class populations. A displayed average cannot establish a rank, letter grade or GPA.

[Formula implementation](../extension/academic-math.js) · [Calculation tests](../tests/academic-unit.cjs)

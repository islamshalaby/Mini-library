# Fine-Payment Workflows in Existing Library Systems

Research date: 2026-11-26.

Status: Historical research; D-031/TD-053 later approved the recommendation. Comparison/recommendation sections reflect the discussion at research time.

Prepared after high-effort primary-agent/Astra 6 review to compare workflows before choosing table count. Sources are official product documentation and an operator guide, not hands-on testing or a survey of every library's policy.

## 1. Research Question

- Owner's initial model: pay a particular loan's entire fine once, then settle a second loan separately.
- Earlier design allowed installments and one payment across several fines.
- Identify supported capabilities, then choose proportionate Mini-library scope rather than adopting every capability.
- D-030 already requires loan/copy/book traceability.

## 2. Documented Findings

### Koha

- Supports full payment of one charge, matching the owner's model.
- Also supports partial payment with a remaining balance.
- Supports selected-charge/multi-charge payment or payment against outstanding charges.
- Its guide describes oldest-first allocation in grouped payment, recording payment and updating remaining charges.

Source: [official paying/writing-off guide](https://koha-community.org/manual/latest/en/html/patrons.html#paying-and-writing-off-charges): full individual, partial, and selected-charge payment sections.

### Evergreen

- Lets staff choose bill(s) and enter received amounts.
- Database-reporting documentation describes one bill receiving multiple payments and one payment covering multiple bills.
- Circulation-related bill transaction IDs link to loan occurrences, not merely book titles.
- These relationships do not prove its schema is identical to our proposed operation/allocation design.

Sources: [billing](https://docs.evergreen-ils.org/docs/latest/circulation/billing.html), [reporting/database relationships](https://docs.evergreen-ils.org/docs/latest/reports/reporter_evergreen_database.html).

### FOLIO

- Supports full/partial charge payment and full/partial waivers.
- Documents charge accounts with actions and an example distributing received money across two charges.
- Automated overdue fines follow circulation policy. Manual charges can reference member/item without a loan; do not generalize that to circulation fines.
- Its guide assesses normal overdue fines at return and distinguishes reminder fees. This does not imply every FOLIO charge is payable only after return.

Sources: [users/payments](https://docs.folio.org/docs/users/), [fee/fine structure and calculation](https://docs.folio.org/docs/access/additional-topics/feesfines/feesfines/).

## 3. Software Capability Versus Library Policy

NC Cardinal documents partial payment only if library policy allows it: capability does not require adoption.

Source: [NC Cardinal partial payment](https://www.nccardinalsupport.org/index.php?id=36&pg=kb.printer.friendly).

Inferences:

- Full payment of one fine is an established supported workflow.
- All three systems support broader workflows, but this research did not measure adoption by individual libraries.
- Capabilities neither decide our policy nor require copying product schemas.
- Charge/settlement traceability matters; documentation does not imply identical tables/relationships to our proposal.

## 4. Three Independent Choices

| Axis | Simpler policy | Broader policy |
| --- | --- | --- |
| Amount | Entire loan remainder | Partial payment with debt remaining |
| Scope | One loan per payment | One payment allocated across loans |
| Timing | After return/finalized fine | During an active loan, accounting for later accrual |

These are independent. Grouped payment can fully settle each targeted fine without installments. Installments on one loan can use a direct table without allocations.

## 5. Mini-library Recommendation

This is project-specific product/engineering judgment, not a universal policy imposed by research. The agents reconsidered the earlier two-table proposal after clarifying the desired workflow.

- Pay after confirmed return/finalization.
- Pay the entire remaining amount once per loan; defer installments.
- Keep a separate payment for each loan; defer combined payment.
- Preserve approved full/partial waivers with reason/actor/time, proposing per-loan attribution too.
- Returns remain possible without payment; overdue/debt blockers remain.

Full after waiver means: EGP 20 gross fine, EGP 5 authorized waiver, EGP 15 payment settling the entire remainder. A full waiver needs no fake cash payment.

If approved, one direct financial table can hold loan ID, kind, amount, actor/time, and waiver reason, distinguishing cash from waiver. A header/allocation pair is unnecessary without grouped cash events. Grouped payments would make that separation useful even if installments remained forbidden. Table count follows owner-approved policy.

## 6. Research Boundaries Before Later Approval

- Research alone did not approve amount/timing/grouping.
- No change to calendar-day/rate/confirmed-return/waiver requirements.
- No new printed receipts, electronic collection, or lost/damaged-item charges in version one.
- The simplified [database design](database.md) showed direct per-loan financial history. Header/allocations remain an alternative if grouping is needed. It was a draft when shown; D-031 later approved policy and TD-055 the full ERD.
- This research created no executable schema/migrations/API.

## 7. Questions Subsequently Resolved

1. Payment only after confirmed return? Recommended yes.
2. One full-remaining payment per loan, without installments in version one? Recommended yes.
3. Separate loan payments, without grouped payments? Recommended yes.

The owner approved all three and the direct table after seeing the diagram, recorded in D-031/TD-053. Authors/categories and other schema details were independent of that approval.

# Mini-library Glossary

These terms distinguish approved product facts. This document does not prescribe their storage or implementation.

## Catalog

**Book**:
A catalog title and its metadata. It may have multiple **book copies**.

**Book copy**:
An identifiable physical copy that can be handed over under a **loan**.
_Avoid_: using only "book" when the specific physical copy matters.

**Book metadata translation**:
The title and description of the same **book** in a particular language. It does not translate the book's contents or create a physical copy.

**Default data language**:
The language with a complete translation for a book or category, used when the requested translation is unavailable. It is separate from the default interface language.

**Book soft deletion**:
Hiding a **book** and blocking new requests and handovers while preserving its history, copies, return processing, and fine settlement.

## Circulation

**Borrow request**:
A member's request for a book. It neither starts a **loan** nor reserves a copy.

**Loan**:
A member's possession of a specific copy, starting with administrator-confirmed handover and ending with **confirmed return**.
_Avoid_: treating a pending request as an actual loan.

**Confirmed return**:
The library administrator's confirmation that the physical copy has been received. It stops further accumulation of the loan's **gross fine**.

## Fines

**Gross fine**:
The overdue amount assessed for a loan before subtracting **payments** or **waivers**.

**Payment**:
Cash received by the administrator once to settle a specific loan's entire remaining amount after **confirmed return**, preserving the operation and its connection to the **book copy**.

**Payment allocation**:
Attributing a **payment** to a particular **loan** fine. Under the current policy, a payment settles one loan in full and is not split across loans.

**Waiver**:
An authorized fine reduction recorded by the administrator with its reason and timestamp, reducing the **outstanding balance**.

**Outstanding balance**:
A member's total fines less recorded **payments** and **waivers**, including overdue loans that have not yet been returned.

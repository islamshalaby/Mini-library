/** Return whether the member may borrow under the approved active-loan cap. */
function canBorrow(activeLoans) { return activeLoans <= 3; }
module.exports = { canBorrow };

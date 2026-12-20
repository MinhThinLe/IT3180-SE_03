// Counts are apartment-fee assignments, not distinct households or money amounts.
export function summarizeFees(fees) {
  const paid = fees.reduce((total, fee) => total + (fee.paid?.length || 0), 0)
  const unpaid = fees.reduce((total, fee) => total + (fee.unpaid?.length || 0), 0)
  const total = paid + unpaid
  return { paid, unpaid, total, percent: total ? Math.round((paid / total) * 100) : null }
}

export function filterFees(fees, search) {
  const query = search.trim().toLocaleLowerCase('vi-VN')
  if (!query) return fees
  return fees.filter(
    (fee) =>
      String(fee.name || '')
        .toLocaleLowerCase('vi-VN')
        .includes(query) ||
      [...(fee.paid || []), ...(fee.unpaid || [])].some((id) => String(id).includes(query)),
  )
}

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { filterFees, summarizeFees } from '../src/fee-summary.js'

describe('fee totals and scope', () => {
  const fees = [
    { name: 'Phí quản lý', optional: false, paid: [101], unpaid: [102, 201] },
    { name: 'Quỹ cộng đồng', optional: true, paid: [101, 102], unpaid: [201] },
    { name: 'Đóng góp tháng sau', optional: true, paid: [], unpaid: [101] },
  ]
  it('counts repeat apartments as contributions, not unique households', () => {
    assert.deepEqual(summarizeFees(fees.filter((fee) => fee.optional)), {
      paid: 2,
      unpaid: 2,
      total: 4,
      percent: 50,
    })
  })
  it('distinguishes no assignments from a real zero collection rate', () => {
    assert.equal(summarizeFees([]).percent, null)
    assert.equal(summarizeFees([{ unpaid: [101] }]).percent, 0)
  })
  it('keeps filtered counts and progress on the same scope', () => {
    const filtered = filterFees(fees, '  PHÍ QUẢN LÝ ')
    assert.deepEqual(summarizeFees(filtered), { paid: 1, unpaid: 2, total: 3, percent: 33 })
    assert.equal(summarizeFees(fees).total, 7)
  })
  it('finds both paid and unpaid apartment ids without counting a fee twice', () => {
    assert.equal(filterFees(fees, '101').length, 3)
    assert.equal(filterFees(fees, '201').length, 2)
    assert.deepEqual(filterFees(fees, 'không có'), [])
  })
})

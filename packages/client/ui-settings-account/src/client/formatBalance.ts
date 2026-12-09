/** Platform Web currency formatting for account balances; source amounts retain decimal precision. */
import { Big } from 'big.js'

/**
 * Format a balance using Platform Web's two-decimal and sub-cent display rules.
 * @param amount - validated decimal balance string.
 * @param symbol - currency symbol.
 * @returns signed currency text with grouped digits.
 */
export function formatBalance(amount: string, symbol: '¥' | '$' | '₫' | 'TKN'): string {
  const value = new Big(amount)
  if (symbol === '₫') {
    const rounded = Math.trunc(Number(value.toFixed(0)))
    return `${rounded.toLocaleString()} ₫`
  }
  if (symbol === 'TKN') {
    const rounded = Math.trunc(Number(value.toFixed(0)))
    return `${rounded.toLocaleString()} tokens`
  }
  if (value.eq(0)) return `${symbol}0.00`
  if (value.lt(0)) return `-${symbol}${value.gt(-0.01) ? '0.01' : addCommas(value.abs().toFixed(2))}`
  if (value.lt('0.01')) return `<${symbol}0.01`
  return `${symbol}${addCommas(value.round(2, Big.roundDown).toFixed(2))}`
}

function addCommas(value: string): string {
  const [integer, fraction] = value.split('.')
  return `${Number(integer).toLocaleString()}.${fraction}`
}

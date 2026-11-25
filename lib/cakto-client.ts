export function normalizeBrazilianPhone(value: string) {
  const digits = value.replace(/\D/g, "")
  if (digits.length === 10 || digits.length === 11) return `55${digits}`
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) return digits
  return null
}

export function formatBrazilianPhone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11)
  if (digits.length <= 2) return digits.length ? `(${digits}` : ""
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

export function formatCpf(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11)
  if (digits.length <= 3) return digits
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`
}

export function isValidCpf(value: string) {
  const cpf = value.replace(/\D/g, "")
  if (cpf.length !== 11 || /^([0-9])\1{10}$/.test(cpf)) return false

  const digit = (length: number) => {
    const sum = cpf.slice(0, length).split("").reduce((total, number, index) => {
      return total + Number(number) * (length + 1 - index)
    }, 0)
    const remainder = (sum * 10) % 11
    return remainder === 10 ? 0 : remainder
  }

  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10])
}

export function getCaktoFingerprint() {
  const key = "cakto_pix_fingerprint"
  try {
    const existing = window.sessionStorage.getItem(key)
    if (existing) return existing
    const fingerprint = window.crypto.randomUUID()
    window.sessionStorage.setItem(key, fingerprint)
    return fingerprint
  } catch {
    return window.crypto.randomUUID()
  }
}

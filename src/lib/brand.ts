/** Logos (from each institution's Wikipedia page) and main websites. */
export const UNI_LOGO: Record<string, string> = {
  lums: '/logos/lums.png',
  iba: '/logos/iba.png',
  giki: '/logos/giki.png',
  nust: '/logos/nust.png',
  fast: '/logos/fast.png',
  pieas: '/logos/pieas.jpg',
  comsats: '/logos/comsats.jpg',
  ned: '/logos/ned.png',
  pu: '/logos/pu.png',
  air: '/logos/air.png',
}

export const UNI_WEBSITE: Record<string, string> = {
  lums: 'https://lums.edu.pk',
  iba: 'https://www.iba.edu.pk',
  giki: 'https://giki.edu.pk',
  nust: 'https://nust.edu.pk',
  fast: 'https://www.nu.edu.pk',
  pieas: 'https://www.pieas.edu.pk',
  comsats: 'https://www.comsats.edu.pk',
  ned: 'https://www.neduet.edu.pk',
  pu: 'https://pu.edu.pk',
  air: 'https://au.edu.pk',
}

export const UNI_SHORT: Record<string, string> = {
  lums: 'LUMS', iba: 'IBA', giki: 'GIKI', nust: 'NUST', fast: 'FAST', pieas: 'PIEAS', comsats: 'CUI', ned: 'NED', pu: 'PU', air: 'AU',
}

const MED: [RegExp, string, string][] = [
  [/King Edward/, '/logos/med/kemu.png', 'KEMU'],
  [/Allama Iqbal/, '/logos/med/aimc.png', 'AIMC'],
  [/Services Institute/, '/logos/med/sims.png', 'SIMS'],
  [/Nishtar/, '/logos/med/nishtar.png', 'NMU'],
  [/Ameer-ud-Din/, '/logos/med/ameer.png', 'AMC'],
  [/Rawalpindi/, '/logos/med/rmu.png', 'RMU'],
  [/Fatima Jinnah/, '/logos/med/fjmu.png', 'FJMU'],
  [/Faisalabad/, '', 'FMU'],
  [/Quaid-e-Azam/, '/logos/med/qamc.png', 'QAMC'],
  [/Gujranwala/, '/logos/med/gmc.jpg', 'GMC'],
  [/Sahiwal/, '', 'SLMC'],
  [/Khawaja Muhammad Safdar/, '/logos/med/kmsmc.png', 'KMSMC'],
  [/Nawaz Sharif/, '/logos/med/nsmc.png', 'NSMC'],
]

export function medLogo(college: string): { src: string; short: string } {
  const m = MED.find(([re]) => re.test(college))
  return m ? { src: m[1], short: m[2] } : { src: '', short: college.slice(0, 3).toUpperCase() }
}

export const sectorLabel = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

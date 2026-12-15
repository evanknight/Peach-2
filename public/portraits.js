// Original demo illustrations. Only fixed palette values are interpolated.
export function portrait(index) {
  const [background, skin, hair, shirt] = [
    ['a4d5ef','d78e62','362537','36498d'],
    ['ffb5bc','ffcfaa','472c3d','cd3068'],
    ['bfb5fb','a46142','352836','fff2bb'],
    ['ffce88','bd7850','44283d','007c78'],
    ['9adbd5','efbb88','282736','29467c'],
    ['ddc2ff','ffd5b5','b6483e','6f45b8'],
    ['bed9fa','945039','2a2032','f69755'],
    ['f6b9ce','e29465','4e292a','225d62'],
    ['ffd686','ffce9b','ae572e','834d97']
  ][index]
  const long = index % 2 === 1
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect width="100" height="100" fill="#${background}"/>
    <rect x="18" y="9" rx="31" width="64" height="${long ? 89 : 56}" fill="#${hair}"/>
    <path fill="#${shirt}" d="M7 104Q12 73 50 73T93 104"/>
    <rect x="41" y="60" width="18" height="25" rx="9" fill="#${skin}"/>
    <g fill="#${skin}">
      <circle cx="24" cy="51" r="7"/><circle cx="76" cy="51" r="7"/>
      <rect x="24" y="17" width="52" height="56" rx="25"/>
    </g>
    <path fill="#${hair}" d="${long ? 'M17 52Q17 6 51 10Q82 8 83 51Q63 42 59 25Q51 40 17 52' : 'M18 43Q12 7 42 11Q75 -2 82 36L66 28Q48 39 36 32Z'}"/>
    <path d="M39 47v3m22-3v3M45 60q5 5 10 0" stroke="#302332" stroke-width="3.6" fill="none" stroke-linecap="round"/>
    ${index % 3 === 2 ? '<g stroke="#372b46" stroke-width="2.4" fill="none"><circle cx="38" cy="49" r="10"/><circle cx="62" cy="49" r="10"/><path d="M48 48h4"/></g>' : ''}
  </svg>`
  return 'data:image/svg+xml,' + encodeURIComponent(svg)
}

// 十項美的形式原則的簡單幾何示意
const W = (inner, label) => `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}示意">${inner}</svg>`;
const ink = '#1d1d1b', a = '#2b5d6e', b = '#c46a3b', soft = '#d8cfbd';

export function principleSVG(id) {
  switch (id) {
    case 'balance': return W(`<line x1="10" y1="62" x2="110" y2="62" stroke="${ink}" stroke-width="2"/><path d="M60 62 l-7 12 h14z" fill="${ink}"/><rect x="18" y="36" width="26" height="26" fill="${a}"/><circle cx="82" cy="54" r="8" fill="${b}"/><circle cx="100" cy="54" r="8" fill="${b}"/>`, '均衡');
    case 'rhythm': return W(`<path d="M6 40 C 22 10, 38 70, 54 40 S 86 10, 102 40 S 118 60, 118 50" fill="none" stroke="${a}" stroke-width="4"/>${[14, 34, 54, 74, 94].map((x, i) => `<circle cx="${x}" cy="${66}" r="${3 + i}" fill="${b}"/>`).join('')}`, '律動');
    case 'proportion': return W(`<rect x="14" y="14" width="40" height="56" fill="${a}"/><rect x="62" y="38" width="20" height="32" fill="${b}"/><rect x="90" y="54" width="10" height="16" fill="${ink}"/><line x1="8" y1="72" x2="112" y2="72" stroke="${soft}" stroke-width="2"/>`, '比例');
    case 'repetition': return W([0, 1, 2, 3, 4].map((i) => `<path d="M${12 + i * 21} 66 l9 -36 l9 36z" fill="${i % 2 ? a : '#3f7a86'}"/>`).join(''), '反覆');
    case 'contrast': return W(`<rect x="0" y="0" width="60" height="80" fill="${ink}"/><rect x="60" y="0" width="60" height="80" fill="#f3efe6"/><circle cx="30" cy="40" r="14" fill="#f3efe6"/><circle cx="90" cy="40" r="22" fill="${ink}"/>`, '對比');
    case 'gradation': return W([0, 1, 2, 3, 4, 5].map((i) => `<rect x="${8 + i * 18}" y="${40 - (4 + i * 4)}" width="${8 + i * 1.5}" height="${2 * (4 + i * 4)}" fill="${a}" opacity="${0.2 + i * 0.15}"/>`).join(''), '漸變');
    case 'symmetry': return W(`<line x1="60" y1="4" x2="60" y2="76" stroke="${soft}" stroke-width="2" stroke-dasharray="4 3"/><path d="M60 14 L30 40 L60 66z" fill="${a}"/><path d="M60 14 L90 40 L60 66z" fill="${a}" opacity=".7"/><circle cx="40" cy="22" r="6" fill="${b}"/><circle cx="80" cy="22" r="6" fill="${b}"/>`, '對稱');
    case 'simplicity': return W(`<rect x="0" y="0" width="120" height="80" fill="#f3efe6"/><circle cx="60" cy="40" r="16" fill="${b}"/>`, '單純');
    case 'harmony': return W([['#2b5d6e', 10], ['#3f7a86', 32], ['#6a9a9f', 54], ['#9cbcb8', 76], ['#c9dbd4', 98]].map(([c, x]) => `<rect x="${x}" y="20" width="18" height="40" rx="9" fill="${c}"/>`).join(''), '調和');
    case 'unity': return W(`<rect x="8" y="8" width="104" height="64" fill="none" stroke="${ink}" stroke-width="2"/>${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => `<circle cx="${26 + c * 23}" cy="${22 + r * 18}" r="7" fill="${(r + c) % 3 ? a : b}"/>`).join('')).join('')}`, '統一');
    default: return '';
  }
}

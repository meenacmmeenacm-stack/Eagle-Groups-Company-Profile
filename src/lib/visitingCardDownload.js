const NAVY = '#101e35';
const NAVY_DEEP = '#0a1424';
const GOLD = '#d0ac51';

function escapeXml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function wrapText(value = '', maxLength = 42) {
  const words = String(value).trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    if (`${line} ${word}`.trim().length > maxLength && line) {
      lines.push(line);
      line = word;
    } else {
      line = `${line} ${word}`.trim();
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

async function imageDataUrl(url) {
  if (!url) return '';
  try {
    const response = await fetch(url);
    if (!response.ok) return '';
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result || '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });
  } catch {
    return '';
  }
}

function curves(side, y) {
  if (side === 'front') {
    return `
      <path d="M80 ${y} H430 C350 ${y + 66} 250 ${y + 104} 80 ${y + 132} Z" fill="${NAVY}"/>
      <path d="M80 ${y + 132} C250 ${y + 104} 350 ${y + 66} 430 ${y} H490 C395 ${y + 92} 265 ${y + 142} 80 ${y + 176} Z" fill="${GOLD}"/>
      <path d="M1420 ${y + 400} H1070 C1150 ${y + 334} 1250 ${y + 296} 1420 ${y + 268} Z" fill="${NAVY_DEEP}"/>
      <path d="M1420 ${y + 268} C1250 ${y + 296} 1150 ${y + 334} 1070 ${y + 400} H1010 C1105 ${y + 308} 1235 ${y + 258} 1420 ${y + 224} Z" fill="${GOLD}"/>`;
  }
  return `
    <path d="M1420 ${y} H1090 C1168 ${y + 56} 1268 ${y + 92} 1420 ${y + 116} Z" fill="${NAVY}"/>
    <path d="M1420 ${y + 116} C1268 ${y + 92} 1168 ${y + 56} 1090 ${y} H1032 C1122 ${y + 82} 1250 ${y + 128} 1420 ${y + 156} Z" fill="${GOLD}"/>
    <path d="M80 ${y + 400} H402 C326 ${y + 344} 230 ${y + 308} 80 ${y + 284} Z" fill="${NAVY_DEEP}"/>
    <path d="M80 ${y + 284} C230 ${y + 308} 326 ${y + 344} 402 ${y + 400} H460 C368 ${y + 320} 240 ${y + 276} 80 ${y + 244} Z" fill="${GOLD}"/>`;
}

function generatedFront(card, companyName, y, logoDataUrl) {
  const title = card.display_company_name?.trim() || companyName;
  const slogan = card.card_title?.trim();
  return `
    <rect x="80" y="${y}" width="1340" height="400" rx="36" fill="#ffffff"/>
    ${curves('front', y)}
    ${logoDataUrl ? `<image href="${logoDataUrl}" x="665" y="${y + 62}" width="170" height="130" preserveAspectRatio="xMidYMid meet"/>` : `<circle cx="750" cy="${y + 126}" r="62" fill="${NAVY}"/><text x="750" y="${y + 142}" text-anchor="middle" font-family="Arial" font-size="44" font-weight="700" fill="${GOLD}">EG</text>`}
    <text x="750" y="${y + 248}" text-anchor="middle" font-family="Arial" font-size="54" font-weight="800" fill="${NAVY}">${escapeXml(title)}</text>
    <rect x="650" y="${y + 276}" width="200" height="8" rx="4" fill="${GOLD}"/>
    ${slogan ? `<text x="750" y="${y + 326}" text-anchor="middle" font-family="Arial" font-size="25" font-weight="700" letter-spacing="5" fill="#7f601d">${escapeXml(slogan.toUpperCase())}</text>` : ''}`;
}

function generatedBack(card, companyName, y, logoDataUrl, photoDataUrl) {
  const title = card.display_company_name?.trim() || companyName;
  const contacts = [
    ['Phone', card.phone],
    ['Email', card.email],
    ['Website', card.website],
    ['Address', card.address],
  ].filter(([, value]) => value?.trim());
  let contactY = y + 238;
  const contactSvg = contacts
    .map(([label, value]) => {
      const lines = wrapText(value, 54);
      const svg = lines
        .map(
          (line, index) =>
            `<text x="250" y="${contactY + index * 30}" font-family="Arial" font-size="25" fill="#334155">${index === 0 ? `<tspan font-weight="700" fill="${NAVY}">${label}: </tspan>` : ''}${escapeXml(line)}</text>`
        )
        .join('');
      contactY += Math.max(38, lines.length * 30 + 8);
      return svg;
    })
    .join('');

  return `
    <rect x="80" y="${y}" width="1340" height="400" rx="36" fill="#ffffff"/>
    ${curves('back', y)}
    ${logoDataUrl ? `<image href="${logoDataUrl}" x="150" y="${y + 42}" width="86" height="72" preserveAspectRatio="xMidYMid meet"/>` : `<circle cx="193" cy="${y + 78}" r="38" fill="${NAVY}"/><text x="193" y="${y + 90}" text-anchor="middle" font-family="Arial" font-size="27" font-weight="700" fill="${GOLD}">EG</text>`}
    <text x="255" y="${y + 72}" font-family="Arial" font-size="31" font-weight="800" fill="${NAVY}">${escapeXml(title)}</text>
    ${card.card_title?.trim() ? `<text x="255" y="${y + 104}" font-family="Arial" font-size="19" font-weight="700" letter-spacing="3" fill="#7f601d">${escapeXml(card.card_title.trim().toUpperCase())}</text>` : ''}
    ${photoDataUrl ? `<image href="${photoDataUrl}" x="1190" y="${y + 128}" width="150" height="180" preserveAspectRatio="xMidYMid slice"/>` : ''}
    <text x="150" y="${y + 170}" font-family="Arial" font-size="58" font-weight="800" fill="${NAVY}">${escapeXml(card.manager_name || 'Employee Name')}</text>
    <text x="150" y="${y + 208}" font-family="Arial" font-size="25" font-weight="700" letter-spacing="3" fill="#7f601d">${escapeXml([card.designation, card.department, card.employee_id ? `ID ${card.employee_id}` : ''].filter(Boolean).join(' · ').toUpperCase())}</text>
    ${contactSvg}`;
}

function placeholder(side, y) {
  const label = side === 'front' ? 'Front' : 'Back';
  return `
    <rect x="80" y="${y}" width="1340" height="400" rx="36" fill="#ffffff"/>
    ${curves(side, y)}
    <circle cx="750" cy="${y + 150}" r="58" fill="${NAVY}"/>
    <text x="750" y="${y + 168}" text-anchor="middle" font-family="Arial" font-size="48" font-weight="700" fill="${GOLD}">!</text>
    <text x="750" y="${y + 258}" text-anchor="middle" font-family="Arial" font-size="42" font-weight="800" fill="${NAVY}">${label} side not uploaded</text>
    <text x="750" y="${y + 302}" text-anchor="middle" font-family="Arial" font-size="24" fill="#64748b">Placeholder shown instead of repeating the other side.</text>`;
}

export async function downloadVisitingCardSheet(card, companyName) {
  const [frontDataUrl, backDataUrl, logoDataUrl, photoDataUrl] = await Promise.all([
    imageDataUrl(card.front_image_url),
    imageDataUrl(card.back_image_url),
    imageDataUrl(card.logo_url),
    imageDataUrl(card.photo_url),
  ]);
  const hasAnyUpload = Boolean(card.front_image_url || card.back_image_url);

  const front = frontDataUrl
    ? `<image href="${frontDataUrl}" x="80" y="70" width="1340" height="400" preserveAspectRatio="xMidYMid slice"/>`
    : hasAnyUpload
      ? placeholder('front', 70)
      : generatedFront(card, companyName, 70, logoDataUrl);
  const back = backDataUrl
    ? `<image href="${backDataUrl}" x="80" y="560" width="1340" height="400" preserveAspectRatio="xMidYMid slice"/>`
    : hasAnyUpload
      ? placeholder('back', 560)
      : generatedBack(card, companyName, 560, logoDataUrl, photoDataUrl);

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1040" viewBox="0 0 1500 1040">
  <rect width="1500" height="1040" fill="#0a1424"/>
  <text x="80" y="46" font-family="Arial" font-size="26" font-weight="800" letter-spacing="6" fill="${GOLD}">FRONT</text>
  ${front}
  <text x="80" y="536" font-family="Arial" font-size="26" font-weight="800" letter-spacing="6" fill="${GOLD}">BACK</text>
  ${back}
</svg>`;

  const filename = `${(card.manager_name || 'employee').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-visiting-card-front-back.svg`;
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

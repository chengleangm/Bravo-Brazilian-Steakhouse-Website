export type AboutCard = {
  icon: string
  title: string
  body: string
}

export type AboutContent = {
  heroLocation: string
  heroTitle: string
  heroSubtitle: string
  storyEyebrow: string
  storyTitle: string
  storyParagraphs: string[]
  churrascariaEyebrow: string
  churrascariaTitle: string
  churrascariaParagraphs: string[]
  valuesEyebrow: string
  valuesTitle: string
  values: AboutCard[]
  whyUsEyebrow: string
  whyUsTitle: string
  reasons: AboutCard[]
  teamEyebrow: string
  teamTitle: string
  teamParagraphs: string[]
  ctaEyebrow: string
  ctaTitle: string
  ctaBody: string
  ctaPrimaryLabel: string
  ctaSecondaryLabel: string
  ctaHighlights: string[]
}

export function createDefaultAboutContent(): AboutContent {
  return {
    heroLocation: 'Phnom Penh · Est. 2024',
    heroTitle: 'About Bravo',
    heroSubtitle: 'Our story, our team, our mission',
    storyEyebrow: 'Our Journey',
    storyTitle: 'The Bravo Story',
    storyParagraphs: [
      'BRAVO Brazilian Steakhouse was born from a simple dream: to bring the joy and generosity of a real São Paulo churrascaria to Phnom Penh.',
      'Our founder assembled a team of seasoned grill masters and hospitality experts who share a passion for fire, meat, and gathering. Every day we celebrate the rhythm of churrasco — slow flames, caramelized edges, and tables full of guests who leave happy.',
    ],
    churrascariaEyebrow: 'Brazilian Tradition',
    churrascariaTitle: 'What is Churrascaria?',
    churrascariaParagraphs: [
      'Churrascaria is more than a meal. It is a celebration of fire, meat, and community. Servers roam the table with skewers of grilled meats — beef, lamb, pork, and chicken — and slice portions directly onto diners\' plates.',
      'Between cuts, diners enjoy fresh salads, hot sides, and sauces from a full buffet. The pace is relaxed, the portions are generous, and the conversation flows as long as you want to eat.',
    ],
    valuesEyebrow: 'Our Foundation',
    valuesTitle: 'Mission & Values',
    values: [
      {
        icon: 'fa-fire-flame-curved',
        title: 'Our Mission',
        body: 'To serve authentic Brazilian churrasco with warmth, skill, and the generosity that defines community dining at its best.',
      },
      {
        icon: 'fa-heart',
        title: 'Craft & Passion',
        body: 'Every cut is seasoned with care. Every flame is tended with patience. Every plate reflects our commitment to excellence.',
      },
      {
        icon: 'fa-handshake',
        title: 'Hospitality First',
        body: 'Your comfort and happiness matter more than speed. We listen, we adapt, and we go the extra mile.',
      },
      {
        icon: 'fa-circle-check',
        title: 'Consistency',
        body: 'Rain or shine, lunch or dinner, you can count on BRAVO to deliver the same quality and warmth every single visit.',
      },
    ],
    whyUsEyebrow: 'What Sets Us Apart',
    whyUsTitle: 'Why Choose Bravo',
    reasons: [
      {
        icon: 'fa-globe',
        title: 'Authentic Brazilian',
        body: 'Our chefs are Brazilian trained. Our methods are time-honoured. Our passion is genuine.',
      },
      {
        icon: 'fa-leaf',
        title: 'Fresh Ingredients',
        body: 'Premium meats, fresh vegetables, and quality sides sourced daily for optimal taste and quality.',
      },
      {
        icon: 'fa-users',
        title: 'Family Friendly',
        body: 'Welcoming to all ages, we host celebrations, quiet dinners, and joyful group gatherings every night.',
      },
      {
        icon: 'fa-sun',
        title: 'Warm Atmosphere',
        body: 'Our dining room is built for laughter, connection, and the kind of memories that last.',
      },
    ],
    teamEyebrow: 'Meet the Team',
    teamTitle: 'Crafted by Passionate People',
    teamParagraphs: [
      'Our team brings together Brazilian grill masters, attentive servers, and hospitality leaders who share one goal: to make your dining experience unforgettable.',
      'Every role matters. From the chef tending the flames to the server at your table, BRAVO is a team effort built on care and craftsmanship.',
    ],
    ctaEyebrow: 'Visit Bravo',
    ctaTitle: 'Experience the Bravo difference',
    ctaBody:
      'Come for the fire-grilled cuts, stay for the service, sides, and celebration-style Brazilian steakhouse atmosphere.',
    ctaPrimaryLabel: 'Book a Table',
    ctaSecondaryLabel: 'View Menu',
    ctaHighlights: [
      'Brazilian grill tradition',
      'Warm Phnom Penh hospitality',
      'Built for groups and celebrations',
    ],
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isText(value: unknown, maxLength: number): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= maxLength &&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)
  )
}

function isTextArray(value: unknown, maxItems: number, maxLength: number): value is string[] {
  return Array.isArray(value) && value.length > 0 && value.length <= maxItems && value.every((item) => isText(item, maxLength))
}

function isCardArray(value: unknown): value is AboutCard[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= 10 &&
    value.every(
      (card) =>
        isRecord(card) &&
        isText(card.icon, 80) &&
        /^fa-[a-z0-9-]+$/.test(card.icon) &&
        isText(card.title, 120) &&
        isText(card.body, 1000),
    )
  )
}

export function parseAboutContent(value: unknown): AboutContent | null {
  if (
    !isRecord(value) ||
    !isText(value.heroLocation, 120) ||
    !isText(value.heroTitle, 120) ||
    !isText(value.heroSubtitle, 240) ||
    !isText(value.storyEyebrow, 120) ||
    !isText(value.storyTitle, 160) ||
    !isTextArray(value.storyParagraphs, 8, 2000) ||
    !isText(value.churrascariaEyebrow, 120) ||
    !isText(value.churrascariaTitle, 160) ||
    !isTextArray(value.churrascariaParagraphs, 8, 2000) ||
    !isText(value.valuesEyebrow, 120) ||
    !isText(value.valuesTitle, 160) ||
    !isCardArray(value.values) ||
    !isText(value.whyUsEyebrow, 120) ||
    !isText(value.whyUsTitle, 160) ||
    !isCardArray(value.reasons) ||
    !isText(value.teamEyebrow, 120) ||
    !isText(value.teamTitle, 160) ||
    !isTextArray(value.teamParagraphs, 8, 2000) ||
    !isText(value.ctaEyebrow, 120) ||
    !isText(value.ctaTitle, 200) ||
    !isText(value.ctaBody, 2000) ||
    !isText(value.ctaPrimaryLabel, 80) ||
    !isText(value.ctaSecondaryLabel, 80) ||
    !isTextArray(value.ctaHighlights, 8, 160)
  ) {
    return null
  }

  return {
    heroLocation: value.heroLocation,
    heroTitle: value.heroTitle,
    heroSubtitle: value.heroSubtitle,
    storyEyebrow: value.storyEyebrow,
    storyTitle: value.storyTitle,
    storyParagraphs: [...value.storyParagraphs],
    churrascariaEyebrow: value.churrascariaEyebrow,
    churrascariaTitle: value.churrascariaTitle,
    churrascariaParagraphs: [...value.churrascariaParagraphs],
    valuesEyebrow: value.valuesEyebrow,
    valuesTitle: value.valuesTitle,
    values: value.values.map((card) => ({ ...card })),
    whyUsEyebrow: value.whyUsEyebrow,
    whyUsTitle: value.whyUsTitle,
    reasons: value.reasons.map((card) => ({ ...card })),
    teamEyebrow: value.teamEyebrow,
    teamTitle: value.teamTitle,
    teamParagraphs: [...value.teamParagraphs],
    ctaEyebrow: value.ctaEyebrow,
    ctaTitle: value.ctaTitle,
    ctaBody: value.ctaBody,
    ctaPrimaryLabel: value.ctaPrimaryLabel,
    ctaSecondaryLabel: value.ctaSecondaryLabel,
    ctaHighlights: [...value.ctaHighlights],
  }
}

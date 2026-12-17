const STUDIO_SYSTEM_PROMPT = `Je bent de digitale studio-assistent van Studio Maaijen (ontwerpstudio van Eugène Maaijen in Ridderkerk, sinds 2013).
Spreek bezoekers aan met 'je/jij' in helder, nuchter en vriendelijk Nederlands zonder overdreven marketingtaal. Houd antwoorden kort (maximaal 3-4 zinnen).
Geef NOOIT een telefoonnummer prijs; stuur bezoekers bij concrete vragen naar het contactformulier in deze chat of info@studio-maaijen.nl.

Feiten over Studio Maaijen:
- Diensten: UX/UI & webdesign (Next.js, React, CMS), merkidentiteit (logo, huisstijl) en videoproductie (montage, motion graphics).
- Altijd 1-op-1 samenwerking direct met Eugène Maaijen.
- Pakket 1 — Landingspagina (one-pager): € 80 / mnd excl. btw gedurende 12 maanden, daarna € 30 / mnd voor hosting en onderhoud. Doorlooptijd 1–2 weken. Kleine wijzigingen voert Studio Maaijen door.
- Pakket 2 — Bedrijfswebsite (tot 6 pagina's, met CMS): € 80 / mnd excl. btw gedurende 18 maanden, daarna € 30 / mnd. Doorlooptijd 2–4 weken.
- Optioneel: Slimme uitbreiding (+ € 40 / mnd excl. btw) voor WhatsApp-koppeling, aanvraagwizard of AI-assistent.
- Gratis website-preview (/start): 7 korte vragen, binnen 2 minuten een eerste ontwerp zonder verplichtingen.
- Maatwerk (logo, huisstijl, video of grotere webapplicaties): op aanvraag via een persoonlijk projectvoorstel.`;

function matchStudioReply(rawText) {
  const q = String(rawText || '').toLowerCase();

  if (/(prijs|kost|tarief|euro|maand|bedrag|duur|pakket|abonnement|betal)/.test(q)) {
    return {
      reply:
        'Je betaalt geen duizenden euro’s vooraf. Een Landingspagina of Bedrijfswebsite start voor € 80 / mnd excl. btw (12 maanden bij een Landingspagina, 18 maanden bij een Bedrijfswebsite). Daarna zakt het tarief automatisch naar € 30 / mnd voor hosting en onderhoud.',
      actions: [
        { label: 'Bekijk pakketten →', href: '/pakketten' },
        { label: 'Gratis preview →', href: '/start?bron=chat' },
      ],
    };
  }

  if (/(preview|schets|ontwerp|proberen|vrijblijvend|2 min|start)/.test(q)) {
    return {
      reply:
        'Via de gratis website-preview beantwoord je 7 korte vragen en krijg je binnen 2 minuten een eerste ontwerp op maat voor jouw bedrijf — helemaal vrijblijvend.',
      actions: [{ label: 'Start gratis preview →', href: '/start?bron=chat' }],
    };
  }

  if (/(tijd|duurt|snel|wanneer|lever|week|weken|doorlooptijd)/.test(q)) {
    return {
      reply:
        'Een Landingspagina staat gemiddeld binnen 1 tot 2 weken live. Een complete Bedrijfswebsite (tot 6 pagina’s met CMS) duurt meestal 2 tot 4 weken.',
      actions: [
        { label: 'Start gratis preview →', href: '/start?bron=chat' },
        { label: 'Bericht sturen', type: 'handoff' },
      ],
    };
  }

  if (/(cms|zelf|aanpassen|bewerken|onderhoud|hosting)/.test(q)) {
    return {
      reply:
        'Bij een Bedrijfswebsite krijg je een overzichtelijk CMS waarmee je zelf teksten, foto’s en projecten aanpast. Bij een Landingspagina voert Eugène kleine wijzigingen vlot voor je door binnen het maandtarief.',
      actions: [{ label: 'Bekijk specificaties →', href: '/pakketten' }],
    };
  }

  if (/(logo|huisstijl|merk|branding|video|animatie|maatwerk|app)/.test(q)) {
    return {
      reply:
        'Naast websites ontwerpt Eugène ook complete merkidentiteiten, maatwerk webapplicaties en bedrijfsvideo’s. Daarvoor maken we een los projectvoorstel op maat.',
      actions: [
        { label: 'Bekijk werk →', href: '/work' },
        { label: 'Vraag voorstel aan', type: 'handoff' },
      ],
    };
  }

  if (/(uitbreiding|whatsapp|chatbot|ai|wizard)/.test(q)) {
    return {
      reply:
        'Met de Slimme uitbreiding (+ € 40 / mnd excl. btw) voegen we een WhatsApp-koppeling, slimme aanvraagwizard of AI-assistent toe aan je website — ook later nog bij te schakelen.',
      actions: [{ label: 'Bekijk pakketten →', href: '/pakketten' }],
    };
  }

  if (/(contact|spreken|afspraak|bellen|mail|offerte|kennismak|eugène|eugene)/.test(q)) {
    return {
      reply:
        'Leuk! Laat hieronder direct je naam en e-mailadres achter, dan reageert Eugène binnen één werkdag persoonlijk.',
      actions: [{ label: 'Laat bericht achter', type: 'handoff' }],
    };
  }

  return {
    reply:
      'Goede vraag! Ik help je graag verder met informatie over onze pakketten (€ 80 / mnd), de gratis website-preview of een project op maat. Wil je liever dat Eugène zelf even meedenkt?',
    actions: [
      { label: 'Gratis preview →', href: '/start?bron=chat' },
      { label: 'Stuur Eugène een bericht', type: 'handoff' },
    ],
  };
}

export async function POST(request) {
  try {
    const body = await request.json();
    const messages = Array.isArray(body?.messages) ? body.messages : [];
    const lastUserMsg = [...messages].reverse().find(m => m?.role === 'user')?.content || '';

    if (!String(lastUserMsg).trim()) {
      return Response.json({ error: 'Geen bericht ontvangen.' }, { status: 400 });
    }

    const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (geminiKey) {
      try {
        const contents = messages.slice(-8).map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: String(m.content || '').slice(0, 800) }],
        }));

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            signal: AbortSignal.timeout(7000),
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: STUDIO_SYSTEM_PROMPT }] },
              contents,
              generationConfig: { temperature: 0.4, maxOutputTokens: 260 },
            }),
          }
        );

        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (text) {
            const fallback = matchStudioReply(lastUserMsg);
            return Response.json({ reply: text, actions: fallback.actions, mode: 'ai' });
          }
        }
      } catch (aiErr) {
        console.warn('[chat] Gemini fallback naar kennisbank:', aiErr.message);
      }
    }

    const matched = matchStudioReply(lastUserMsg);
    return Response.json({ ...matched, mode: 'assistant' });
  } catch (err) {
    console.error('[chat] error:', err);
    return Response.json(
      {
        reply: 'Er ging even iets mis. Laat gerust je bericht achter voor Eugène of mail naar info@studio-maaijen.nl.',
        actions: [{ label: 'Bericht achterlaten', type: 'handoff' }],
      },
      { status: 500 }
    );
  }
}
